package com.oficioflow.api.auth;

import com.oficioflow.api.business.BusinessMember;
import com.oficioflow.api.order.OrderStatus;
import jakarta.persistence.EntityManager;
import java.math.BigInteger;
import java.util.Optional;
import org.springframework.stereotype.Repository;

@Repository
class AccountQueries {
    private final EntityManager em;

    AccountQueries(EntityManager em) {
        this.em = em;
    }

    Optional<BusinessMember> membership(BigInteger userId) {
        return em.createQuery("""
                select m from BusinessMember m join fetch m.business b
                where m.user.id = :userId and b.isActive = true order by m.id
                """, BusinessMember.class)
                .setParameter("userId", userId)
                .setMaxResults(1)
                .getResultList().stream().findFirst();
    }

    long quotesCreated(BigInteger businessId) {
        return em.createQuery("""
                select count(o) from Order o where o.business.id = :businessId and o.orderStatus <> :draft
                """, Long.class)
                .setParameter("businessId", businessId)
                .setParameter("draft", OrderStatus.draft)
                .getSingleResult();
    }
}
