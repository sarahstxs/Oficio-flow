package com.oficioflow.api.auth;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

final class LegalVersions {
    static final String TERMS = "2026-12-29";
    static final String PRIVACY = "2026-12-29";

    static void validate(AuthModels.LegalAcceptance input) {
        if (input == null || !input.termsAccepted() || !input.privacyAcknowledged()
                || !TERMS.equals(input.termsVersion()) || !PRIVACY.equals(input.privacyVersion())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Os documentos legais foram atualizados. Recarregue a página.");
        }
    }

    private LegalVersions() { }
}
