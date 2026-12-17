package com.oficioflow.api.order;

import com.oficioflow.api.business.Business;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.math.BigInteger;
import lombok.Getter;
import org.hibernate.annotations.Immutable;
import org.hibernate.annotations.Synchronize;

@Getter
@Entity
@Immutable
@Synchronize({"preco_certo.orders", "preco_certo.payments"})
@Table(name = "order_payment_summary", schema = "preco_certo")
public class OrderPaymentSummary {

    @Id
    @Column(name = "order_id", precision = 19, scale = 0)
    private BigInteger orderId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "business_id", nullable = false)
    private Business business;

    @Column(name = "total_amount", precision = 12, scale = 2)
    private BigDecimal totalAmount;

    @Column(name = "amount_received", precision = 12, scale = 2)
    private BigDecimal amountReceived;

    @Column(name = "amount_pending", precision = 12, scale = 2)
    private BigDecimal amountPending;

    @Column(name = "payment_state", columnDefinition = "text")
    private String paymentState;

    @Column(name = "has_first_payment")
    private boolean firstPayment;

    protected OrderPaymentSummary() {
    }
}
