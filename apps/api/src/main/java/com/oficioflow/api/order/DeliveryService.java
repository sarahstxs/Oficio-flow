package com.oficioflow.api.order;

import com.oficioflow.api.auth.AccountPrincipal;
import com.oficioflow.api.business.Business;
import com.oficioflow.api.business.BusinessAddress;
import com.oficioflow.api.business.BusinessPreference;
import com.oficioflow.api.customer.CustomerAddress;
import com.oficioflow.api.order.OrderModels.Address;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.math.BigInteger;
import java.math.RoundingMode;
import java.time.Duration;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

@Service
class DeliveryService {
    private final EntityManager em;
    private final OrdersService orders;
    private final RestClient postal;
    private final RestClient router;

    DeliveryService(EntityManager em, OrdersService orders, @Value("${oficio.routing.osrm-url:}") String routeUrl) {
        this.em = em;
        this.orders = orders;
        var transport = new SimpleClientHttpRequestFactory();
        transport.setConnectTimeout(Duration.ofSeconds(2));
        transport.setReadTimeout(Duration.ofSeconds(4));
        postal = RestClient.builder().baseUrl("https://brasilapi.com.br").requestFactory(transport).build();
        router = routeUrl.isBlank() ? null : RestClient.builder().baseUrl(routeUrl).requestFactory(transport).build();
    }

    @Transactional(readOnly = true)
    Estimate estimate(BigInteger userId, EstimateInput input) {
        Business business = orders.business(userId);
        Address address = destination(business, null, input.deliveryAddress(), input.customerAddressId());
        return estimate(business, address, input.oneWayKmOverride(), input.pricePerKmOverride(), input.feeOverride());
    }

    Estimate estimate(Business business, Address address, String oneWay, String price, String fee) {
        BigDecimal override = decimal(fee, "feeOverride", 10, 2);
        BigDecimal tariff = decimal(price, "pricePerKmOverride", 10, 2);
        if (tariff == null) tariff = preferences(business).getDeliveryPricePerKm();
        BigDecimal distance = decimal(oneWay, "oneWayKmOverride", 5, 3);
        String source = distance == null ? null : "manual";
        if (distance == null && override == null) {
            Address origin = origin(business);
            if (origin == null) throw unavailable();
            distance = route(origin.postalCode(), address.postalCode());
            source = "route";
        }
        BigDecimal roundTrip = distance == null ? null : distance.multiply(BigDecimal.valueOf(2));
        BigDecimal calculated = roundTrip == null ? null : money(roundTrip.multiply(tariff));
        return new Estimate(text(distance), text(roundTrip), text(money(tariff)), text(calculated),
                text(override == null ? calculated : override), source);
    }

    Address destination(Business business, BigInteger customer, Address address, String savedId) {
        if ((address == null) == (savedId == null)) throw invalid("deliveryAddress/customerAddressId");
        if (savedId != null) {
            var saved = em.createQuery("""
                    from CustomerAddress a where a.id = :id and a.customer.business = :business
                    """, CustomerAddress.class).setParameter("id", id(savedId, "customerAddressId"))
                    .setParameter("business", business).getResultList().stream()
                    .filter(a -> customer == null || a.getCustomer().getId().equals(customer))
                    .findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Endereço não encontrado."));
            address = new Address(saved.getStreet(), saved.getStreetNumber(), saved.getAddressLine2(), saved.getDistrict(),
                    saved.getCity(), saved.getStateCode(), saved.getPostalCode(), saved.getCountryCode());
        }
        String cep = required(address.postalCode(), 9, "postalCode").replace("-", "");
        if (!cep.matches("[0-9]{8}")) throw invalid("postalCode");
        return new Address(required(address.street(), 160, "street"), required(address.streetNumber(), 30, "streetNumber"),
                optional(address.addressLine2(), 120, "addressLine2"), required(address.district(), 100, "district"),
                required(address.city(), 100, "city"), required(address.stateCode(), 2, "stateCode"), cep,
                address.countryCode() == null ? "BR" : required(address.countryCode(), 2, "countryCode"));
    }

