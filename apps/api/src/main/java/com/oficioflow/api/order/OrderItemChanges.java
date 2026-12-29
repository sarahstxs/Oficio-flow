package com.oficioflow.api.order;

import jakarta.persistence.EntityManager;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.math.BigInteger;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class OrderItemChanges {
    private static final BigDecimal MAX_AMOUNT = new BigDecimal("9999999999.99");
    private final OrdersService orders;
    private final QuotesService quotes;
    private final QuoteDocuments documents;
    private final EntityManager em;

    OrderItemChanges(OrdersService orders, QuotesService quotes, QuoteDocuments documents, EntityManager em) {
        this.orders = orders;
        this.quotes = quotes;
        this.documents = documents;
        this.em = em;
    }

    @Transactional
    Revision change(BigInteger userId, BigInteger orderId, BigInteger itemId, Change input) {
        Order order = orders.order(userId, orderId, true);
        switch (order.getOrderStatus()) {
            case awaiting_response, awaiting_deposit, confirmed, in_production, ready_for_delivery -> { }
            default -> throw conflict("Este pedido não pode mais ter seus itens alterados.");
        }
        if (!order.getUpdatedAt().equals(input.expectedUpdatedAt())) {
            throw conflict("O pedido mudou. Atualize a tela antes de tentar novamente.");
        }

        var before = orders.details(order);
        var version = documents.latestVersion(order);
        var business = order.getBusiness().getBusinessName();
        if (version.signum() == 0) {
            documents.save(order, BigInteger.ONE, QuoteRevisionPng.render(business, before, 1));
            version = BigInteger.ONE;
        }

        OrderItem item;
        if (itemId == null) {
            if (before.items().size() >= 100) throw conflict("O pedido já tem 100 itens.");
            item = new OrderItem();
            item.setOrder(order);
            int lastPosition = before.items().stream().mapToInt(OrderModels.Item::position).max().orElse(0);
            item.setPosition(BigInteger.valueOf(lastPosition + 1L));
        } else {
            item = em.createQuery("from OrderItem i where i.order = :order and i.id = :id", OrderItem.class)
                    .setParameter("order", order).setParameter("id", itemId).getResultList().stream().findFirst()
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Item não encontrado."));
            em.createQuery("delete from OrderItemAddOn a where a.orderItem = :item").setParameter("item", item).executeUpdate();
        }

        var priced = quotes.priceLine(item, input.line());
        if (itemId == null) em.persist(item);
        priced.addOns().forEach(em::persist);
        em.flush();

        var after = orders.details(order);
        BigDecimal subtotal = after.items().stream().map(value -> new BigDecimal(value.lineSubtotal()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal extras = new BigDecimal(after.totals().extrasAmount());
        BigDecimal base = subtotal.add(extras);
        BigDecimal discount = order.getDiscountKind() != null && order.getDiscountValue() != null
                ? QuotesService.discount(new QuoteInput.Discount(order.getDiscountKind(), order.getDiscountValue().toPlainString()), base)
                : order.getDiscountAmount().min(base);
        BigDecimal calculated = base.subtract(discount).add(order.getDeliveryFee());
        BigDecimal adjustment = order.getTotalAdjustment() == null ? BigDecimal.ZERO : order.getTotalAdjustment();
        BigDecimal total = calculated.add(adjustment);
        if (subtotal.compareTo(MAX_AMOUNT) > 0 || extras.compareTo(MAX_AMOUNT) > 0
                || calculated.compareTo(MAX_AMOUNT) > 0 || total.compareTo(MAX_AMOUNT) > 0 || total.signum() < 0) {
            throw conflict("O novo valor do pedido é inválido.");
        }
        if (total.compareTo(new BigDecimal(before.paymentSummary().receivedAmount())) < 0) {
            throw conflict("O novo total não pode ser menor que o valor já recebido.");
        }
        order.setSubtotalAmount(subtotal);
        order.setDiscountAmount(discount);
        order.setCalculatedTotal(calculated);
        order.setTotalAmount(total);
        order.setTotalAdjustment(adjustment);
        order.setDepositAmount(DeliveryService.money(total.multiply(order.getDepositPercent()).movePointLeft(2)));
        order.markItemsChanged();
        em.flush();

        int next = version.intValueExact() + 1;
        var detail = orders.details(order);
        documents.save(order, BigInteger.valueOf(next), QuoteRevisionPng.render(business, detail, next));
        return new Revision(detail, next);
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    record Change(@NotNull Instant expectedUpdatedAt, @NotNull @Valid QuoteInput.Line line) {}
    record Revision(OrderModels.Details order, int version) {}
}
