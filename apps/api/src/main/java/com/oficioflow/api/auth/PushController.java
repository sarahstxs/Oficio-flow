package com.oficioflow.api.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/me/push")
class PushController {
    private final DeliveryPush push;
    private final JdbcTemplate jdbc;

    PushController(DeliveryPush push, JdbcTemplate jdbc) {
        this.push = push;
        this.jdbc = jdbc;
    }

    @GetMapping
    PushSettings settings() {
        return new PushSettings(push.publicKey());
    }

    @PutMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void subscribe(@AuthenticationPrincipal AccountPrincipal account, @Valid @RequestBody Device device) {
        if (push.publicKey() == null) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Notificações push ainda não foram configuradas.");
        }
        if (DeliveryPush.endpoint(device.endpoint()) == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Serviço de notificações do navegador não reconhecido.");
        }
        jdbc.update("""
                insert into preco_certo.push_subscriptions (endpoint, user_id) values (?, ?)
                on conflict (endpoint) do update set user_id = excluded.user_id
                """, device.endpoint(), new BigDecimal(account.userId()));
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void unsubscribe(@AuthenticationPrincipal AccountPrincipal account, @Valid @RequestBody Device device) {
        jdbc.update("delete from preco_certo.push_subscriptions where endpoint = ? and user_id = ?",
                device.endpoint(), new BigDecimal(account.userId()));
    }

    record PushSettings(String publicKey) {}
    record Device(@NotBlank @Size(max = 2048) String endpoint) {}
}
