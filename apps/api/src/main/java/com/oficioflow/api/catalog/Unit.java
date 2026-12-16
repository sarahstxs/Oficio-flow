package com.oficioflow.api.catalog;

import com.oficioflow.api.business.Business;
import com.oficioflow.api.persistence.CreatedEntity;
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
@Table(name = "units", schema = "preco_certo",
        uniqueConstraints = {
            @UniqueConstraint(name = "uq_unit_abbreviation_per_business", columnNames = {"business_id", "abbreviation"})
        })
public class Unit extends CreatedEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "business_id", nullable = false)
    private Business business;

    @Column(name = "unit_name", nullable = false, length = 60)
    private String unitName;

    @Column(name = "abbreviation", nullable = false, length = 20)
    private String abbreviation;

    @Column(name = "allows_fraction", nullable = false)
    private boolean allowsFraction;

    @Column(name = "is_active", nullable = false)
    private boolean isActive = true;
}
