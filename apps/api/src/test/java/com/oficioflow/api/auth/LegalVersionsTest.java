package com.oficioflow.api.auth;

import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class LegalVersionsTest {
    @Test
    void acceptsOnlyCurrentDocumentsWithBothChecks() {
        assertDoesNotThrow(() -> LegalVersions.validate(new AuthModels.LegalAcceptance(
                true, true, LegalVersions.TERMS, LegalVersions.PRIVACY)));
        assertThrows(ResponseStatusException.class, () -> LegalVersions.validate(null));
        assertThrows(ResponseStatusException.class, () -> LegalVersions.validate(new AuthModels.LegalAcceptance(
                false, true, LegalVersions.TERMS, LegalVersions.PRIVACY)));
        assertThrows(ResponseStatusException.class, () -> LegalVersions.validate(new AuthModels.LegalAcceptance(
                true, false, LegalVersions.TERMS, LegalVersions.PRIVACY)));
        assertThrows(ResponseStatusException.class, () -> LegalVersions.validate(new AuthModels.LegalAcceptance(
                true, true, "old", LegalVersions.PRIVACY)));
    }

    @Test
    void existingUsersMustAcceptAndAcceptanceIsVersioned() {
        User user = new User("test@example.test", "hash", "Teste");
        assertFalse(user.hasAcceptedLegal());
        user.acceptLegal();
        assertTrue(user.hasAcceptedLegal());
    }

    @Test
    void bcryptUsesSaltAndUpgradesOlderHashes() {
        var encoder = new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder(12);
        var old = new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder(10).encode("senha de teste");
        var hash = encoder.encode("senha de teste");
        assertNotEquals(hash, encoder.encode("senha de teste"));
        assertTrue(encoder.matches("senha de teste", hash));
        assertTrue(encoder.upgradeEncoding(old));
        assertFalse(encoder.upgradeEncoding(hash));
    }
}
