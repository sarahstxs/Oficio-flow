package com.oficioflow.api.order;

import com.oficioflow.api.auth.AccountPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.math.BigInteger;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityManager;

@RestController
@RequestMapping("/api/v1/orders")
@io.swagger.v3.oas.annotations.tags.Tag(name = "Rascunhos")
class DraftController {
    private final DraftsService drafts;

    DraftController(DraftsService drafts) {
        this.drafts = drafts;
    }

    @PostMapping("/drafts")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Criar rascunho de orçamento")
    DraftsService.Draft create(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                               @RequestHeader("Idempotency-Key") @NotBlank @Size(max = 128) String key,
                               @RequestBody Map<String, Object> input) {
        return drafts.create(account.userId(), key, input);
    }

    @GetMapping("/{orderId}/draft")
    @Operation(summary = "Consultar dados editáveis do rascunho")
    DraftsService.Draft get(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                            @PathVariable @Positive BigInteger orderId) {
        return drafts.get(account.userId(), orderId);
    }

    @PutMapping("/{orderId}/draft")
    @Operation(summary = "Substituir rascunho pela versão editada")
    DraftsService.Draft update(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                               @PathVariable @Positive BigInteger orderId, @RequestBody Map<String, Object> input) {
        return drafts.update(account.userId(), orderId, input);
    }

    @PostMapping("/{orderId}/publish")
    @Operation(summary = "Publicar rascunho mantendo o mesmo número de pedido")
    OrderModels.Details publish(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                                @PathVariable @Positive BigInteger orderId,
                                @RequestHeader("Idempotency-Key") @NotBlank @Size(max = 128) String key,
                                @RequestBody Map<String, Object> input) {
        return drafts.publish(account.userId(), orderId, key, input);
    }
}

@Service
@Transactional
class DraftsService {
    private final OrdersService orders;
    private final QuotesService quotes;
    private final EntityManager em;
    private final JdbcTemplate jdbc;
    private final ObjectMapper json;
    private final Validator validator;

    DraftsService(OrdersService orders, QuotesService quotes, EntityManager em, JdbcTemplate jdbc,
                  ObjectMapper json, Validator validator) {
        this.orders = orders;
        this.quotes = quotes;
        this.em = em;
        this.jdbc = jdbc;
        this.json = json;
        this.validator = validator;
    }

    Draft create(BigInteger user, String key, Map<String, Object> input) {
        var business = orders.business(user);
        String payload = payload(input);
        var request = previous(business.getId(), "draft-create", key, payload, Draft.class);
        if (request != null) return request;
        Order order = new Order();
        order.setBusiness(business);
        order.setOrderNumber(orders.nextOrderNumber(business.getId()));
        order.setDraftPayload(payload);
        order.setDraftVersion(1);
        em.persist(order);
        em.flush();
        Draft draft = view(order);
        remember(business.getId(), "draft-create", key, payload, draft);
        return draft;
    }

    @Transactional(readOnly = true)
    Draft get(BigInteger user, BigInteger orderId) {
        Order order = orders.order(user, orderId, false);
        requireDraft(order);
        return view(order);
    }

    Draft update(BigInteger user, BigInteger orderId, Map<String, Object> input) {
        Order order = orders.order(user, orderId, true);
        checkVersion(order, input.get("version"));
        order.setDraftPayload(payload(input));
        order.setDraftVersion(order.getDraftVersion() + 1);
        em.flush();
        return view(order);
    }

    OrderModels.Details publish(BigInteger user, BigInteger orderId, String key, Map<String, Object> input) {
        Order order = orders.order(user, orderId, true);
        String operation = "draft-publish";
        String fingerprint = orderId + ":" + payload(input) + ":" + input.get("version");
        var previous = previous(order.getBusiness().getId(), operation, key, fingerprint, OrderModels.Details.class);
        if (previous != null) return previous;
        checkVersion(order, input.get("version"));
        var fields = new LinkedHashMap<>(input);
        fields.remove("version");
        QuoteInput quote;
        try {
            quote = json.convertValue(fields, QuoteInput.class);
        } catch (IllegalArgumentException error) {
            throw DeliveryService.invalid("orçamento");
        }
        Set<ConstraintViolation<QuoteInput>> violations = validator.validate(quote);
        if (!violations.isEmpty()) throw DeliveryService.invalid(violations.iterator().next().getPropertyPath().toString());
        OrderModels.Details result = quotes.publishDraft(order, quote);
        remember(order.getBusiness().getId(), operation, key, fingerprint, result);
        return result;
    }

    private <T> T previous(BigInteger businessId, String operation, String key, String request, Class<T> responseType) {
        jdbc.query("select pg_advisory_xact_lock(hashtextextended(?, 0))",
                result -> { }, operation + ":" + businessId + ":" + key);
        var matches = jdbc.query("""
                select request_hash, response_body from preco_certo.draft_requests
                where business_id = ? and operation = ? and request_key = ?
                """, (row, index) -> Map.entry(row.getString(1), row.getString(2)), new BigDecimal(businessId), operation, key);
        if (matches.isEmpty()) return null;
        if (!matches.get(0).getKey().equals(QuotesService.fingerprint(request))) {
            throw conflict("Esta chave já foi usada em outra operação.");
        }
        return json.readValue(matches.get(0).getValue(), responseType);
    }

    private void remember(BigInteger businessId, String operation, String key, String request, Object response) {
        jdbc.update("""
                insert into preco_certo.draft_requests (business_id, operation, request_key, request_hash, response_body)
                values (?, ?, ?, ?, ?)
                """, new BigDecimal(businessId), operation, key, QuotesService.fingerprint(request), json.writeValueAsString(response));
    }

    private String payload(Map<String, Object> input) {
        var fields = new LinkedHashMap<>(input);
        fields.remove("version");
        String value = json.writeValueAsString(fields);
        if (value.length() > 100_000) throw DeliveryService.invalid("rascunho");
        return value;
    }

    private void checkVersion(Order order, Object version) {
        requireDraft(order);
        if (!(version instanceof Integer expected) || expected != order.getDraftVersion()) {
            throw conflict("O rascunho foi alterado. Reabra a versão atual.");
        }
    }

    private void requireDraft(Order order) {
        if (order.getOrderStatus() != OrderStatus.draft) throw conflict("O pedido já foi publicado.");
    }

    private Draft view(Order order) {
        var data = order.getDraftPayload() == null ? Map.<String, Object>of() : json.readValue(order.getDraftPayload(),
                new TypeReference<Map<String, Object>>() {});
        return new Draft(order.getId().toString(), order.getDraftVersion(), order.getOrderStatus(), data, order.getUpdatedAt());
    }

    private static ResponseStatusException conflict(String reason) {
        return new ResponseStatusException(HttpStatus.CONFLICT, reason);
    }

    record Draft(String id, int version, OrderStatus status, Map<String, Object> data, Instant updatedAt) {}
}