    Address origin(Business business) {
        return em.createQuery("from BusinessAddress a where a.business = :business", BusinessAddress.class)
                .setParameter("business", business).getResultList().stream()
                .map(a -> new Address(a.getStreet(), a.getStreetNumber(), a.getAddressLine2(), a.getDistrict(),
                        a.getCity(), a.getStateCode(), a.getPostalCode(), a.getCountryCode())).findFirst().orElse(null);
    }

    BusinessPreference preferences(Business business) {
        return em.createQuery("from BusinessPreference p where p.business = :business", BusinessPreference.class)
                .setParameter("business", business).getResultList().stream().findFirst().orElseGet(BusinessPreference::new);
    }

    private BigDecimal route(String from, String to) {
        if (router == null) throw unavailable();
        try {
            var body = router.get()
                    .uri("/route/v1/driving/{start};{finish}?overview=false&steps=false", coordinate(from), coordinate(to))
                    .retrieve().body(RouteResponse.class);
            if (body == null || !"Ok".equals(body.code()) || body.routes() == null || body.routes().isEmpty()
                    || body.routes().get(0).distance() == null || body.routes().get(0).distance().signum() < 0) throw unavailable();
            return body.routes().get(0).distance().movePointLeft(3).setScale(3, RoundingMode.HALF_UP);
        } catch (RestClientException exception) {
            throw unavailable();
        }
    }

    private String coordinate(String postalCode) {
        if (postalCode == null || !postalCode.matches("[0-9]{5}-?[0-9]{3}")) throw unavailable();
        var body = postal.get().uri("/api/cep/v2/{cep}", postalCode.replace("-", "")).retrieve().body(PostalResponse.class);
        var coords = body == null || body.location() == null ? null : body.location().coordinates();
        if (coords == null || coords.longitude() == null || coords.latitude() == null
                || coords.longitude().abs().compareTo(BigDecimal.valueOf(180)) > 0
                || coords.latitude().abs().compareTo(BigDecimal.valueOf(90)) > 0) throw unavailable();
        return coords.longitude().toPlainString() + "," + coords.latitude().toPlainString();
    }

    static BigDecimal decimal(String value, String field, int digits, int scale) {
        if (value == null) return null;
        if (!value.matches("[0-9]{1," + digits + "}(\\.[0-9]{1," + scale + "})?")) throw invalid(field);
        return new BigDecimal(value).setScale(scale);
    }

    static BigInteger id(String value, String field) {
        if (value == null || !value.matches("[1-9][0-9]{0,18}")) throw invalid(field);
        return new BigInteger(value);
    }

    static String required(String value, int length, String field) {
        if (value == null || value.isBlank() || value.length() > length) throw invalid(field);
        return value.strip();
    }

    static String optional(String value, int length, String field) {
        return value == null || value.isBlank() ? null : required(value, length, field);
    }

    static BigDecimal money(BigDecimal amount) {
        return amount.setScale(2, RoundingMode.HALF_UP);
    }

    static String text(BigDecimal value) {
        return value == null ? null : value.toPlainString();
    }

    static ResponseStatusException invalid(String field) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Campo inválido: " + field + ".");
    }

    private static ResponseStatusException unavailable() {
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Rota indisponível. Informe uma distância ou um frete manual.");
    }

    record EstimateInput(Address deliveryAddress, String customerAddressId, String oneWayKmOverride,
                         String pricePerKmOverride, String feeOverride) {}
    record Estimate(String oneWayKm, String roundTripKm, String pricePerKm, String estimatedFee,
                    String finalFee, String distanceSource) {}
    private record PostalResponse(Location location) {}
    private record Location(Coordinates coordinates) {}
    private record Coordinates(BigDecimal longitude, BigDecimal latitude) {}
    private record RouteResponse(String code, List<Route> routes) {}
    private record Route(BigDecimal distance) {}
}

@RestController
@RequestMapping("/api/v1/delivery")
@Tag(name = "Frete")
class DeliveryController {
    private final DeliveryService delivery;

    DeliveryController(DeliveryService delivery) {
        this.delivery = delivery;
    }

    @PostMapping("/estimates")
    @Operation(summary = "Estimar frete por rota ou valores manuais")
    DeliveryService.Estimate estimate(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                                      @RequestBody DeliveryService.EstimateInput input) {
        return delivery.estimate(account.userId(), input);
    }
}
