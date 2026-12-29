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
    protected void refreshUpdatedAt() {
        updatedAt = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.MICROS);
    }

    @PrePersist
    private void initializeUpdatedAt() {
        updatedAt = getCreatedAt();
    }
}
