package com.oficioflow.api.order;

import static com.oficioflow.api.order.OrderModels.*;
import static com.oficioflow.api.order.OrderStatus.*;

import com.oficioflow.api.business.Business;
import com.oficioflow.api.customer.CustomerModels.OrderSummary;
import com.oficioflow.api.customer.CustomerModels.Page;
import com.oficioflow.api.reminder.Reminder;
import com.oficioflow.api.reminder.ReminderRule;
import com.oficioflow.api.reminder.ReminderStatus;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import java.math.BigDecimal;
import java.math.BigInteger;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
class OrdersService {
    private static final Set<OrderStatus> CLOSED = Set.of(completed, declined, cancelled);
    private static final Set<OrderStatus> PAYABLE = Set.of(awaiting_deposit, confirmed, in_production, ready_for_delivery, completed);
    private final EntityManager em;
    private final JdbcTemplate jdbc;

    OrdersService(EntityManager em, JdbcTemplate jdbc) {
        this.em = em;
        this.jdbc = jdbc;
    }

    String nextOrderNumber(BigInteger businessId) {
        Long number = jdbc.queryForObject("""
                insert into preco_certo.business_order_counters as counter (business_id, last_number)
                values (?, 1)
                on conflict (business_id) do update set last_number = counter.last_number + 1
                returning last_number
                """, Long.class, new BigDecimal(businessId));
        return String.format(Locale.ROOT, "#%04d", number);
    }

    Page<OrderSummary> list(BigInteger userId, String search, OrderStatus status, BigInteger customerId,
                            String paymentState, Boolean active, int page, int size) {
        String paid = "coalesce((select sum(p.amount) from Payment p where p.order = o), 0)";
        String filters = " from Order o left join o.customer customer where o.business = :business";
        var params = new java.util.HashMap<String, Object>();
        params.put("business", business(userId));

        if (!search.isBlank()) {
            String term = search.strip().toLowerCase(Locale.ROOT);
            String number = term.replaceFirst("^#", "");
            filters += " and (locate(:search, lower(o.orderNumber)) > 0 or locate(:search, lower(customer.customerName)) > 0";
            params.put("search", term);
            if (number.matches("[0-9]{1,19}")) {
                filters += " or o.orderNumber = :orderNumber";
                params.put("orderNumber", String.format(Locale.ROOT, "#%04d", new BigInteger(number)));
            }
            filters += ")";
        }
        if (status != null) {
            filters += " and o.orderStatus = :status";
            params.put("status", status);
        }
        if (customerId != null) {
            filters += " and o.customer.id = :customer";
            params.put("customer", customerId);
        }
        if (active != null) {
            filters += active ? " and o.orderStatus not in :closed" : " and o.orderStatus in :closed";
            params.put("closed", CLOSED);
        }
        if (paymentState != null) {
            filters += switch (paymentState) {
                case "paid" -> " and " + paid + " >= o.totalAmount";
                case "partial" -> " and " + paid + " > 0 and " + paid + " < o.totalAmount";
                case "awaiting" -> " and " + paid + " = 0 and o.totalAmount > 0";
                default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Situação de pagamento inválida.");
            };
        }
        var count = em.createQuery("select count(o)" + filters, Long.class);
        var rows = em.createQuery("select o, (select count(i) from OrderItem i where i.order = o), " + paid
                + filters + " order by o.createdAt desc, o.id desc", Object[].class);
        params.forEach((key, value) -> {
            count.setParameter(key, value);
            rows.setParameter(key, value);
        });
        var items = rows.setFirstResult(page * size).setMaxResults(size).getResultList().stream()
                .map(row -> OrderSummaries.from((Order) row[0], (Long) row[1], (BigDecimal) row[2])).toList();
        long total = count.getSingleResult();
        return new Page<>(items, page, size, total, (int) ((total + size - 1) / size));
    }

    Details get(BigInteger userId, BigInteger orderId) {
        return details(order(userId, orderId, false));
    }

    List<Item> items(BigInteger userId, BigInteger orderId) {
        return itemViews(order(userId, orderId, false));
    }

    Item item(BigInteger userId, BigInteger orderId, BigInteger itemId) {
        Order order = order(userId, orderId, false);
        return em.createQuery("from OrderItem i where i.order = :order and i.id = :item", OrderItem.class)
                .setParameter("order", order).setParameter("item", itemId).getResultList().stream()
                .findFirst().map(this::itemView).orElseThrow(OrdersService::missing);
    }

    @Transactional
    Details status(BigInteger userId, BigInteger orderId, StatusInput input) {
        Order order = order(userId, orderId, true);
        OrderStatus current = order.getOrderStatus();
        if (current != input.expectedStatus()) throw conflict("O status do pedido mudou. Atualize a tela.");
        OrderStatus next = nextStatus(current, input.status(), order.getTotalAmount());
        transition(order, next);
        em.flush();
        return details(order);
    }

