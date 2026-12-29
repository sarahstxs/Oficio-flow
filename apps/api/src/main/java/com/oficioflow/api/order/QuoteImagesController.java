package com.oficioflow.api.order;

import com.oficioflow.api.auth.AccountPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.persistence.EntityManager;
import jakarta.validation.constraints.Positive;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import javax.imageio.ImageIO;
import javax.imageio.stream.MemoryCacheImageInputStream;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/orders/{orderId}/quote-images")
@Tag(name = "Imagens de orçamento")
@Transactional(readOnly = true)
class QuoteImagesController {
    private static final int MAX_BYTES = 4 * 1024 * 1024;
    private final OrdersService orders;
    private final EntityManager em;
    private final JdbcTemplate jdbc;
    private final byte[] signingKey;
    private final QuoteDocuments documents;

    QuoteImagesController(OrdersService orders, EntityManager em, JdbcTemplate jdbc, QuoteDocuments documents,
                          @Value("${oficio.quote-images.signing-key:}") String configuredKey) {
        this.orders = orders;
        this.em = em;
        this.jdbc = jdbc;
        this.documents = documents;
        signingKey = (configuredKey.isBlank() ? UUID.randomUUID().toString() : configuredKey).getBytes(StandardCharsets.UTF_8);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Salvar uma versão PNG do orçamento")
    @Transactional
    ImageMetadata upload(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                         @PathVariable @Positive BigInteger orderId, @RequestParam("file") MultipartFile file) throws IOException {
        Order order = orders.order(account.userId(), orderId, true);
        if (order.getOrderStatus() == OrderStatus.draft) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Publique o orçamento antes de enviar a imagem.");
        }
        if (file.getSize() > MAX_BYTES) throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "PNG acima de 4 MB.");
        if (!MediaType.IMAGE_PNG_VALUE.equals(file.getContentType())) throw invalid();
        byte[] bytes = file.getBytes();
        validatePng(bytes);
        return metadata(documents.save(order, documents.latestVersion(order).add(BigInteger.ONE), bytes));
    }

    @GetMapping("/latest")
    @Operation(summary = "Consultar a versão PNG mais recente ou uma versão específica")
    ImageMetadata latest(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                         @PathVariable @Positive BigInteger orderId,
                         @RequestParam(required = false) @Positive BigInteger version) {
        Order order = orders.order(account.userId(), orderId, false);
        String selection = "from OrderDocument d where d.order = :order and d.documentKind = :kind";
        if (version != null) selection += " and d.versionNumber = :version";
        var query = em.createQuery(selection + " order by d.versionNumber desc", OrderDocument.class)
                .setParameter("order", order).setParameter("kind", DocumentType.quote_image);
        if (version != null) query.setParameter("version", version);
        return query.setMaxResults(1).getResultList().stream().findFirst().map(this::metadata).orElseThrow(QuoteImagesController::missing);
    }

    @GetMapping(value = "/{imageId}/download", produces = MediaType.IMAGE_PNG_VALUE)
    @Operation(summary = "Baixar um PNG de orçamento")
    ResponseEntity<byte[]> download(@Parameter(hidden = true) @AuthenticationPrincipal AccountPrincipal account,
                                    @PathVariable @Positive BigInteger orderId,
                                    @PathVariable @Positive BigInteger imageId,
                                    @RequestParam long expires, @RequestParam String signature) {
        orders.order(account.userId(), orderId, false);
        String expected = sign(orderId, imageId, expires);
        if (expires < Instant.now().getEpochSecond() || !MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.US_ASCII), signature.getBytes(StandardCharsets.US_ASCII))) {
            throw missing();
        }
        var result = jdbc.query("""
                select image_bytes, version_number from preco_certo.order_documents
                where order_id = ? and id = ? and document_kind = 'quote_image' and image_bytes is not null
                """, (row, index) -> new Download(row.getBytes(1), row.getInt(2)), new BigDecimal(orderId), new BigDecimal(imageId));
        if (result.isEmpty()) throw missing();
        var file = result.get(0);
        String number = QuoteRevisionPng.versionLabel(file.version());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .header("Content-Disposition", "attachment; filename=\"orcamento #" + number + ".png\""
                        + "; filename*=UTF-8''or%C3%A7amento%20%23" + number + ".png")
                .contentType(MediaType.IMAGE_PNG).body(file.bytes());
    }

    private ImageMetadata metadata(OrderDocument document) {
        BigInteger orderId = document.getOrder().getId();
        BigInteger imageId = document.getId();
        long expires = Instant.now().plusSeconds(300).getEpochSecond();
        String url = base(orderId) + "/" + imageId + "/download?expires=" + expires + "&signature="
                + sign(orderId, imageId, expires);
        return new ImageMetadata(imageId.toString(), document.getVersionNumber().intValueExact(), url,
                document.getGeneratedAt());
    }

    private String sign(BigInteger orderId, BigInteger imageId, long expires) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(signingKey, "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal((orderId + ":" + imageId + ":" + expires)
                    .getBytes(StandardCharsets.UTF_8)));
        } catch (java.security.GeneralSecurityException error) {
            throw new IllegalStateException(error);
        }
    }

    private static void validatePng(byte[] bytes) {
        try (var image = new MemoryCacheImageInputStream(new ByteArrayInputStream(bytes))) {
            var readers = ImageIO.getImageReaders(image);
            if (!readers.hasNext()) throw invalid();
            var reader = readers.next();
            try {
                if (!reader.getFormatName().equalsIgnoreCase("PNG")) throw invalid();
                reader.setInput(image);
                long pixels = (long) reader.getWidth(0) * reader.getHeight(0);
                if (pixels <= 0 || pixels > 12_000_000) throw invalid();
                reader.read(0);
            } finally {
                reader.dispose();
            }
        } catch (IOException error) {
            throw invalid();
        }
    }

    private static String base(BigInteger orderId) {
        return "/api/v1/orders/" + orderId + "/quote-images";
    }

    private static ResponseStatusException invalid() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Envie um PNG válido.");
    }

    private static ResponseStatusException missing() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Imagem indisponível.");
    }

    private record Download(byte[] bytes, int version) {}

    record ImageMetadata(String id, int version, String downloadUrl, Instant generatedAt) {}
}
