package com.oficioflow.api.business;

import com.oficioflow.api.persistence.AuditedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "business_preferences", schema = "preco_certo")
public class BusinessPreference extends AuditedEntity {

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "business_id", nullable = false, unique = true)
    private Business business;

    @Column(name = "default_deposit_percent", nullable = false, precision = 5, scale = 2)
    private BigDecimal defaultDepositPercent = new BigDecimal("50.00");

    @Column(name = "delivery_price_per_km", nullable = false, precision = 12, scale = 2)
    private BigDecimal deliveryPricePerKm = BigDecimal.ZERO;

    @Column(name = "timezone_name", nullable = false, length = 64)
    private String timezoneName = "America/Sao_Paulo";
}
