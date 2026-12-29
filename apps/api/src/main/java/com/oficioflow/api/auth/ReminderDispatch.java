package com.oficioflow.api.auth;

import com.oficioflow.api.reminder.Reminder;
import com.oficioflow.api.reminder.ReminderChannel;
import com.oficioflow.api.reminder.ReminderStatus;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.math.BigInteger;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.List;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

@Configuration(proxyBeanMethods = false)
@EnableScheduling
class ReminderScheduling {}

@Component
class ReminderDispatch {
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm");
    private final EntityManager em;
    private final JdbcTemplate jdbc;
    private final MailDelivery mail;
    private final DeliveryPush push;
    private final TransactionTemplate transactions;

    ReminderDispatch(EntityManager em, JdbcTemplate jdbc, MailDelivery mail, DeliveryPush push, TransactionTemplate transactions) {
        this.em = em;
        this.jdbc = jdbc;
        this.mail = mail;
        this.push = push;
        this.transactions = transactions;
    }

    @Scheduled(fixedDelayString = "${oficio.reminders.poll-ms:60000}")
    void dispatch() {
        for (int count = 0; count < 20; count++) {
            if (!Boolean.TRUE.equals(transactions.execute(status -> sendNext()))) return;
        }
    }

    private boolean sendNext() {
        List<BigInteger> rows = jdbc.query("""
                select r.id from preco_certo.reminders r
                join preco_certo.orders o on o.id = r.order_id
                where r.reminder_status = 'scheduled' and r.scheduled_at <= now()
                  and o.order_status in ('confirmed', 'in_production', 'ready_for_delivery')
                order by r.scheduled_at, r.id
                limit 1 for update of r skip locked
                """, (row, index) -> row.getObject(1, BigDecimal.class).toBigIntegerExact());
        if (rows.isEmpty()) return false;
        Reminder reminder = em.find(Reminder.class, rows.get(0));
        if (reminder.getReminderRule() == null || !reminder.getReminderRule().isEnabled()) {
            reminder.setReminderStatus(ReminderStatus.cancelled);
            return true;
        }
        if (reminder.getReminderChannel() == ReminderChannel.email) {
            var order = reminder.getOrder();
            String to = order.getBusiness().getContactEmail();
            if (to == null || to.isBlank()) {
                to = em.createQuery("""
                        select m.user.email from BusinessMember m
                        where m.business = :business and m.memberRole = :owner and m.user.active = true order by m.id
                        """, String.class).setParameter("business", order.getBusiness())
                        .setParameter("owner", com.oficioflow.api.business.BusinessMemberRole.owner)
                        .setMaxResults(1).getResultList().stream().findFirst().orElse(null);
            }
            if (to == null) {
                reminder.setReminderStatus(ReminderStatus.failed);
                reminder.setFailureReason("Negócio sem e-mail para lembretes.");
                return true;
            }
            String time = order.getDeliveryTime() == null ? "" : " às " + TIME.format(order.getDeliveryTime());
            String body = "Pedido de " + order.getCustomer().getCustomerName() + " em "
                    + DATE.format(order.getDeliveryDate()) + time + ". Confira os detalhes na agenda do Ofício.";
            try {
                mail.deliver(new MailDelivery.Message(to, "Lembrete de pedido · Ofício", body));
            } catch (org.springframework.mail.MailException | org.springframework.web.server.ResponseStatusException error) {
                reminder.setReminderStatus(ReminderStatus.failed);
                reminder.setFailureReason("Falha ao enviar e-mail.");
                return true;
            }
        }
        if (reminder.getReminderChannel() == ReminderChannel.in_app
                && !push.send(reminder.getOrder().getBusiness().getId())) {
            reminder.setReminderStatus(ReminderStatus.failed);
            reminder.setFailureReason("Falha ao enviar notificação push.");
            return true;
        }
        reminder.setReminderStatus(ReminderStatus.sent);
        reminder.setSentAt(Instant.now());
        return true;
    }
}
