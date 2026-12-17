package com.oficioflow.api.customer;

import static com.oficioflow.api.customer.CustomerModels.*;

import com.oficioflow.api.business.Business;
import com.oficioflow.api.order.Order;
import com.oficioflow.api.order.OrderStatus;
import com.oficioflow.api.order.OrderItem;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import java.math.BigDecimal;
import java.math.BigInteger;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
class CustomerService {
    private static final DateTimeFormatter ORDER_TIME = DateTimeFormatter.ofPattern("HH:mm");
    private final EntityManager em;

    CustomerService(EntityManager em) {
        this.em = em;
    }

    Business business(BigInteger userId) {
        return em.createQuery("""
                select b from BusinessMember m join m.business b
                where m.user.id = :user and b.isActive = true order by m.id
                """, Business.class).setParameter("user", userId).setMaxResults(1)
                .getResultList().stream().findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Negócio indisponível."));
    }

    Page<Summary> list(BigInteger userId, String search, Boolean active, int page, int size) {
        BigInteger businessId = business(userId).getId();
        String where = """
                from Customer c where c.business.id = :business
                and (locate(:search, lower(c.customerName)) > 0
                    or locate(:search, lower(coalesce(c.email, ''))) > 0
                    or locate(:search, coalesce(c.phone, '')) > 0
                    or (:digits <> '' and locate(:digits, cast(function('regexp_replace',
                        coalesce(c.phone, ''), '[^0-9]', '', 'g') as String)) > 0))
                """ + (active == null ? "" : " and c.active = :active");
        String q = search.strip().toLowerCase(Locale.ROOT);
        String digits = q.matches("[0-9()+. -]+") ? q.replaceAll("[^0-9]", "") : "";
        var count = em.createQuery("select count(c) " + where, Long.class);
        var rows = em.createQuery("""
                select c, (select count(o) from Order o where o.customer.id = c.id
                    and o.business.id = c.business.id)
                """ + where + " order by lower(c.customerName), c.id", Object[].class);
        for (var query : List.of(count, rows)) {
            if (active != null) query.setParameter("active", active);
            query.setParameter("business", businessId)
                    .setParameter("search", q).setParameter("digits", digits);
        }
        var items = rows.setFirstResult(page * size).setMaxResults(size).getResultList().stream()
                .map(row -> summary((Customer) row[0], (Long) row[1])).toList();
        return Page.of(items, page, size, count.getSingleResult());
    }

    @Transactional
    Details create(BigInteger userId, Create input) {
        Customer customer = new Customer();
        customer.setBusiness(business(userId));
        customer.setCustomerName(input.name().strip());
        customer.setPhone(clean(input.phone()));
        customer.setEmail(clean(input.email()));
        customer.setNotes(input.notes());
        em.persist(customer);
        return details(customer, 0);
    }

    Details get(BigInteger userId, BigInteger id) {
        return details(customer(userId, id, false));
    }

    @Transactional
    Details update(BigInteger userId, BigInteger id, Map<String, Object> input) {
        Customer customer = customer(userId, id, true);
        if (input.containsKey("name")) customer.setCustomerName(field(input, "name", 160, true));
        if (input.containsKey("phone")) customer.setPhone(field(input, "phone", 30, false));
        if (input.containsKey("email")) {
            String email = field(input, "email", 254, false);
            if (email != null && !email.matches("[^\\s@]+@[^\\s@]+")) throw invalid("email");
            customer.setEmail(email);
        }
        if (input.containsKey("active")) customer.setActive(flag(input, "active"));
        return details(customer);
    }

    @Transactional
    Notes notes(BigInteger userId, BigInteger id, Notes input) {
        Customer customer = customer(userId, id, true);
        customer.setNotes(input.notes());
        return input;
    }

    List<Address> addresses(BigInteger userId, BigInteger id) {
        Customer customer = customer(userId, id, false);
        return em.createQuery("""
                from CustomerAddress a where a.customer = :customer order by a.isDefault desc, a.id
                """, CustomerAddress.class).setParameter("customer", customer)
                .getResultList().stream().map(CustomerService::address).toList();
    }

