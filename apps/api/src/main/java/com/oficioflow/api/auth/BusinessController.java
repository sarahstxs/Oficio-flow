package com.oficioflow.api.auth;

import static com.oficioflow.api.auth.AuthModels.*;

import com.oficioflow.api.business.Business;
import com.oficioflow.api.business.BusinessAddress;
import com.oficioflow.api.business.BusinessPreference;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.persistence.EntityManager;
import jakarta.validation.Valid;
import jakarta.validation.Validator;
import java.math.BigDecimal;
import java.time.DateTimeException;
import java.time.ZoneId;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/business")
@Tag(name = "Negócio")
@Transactional(readOnly = true)
class BusinessController {
    private final AuthService accounts;
    private final AccountQueries queries;
    private final EntityManager em;
    private final BusinessLogoStorage logos;
    private final Validator validator;

    BusinessController(AuthService accounts, AccountQueries queries, EntityManager em, BusinessLogoStorage logos,
                       Validator validator) {
        this.accounts = accounts;
        this.queries = queries;
        this.em = em;
        this.logos = logos;
        this.validator = validator;
    }

    @GetMapping
    @Operation(summary = "Consultar dados do negócio")
    BusinessView get(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account) {
        return accounts.profile(account.userId()).business();
    }

    @PatchMapping
    @Transactional
    @Operation(summary = "Atualizar dados de contato do negócio")
    BusinessView patch(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                       @io.swagger.v3.oas.annotations.parameters.RequestBody(content = @io.swagger.v3.oas.annotations.media.Content(
                               schema = @io.swagger.v3.oas.annotations.media.Schema(implementation = BusinessPatch.class)))
                       @RequestBody Map<String, Object> fields) {
        Business business = accounts.lockBusinessForEditing(account.userId());
        var input = new BusinessInput(field(fields, "businessName", business.getBusinessName()),
                field(fields, "phone", business.getPhone()), field(fields, "contactEmail", business.getContactEmail()),
                field(fields, "instagramHandle", business.getInstagramHandle()));
        var errors = validator.validate(input);
        if (!errors.isEmpty()) throw invalid(errors.iterator().next().getPropertyPath().toString());
        accounts.applyBusinessInput(business, input);
        return BusinessView.from(business);
    }

    @GetMapping("/address")
    @Operation(summary = "Consultar endereço do negócio")
    Address address(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account) {
        Business business = business(account);
        return queries.address(business.getId()).map(BusinessController::view)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Endereço do negócio não cadastrado."));
    }

    @PutMapping("/address")
    @Transactional
    @Operation(summary = "Substituir endereço do negócio")
    Address address(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                    @Valid @RequestBody Address input) {
        Business business = accounts.lockBusinessForEditing(account.userId());
        var address = queries.address(business.getId()).orElseGet(() -> {
            var newAddress = new BusinessAddress();
            newAddress.setBusiness(business);
            return newAddress;
        });
        accounts.applyAddress(address, new BusinessAddressInput(input.postalCode(), input.street(), input.streetNumber(),
                input.district(), input.city(), input.stateCode()));
        address.setAddressLine2(input.addressLine2());
        address.setCountryCode(input.countryCode() == null ? "BR" : input.countryCode().toUpperCase(java.util.Locale.ROOT));
        em.persist(address);
        return view(address);
    }

    @GetMapping("/preferences")
    @Operation(summary = "Consultar preferências e antecedência dos lembretes")
    PreferencesView preferences(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account) {
        Business business = business(account);
        return preferencesView(business);
    }

    @PatchMapping("/preferences")
    @Transactional
    @Operation(summary = "Mudar preferências de cobrança, entrega e lembretes")
    PreferencesView preferences(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                                @Valid @RequestBody Preferences input) {
        Business business = accounts.lockBusinessForEditing(account.userId());
        PreferencesView current = preferencesView(business);
        String zone = input.timeZone() == null ? current.timeZone() : input.timeZone();
        try {
            ZoneId.of(zone);
        } catch (DateTimeException error) {
            throw invalid("timeZone");
        }
        accounts.updateBusinessSettings(account.userId(), new BusinessSettingsInput(
                new BusinessInput(business.getBusinessName(), business.getPhone(), business.getContactEmail(), business.getInstagramHandle()),
                input.defaultDepositPercent() == null ? new BigDecimal(current.defaultDepositPercent()) : input.defaultDepositPercent(),
                input.deliveryPricePerKm() == null ? new BigDecimal(current.deliveryPricePerKm()) : input.deliveryPricePerKm(),
                input.reminderDays() == null ? current.reminderDays() : input.reminderDays()));
        BusinessPreference preferences = queries.preferences(business.getId()).orElseThrow();
        preferences.setTimezoneName(zone);
        return preferencesView(business);
    }

    @PutMapping(value = "/logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    @Operation(summary = "Alterar a logo do negócio")
    Map<String, String> logo(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                             @RequestParam("file") MultipartFile file) {
        Business business = accounts.lockBusinessForEditing(account.userId());
        var uploaded = logos.upload(file);
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status == STATUS_ROLLED_BACK) logos.delete(uploaded.publicId());
            }
        });
        business.setLogoUrl(uploaded.url());
        return Map.of("logoUrl", uploaded.url());
    }

    private Business business(AccountPrincipal account) {
        return queries.membership(account.userId()).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.FORBIDDEN, "Negócio indisponível.")).getBusiness();
    }

    private PreferencesView preferencesView(Business business) {
        BusinessPreference prefs = queries.preferences(business.getId()).orElseGet(BusinessPreference::new);
        int days = queries.reminderRules(business.getId()).stream().findFirst()
                .map(rule -> rule.getDaysBefore().intValueExact()).orElse(1);
        return new PreferencesView(prefs.getDefaultDepositPercent().setScale(2).toPlainString(),
                prefs.getDeliveryPricePerKm().setScale(2).toPlainString(), prefs.getTimezoneName(), days);
    }

    private static Address view(BusinessAddress address) {
        return new Address(address.getPostalCode(), address.getStreet(), address.getStreetNumber(), address.getAddressLine2(),
                address.getDistrict(), address.getCity(), address.getStateCode(), address.getCountryCode());
    }

    private static String field(Map<String, Object> fields, String name, String fallback) {
        if (!fields.containsKey(name)) return fallback;
        Object value = fields.get(name);
        if (value == null) return null;
        if (!(value instanceof String text)) throw invalid(name);
        return text.strip();
    }

    private static ResponseStatusException invalid(String field) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Campo inválido: " + field + ".");
    }

    record BusinessPatch(String businessName, String phone, String contactEmail, String instagramHandle) {}
    record PreferencesView(String defaultDepositPercent, String deliveryPricePerKm, String timeZone, int reminderDays) {}
}
