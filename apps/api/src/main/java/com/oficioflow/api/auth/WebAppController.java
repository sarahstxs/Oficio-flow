package com.oficioflow.api.auth;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import jakarta.servlet.http.HttpServletResponse;

@Controller
class WebAppController {
    static final String ROUTE =
            "/{page:login|signup|welcome|password-recovery|dashboard|calendar|profile|catalog|clients|orders|quotes|tutorial|legal}";
    static final String NESTED_ROUTE = ROUTE + "/**";
    private static final String HEALTH = "/healthz";
    static final String[] PUBLIC_GET_PATHS = {
        "/", ROUTE, NESTED_ROUTE, HEALTH,
        "/index.html", "/assets/**", "/images/**", "/favicon.svg",
        "/pwa-192.svg", "/pwa-512.svg", "/manifest.webmanifest",
        "/registerSW.js", "/sw.js", "/workbox-*.js", "/delivery-push.js"
    };

    @GetMapping({"/", ROUTE, NESTED_ROUTE})
    String app(HttpServletResponse response) {
        response.setHeader(HttpHeaders.CACHE_CONTROL, CacheControl.noCache().getHeaderValue());
        return "forward:/index.html";
    }

    @GetMapping(HEALTH)
    ResponseEntity<Void> health() {
        return ResponseEntity.ok().build();
    }
}
