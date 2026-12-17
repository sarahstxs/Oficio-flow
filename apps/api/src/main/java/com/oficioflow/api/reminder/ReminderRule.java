package com.oficioflow.api.reminder;

import com.oficioflow.api.business.Business;
import com.oficioflow.api.persistence.AuditedEntity;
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
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "reminder_rules", schema = "preco_certo",
        uniqueConstraints = {
            @UniqueConstraint(name = "uq_reminder_rule", columnNames = {"business_id", "reminder_channel", "days_before"})
        })
public class ReminderRule extends AuditedEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "business_id", nullable = false)
    private Business business;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "reminder_channel", nullable = false, columnDefinition = "preco_certo.reminder_channel")
    private ReminderChannel reminderChannel;

    @Column(name = "days_before", nullable = false, precision = 5, scale = 0)
    private BigInteger daysBefore = BigInteger.ONE;

    @Column(name = "is_enabled", nullable = false)
    private boolean isEnabled = true;
}
