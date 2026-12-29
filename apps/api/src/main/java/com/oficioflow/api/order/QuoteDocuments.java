package com.oficioflow.api.order;

import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.math.BigInteger;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
class QuoteDocuments {
    private final EntityManager em;
    private final JdbcTemplate jdbc;

    QuoteDocuments(EntityManager em, JdbcTemplate jdbc) {
        this.em = em;
        this.jdbc = jdbc;
    }

    BigInteger latestVersion(Order order) {
        BigInteger version = em.createQuery("""
                select max(d.versionNumber) from OrderDocument d where d.order = :order and d.documentKind = :kind
                """, BigInteger.class).setParameter("order", order)
                .setParameter("kind", DocumentType.quote_image).getSingleResult();
        return version == null ? BigInteger.ZERO : version;
    }

    OrderDocument save(Order order, BigInteger version, byte[] png) {
        var document = new OrderDocument();
        document.setOrder(order);
        document.setVersionNumber(version);
        document.setFileUrl("/api/v1/orders/" + order.getId() + "/quote-images");
        em.persist(document);
        em.flush();
        jdbc.update("update preco_certo.order_documents set image_bytes = ? where id = ?",
                png, new BigDecimal(document.getId()));
        return document;
    }
}
