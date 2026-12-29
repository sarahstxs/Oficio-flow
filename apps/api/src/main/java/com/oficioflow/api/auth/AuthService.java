package com.oficioflow.api.auth;

import com.oficioflow.api.auth.AuthModels.*;
import com.oficioflow.api.business.*;
import com.oficioflow.api.reminder.ReminderChannel;
import com.oficioflow.api.reminder.ReminderRule;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.math.BigInteger;
import java.time.DateTimeException;
import java.time.ZoneId;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class AuthService {
    private final UserRepository users;
    private final AccountQueries accounts;
    private final EntityManager em;
    private final PasswordEncoder passwords;
    private final String dummyHash;

    AuthService(UserRepository users, AccountQueries accounts, EntityManager em, PasswordEncoder passwords) {
        this.users = users;
        this.accounts = accounts;
        this.em = em;
        this.passwords = passwords;
        this.dummyHash = passwords.encode(AuthSupport.token());
    }

    @Transactional
    Authenticated register(Registration input, String logoUrl) {
        LegalVersions.validate(input.legal());
        Account account = input.account();
        String email = AuthSupport.email(account.email());
        AuthSupport.requirePasswordLength(account.password());
        if (users.findByNormalizedEmail(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "E-mail já cadastrado.");
        }

        User user = users.saveAndFlush(new User(email, passwords.encode(account.password()), account.fullName().trim()));
        user.acceptLegal();
        Business business = createBusiness(input.business(), logoUrl);
        saveAddress(business, input.address());
        savePreferences(business, input.preferences());

        BusinessMember member = new BusinessMember();
        member.setBusiness(business);
        member.setUser(user);
        em.persist(member);
        return authenticated(user, business);
    }

    @Transactional
    Authenticated login(Login input) {
        User user = users.findByNormalizedEmail(AuthSupport.email(input.email())).orElse(null);
        String hash = user == null ? dummyHash : user.passwordHash();
        boolean matches = AuthSupport.fitsBcrypt(input.password()) && passwords.matches(input.password(), hash);
        if (!matches || user == null || !user.isActive()) {
            throw invalidCredentials();
        }
        if (passwords.upgradeEncoding(hash)) user.replacePasswordHash(passwords.encode(input.password()));
        BusinessMember member = accounts.membership(user.getId()).orElseThrow(AuthService::invalidCredentials);
        return authenticated(user, member.getBusiness());
    }

    @Transactional(readOnly = true)
    ProfileView profile(BigInteger userId) {
        User user = activeUser(userId);
        BusinessMember member = accounts.membership(userId).orElseThrow(AuthService::invalidCredentials);
        return new ProfileView(UserView.from(user), BusinessView.from(member.getBusiness()), member.getMemberRole(), user.hasAcceptedLegal());
    }

    @Transactional
    void acceptLegal(BigInteger userId, LegalAcceptance input) {
        LegalVersions.validate(input);
        activeUser(userId).acceptLegal();
    }

    @Transactional(readOnly = true)
    Stats stats(BigInteger userId) {
        BusinessMember member = accounts.membership(userId).orElseThrow(AuthService::invalidCredentials);
        var businessId = member.getBusiness().getId();
        return new Stats(accounts.quotesCreated(businessId), accounts.confirmedOrders(businessId));
    }

    @Transactional(readOnly = true)
    BusinessAddressInput businessAddress(BigInteger userId) {
        Business business = accounts.membership(userId).orElseThrow(AuthService::invalidCredentials).getBusiness();
        return addressView(accounts.address(business.getId()).orElseGet(BusinessAddress::new));
    }

    @Transactional
    BusinessAddressInput updateBusinessAddress(BigInteger userId, BusinessAddressInput input) {
        Business business = lockBusinessForEditing(userId);
        BusinessAddress address = accounts.address(business.getId()).orElseGet(() -> {
            BusinessAddress newAddress = new BusinessAddress();
            newAddress.setBusiness(business);
            return newAddress;
        });
        applyAddress(address, input);
        em.persist(address);
        return addressView(address);
    }

    @Transactional(readOnly = true)
    BusinessSettings businessSettings(BigInteger userId) {
        Business business = accounts.membership(userId).orElseThrow(AuthService::invalidCredentials).getBusiness();
        BusinessPreference preferences = accounts.preferences(business.getId()).orElseGet(BusinessPreference::new);
        return settingsView(business, preferences, accounts.reminderRules(business.getId()));
    }

    @Transactional
    BusinessSettings updateBusinessSettings(BigInteger userId, BusinessSettingsInput input) {
        Business business = lockBusinessForEditing(userId);
        applyBusinessInput(business, input.business());
        BusinessPreference preferences = accounts.preferences(business.getId()).orElseGet(() -> {
            BusinessPreference newPreferences = new BusinessPreference();
            newPreferences.setBusiness(business);
            em.persist(newPreferences);
            return newPreferences;
        });
        preferences.setDefaultDepositPercent(input.defaultDepositPercent());
        preferences.setDeliveryPricePerKm(input.deliveryPricePerKm());
        if (input.timeZone() != null) {
            try {
                preferences.setTimezoneName(ZoneId.of(input.timeZone()).getId());
            } catch (DateTimeException error) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Fuso horário inválido.");
            }
        }

        List<ReminderRule> rules = accounts.reminderRules(business.getId());
        if (settingsView(business, preferences, rules).reminderDays() != input.reminderDays() || rules.isEmpty()) {
            BigInteger days = BigInteger.valueOf(input.reminderDays());
            for (ReminderChannel channel : ReminderChannel.values()) {
                List<ReminderRule> channelRules = rules.stream()
                        .filter(rule -> rule.getReminderChannel() == channel).toList();
                if (channelRules.size() > 1) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "Há mais de um lembrete configurado para o mesmo canal.");
                }
                if (channelRules.isEmpty()) {
                    createReminderRule(business, channel, days);
                } else {
                    channelRules.get(0).setDaysBefore(days);
                }
            }
            return new BusinessSettings(BusinessView.from(business), preferences.getDefaultDepositPercent(),
                    preferences.getDeliveryPricePerKm(), input.reminderDays());
        }
        return settingsView(business, preferences, rules);
    }

    Business lockBusinessForEditing(BigInteger userId) {
        BusinessMember member = accounts.membership(userId).orElseThrow(AuthService::invalidCredentials);
        if (member.getMemberRole() == BusinessMemberRole.staff) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Sem permissão para editar o negócio.");
        }

        Business business = member.getBusiness();
        em.lock(business, LockModeType.PESSIMISTIC_WRITE);
        return business;
    }

    private BusinessSettings settingsView(Business business, BusinessPreference preferences, List<ReminderRule> rules) {
        int days = rules.stream().findFirst().map(rule -> rule.getDaysBefore().intValueExact()).orElse(1);
        return new BusinessSettings(BusinessView.from(business), preferences.getDefaultDepositPercent(),
                preferences.getDeliveryPricePerKm(), days);
    }

    private User activeUser(BigInteger userId) {
        return users.findById(userId).filter(User::isActive).orElseThrow(AuthService::invalidCredentials);
    }

    private Business createBusiness(BusinessInput input, String logoUrl) {
        Business business = new Business();
        applyBusinessInput(business, input);
        business.setLogoUrl(logoUrl);
        em.persist(business);
        return business;
    }

    void applyBusinessInput(Business business, BusinessInput input) {
        business.setBusinessName(input.businessName().trim());
        business.setPhone(input.phone());
        business.setContactEmail(input.contactEmail());
        business.setInstagramHandle(input.instagramHandle());
    }

    private void saveAddress(Business business, Address input) {
        BusinessAddress address = new BusinessAddress();
        address.setBusiness(business);
        applyAddress(address, new BusinessAddressInput(input.postalCode(), input.street(), input.streetNumber(),
                input.district(), input.city(), input.stateCode()));
        address.setAddressLine2(input.addressLine2());
        if (input.countryCode() != null) {
            address.setCountryCode(input.countryCode().toUpperCase(Locale.ROOT));
        }
        em.persist(address);
    }

    void applyAddress(BusinessAddress address, BusinessAddressInput input) {
        address.setPostalCode(input.postalCode().replace("-", ""));
        address.setStreet(input.street().trim());
        address.setStreetNumber(input.streetNumber().trim());
        address.setDistrict(input.district().trim());
        address.setCity(input.city().trim());
        address.setStateCode(input.stateCode().toUpperCase(Locale.ROOT));
    }

    private BusinessAddressInput addressView(BusinessAddress address) {
        return new BusinessAddressInput(address.getPostalCode(), address.getStreet(), address.getStreetNumber(),
                address.getDistrict(), address.getCity(), address.getStateCode());
    }

    private void savePreferences(Business business, Preferences input) {
        BusinessPreference preferences = new BusinessPreference();
        preferences.setBusiness(business);
        if (input != null) {
            if (input.defaultDepositPercent() != null) {
                preferences.setDefaultDepositPercent(input.defaultDepositPercent());
            }
            if (input.deliveryPricePerKm() != null) {
                preferences.setDeliveryPricePerKm(input.deliveryPricePerKm());
            }
            if (input.timeZone() != null) {
                try {
                    preferences.setTimezoneName(ZoneId.of(input.timeZone()).getId());
                } catch (DateTimeException ex) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Fuso horário inválido.");
                }
            }
        }
        em.persist(preferences);

        int days = input == null || input.reminderDays() == null ? 1 : input.reminderDays();
        for (ReminderChannel channel : ReminderChannel.values()) {
            createReminderRule(business, channel, BigInteger.valueOf(days));
        }
    }

    private void createReminderRule(Business business, ReminderChannel channel, BigInteger days) {
        ReminderRule rule = new ReminderRule();
        rule.setBusiness(business);
        rule.setReminderChannel(channel);
        rule.setDaysBefore(days);
        em.persist(rule);
    }

    static ResponseStatusException invalidCredentials() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciais inválidas ou sessão expirada.");
    }

    private Authenticated authenticated(User user, Business business) {
        return new Authenticated(AccountPrincipal.from(user), new SessionView(UserView.from(user), BusinessView.from(business)));
    }

    record Authenticated(AccountPrincipal principal, SessionView view) {
    }
}
