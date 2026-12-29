package com.oficioflow.api.order;

import static org.junit.jupiter.api.Assertions.*;

import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class OrderRulesTest {
    @Test
    void usesBothRoadDistancesWhenTheReturnRouteIsLonger() {
        var distances = DeliveryService.roadDistances(List.of(
                new DeliveryService.RouteLeg(new BigDecimal("3332.3")),
                new DeliveryService.RouteLeg(new BigDecimal("3848.5"))));
        assertEquals(new BigDecimal("3.332"), distances.oneWayKm());
        assertEquals(new BigDecimal("7.181"), distances.roundTripKm());
    }

    @Test
    void acceptingFreeQuoteConfirmsItWithoutPayment() {
        assertEquals(OrderStatus.confirmed,
                OrdersService.nextStatus(OrderStatus.awaiting_response, OrderStatus.awaiting_deposit, BigDecimal.ZERO));
    }

    @Test
    void acceptingPayableQuoteWaitsForItsFirstPayment() {
        assertEquals(OrderStatus.awaiting_deposit,
                OrdersService.nextStatus(OrderStatus.awaiting_response, OrderStatus.awaiting_deposit, new BigDecimal("50")));
        var failure = assertThrows(ResponseStatusException.class,
                () -> OrdersService.nextStatus(OrderStatus.awaiting_deposit, OrderStatus.confirmed, new BigDecimal("50")));
        assertEquals(HttpStatus.CONFLICT, failure.getStatusCode());
    }

    @Test
    void appliesDiscountToCentsAndCapsItAtItemSubtotal() {
        assertEquals(new BigDecimal("1.01"), QuotesService.discount(
                new QuoteInput.Discount(DiscountType.percentage, "10"), new BigDecimal("10.05")));
        assertEquals(new BigDecimal("10.00"), QuotesService.discount(
                new QuoteInput.Discount(DiscountType.fixed_amount, "15"), new BigDecimal("10.00")));
    }

    @Test
    void rejectsQuantityBeyondProductPrecisionAndMaximum() {
        assertDoesNotThrow(() -> QuotesService.validateQuantity(new BigDecimal("2.500"), 1, new BigDecimal("3")));
        assertThrows(ResponseStatusException.class,
                () -> QuotesService.validateQuantity(new BigDecimal("2.51"), 1, new BigDecimal("3")));
        assertThrows(ResponseStatusException.class,
                () -> QuotesService.validateQuantity(new BigDecimal("3.1"), 1, new BigDecimal("3")));
    }

    @Test
    void distinguishesZeroTotalFromFirstPayment() {
        Order order = new Order();
        var noPayment = OrderSummaries.paymentSummary(order, BigDecimal.ZERO);
        assertEquals("paid", noPayment.state());
        assertFalse(noPayment.hasFirstPayment());

        order.setTotalAmount(new BigDecimal("100.00"));
        order.setDepositAmount(new BigDecimal("50.00"));
        var partial = OrderSummaries.paymentSummary(order, new BigDecimal("10.00"));
        assertEquals("partial", partial.state());
        assertEquals("90.00", partial.pendingAmount());
        assertTrue(partial.hasFirstPayment());
    }
}
