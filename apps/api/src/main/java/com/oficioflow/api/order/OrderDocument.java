package com.oficioflow.api.order;

import com.oficioflow.api.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigInteger;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "order_documents", schema = "preco_certo",
        uniqueConstraints = {
            @UniqueConstraint(name = "uq_order_document_version", columnNames = {"order_id", "document_kind", "version_number"})
        })
public class OrderDocument extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "document_kind", nullable = false, columnDefinition = "preco_certo.document_type")
    private DocumentType documentKind = DocumentType.quote_image;

    @Column(name = "file_url", nullable = false, length = 2048)
    private String fileUrl;

    @Column(name = "storage_key", length = 255)
    private String storageKey;

    @Column(name = "version_number", nullable = false, precision = 5, scale = 0)
    private BigInteger versionNumber = BigInteger.ONE;

    @Column(name = "generated_at", nullable = false)
    private Instant generatedAt = Instant.now();
}
