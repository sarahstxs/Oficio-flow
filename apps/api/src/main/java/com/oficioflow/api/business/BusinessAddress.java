package com.oficioflow.api.business;

import com.oficioflow.api.persistence.AuditedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "business_addresses", schema = "preco_certo")
public class BusinessAddress extends AuditedEntity {

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "business_id", nullable = false, unique = true)
    private Business business;

    @Column(name = "postal_code", length = 20)
    private String postalCode;

    @Column(name = "street", nullable = false, length = 160)
    private String street;

    @Column(name = "street_number", length = 30)
    private String streetNumber;

    @Column(name = "address_line_2", length = 120)
    private String addressLine2;

    @Column(name = "district", length = 100)
    private String district;

    @Column(name = "city", nullable = false, length = 100)
    private String city;

    @Column(name = "state_code", length = 50)
    private String stateCode;

    @Column(name = "country_code", nullable = false, length = 2)
    private String countryCode = "BR";
}
