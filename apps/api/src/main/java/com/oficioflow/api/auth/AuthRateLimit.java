package com.oficioflow.api.auth;

import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
class AuthRateLimit {
    private static final int MAX_BUCKETS = 20_000;
    private final Map<String, Window> windows = new HashMap<>();
    private Instant cleanupAt = Instant.EPOCH;

    synchronized void check(String action, String ip, String account, int accountLimit, int ipLimit, Duration period) {
        Instant now = Instant.now();
        if (!cleanupAt.isAfter(now) || windows.size() >= MAX_BUCKETS) {
            windows.values().removeIf(window -> !window.expiresAt().isAfter(now));
            cleanupAt = now.plusSeconds(60);
        }
        String ipKey = action + ":ip:" + ip;
        String accountKey = action + ":account:" + AuthSupport.digest(account);
        Window ipWindow = windowFor(ipKey, now, period);
        if (ipWindow.count() >= ipLimit || windows.size() >= MAX_BUCKETS) {
            throw limited();
        }
        windows.put(ipKey, ipWindow.next());
        Window accountWindow = windowFor(accountKey, now, period);
        if (accountWindow.count() >= accountLimit) {
            throw limited();
        }
        windows.put(accountKey, accountWindow.next());
    }

    private Window windowFor(String key, Instant now, Duration period) {
        Window previous = windows.get(key);
        return previous != null && previous.expiresAt().isAfter(now) ? previous : new Window(0, now.plus(period));
    }

    private static ResponseStatusException limited() {
        return new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Muitas tentativas. Tente novamente mais tarde.");
    }

    private record Window(int count, Instant expiresAt) {
        Window next() {
            return new Window(count + 1, expiresAt);
        }
    }
}
