package com.oficioflow.api.order;

import static com.oficioflow.api.order.DeliveryService.*;
import static com.oficioflow.api.order.OrderModels.*;

import com.oficioflow.api.business.Business;
import com.oficioflow.api.catalog.AddOn;
import com.oficioflow.api.catalog.Product;
import com.oficioflow.api.catalog.ProductVariant;
import com.oficioflow.api.catalog.Unit;
import com.oficioflow.api.customer.Customer;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

@Service
class QuotesService {
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);
    private static final BigDecimal MAX_AMOUNT = new BigDecimal("9999999999.99");
    private final EntityManager em;
    private final OrdersService orders;
    private final DeliveryService delivery;
    private final JdbcTemplate jdbc;
    private final ObjectMapper json;

    QuotesService(EntityManager em, OrdersService orders, DeliveryService delivery, JdbcTemplate jdbc, ObjectMapper json) {
        this.em = em;
        this.orders = orders;
        this.delivery = delivery;
        this.jdbc = jdbc;
        this.json = json;
    }

    @Transactional(readOnly = true)
    Preview preview(BigInteger userId, QuoteInput input) {
        return calculate(orders.business(userId), input, new Order()).preview();
    }

    @Transactional
    Details create(BigInteger userId, String key, QuoteInput input) {
        Business business = orders.business(userId);
        BigDecimal businessId = new BigDecimal(business.getId());
        String hash = fingerprint(json.writeValueAsString(input));
        jdbc.query("select pg_advisory_xact_lock(hashtextextended(?, 0))",
                result -> { }, "quote:" + business.getId() + ":" + key);
        var previous = jdbc.query("""
                select input_hash, response_body from preco_certo.quote_requests
                where business_id = ? and request_key = ?
                """, (row, index) -> new RequestResult(row.getString(1), row.getString(2)), businessId, key);
        if (!previous.isEmpty()) {
            if (!previous.get(0).hash().equals(hash)) throw conflict("Esta chave já foi usada para outro orçamento.");
            return json.readValue(previous.get(0).body(), Details.class);
        }
        Calculation calculation = calculate(business, input, new Order());
        verifyPrice(input, calculation.preview());
        calculation.order().setOrderNumber(orders.nextOrderNumber(business.getId()));
        em.persist(calculation.order());
        Details result = saveItems(calculation);
        jdbc.update("""
                insert into preco_certo.quote_requests (business_id, request_key, input_hash, response_body)
                values (?, ?, ?, ?)
                """, businessId, key, hash, json.writeValueAsString(result));
        return result;
    }

    Details publishDraft(Order order, QuoteInput input) {
        Calculation calculation = calculate(order.getBusiness(), input, order);
        verifyPrice(input, calculation.preview());
        order.setDraftPayload(null);
        return saveItems(calculation);
    }

    private Details saveItems(Calculation calculation) {
        for (PricedLine line : calculation.lines()) {
            em.persist(line.item());
            line.addOns().forEach(em::persist);
        }
        em.flush();
        return orders.details(calculation.order());
    }

    private static void verifyPrice(QuoteInput input, Preview preview) {
        if (input.pricingToken() != null && !input.pricingToken().equals(preview.pricingToken())) {
            var exception = conflict("Os preços mudaram. Confira a nova prévia.");
            exception.getBody().setProperty("code", "QUOTE_PRICE_CHANGED");
            exception.getBody().setProperty("preview", preview);
            throw exception;
        }
    }

    private Calculation calculate(Business business, QuoteInput input, Order order) {
        order.setBusiness(business);
        order.setCustomer(find(Customer.class, id(input.customerId(), "customerId"), business));
        order.setOrderStatus(OrderStatus.awaiting_response);
        var customer = order.getCustomer();
        order.setCustomerNameSnapshot(customer.getCustomerName());
        order.setIdentitySnapshot(json.writeValueAsString(new IdentitySnapshot(customer.getCustomerName(),
                customer.getPhone(), customer.getEmail(), business.getBusinessName(), business.getPhone(),
                business.getContactEmail(), business.getInstagramHandle(), business.getLogoUrl())));
        order.setFulfillmentType(input.fulfillmentType());
        order.setDeliveryDate(input.deliveryDate());
        order.setDeliveryTime(input.deliveryTime());
        order.setPreferredPaymentMethod(input.preferredPaymentMethod());
        order.setQuoteValidUntil(input.quoteValidUntil());
        order.setCustomerNotes(input.customerNotes());
        order.setInternalNotes(input.internalNotes());

        List<PricedLine> lines = new ArrayList<>();
        for (var line : input.items()) {
            lines.add(priceLine(order, line, lines.size() + 1));
        }
        BigDecimal subtotal = lines.stream().map(line -> line.item().getLineSubtotal()).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal extras = lines.stream().flatMap(line -> line.addOns().stream()).map(OrderItemAddOn::getLineSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        order.setSubtotalAmount(subtotal);
        if (input.discount() != null) {
            order.setDiscountKind(input.discount().kind());
            order.setDiscountValue(decimal(input.discount().value(), "discount", 10, 2));
            order.setDiscountAmount(discount(input.discount(), subtotal.add(extras)));
        }
        if (input.fulfillmentType() == FulfillmentType.delivery) {
            Address address = delivery.destination(business, order.getCustomer().getId(), input.deliveryAddress(), input.customerAddressId());
            copyAddress(order, address);
            Estimate estimate = delivery.estimate(business, address, input.deliveryDistanceOneWayKm(), input.deliveryDistanceRoundTripKm(),
                    input.deliveryPricePerKmOverride(), input.deliveryFeeOverride());
            order.setDeliveryDistanceKm(number(estimate.roundTripKm()));
            order.setDeliveryPricePerKm(number(estimate.pricePerKm()));
            order.setDeliveryFee(number(estimate.finalFee()));
            order.setDistanceSource(estimate.distanceSource());
        } else {
            copyAddress(order, delivery.origin(business));
        }

        BigDecimal calculated = subtotal.add(extras).subtract(order.getDiscountAmount()).add(order.getDeliveryFee());
        BigDecimal override = decimal(input.totalAmountOverride(), "totalAmountOverride", 10, 2);
        BigDecimal total = override == null ? calculated : override;
        if (subtotal.compareTo(MAX_AMOUNT) > 0 || extras.compareTo(MAX_AMOUNT) > 0
                || calculated.compareTo(MAX_AMOUNT) > 0) throw invalid("totalAmount");
        order.setCalculatedTotal(calculated);
        order.setTotalAmount(total);
        order.setTotalAdjustment(total.subtract(calculated));
        BigDecimal percent = decimal(input.depositPercent(), "depositPercent", 3, 2);
        if (percent == null) percent = delivery.preferences(business).getDefaultDepositPercent();
        if (percent.compareTo(HUNDRED) > 0) throw invalid("depositPercent");
        order.setDepositPercent(percent);
        order.setDepositAmount(money(total.multiply(percent).movePointLeft(2)));
        var totals = new Totals(display(subtotal), display(extras), display(order.getDiscountAmount()),
                display(order.getDeliveryFee()), display(total), display(percent), display(order.getDepositAmount()));
        var priced = lines.stream().map(QuotesService::view).toList();
        String token = fingerprint(json.writeValueAsString(List.of(priced, totals)));
        return new Calculation(order, lines, new Preview(priced, totals, token));
    }

    private PricedLine priceLine(Order order, QuoteInput.Line input, int position) {
        var item = new OrderItem();
        item.setOrder(order);
        item.setPosition(BigInteger.valueOf(position));
        return priceLine(item, input);
    }

    PricedLine priceLine(OrderItem item, QuoteInput.Line input) {
        Business business = item.getOrder().getBusiness();
        item.setProduct(null);
        item.setProductVariantId(null);
        item.setVariantNameSnapshot(null);
        item.setDescriptionSnapshot(input.description());
        item.setQuantity(decimal(input.quantity(), "quantity", 9, 3));
        Unit unit;
        List<OrderItemAddOn> extras;
        if (input.productId() == null) {
            if (input.variantId() != null || input.addOns() != null && !input.addOns().isEmpty()) throw invalid("productId");
            unit = find(Unit.class, id(input.unitId(), "unitId"), business);
            if (!unit.isActive()) throw invalid("unitId");
            validateQuantity(item.getQuantity(), unit.isAllowsFraction() ? 3 : 0, null);
            item.setItemNameSnapshot(required(input.name(), 160, "name"));
            item.setUnitPrice(decimal(input.unitPrice(), "unitPrice", 10, 2));
            if (item.getUnitPrice() == null) throw invalid("unitPrice");
            extras = List.of();
        } else {
            Product product = find(Product.class, id(input.productId(), "productId"), business);
            unit = product.getUnit();
            if (!product.isActive()) throw invalid("productId");
            validateQuantity(item.getQuantity(), unit.isAllowsFraction() ? product.getQuantityPrecision() : 0,
                    product.getMaximumQuantity());
            item.setProduct(product);
            item.setItemNameSnapshot(product.getProductName());
            item.setUnitPrice(product.getDefaultUnitPrice());
            if (input.variantId() != null) {
                ProductVariant variant = em.createQuery("""
                        from ProductVariant v where v.product = :product and v.id = :id and v.isActive = true
                        """, ProductVariant.class).setParameter("product", product).setParameter("id", id(input.variantId(), "variantId"))
                        .getResultList().stream().findFirst().orElseThrow(QuotesService::missing);
                item.setProductVariantId(variant.getId());
                item.setVariantNameSnapshot(variant.getVariantName());
                if (variant.getPriceOverride() != null) item.setUnitPrice(variant.getPriceOverride());
            }
            var seen = new HashSet<String>();
            extras = input.addOns() == null ? List.of() : input.addOns().stream().map(extra -> {
                if (!seen.add(extra.addOnId())) throw invalid("addOns");
                return priceExtra(item, product, extra);
            }).toList();
        }
        item.setUnitNameSnapshot(unit.getUnitName());
        item.setUnitAbbreviationSnapshot(unit.getAbbreviation());
        item.setLineSubtotal(money(item.getQuantity().multiply(item.getUnitPrice())));
        return new PricedLine(item, extras);
    }

    private OrderItemAddOn priceExtra(OrderItem item, Product product, QuoteInput.Extra input) {
        AddOn extra = em.createQuery("""
                select a from ProductAddOn link join link.addOn a where link.product = :product
                    and a.business = :business and a.id = :id and a.isActive = true
                """, AddOn.class).setParameter("product", product).setParameter("business", product.getBusiness())
                .setParameter("id", id(input.addOnId(), "addOnId")).getResultList().stream()
                .findFirst().orElseThrow(QuotesService::missing);
        BigDecimal quantity = decimal(input.quantity(), "addOnQuantity", 9, 3);
        validateQuantity(quantity, extra.getUnit() != null && extra.getUnit().isAllowsFraction() ? 3 : 0, null);
        var result = new OrderItemAddOn();
        result.setOrderItem(item);
        result.setAddOn(extra);
        result.setAddOnNameSnapshot(extra.getAddOnName());
        if (extra.getUnit() != null) result.setUnitNameSnapshot(extra.getUnit().getUnitName());
        result.setQuantity(quantity);
        result.setUnitPrice(extra.getDefaultPrice());
        result.setLineSubtotal(money(quantity.multiply(extra.getDefaultPrice())));
        return result;
    }

    private static Item view(PricedLine line) {
        OrderItem item = line.item();
        var extras = line.addOns().stream().map(extra -> new Extra(null, extra.getAddOn().getId().toString(),
                extra.getAddOnNameSnapshot(), text(extra.getQuantity()), display(extra.getUnitPrice()),
                display(extra.getLineSubtotal()))).toList();
        return new Item(null, item.getProduct() == null ? null : item.getProduct().getId().toString(),
                item.getProductVariantId() == null ? null : item.getProductVariantId().toString(), item.getItemNameSnapshot(),
                item.getVariantNameSnapshot(), new UnitSnapshot(item.getUnitNameSnapshot(), item.getUnitAbbreviationSnapshot()),
                text(item.getQuantity()), display(item.getUnitPrice()), item.getDescriptionSnapshot(),
                item.getPosition().intValueExact(), display(item.getLineSubtotal()), extras);
    }

    static void validateQuantity(BigDecimal quantity, int precision, BigDecimal maximum) {
        if (quantity == null || quantity.signum() <= 0 || quantity.stripTrailingZeros().scale() > precision
                || maximum != null && quantity.compareTo(maximum) > 0) throw invalid("quantity");
    }

    static BigDecimal discount(QuoteInput.Discount input, BigDecimal base) {
        BigDecimal value = decimal(input.value(), "discount", 10, 2);
        if (input.kind() == DiscountType.percentage) {
            if (value.compareTo(HUNDRED) > 0) throw invalid("discount");
            value = base.multiply(value).movePointLeft(2);
        }
        return money(value).min(base);
    }

    private static void copyAddress(Order order, Address address) {
        if (address == null) return;
        order.setDeliveryStreet(address.street());
        order.setDeliveryStreetNumber(address.streetNumber());
        order.setDeliveryAddressLine2(address.addressLine2());
        order.setDeliveryDistrict(address.district());
        order.setDeliveryCity(address.city());
        order.setDeliveryStateCode(address.stateCode());
        order.setDeliveryPostalCode(address.postalCode());
        order.setDeliveryCountryCode(address.countryCode());
    }

    private <T> T find(Class<T> type, BigInteger id, Business business) {
        return em.createQuery("from " + type.getSimpleName() + " e where e.id = :id and e.business = :business", type)
                .setParameter("id", id).setParameter("business", business).getResultList().stream()
                .findFirst().orElseThrow(QuotesService::missing);
    }

    private static ResponseStatusException missing() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Cliente, produto ou opção não encontrado.");
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    private static BigDecimal number(String value) {
        return value == null ? null : new BigDecimal(value);
    }

    private static String display(BigDecimal value) {
        return money(value).toPlainString();
    }

    static String fingerprint(String contents) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(contents.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException error) {
            throw new IllegalStateException(error);
        }
    }

    record Preview(List<Item> items, Totals totals, String pricingToken) {}
    private record IdentitySnapshot(String customerName, String customerPhone, String customerEmail,
                                    String businessName, String businessPhone, String businessEmail,
                                    String instagramHandle, String logoUrl) {}
    private record RequestResult(String hash, String body) {}
    private record Calculation(Order order, List<PricedLine> lines, Preview preview) {}
    record PricedLine(OrderItem item, List<OrderItemAddOn> addOns) {}
}
