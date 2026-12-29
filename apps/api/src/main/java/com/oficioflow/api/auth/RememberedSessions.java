package com.oficioflow.api.auth;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class RememberedSessions {
    private static final String COOKIE = "oficio_remember";
    private static final Duration LIFETIME = Duration.ofDays(30);
    private final JdbcTemplate jdbc;
    private final boolean secure;

    RememberedSessions(JdbcTemplate jdbc, @Value("${server.servlet.session.cookie.secure:false}") boolean secure) {
        this.jdbc = jdbc;
        this.secure = secure;
    }

    @Transactional
    void remember(AccountPrincipal principal, HttpServletRequest request, HttpServletResponse response) {
        revoke(request);
        jdbc.update("delete from preco_certo.remembered_sessions where expires_at <= now()");
        String token = AuthSupport.token();
        jdbc.update("""
                insert into preco_certo.remembered_sessions (token_hash, user_id, password_version, expires_at)
                values (?, ?, ?, ?)
                """, AuthSupport.digest(token), new BigDecimal(principal.userId()), principal.passwordVersion(),
                OffsetDateTime.now(ZoneOffset.UTC).plus(LIFETIME));
        writeCookie(response, token, LIFETIME);
    }

    Optional<AccountPrincipal> read(HttpServletRequest request) {
        return token(request).flatMap(value -> jdbc.query("""
                select user_id, password_version from preco_certo.remembered_sessions
                where token_hash = ? and expires_at > now()
                """, (row, index) -> new AccountPrincipal(
                        row.getBigDecimal("user_id").toBigIntegerExact(), row.getString("password_version")),
                AuthSupport.digest(value)).stream().findFirst());
    }

    void forget(HttpServletRequest request, HttpServletResponse response) {
        if (revoke(request)) writeCookie(response, "", Duration.ZERO);
    }

    private boolean revoke(HttpServletRequest request) {
        Optional<String> value = token(request);
        value.ifPresent(token -> jdbc.update("delete from preco_certo.remembered_sessions where token_hash = ?",
                AuthSupport.digest(token)));
        return value.isPresent();
    }

    private static Optional<String> token(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies != null) {
            for (Cookie cookie : cookies) {
                if (COOKIE.equals(cookie.getName()) && cookie.getValue().matches("[A-Za-z0-9_-]{43}")) {
                    return Optional.of(cookie.getValue());
                }
            }
        }
        return Optional.empty();
    }

    private void writeCookie(HttpServletResponse response, String value, Duration age) {
        response.addHeader(HttpHeaders.SET_COOKIE, ResponseCookie.from(COOKIE, value)
                .httpOnly(true).secure(secure).sameSite("Lax").path("/").maxAge(age).build().toString());
    }
}
