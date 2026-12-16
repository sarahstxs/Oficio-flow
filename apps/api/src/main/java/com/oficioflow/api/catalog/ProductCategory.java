package com.oficioflow.api.catalog;

import com.oficioflow.api.business.Business;
import com.oficioflow.api.persistence.AuditedEntity;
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
@Table(name = "product_categories", schema = "preco_certo",
        uniqueConstraints = {
            @UniqueConstraint(name = "uq_category_name_per_business", columnNames = {"business_id", "category_name"})
        })
public class ProductCategory extends AuditedEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "business_id", nullable = false)
    private Business business;

    @Column(name = "category_name", nullable = false, length = 100)
    private String categoryName;

    @Column(name = "is_active", nullable = false)
    private boolean isActive = true;
}
