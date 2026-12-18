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
        var customer = order.getCustomer();
        String name = order.getCustomerNameSnapshot();
        if (name == null && customer != null) name = customer.getCustomerName();
        return new OrderSummary(order.getId().toString(), order.getOrderNumber(),
                customer == null ? null : new OrderCustomer(customer.getId().toString(), name), order.getOrderStatus(),
                paymentSummary(order, received), order.getFulfillmentType(), order.getDeliveryDate(),
                order.getDeliveryTime() == null ? null : TIME.format(order.getDeliveryTime()),
                money(order.getTotalAmount()), itemCount, order.getCreatedAt());
    }

    static PaymentSummary paymentSummary(Order order, BigDecimal received) {
        BigDecimal paid = received == null ? BigDecimal.ZERO : received;
        BigDecimal pending = order.getTotalAmount().subtract(paid).max(BigDecimal.ZERO);
        boolean hasPayment = paid.signum() > 0;
        String state = pending.signum() == 0 ? "paid" : hasPayment ? "partial" : "awaiting";
        return new PaymentSummary(money(order.getDepositAmount()), money(paid), money(pending), state, hasPayment);
    }

    private static String money(BigDecimal amount) {
        return amount.setScale(2).toPlainString();
    }
}
