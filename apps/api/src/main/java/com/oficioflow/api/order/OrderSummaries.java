package com.oficioflow.api.order;

import com.oficioflow.api.customer.CustomerModels.OrderCustomer;
import com.oficioflow.api.customer.CustomerModels.OrderSummary;
import com.oficioflow.api.customer.CustomerModels.PaymentSummary;
import java.math.BigDecimal;
import java.time.format.DateTimeFormatter;

public final class OrderSummaries {
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm");

    private OrderSummaries() {}

    public static OrderSummary from(Order order, long itemCount, BigDecimal received) {
        BigDecimal paid = received == null ? BigDecimal.ZERO : received;
        BigDecimal pending = order.getTotalAmount().subtract(paid).max(BigDecimal.ZERO);
        boolean hasPayment = paid.signum() > 0;
        String state = pending.signum() == 0 ? "paid" : hasPayment ? "partial" : "awaiting";
        var paymentSummary = new PaymentSummary(money(order.getDepositAmount()), money(paid), money(pending),
                state, hasPayment);
        var customer = order.getCustomer();
        return new OrderSummary(order.getId().toString(), order.getOrderNumber(),
                new OrderCustomer(customer.getId().toString(), customer.getCustomerName()), order.getOrderStatus(),
                paymentSummary, order.getFulfillmentType(), order.getDeliveryDate(),
                order.getDeliveryTime() == null ? null : TIME.format(order.getDeliveryTime()),
                money(order.getTotalAmount()), itemCount, order.getCreatedAt());
    }

    private static String money(BigDecimal amount) {
        return amount.setScale(2).toPlainString();
    }
}
