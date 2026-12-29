package com.oficioflow.api.auth;

import com.oficioflow.api.business.BusinessAddress;
import com.oficioflow.api.business.BusinessMember;
import com.oficioflow.api.business.BusinessPreference;
import com.oficioflow.api.order.OrderStatus;
import com.oficioflow.api.reminder.ReminderRule;
import java.util.List;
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

    Optional<BusinessAddress> address(BigInteger businessId) {
        return em.createQuery("select a from BusinessAddress a where a.business.id = :businessId",
                BusinessAddress.class).setParameter("businessId", businessId)
                .getResultList().stream().findFirst();
    }

    Optional<BusinessPreference> preferences(BigInteger businessId) {
        return em.createQuery("select p from BusinessPreference p where p.business.id = :businessId",
                BusinessPreference.class).setParameter("businessId", businessId)
                .getResultList().stream().findFirst();
    }

    List<ReminderRule> reminderRules(BigInteger businessId) {
        return em.createQuery("""
                select r from ReminderRule r where r.business.id = :businessId
                order by r.daysBefore, r.id
                """, ReminderRule.class).setParameter("businessId", businessId).getResultList();
    }

    long quotesCreated(BigInteger businessId) {
        return em.createQuery("""
                select count(o) from Order o where o.business.id = :businessId and o.orderStatus <> :draft
                """, Long.class)
                .setParameter("businessId", businessId)
                .setParameter("draft", OrderStatus.draft)
                .getSingleResult();
    }

    long confirmedOrders(BigInteger businessId) {
        return em.createQuery("""
                select count(o) from Order o where o.business.id = :businessId
                and o.orderStatus in :statuses
                """, Long.class)
                .setParameter("businessId", businessId)
                .setParameter("statuses", java.util.List.of(OrderStatus.confirmed, OrderStatus.in_production,
                        OrderStatus.ready_for_delivery, OrderStatus.completed))
                .getSingleResult();
    }
}
