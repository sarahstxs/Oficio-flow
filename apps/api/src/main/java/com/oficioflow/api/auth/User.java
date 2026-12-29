package com.oficioflow.api.auth;

import java.math.BigInteger;
import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;

@Entity
@Table(name = "users", schema = "preco_certo")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "user_id_generator")
    @SequenceGenerator(
            name = "user_id_generator",
            sequenceName = "global_entity_id_seq",
            schema = "preco_certo",
            allocationSize = 1)
    @Column(precision = 19, scale = 0, nullable = false, updatable = false)
    private BigInteger id;

    @Column(nullable = false, length = 254)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Column(name = "full_name", nullable = false, length = 160)
    private String fullName;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @Column(name = "terms_version", length = 32)
    private String termsVersion;

    @Column(name = "privacy_version", length = 32)
    private String privacyVersion;

    @Column(name = "legal_accepted_at")
    private Instant legalAcceptedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected User() {
    }

    public User(String email, String passwordHash, String fullName) {
        this.email = email;
        this.passwordHash = passwordHash;
        this.fullName = fullName;
    }

    @PrePersist
    private void initializeTimestamps() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    private void updateTimestamp() {
        updatedAt = Instant.now();
    }

    String passwordHash() {
        return passwordHash;
    }

    void replacePasswordHash(String newHash) {
        passwordHash = newHash;
    }

    void acceptLegal() {
        termsVersion = LegalVersions.TERMS;
        privacyVersion = LegalVersions.PRIVACY;
        legalAcceptedAt = Instant.now();
    }

    boolean hasAcceptedLegal() {
        return LegalVersions.TERMS.equals(termsVersion) && LegalVersions.PRIVACY.equals(privacyVersion);
    }

    void rename(String newName) {
        fullName = newName;
    }

    void changeEmail(String newEmail) {
        email = newEmail;
    }

    public BigInteger getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getFullName() {
        return fullName;
    }

    public boolean isActive() {
        return active;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