    @Transactional
    Address createAddress(BigInteger userId, BigInteger id, Map<String, Object> input) {
        CustomerAddress address = new CustomerAddress();
        address.setCustomer(customer(userId, id, true));
        applyAddress(address, input, true);
        em.persist(address);
        return address(address);
    }

    @Transactional
    Address updateAddress(BigInteger userId, BigInteger id, BigInteger addressId, Map<String, Object> input) {
        Customer customer = customer(userId, id, true);
        CustomerAddress address = em.createQuery("""
                from CustomerAddress a where a.customer = :customer and a.id = :address
                """, CustomerAddress.class).setParameter("customer", customer).setParameter("address", addressId)
                .getResultList().stream().findFirst().orElseThrow(CustomerService::missing);
        applyAddress(address, input, false);
        return address(address);
    }

    private void applyAddress(CustomerAddress a, Map<String, Object> input, boolean creating) {
        if (creating || input.containsKey("postalCode")) {
            String postalCode = field(input, "postalCode", 9, true);
            if (!postalCode.matches("[0-9]{5}-?[0-9]{3}")) throw invalid("postalCode");
            a.setPostalCode(postalCode.replace("-", ""));
        }
        if (creating || input.containsKey("street")) a.setStreet(field(input, "street", 160, true));
        if (creating || input.containsKey("streetNumber")) a.setStreetNumber(field(input, "streetNumber", 30, true));
        if (creating || input.containsKey("district")) a.setDistrict(field(input, "district", 100, true));
        if (creating || input.containsKey("city")) a.setCity(field(input, "city", 100, true));
        if (creating || input.containsKey("stateCode")) a.setStateCode(field(input, "stateCode", 50, true));
        if (input.containsKey("addressLine2")) a.setAddressLine2(field(input, "addressLine2", 120, false));
        if (input.containsKey("label")) a.setAddressLabel(field(input, "label", 60, false));
        if (input.containsKey("countryCode")) {
            String country = field(input, "countryCode", 2, true);
            if (!country.matches("[A-Za-z]{2}")) throw invalid("countryCode");
            a.setCountryCode(country.toUpperCase(Locale.ROOT));
        }
        if (input.containsKey("isDefault")) {
            boolean preferred = flag(input, "isDefault");
            if (preferred) {
                em.createQuery("from CustomerAddress a where a.customer = :customer and a.isDefault = true",
                                CustomerAddress.class).setParameter("customer", a.getCustomer())
                        .getResultList().forEach(previous -> previous.setDefault(false));
                em.flush();
            }
            a.setDefault(preferred);
        }
    }

    Page<OrderSummary> orders(BigInteger userId, BigInteger id, OrderStatus status, int page, int size) {
        Customer customer = customer(userId, id, false);
        String where = """
                from Order o where o.customer = :customer and o.business = :business
                """ + (status == null ? "" : " and o.orderStatus = :status");
        var count = em.createQuery("select count(o) " + where, Long.class);
        var rows = em.createQuery("""
                select o, (select count(i) from OrderItem i where i.order.id = o.id),
                    (select sum(p.amount) from Payment p where p.order.id = o.id)
                """ + where + " order by o.createdAt desc, o.id desc", Object[].class);
        for (var query : List.of(count, rows)) {
            query.setParameter("customer", customer).setParameter("business", customer.getBusiness());
            if (status != null) query.setParameter("status", status);
        }
        var items = rows.setFirstResult(page * size).setMaxResults(size).getResultList().stream()
                .map(row -> order(customer, (Order) row[0], (Long) row[1], (BigDecimal) row[2])).toList();
        return Page.of(items, page, size, count.getSingleResult());
    }

