package com.oficioflow.api.customer;

import com.oficioflow.api.persistence.CreatedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "customer_addresses", schema = "preco_certo")
public class CustomerAddress extends CreatedEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @Column(name = "address_label", length = 60)
    private String addressLabel;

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

    @Column(name = "is_default", nullable = false)
    private boolean isDefault;
}
