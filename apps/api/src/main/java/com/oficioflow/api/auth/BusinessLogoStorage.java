package com.oficioflow.api.auth;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Locale;
import java.util.UUID;
import javax.imageio.ImageIO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Component
class BusinessLogoStorage {
    private static final Logger LOG = LoggerFactory.getLogger(BusinessLogoStorage.class);
    private static final long MAX_BYTES = 2 * 1024 * 1024;
    private static final int MAX_DIMENSION = 2048;

    private final RestClient cloudinary;
    private final String cloudName;
    private final String apiKey;
    private final String apiSecret;

    BusinessLogoStorage(@Value("${OFICIO_CLOUDINARY_CLOUD_NAME:}") String cloudName,
                        @Value("${OFICIO_CLOUDINARY_API_KEY:}") String apiKey,
                        @Value("${OFICIO_CLOUDINARY_API_SECRET:}") String apiSecret) {
        this.cloudName = cloudName;
        this.apiKey = apiKey;
        this.apiSecret = apiSecret;
        var transport = new SimpleClientHttpRequestFactory();
        transport.setConnectTimeout(Duration.ofSeconds(3));
        transport.setReadTimeout(Duration.ofSeconds(12));
        this.cloudinary = RestClient.builder().baseUrl("https://api.cloudinary.com/v1_1")
                .requestFactory(transport).build();
    }

    UploadedLogo upload(MultipartFile file) {
        if (file.isEmpty() || file.getSize() > MAX_BYTES) {
            throw invalidLogo();
        }
        if (!cloudName.matches("[A-Za-z0-9_-]+") || apiKey.isBlank() || apiSecret.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "O envio de logos ainda não está configurado.");
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException error) {
            throw invalidLogo();
        }
        String extension = validateImage(bytes);
        String publicId = "oficio/business-logos/" + UUID.randomUUID();
        var form = signedForm(publicId);
        form.add("file", new ByteArrayResource(bytes) {
            @Override
            public String getFilename() {
                return "logo." + extension;
            }
        });
        try {
            var result = cloudinary.post().uri("/{cloud}/image/upload", cloudName)
                    .contentType(MediaType.MULTIPART_FORM_DATA).body(form)
                    .retrieve().body(UploadResult.class);
            if (result != null && result.secure_url() != null && result.secure_url().startsWith("https://")) {
                return new UploadedLogo(publicId, result.secure_url());
            }
        } catch (RestClientResponseException error) {
            int status = error.getStatusCode().value();
            LOG.warn("Cloudinary refused logo upload for {} with HTTP {}", publicId, status);
            if (status == 401 || status == 403) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "O Cloudinary recusou o envio. Confira o Cloud Name, a API Key, o API Secret e a permissão de upload da chave.");
            }
            if (status == 404) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "O Cloudinary não encontrou o ambiente de imagens. Confira o Cloud Name.");
            }
            if (status == 429) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                        "O Cloudinary limitou os envios temporariamente. Tente novamente mais tarde.");
            }
            if (error.getStatusCode().is4xxClientError()) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "O Cloudinary rejeitou a imagem. Tente enviar outro arquivo PNG ou JPG.");
            }
        } catch (ResourceAccessException error) {
            LOG.warn("Cloudinary connection failed for {} ({})", publicId,
                    error.getMostSpecificCause().getClass().getSimpleName());
            if (error.contains(java.net.UnknownHostException.class) || error.contains(java.net.ConnectException.class)) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                        "A API do Ofício não conseguiu se conectar ao Cloudinary. Confira a conexão de rede.");
            }
        } catch (RestClientException error) {
            LOG.warn("Cloudinary logo upload failed for {} ({})", publicId, error.getClass().getSimpleName());
        }
        delete(publicId);
        throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Não foi possível enviar a logo. Tente novamente.");
    }

    void delete(String publicId) {
        try {
            cloudinary.post().uri("/{cloud}/image/destroy", cloudName)
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED).body(signedForm(publicId))
                    .retrieve().toBodilessEntity();
        } catch (RestClientException error) {
            LOG.warn("Cloudinary logo cleanup failed for {}", publicId);
        }
    }

    private LinkedMultiValueMap<String, Object> signedForm(String publicId) {
        String timestamp = Long.toString(Instant.now().getEpochSecond());
        String fields = "public_id=" + publicId + "&timestamp=" + timestamp;
        var form = new LinkedMultiValueMap<String, Object>();
        form.add("api_key", apiKey);
        form.add("public_id", publicId);
        form.add("timestamp", timestamp);
        try {
            var digest = MessageDigest.getInstance("SHA-256");
            form.add("signature", HexFormat.of().formatHex(digest.digest((fields + apiSecret).getBytes(StandardCharsets.UTF_8))));
        } catch (NoSuchAlgorithmException error) {
            throw new IllegalStateException("SHA-256 unavailable", error);
        }
        return form;
    }

    private String validateImage(byte[] bytes) {
        try (var input = new javax.imageio.stream.MemoryCacheImageInputStream(new java.io.ByteArrayInputStream(bytes))) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) throw invalidLogo();
            var reader = readers.next();
            try {
                reader.setInput(input);
                String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                if ((!format.equals("png") && !format.equals("jpeg"))
                        || reader.getWidth(0) > MAX_DIMENSION || reader.getHeight(0) > MAX_DIMENSION) {
                    throw invalidLogo();
                }
                reader.read(0);
                return format;
            } finally {
                reader.dispose();
            }
        } catch (IOException error) {
            throw invalidLogo();
        }
    }

    private static ResponseStatusException invalidLogo() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Envie uma logo PNG ou JPG de até 2 MB e 2048 pixels por lado.");
    }

    record UploadedLogo(String publicId, String url) {
    }

    record UploadResult(String secure_url) {
    }
}
