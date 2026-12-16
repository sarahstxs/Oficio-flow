package com.oficioflow.api.persistence;

import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import java.time.Instant;
import lombok.Getter;

@Getter
@MappedSuperclass
public abstract class AuditedEntity extends CreatedEntity {

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PreUpdate
    private void refreshUpdatedAt() {
        updatedAt = Instant.now();
    }

    @PrePersist
    private void initializeUpdatedAt() {
        updatedAt = getCreatedAt();
    }
}
