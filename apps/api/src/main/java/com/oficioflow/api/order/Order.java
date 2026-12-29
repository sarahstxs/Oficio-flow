package com.oficioflow.api.order;

import com.oficioflow.api.business.Business;
import com.oficioflow.api.customer.Customer;
import com.oficioflow.api.persistence.AuditedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "orders", schema = "preco_certo",
        uniqueConstraints = {
            @UniqueConstraint(name = "uq_order_number_per_business", columnNames = {"business_id", "order_number"})
        })
public class Order extends AuditedEntity {

    void markItemsChanged() {
        refreshUpdatedAt();
    }

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "business_id", nullable = false)
    private Business business;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @Column(name = "order_number", nullable = false, length = 40)
    private String orderNumber;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "order_status", nullable = false, columnDefinition = "preco_certo.order_status")
    private OrderStatus orderStatus = OrderStatus.draft;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "fulfillment_type", columnDefinition = "preco_certo.fulfillment_type")
    private FulfillmentType fulfillmentType;

    @Column(name = "delivery_date")
    private LocalDate deliveryDate;

    @Column(name = "delivery_time")
    private LocalTime deliveryTime;

    @Column(name = "delivery_street", length = 160)
    private String deliveryStreet;

    @Column(name = "delivery_street_number", length = 30)
    private String deliveryStreetNumber;

    @Column(name = "delivery_address_line_2", length = 120)
    private String deliveryAddressLine2;

    @Column(name = "delivery_district", length = 100)
    private String deliveryDistrict;

    @Column(name = "delivery_city", length = 100)
    private String deliveryCity;

    @Column(name = "delivery_state_code", length = 50)
    private String deliveryStateCode;

    @Column(name = "delivery_postal_code", length = 20)
    private String deliveryPostalCode;

    @Column(name = "delivery_country_code", length = 2)
    private String deliveryCountryCode;

    @Column(name = "delivery_distance_km", precision = 9, scale = 3)
    private BigDecimal deliveryDistanceKm;

    @Column(name = "delivery_price_per_km", precision = 12, scale = 2)
    private BigDecimal deliveryPricePerKm;

    @Column(name = "delivery_fee", nullable = false, precision = 12, scale = 2)
    private BigDecimal deliveryFee = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "discount_kind", columnDefinition = "preco_certo.discount_type")
    private DiscountType discountKind;

    @Column(name = "discount_value", precision = 12, scale = 2)
    private BigDecimal discountValue;

    @Column(name = "discount_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal discountAmount = BigDecimal.ZERO;

    @Column(name = "subtotal_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal subtotalAmount = BigDecimal.ZERO;

    @Column(name = "total_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal totalAmount = BigDecimal.ZERO;

    @Column(name = "calculated_total", precision = 12, scale = 2)
    private BigDecimal calculatedTotal;

    @Column(name = "total_adjustment", precision = 12, scale = 2)
    private BigDecimal totalAdjustment;

    @Column(name = "distance_source", length = 10)
    private String distanceSource;

    @Column(name = "deposit_percent", nullable = false, precision = 5, scale = 2)
    private BigDecimal depositPercent = new BigDecimal("50.00");

    @Column(name = "deposit_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal depositAmount = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "preferred_payment_method", columnDefinition = "preco_certo.payment_method")
    private PaymentMethod preferredPaymentMethod;

    @Column(name = "quote_valid_until")
    private LocalDate quoteValidUntil;

    @Column(name = "customer_notes", columnDefinition = "text")
    private String customerNotes;

    @Column(name = "internal_notes", columnDefinition = "text")
    private String internalNotes;

    @Column(name = "customer_name_snapshot", length = 160)
    private String customerNameSnapshot;

    @Column(name = "identity_snapshot", columnDefinition = "text")
    private String identitySnapshot;

    @Column(name = "draft_payload", columnDefinition = "text")
    private String draftPayload;

    @Column(name = "draft_version", nullable = false)
    private int draftVersion;

    @Column(name = "shared_at")
    private Instant sharedAt;
}
