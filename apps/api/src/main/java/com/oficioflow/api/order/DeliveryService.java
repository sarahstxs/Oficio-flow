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
    private final RestClient postalCoordinates;
    private final RestClient router;

    DeliveryService(EntityManager em, OrdersService orders, @Value("${oficio.routing.osrm-url:}") String routeUrl) {
        this.em = em;
        this.orders = orders;
        var transport = new SimpleClientHttpRequestFactory();
        transport.setConnectTimeout(Duration.ofSeconds(2));
        transport.setReadTimeout(Duration.ofSeconds(4));
        postal = RestClient.builder().baseUrl("https://brasilapi.com.br").requestFactory(transport).build();
        postalCoordinates = RestClient.builder().baseUrl("https://cep.awesomeapi.com.br").requestFactory(transport).build();
        router = routeUrl.isBlank() ? null : RestClient.builder().baseUrl(routeUrl).requestFactory(transport).build();
    }

    @Transactional(readOnly = true)
    Estimate estimate(BigInteger userId, EstimateInput input) {
        Business business = orders.business(userId);
        String postalCode = input.destinationPostalCode();
        if (postalCode != null) {
            if (input.deliveryAddress() != null || input.customerAddressId() != null) throw invalid("destinationPostalCode");
            postalCode = normalizePostalCode(postalCode);
        } else {
            postalCode = destination(business, null, input.deliveryAddress(), input.customerAddressId()).postalCode();
        }
        return estimate(business, postalCode, input.oneWayKmOverride(), null, input.pricePerKmOverride(), input.feeOverride());
    }

    Estimate estimate(Business business, Address address, String oneWay, String roundTripKm, String price, String fee) {
        return estimate(business, address.postalCode(), oneWay, roundTripKm, price, fee);
    }

    private Estimate estimate(Business business, String postalCode, String oneWay, String roundTripKm, String price, String fee) {
        BigDecimal override = decimal(fee, "feeOverride", 10, 2);
        BigDecimal tariff = decimal(price, "pricePerKmOverride", 10, 2);
        if (tariff == null) tariff = preferences(business).getDeliveryPricePerKm();
        BigDecimal distance = decimal(oneWay, "oneWayKmOverride", 5, 3);
        BigDecimal roundTrip = decimal(roundTripKm, "deliveryDistanceRoundTripKm", 6, 3);
        if (roundTrip != null && (distance == null || roundTrip.compareTo(distance) < 0)) {
            throw invalid("deliveryDistanceRoundTripKm");
        }
        String source = distance == null ? null : "manual";
        if (distance == null && override == null) {
            Address origin = origin(business);
            if (origin == null || origin.postalCode() == null || origin.postalCode().isBlank()) {
                throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "Cadastre o CEP do negócio no perfil para calcular o frete.");
            }
            RoadDistances route = route(origin.postalCode(), postalCode);
            distance = route.oneWayKm();
            roundTrip = route.roundTripKm();
            source = "route";
        }
        if (roundTrip == null && distance != null) roundTrip = distance.multiply(BigDecimal.valueOf(2));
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
        String cep = normalizePostalCode(address.postalCode());
        return new Address(required(address.street(), 160, "street"), required(address.streetNumber(), 30, "streetNumber"),
                optional(address.addressLine2(), 120, "addressLine2"), required(address.district(), 100, "district"),
                required(address.city(), 100, "city"), required(address.stateCode(), 2, "stateCode"), cep,
                address.countryCode() == null ? "BR" : required(address.countryCode(), 2, "countryCode"));
    }

    private static String normalizePostalCode(String postalCode) {
        String value = required(postalCode, 9, "postalCode");
        if (!value.matches("[0-9]{5}-?[0-9]{3}")) throw invalid("postalCode");
        return value.replace("-", "");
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

    private RoadDistances route(String from, String to) {
        if (router == null) throw unavailable();
        try {
            boolean sameCep = from != null && from.replace("-", "").equals(to.replace("-", ""));
            String start = coordinate(from);
            String finish = sameCep ? start : coordinate(to);
            if (start.equals(finish)) {
                throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                        "Os CEPs retornaram a mesma localização. Informe o valor do frete ou isente o pedido.");
            }
            var body = router.get()
                    .uri("/route/v1/driving/{start};{finish};{start}?overview=false&steps=false", start, finish)
                    .retrieve().body(RouteResponse.class);
            if (body == null || !"Ok".equals(body.code()) || body.routes() == null || body.routes().isEmpty()) {
                throw unavailable();
            }
            return roadDistances(body.routes().get(0).legs());
        } catch (RestClientException exception) {
            throw unavailable();
        }
    }

    static RoadDistances roadDistances(List<RouteLeg> legs) {
        if (legs == null || legs.size() != 2) throw unavailable();
        BigDecimal outbound = legs.get(0).distance();
        BigDecimal inbound = legs.get(1).distance();
        if (outbound == null || inbound == null || outbound.signum() <= 0 || inbound.signum() <= 0) throw unavailable();
        return new RoadDistances(outbound.movePointLeft(3).setScale(3, RoundingMode.HALF_UP),
                outbound.add(inbound).movePointLeft(3).setScale(3, RoundingMode.HALF_UP));
    }

    private String coordinate(String postalCode) {
        if (postalCode == null || !postalCode.matches("[0-9]{5}-?[0-9]{3}")) throw unavailable();
        String cep = postalCode.replace("-", "");
        try {
            var point = postalCoordinates.get().uri("/json/{cep}", cep).retrieve().body(PostalPoint.class);
            if (point != null && validCoordinate(point.lng(), point.lat())) {
                return coordinatePair(point.lng(), point.lat());
            }
        } catch (RestClientException error) {
            // Try the secondary provider if the preferred service cannot resolve this CEP.
        }
        var body = postal.get().uri("/api/cep/v2/{cep}", cep).retrieve().body(PostalResponse.class);
        var coords = body == null || body.location() == null ? null : body.location().coordinates();
        if (coords == null || !validCoordinate(coords.longitude(), coords.latitude())) throw unavailable();
        return coordinatePair(coords.longitude(), coords.latitude());
    }

    private static boolean validCoordinate(BigDecimal longitude, BigDecimal latitude) {
        return longitude != null && latitude != null
                && longitude.abs().compareTo(BigDecimal.valueOf(180)) <= 0
                && latitude.abs().compareTo(BigDecimal.valueOf(90)) <= 0;
    }

    private static String coordinatePair(BigDecimal longitude, BigDecimal latitude) {
        return longitude.stripTrailingZeros().toPlainString() + "," + latitude.stripTrailingZeros().toPlainString();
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
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Rota indisponível para os CEPs informados. Confira os CEPs ou informe o valor do frete.");
    }

    record EstimateInput(Address deliveryAddress, String customerAddressId, String destinationPostalCode, String oneWayKmOverride,
                         String pricePerKmOverride, String feeOverride) {}
    record Estimate(String oneWayKm, String roundTripKm, String pricePerKm, String estimatedFee,
                    String finalFee, String distanceSource) {}
    private record PostalPoint(BigDecimal lat, BigDecimal lng) {}
    private record PostalResponse(Location location) {}
    private record Location(Coordinates coordinates) {}
    private record Coordinates(BigDecimal longitude, BigDecimal latitude) {}
    private record RouteResponse(String code, List<Route> routes) {}
    private record Route(List<RouteLeg> legs) {}
    record RouteLeg(BigDecimal distance) {}
    record RoadDistances(BigDecimal oneWayKm, BigDecimal roundTripKm) {}
}

@RestController
@RequestMapping("/api/v1/delivery")
@Tag(name = "Frete")
class DeliveryController {
    private final DeliveryService delivery;

    DeliveryController(DeliveryService delivery) {
        this.delivery = delivery;
    }

    @GetMapping("/estimates")
    @Operation(summary = "Consultar o frete pelo CEP de entrega")
    DeliveryService.Estimate estimateByPostalCode(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                                                  @RequestParam String destinationPostalCode) {
        return delivery.estimate(account.userId(), new DeliveryService.EstimateInput(
                null, null, destinationPostalCode, null, null, null));
    }

    @PostMapping("/estimates")
    @Operation(summary = "Estimar frete por rota ou valores manuais")
    DeliveryService.Estimate estimate(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                                      @RequestBody DeliveryService.EstimateInput input) {
        return delivery.estimate(account.userId(), input);
    }
}
