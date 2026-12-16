package com.oficioflow.api.order;

import com.oficioflow.api.catalog.Product;
import com.oficioflow.api.persistence.CreatedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;
import java.math.BigInteger;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "order_items", schema = "preco_certo",
        uniqueConstraints = {
            @UniqueConstraint(name = "uq_order_item_position", columnNames = {"order_id", "position"})
        })
public class OrderItem extends CreatedEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY, optional = true)
    @JoinColumn(name = "product_id")
    private Product product;

    // PostgreSQL validates this ID together with product_id through the composite foreign key.
    @Column(name = "product_variant_id", precision = 19, scale = 0)
    private BigInteger productVariantId;

    @Column(name = "item_name_snapshot", nullable = false, length = 160)
    private String itemNameSnapshot;

    @Column(name = "variant_name_snapshot", length = 120)
    private String variantNameSnapshot;

    @Column(name = "description_snapshot", columnDefinition = "text")
    private String descriptionSnapshot;

    @Column(name = "unit_name_snapshot", nullable = false, length = 60)
    private String unitNameSnapshot;

    @Column(name = "unit_abbreviation_snapshot", nullable = false, length = 20)
    private String unitAbbreviationSnapshot;

    @Column(name = "quantity", nullable = false, precision = 12, scale = 3)
    private BigDecimal quantity;

    @Column(name = "unit_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal unitPrice;

    @Column(name = "line_subtotal", nullable = false, precision = 12, scale = 2)
    private BigDecimal lineSubtotal;

    @Column(name = "position", nullable = false, precision = 5, scale = 0)
    private BigInteger position = BigInteger.ONE;
}
