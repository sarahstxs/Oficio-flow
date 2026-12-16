package com.oficioflow.api.catalog;

import com.oficioflow.api.business.Business;
import com.oficioflow.api.persistence.AuditedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "add_ons", schema = "preco_certo")
public class AddOn extends AuditedEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "business_id", nullable = false)
    private Business business;

    @ManyToOne(fetch = FetchType.LAZY, optional = true)
    @JoinColumn(name = "unit_id")
    private Unit unit;

    @Column(name = "add_on_name", nullable = false, length = 160)
    private String addOnName;

    @Column(name = "description", columnDefinition = "text")
    private String description;

    @Column(name = "default_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal defaultPrice;

    @Column(name = "is_active", nullable = false)
    private boolean isActive = true;
}