    OrderDetails orderDetails(BigInteger userId, BigInteger id, BigInteger orderId) {
        Customer customer = customer(userId, id, false);
        Order order = em.createQuery("""
                from Order o where o.customer = :customer and o.business = :business and o.id = :order
                """, Order.class).setParameter("customer", customer).setParameter("business", customer.getBusiness())
                .setParameter("order", orderId).getResultList().stream().findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido não encontrado."));
        var items = em.createQuery("from OrderItem i where i.order = :order order by i.position", OrderItem.class)
                .setParameter("order", order).getResultList().stream()
                .map(i -> new HistoryItem(i.getId().toString(), i.getItemNameSnapshot(), i.getVariantNameSnapshot(),
                        i.getDescriptionSnapshot(), i.getQuantity().toPlainString(), i.getUnitAbbreviationSnapshot(),
                        money(i.getUnitPrice()), money(i.getLineSubtotal()))).toList();
        BigDecimal received = em.createQuery("select sum(p.amount) from Payment p where p.order = :order", BigDecimal.class)
                .setParameter("order", order).getSingleResult();
        var destination = new Destination(order.getDeliveryStreet(), order.getDeliveryStreetNumber(),
                order.getDeliveryAddressLine2(), order.getDeliveryDistrict(), order.getDeliveryCity(),
                order.getDeliveryStateCode(), order.getDeliveryPostalCode());
        return new OrderDetails(order(customer, order, items.size(), received), items, destination,
                money(order.getSubtotalAmount()), money(order.getDiscountAmount()), money(order.getDeliveryFee()),
                order.getPreferredPaymentMethod(), order.getCustomerNotes());
    }

    private Customer customer(BigInteger userId, BigInteger id, boolean lock) {
        var query = em.createQuery("from Customer c where c.id = :id and c.business = :business", Customer.class)
                .setParameter("id", id).setParameter("business", business(userId));
        if (lock) query.setLockMode(LockModeType.PESSIMISTIC_WRITE);
        return query.getResultList().stream().findFirst().orElseThrow(CustomerService::missing);
    }

    private Details details(Customer customer) {
        long orders = em.createQuery("""
                select count(o) from Order o where o.customer = :customer and o.business = :business
                """, Long.class).setParameter("customer", customer)
                .setParameter("business", customer.getBusiness()).getSingleResult();
        return details(customer, orders);
    }

    private static Details details(Customer c, long orders) {
        return new Details(c.getId().toString(), c.getCustomerName(), c.getPhone(), c.getEmail(),
                c.isActive(), orders, c.getNotes());
    }

    private static Summary summary(Customer c, long orders) {
        return new Summary(c.getId().toString(), c.getCustomerName(), c.getPhone(), c.getEmail(), c.isActive(), orders);
    }

    private static Address address(CustomerAddress a) {
        return new Address(a.getId().toString(), a.getPostalCode(), a.getStreet(), a.getStreetNumber(),
                a.getAddressLine2(), a.getDistrict(), a.getCity(), a.getStateCode(), a.getCountryCode(),
                a.getAddressLabel(), a.isDefault());
    }

    private static OrderSummary order(Customer customer, Order o, long items, BigDecimal received) {
        BigDecimal paid = received == null ? BigDecimal.ZERO : received;
        BigDecimal pending = o.getTotalAmount().subtract(paid).max(BigDecimal.ZERO);
        boolean hasPayment = paid.signum() > 0;
        String state = pending.signum() == 0 ? "paid" : hasPayment ? "partial" : "awaiting";
        var payments = new PaymentSummary(money(o.getDepositAmount()), money(paid), money(pending), state, hasPayment);
        return new OrderSummary(o.getId().toString(), o.getOrderNumber(),
                new OrderCustomer(customer.getId().toString(), customer.getCustomerName()), o.getOrderStatus(),
                payments, o.getFulfillmentType(), o.getDeliveryDate(),
                o.getDeliveryTime() == null ? null : ORDER_TIME.format(o.getDeliveryTime()),
                money(o.getTotalAmount()), items, o.getCreatedAt());
    }

    private static String money(BigDecimal value) {
        return value.setScale(2).toPlainString();
    }

    private static String clean(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }

    private static String field(Map<String, Object> input, String name, int max, boolean required) {
        Object value = input.get(name);
        if (value == null && !required) return null;
        if (!(value instanceof String text) || text.length() > max || required && text.isBlank()) throw invalid(name);
        return clean(text);
    }

    private static boolean flag(Map<String, Object> input, String name) {
        if (!(input.get(name) instanceof Boolean value)) throw invalid(name);
        return value;
    }

    private static ResponseStatusException invalid(String field) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Campo inválido: " + field + ".");
    }

    private static ResponseStatusException missing() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Cliente ou endereço não encontrado.");
    }
}
