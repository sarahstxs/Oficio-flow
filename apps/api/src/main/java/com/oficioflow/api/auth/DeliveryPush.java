package com.oficioflow.api.auth;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.BigInteger;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.AlgorithmParameters;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.Signature;
import java.security.spec.ECGenParameterSpec;
import java.security.spec.ECParameterSpec;
import java.security.spec.ECPrivateKeySpec;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
class DeliveryPush {
    private static final Base64.Encoder ENCODE = Base64.getUrlEncoder().withoutPadding();
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final JdbcTemplate jdbc;
    private final ObjectMapper json;
    private final String publicKey;
    private final String subject;
    private final PrivateKey signingKey;

    DeliveryPush(JdbcTemplate jdbc, ObjectMapper json,
                 @Value("${OFICIO_PUSH_PUBLIC_KEY:}") String publicKey,
                 @Value("${OFICIO_PUSH_PRIVATE_KEY:}") String privateKey,
                 @Value("${OFICIO_PUSH_SUBJECT:}") String subject) throws GeneralSecurityException {
        this.jdbc = jdbc;
        this.json = json;
        this.subject = subject;
        if (publicKey.isBlank() && privateKey.isBlank()) {
            this.publicKey = null;
            this.signingKey = null;
            return;
        }
        byte[] point = Base64.getUrlDecoder().decode(publicKey);
        byte[] scalar = Base64.getUrlDecoder().decode(privateKey);
        if (point.length != 65 || point[0] != 4 || scalar.length != 32 || !subject.startsWith("mailto:")) {
            throw new IllegalArgumentException("Configure as chaves VAPID P-256 e o e-mail de contato.");
        }
        var params = AlgorithmParameters.getInstance("EC");
        params.init(new ECGenParameterSpec("secp256r1"));
        var spec = new ECPrivateKeySpec(new BigInteger(1, scalar), params.getParameterSpec(ECParameterSpec.class));
        this.publicKey = publicKey;
        this.signingKey = KeyFactory.getInstance("EC").generatePrivate(spec);
    }

    String publicKey() { return publicKey; }

    boolean send(BigInteger businessId) {
        if (publicKey == null) return true;
        var endpoints = jdbc.queryForList("""
                select s.endpoint from preco_certo.push_subscriptions s
                join preco_certo.business_members m on m.user_id = s.user_id
                join preco_certo.users u on u.id = s.user_id
                where m.business_id = ? and u.is_active = true
                """, String.class, new BigDecimal(businessId));
        boolean delivered = false;
        boolean failed = false;
        for (String value : endpoints) {
            URI uri = endpoint(value);
            if (uri == null) continue;
            try {
                // An empty Web Push message wakes the worker without exposing order details.
                var request = HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(8))
                        .header("Authorization", authorization(uri))
                        .header("TTL", "3600")
                        .POST(HttpRequest.BodyPublishers.noBody()).build();
                int status = http.send(request, HttpResponse.BodyHandlers.discarding()).statusCode();
                if (status == 404 || status == 410) {
                    jdbc.update("delete from preco_certo.push_subscriptions where endpoint = ?", value);
                } else if (status >= 200 && status < 300) {
                    delivered = true;
                } else {
                    failed = true;
                }
            } catch (IOException | IllegalArgumentException error) {
                failed = true;
            } catch (InterruptedException error) {
                Thread.currentThread().interrupt();
                return false;
            }
        }
        return delivered || !failed;
    }

    private String authorization(URI endpoint) {
        try {
            var claims = java.util.Map.of("aud", "https://" + endpoint.getHost(),
                    "sub", subject, "exp", Instant.now().plusSeconds(3600).getEpochSecond());
            String token = encode("{\"typ\":\"JWT\",\"alg\":\"ES256\"}") + "." + encode(json.writeValueAsString(claims));
            Signature signer = Signature.getInstance("SHA256withECDSAinP1363Format");
            signer.initSign(signingKey);
            signer.update(token.getBytes(StandardCharsets.US_ASCII));
            return "vapid t=" + token + "." + ENCODE.encodeToString(signer.sign()) + ", k=" + publicKey;
        } catch (GeneralSecurityException error) {
            throw new IllegalStateException("Falha ao assinar Web Push.", error);
        }
    }

    static URI endpoint(String value) {
        try {
            URI uri = URI.create(value);
            if (!"https".equals(uri.getScheme()) || uri.getHost() == null || uri.getPort() != -1
                    || uri.getUserInfo() != null || uri.getFragment() != null) return null;
            String host = uri.getHost().toLowerCase(java.util.Locale.ROOT);
            if (!(host.equals("fcm.googleapis.com") || host.equals("updates.push.services.mozilla.com")
                    || host.endsWith(".push.apple.com") || host.endsWith(".notify.windows.com"))) return null;
            if (uri.getPath().isBlank() || uri.getPath().equals("/")) return null;
            return uri;
        } catch (IllegalArgumentException error) {
            return null;
        }
    }

    private static String encode(String value) {
        return ENCODE.encodeToString(value.getBytes(StandardCharsets.UTF_8));
    }
}
