package com.oficioflow.api.order;

import static com.oficioflow.api.order.OrderStatus.*;

import com.oficioflow.api.auth.AccountPrincipal;
import com.oficioflow.api.business.Business;
import com.oficioflow.api.business.BusinessPreference;
import com.oficioflow.api.customer.CustomerModels.OrderSummary;
import com.oficioflow.api.reminder.Reminder;
import com.oficioflow.api.reminder.ReminderChannel;
import com.oficioflow.api.reminder.ReminderStatus;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.persistence.EntityManager;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Agenda", description = "Entregas do dia, calendário e consulta de lembretes.")
@Transactional(readOnly = true)
class AgendaController {
    private static final List<OrderStatus> SCHEDULED_STATUSES = List.of(confirmed, in_production, ready_for_delivery);
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm");
    private final EntityManager em;

    AgendaController(EntityManager em) {
        this.em = em;
    }

    @GetMapping("/dashboard")
    @Operation(summary = "Consultar entregas do dia")
    Dashboard dashboard(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                        @RequestParam(required = false) LocalDate date) {
        Business business = business(account);
        LocalDate today = LocalDate.now(zone(business));
        LocalDate selectedDate = date == null ? today : date;
        var deliveryType = FulfillmentType.delivery;
        List<OrderSummary> deliveries = em.createQuery("""
                select o, (select count(i) from OrderItem i where i.order = o),
                    (select sum(p.amount) from Payment p where p.order = o)
                from Order o join fetch o.customer
                where o.business = :business and o.deliveryDate = :date and o.orderStatus in :statuses
                    and o.fulfillmentType = :deliveryType
                order by o.deliveryTime, o.id
                """, Object[].class).setParameter("business", business).setParameter("date", selectedDate)
                .setParameter("statuses", SCHEDULED_STATUSES).setParameter("deliveryType", deliveryType)
                .getResultList().stream()
                .map(row -> OrderSummaries.from((Order) row[0], (Long) row[1], (BigDecimal) row[2])).toList();
        return new Dashboard(selectedDate, deliveries, deliveries.size());
    }

    @GetMapping("/calendar/events")
    @Operation(summary = "Listar entregas e retiradas confirmadas", description = "Intervalo inclusivo de até 92 dias.")
    List<CalendarEvent> events(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                               @RequestParam LocalDate from, @RequestParam LocalDate to) {
        if (to.isBefore(from) || ChronoUnit.DAYS.between(from, to) >= 92) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um intervalo de até 92 dias.");
        }
        return em.createQuery("""
                from Order o join fetch o.customer
                where o.business = :business and o.deliveryDate between :from and :to and o.orderStatus in :statuses
                order by o.deliveryDate, o.deliveryTime, o.id
                """, Order.class).setParameter("business", business(account))
                .setParameter("from", from).setParameter("to", to).setParameter("statuses", SCHEDULED_STATUSES)
                .getResultList().stream().map(order -> new CalendarEvent(order.getId().toString(), order.getOrderNumber(),
                        order.getCustomer().getId().toString(), order.getCustomerNameSnapshot() == null
                                ? order.getCustomer().getCustomerName() : order.getCustomerNameSnapshot(), order.getDeliveryDate(),
                        order.getDeliveryTime() == null ? null : TIME.format(order.getDeliveryTime()),
                        order.getOrderStatus(), order.getFulfillmentType())).toList();
    }

    @GetMapping("/reminders")
    @Operation(summary = "Listar lembretes do negócio")
    ReminderPage reminders(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                           @RequestParam(required = false) LocalDate from,
                           @RequestParam(required = false) LocalDate to,
                           @RequestParam(required = false) ReminderStatus status,
                           @RequestParam(required = false) ReminderChannel channel,
                           @RequestParam(defaultValue = "0") @Min(0) @Max(21474836) int page,
                           @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A data inicial deve vir antes da final.");
        }
        Business business = business(account);
        ZoneId zone = zone(business);
        var parameters = new java.util.HashMap<String, Object>();
        parameters.put("business", business);
        String filters = " from Reminder r where r.order.business = :business";
        if (from != null) {
            filters += " and r.scheduledAt >= :from";
            parameters.put("from", from.atStartOfDay(zone).toInstant());
        }
        if (to != null) {
            filters += " and r.scheduledAt < :end";
            parameters.put("end", to.plusDays(1).atStartOfDay(zone).toInstant());
        }
        if (status != null) {
            filters += " and r.reminderStatus = :status";
            parameters.put("status", status);
        }

        if (channel != null) {
            filters += " and r.reminderChannel = :channel";
            parameters.put("channel", channel);
        }
        var rows = em.createQuery("select r" + filters + " order by r.scheduledAt, r.id", Reminder.class);
        var count = em.createQuery("select count(r)" + filters, Long.class);
        parameters.forEach((key, value) -> {
            rows.setParameter(key, value);
            count.setParameter(key, value);
        });
        long total = count.getSingleResult();
        var items = rows.setFirstResult(page * size).setMaxResults(size).getResultList().stream()
                .map(reminder -> new ReminderView(reminder.getId().toString(), reminder.getOrder().getId().toString(),
                        reminder.getReminderChannel(), reminder.getReminderStatus(), reminder.getScheduledAt(),
                        reminder.getSentAt())).toList();
        return new ReminderPage(items, page, size, total, (total + size - 1) / size);
    }

    private Business business(AccountPrincipal account) {
        return em.createQuery("""
                select b from BusinessMember m join m.business b
                where m.user.id = :user and b.isActive = true order by m.id
                """, Business.class).setParameter("user", account.userId()).setMaxResults(1).getResultList().stream()
                .findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Negócio indisponível."));
    }

    private ZoneId zone(Business business) {
        return em.createQuery("select p.timezoneName from BusinessPreference p where p.business = :business", String.class)
                .setParameter("business", business).getResultList().stream()
                .findFirst().map(ZoneId::of).orElseGet(() -> ZoneId.of("America/Sao_Paulo"));
    }

    record Dashboard(LocalDate date, List<OrderSummary> deliveries, long totalToday) {}
    record CalendarEvent(String orderId, String orderNumber, String customerId, String customerName, LocalDate date,
                         String time, OrderStatus status, FulfillmentType fulfillmentType) {}
    record ReminderView(String id, String orderId, ReminderChannel channel, ReminderStatus status,
                        Instant scheduledAt, Instant sentAt) {}
    record ReminderPage(List<ReminderView> items, int page, int size, long totalElements, long totalPages) {}
}
