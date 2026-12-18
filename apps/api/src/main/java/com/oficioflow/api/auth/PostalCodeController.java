package com.oficioflow.api.auth;

import jakarta.servlet.http.HttpServletRequest;
import java.time.Duration;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/postal-codes")
@io.swagger.v3.oas.annotations.tags.Tag(name = "CEP")
class PostalCodeController {
    private final AuthRateLimit limits;
    private final RestClient postalCodes;

    PostalCodeController(AuthRateLimit limits) {
        this.limits = limits;
        var transport = new SimpleClientHttpRequestFactory();
        transport.setConnectTimeout(Duration.ofSeconds(2));
        transport.setReadTimeout(Duration.ofSeconds(3));
        this.postalCodes = RestClient.builder()
                .baseUrl("https://brasilapi.com.br")
                .requestFactory(transport)
                .build();
    }

    @GetMapping("/{postalCode}")
    @io.swagger.v3.oas.annotations.Operation(summary = "Consultar endereço pelo CEP")
    PostalAddress lookup(@PathVariable String postalCode, HttpServletRequest request) {
        if (!postalCode.matches("[0-9]{5}-?[0-9]{3}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um CEP com oito dígitos.");
        }
        String ip = request.getRemoteAddr();
        limits.check("postal-code", ip, ip, 30, 30, Duration.ofMinutes(1));

        ProviderAddress address;
        try {
            address = postalCodes.get()
                    .uri("/api/cep/v2/{cep}", postalCode.replace("-", ""))
                    .retrieve()
                    .body(ProviderAddress.class);
        } catch (RestClientResponseException error) {
            if (error.getStatusCode().value() == 404) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "CEP não encontrado.");
            }
            throw unavailable();
        } catch (RestClientException error) {
            throw unavailable();
        }
        if (address == null || address.city() == null || address.state() == null) {
            throw unavailable();
        }
        return new PostalAddress(address.street(), address.neighborhood(), address.city(), address.state());
    }

    private static ResponseStatusException unavailable() {
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "A consulta de CEP está indisponível.");
    }

    record ProviderAddress(String street, String neighborhood, String city, String state) {
    }

    record PostalAddress(String street, String district, String city, String state) {
    }
}
