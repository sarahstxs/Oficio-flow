package com.oficioflow.api.persistence;

import jakarta.persistence.Column;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.SequenceGenerator;
import java.math.BigInteger;
import lombok.Getter;

@Getter
@MappedSuperclass
public abstract class BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "global_entity_id_generator")
    @SequenceGenerator(
            name = "global_entity_id_generator",
            sequenceName = "global_entity_id_seq",
            schema = "preco_certo",
            allocationSize = 1)
    @Column(precision = 19, scale = 0, nullable = false, updatable = false)
    private BigInteger id;
}
