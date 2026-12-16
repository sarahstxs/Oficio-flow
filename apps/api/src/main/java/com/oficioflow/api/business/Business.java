package com.oficioflow.api.business;

import com.oficioflow.api.persistence.AuditedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "businesses", schema = "preco_certo")
public class Business extends AuditedEntity {

    @Column(name = "business_name", nullable = false, length = 160)
    private String businessName;

    @Column(name = "phone", length = 30)
    private String phone;

    @Column(name = "contact_email", length = 254)
    private String contactEmail;

    @Column(name = "instagram_handle", length = 80)
    private String instagramHandle;

    @Column(name = "logo_url", length = 2048)
    private String logoUrl;

    @Column(name = "is_active", nullable = false)
    private boolean isActive = true;
}