    static OrderStatus nextStatus(OrderStatus current, OrderStatus requested, BigDecimal total) {
        if (current == requested) return current;
        if (current == awaiting_response && requested == awaiting_deposit) {
            return total.signum() == 0 ? confirmed : awaiting_deposit;
        }
        if (current == awaiting_response && requested == declined
                || current == confirmed && requested == in_production
                || current == in_production && requested == ready_for_delivery
                || current == ready_for_delivery && requested == completed
                || current != draft && !CLOSED.contains(current) && requested == cancelled) {
            return requested;
        }
        throw conflict("Transição de status indisponível para este pedido.");
    }

    Payments payments(BigInteger userId, BigInteger orderId) {
        Order order = order(userId, orderId, false);
        var payments = em.createQuery("from Payment p where p.order = :order order by p.receivedAt, p.id", Payment.class)
                .setParameter("order", order).getResultList().stream().map(OrdersService::paymentView).toList();
        BigDecimal received = payments.stream().map(payment -> new BigDecimal(payment.amount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new Payments(payments, OrderSummaries.paymentSummary(order, received));
    }

    @Transactional
    Receipt receive(BigInteger userId, BigInteger orderId, String key, PaymentInput input) {
        Order order = order(userId, orderId, true);
        BigDecimal amount = new BigDecimal(input.amount()).setScale(2);
        BigDecimal businessId = new BigDecimal(order.getBusiness().getId());
        jdbc.query("select pg_advisory_xact_lock(hashtextextended(?, 0))",
                result -> { }, "payment:" + businessId + ":" + key);
        var existing = jdbc.query("""
                select payment_id, input_received_at, received_amount, order_status
                from preco_certo.payment_requests where business_id = ? and request_key = ?
                """, (row, index) -> new PreviousPayment(row.getBigDecimal(1).toBigIntegerExact(), row.getString(2),
                        row.getBigDecimal(3), OrderStatus.valueOf(row.getString(4))), businessId, key);
        if (!existing.isEmpty()) {
            PreviousPayment previous = existing.get(0);
            Payment payment = em.find(Payment.class, previous.paymentId());
            String requestedInstant = input.receivedAt() == null ? null : input.receivedAt().toString();
            if (!payment.getOrder().getId().equals(orderId) || payment.getAmount().compareTo(amount) != 0
                    || payment.getPaymentMethod() != input.method()
                    || !Objects.equals(payment.getReferenceNote(), input.referenceNote())
                    || !Objects.equals(previous.inputReceivedAt(), requestedInstant)) {
                throw conflict("Esta chave de idempotência já foi usada para outro recebimento.");
            }
            return new Receipt(paymentView(payment), OrderSummaries.paymentSummary(order, previous.receivedAmount()),
                    previous.status());
        }
        if (!PAYABLE.contains(order.getOrderStatus())) throw conflict("O pedido ainda não pode receber pagamentos.");
        BigDecimal received = received(order);
        BigDecimal pending = order.getTotalAmount().subtract(received);
        if (amount.signum() <= 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um valor positivo.");
        if (amount.compareTo(pending) > 0) throw conflict("O valor informado excede o saldo pendente.");
        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setAmount(amount);
        payment.setPaymentMethod(input.method());
        payment.setReceivedAt(input.receivedAt() == null ? Instant.now() : input.receivedAt());
        payment.setReferenceNote(input.referenceNote());
        em.persist(payment);
        if (order.getOrderStatus() == awaiting_deposit) transition(order, confirmed);
        em.flush();
        BigDecimal newReceived = received.add(amount);
        jdbc.update("""
                insert into preco_certo.payment_requests
                    (business_id, request_key, payment_id, input_received_at, received_amount, order_status)
                values (?, ?, ?, ?, ?, ?)
                """, businessId, key, new BigDecimal(payment.getId()), input.receivedAt() == null ? null : input.receivedAt().toString(),
                newReceived, order.getOrderStatus().name());
        return new Receipt(paymentView(payment), OrderSummaries.paymentSummary(order, newReceived), order.getOrderStatus());
    }

    private void transition(Order order, OrderStatus next) {
        if (order.getOrderStatus() == next) return;
        order.setOrderStatus(next);
        if (CLOSED.contains(next)) {
            em.createQuery("""
                    update Reminder r set r.reminderStatus = :cancelled
                    where r.order = :order and r.reminderStatus = :scheduled
                    """).setParameter("order", order).setParameter("cancelled", ReminderStatus.cancelled)
                    .setParameter("scheduled", ReminderStatus.scheduled).executeUpdate();
        } else if (next == confirmed && order.getDeliveryDate() != null && order.getDeliveryTime() != null) {
            schedule(order);
        }
    }

    private void schedule(Order order) {
        String zone = em.createQuery("select p.timezoneName from BusinessPreference p where p.business = :business", String.class)
                .setParameter("business", order.getBusiness()).getResultList().stream()
                .findFirst().orElse("America/Sao_Paulo");
        var rules = em.createQuery("""
                from ReminderRule rule where rule.business = :business and rule.isEnabled = true
                and not exists (select 1 from Reminder r where r.order = :order and r.reminderRule = rule)
                """, ReminderRule.class).setParameter("business", order.getBusiness()).setParameter("order", order)
                .getResultList();
        Instant now = Instant.now();
        for (ReminderRule rule : rules) {
            Instant scheduled = order.getDeliveryDate().minusDays(rule.getDaysBefore().longValueExact())
                    .atTime(order.getDeliveryTime()).atZone(ZoneId.of(zone)).toInstant();
            Reminder reminder = new Reminder();
            reminder.setOrder(order);
            reminder.setReminderRule(rule);
            reminder.setReminderChannel(rule.getReminderChannel());
            reminder.setScheduledAt(scheduled.isBefore(now) ? now : scheduled);
            em.persist(reminder);
        }
    }

    Order order(BigInteger userId, BigInteger id, boolean lock) {
        var query = em.createQuery("from Order o where o.id = :id and o.business = :business", Order.class)
                .setParameter("id", id).setParameter("business", business(userId));
        if (lock) query.setLockMode(LockModeType.PESSIMISTIC_WRITE);
        return query.getResultList().stream().findFirst().orElseThrow(OrdersService::missing);
    }

    Business business(BigInteger userId) {
        return em.createQuery("""
                select b from BusinessMember m join m.business b
                where m.user.id = :user and b.isActive = true order by m.id
                """, Business.class).setParameter("user", userId).setMaxResults(1).getResultList().stream()
                .findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Negócio indisponível."));
    }

    private BigDecimal received(Order order) {
        BigDecimal result = em.createQuery("select sum(p.amount) from Payment p where p.order = :order", BigDecimal.class)
                .setParameter("order", order).getSingleResult();
        return result == null ? BigDecimal.ZERO : result;
    }

    Details details(Order order) {
        List<Item> items = itemViews(order);
        var summary = OrderSummaries.from(order, items.size(), received(order));
        BigDecimal extras = items.stream().flatMap(item -> item.addOns().stream())
                .map(extra -> new BigDecimal(extra.lineSubtotal())).reduce(BigDecimal.ZERO, BigDecimal::add);
        var totals = new Totals(money(order.getSubtotalAmount()), money(extras), money(order.getDiscountAmount()),
                money(order.getDeliveryFee()), money(order.getTotalAmount()), money(order.getDepositPercent()),
                money(order.getDepositAmount()));
        Address address = order.getDeliveryStreet() == null ? null : new Address(order.getDeliveryStreet(),
                order.getDeliveryStreetNumber(), order.getDeliveryAddressLine2(), order.getDeliveryDistrict(),
                order.getDeliveryCity(), order.getDeliveryStateCode(), order.getDeliveryPostalCode(),
                order.getDeliveryCountryCode());
        Freight freight = new Freight(amount(order.getDeliveryDistanceKm()), money(order.getDeliveryPricePerKm()),
                money(order.getDeliveryFee()));
        return new Details(summary.id(), summary.orderNumber(), summary.customer(), summary.status(), summary.paymentSummary(),
                summary.fulfillmentType(), summary.deliveryDate(), summary.deliveryTime(), summary.totalAmount(),
                summary.itemCount(), summary.createdAt(), items, address, freight, totals, order.getPreferredPaymentMethod(),
                order.getCustomerNotes(), order.getInternalNotes(), order.getQuoteValidUntil(), order.getUpdatedAt());
    }

    private List<Item> itemViews(Order order) {
        return em.createQuery("from OrderItem i where i.order = :order order by i.position", OrderItem.class)
                .setParameter("order", order).getResultList().stream().map(this::itemView).toList();
    }

    private Item itemView(OrderItem item) {
        var extras = em.createQuery("from OrderItemAddOn a where a.orderItem = :item order by a.id", OrderItemAddOn.class)
                .setParameter("item", item).getResultList().stream().map(extra -> new Extra(extra.getId().toString(),
                        extra.getAddOn() == null ? null : extra.getAddOn().getId().toString(), extra.getAddOnNameSnapshot(),
                        amount(extra.getQuantity()), money(extra.getUnitPrice()), money(extra.getLineSubtotal()))).toList();
        return new Item(item.getId().toString(), item.getProduct() == null ? null : item.getProduct().getId().toString(),
                item.getProductVariantId() == null ? null : item.getProductVariantId().toString(), item.getItemNameSnapshot(),
                item.getVariantNameSnapshot(), new UnitSnapshot(item.getUnitNameSnapshot(), item.getUnitAbbreviationSnapshot()),
                amount(item.getQuantity()), money(item.getUnitPrice()), item.getDescriptionSnapshot(),
                item.getPosition().intValueExact(), money(item.getLineSubtotal()), extras);
    }

    private static PaymentView paymentView(Payment payment) {
        return new PaymentView(payment.getId().toString(), money(payment.getAmount()), payment.getPaymentMethod(),
                payment.getReceivedAt(), payment.getReferenceNote());
    }

    private static String amount(BigDecimal value) {
        return value == null ? null : value.toPlainString();
    }

    private static String money(BigDecimal value) {
        return value == null ? null : value.setScale(2).toPlainString();
    }

    private static ResponseStatusException missing() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido ou item não encontrado.");
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    private record PreviousPayment(BigInteger paymentId, String inputReceivedAt, BigDecimal receivedAmount, OrderStatus status) {}
}
