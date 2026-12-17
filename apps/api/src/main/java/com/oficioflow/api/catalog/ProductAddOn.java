package com.oficioflow.api.catalog;

import com.oficioflow.api.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "product_add_ons", schema = "preco_certo",
        uniqueConstraints = {
            @UniqueConstraint(name = "uq_product_add_on", columnNames = {"product_id", "add_on_id"})
        })
public class ProductAddOn extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "add_on_id", nullable = false)
    private AddOn addOn;

    @Column(name = "is_required", nullable = false)
    private boolean isRequired;
}
