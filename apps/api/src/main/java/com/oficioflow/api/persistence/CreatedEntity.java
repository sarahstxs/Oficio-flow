package com.oficioflow.api.persistence;

import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PrePersist;
import java.time.Instant;
import lombok.Getter;

@Getter
@MappedSuperclass
public abstract class CreatedEntity extends BaseEntity {

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    private void initializeCreatedAt() {
        createdAt = Instant.now();
    }
}
