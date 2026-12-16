package com.oficioflow.api.auth;

import com.oficioflow.api.auth.AuthModels.*;
import java.math.BigInteger;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class AccountTokens {
    private static final String CODE = "code:";
    private static final String RESET = "reset:";
    private static final String EMAIL = "email:";
    private static final Duration CODE_LIFETIME = Duration.ofMinutes(10);
    private static final Duration TOKEN_LIFETIME = Duration.ofMinutes(15);

    private final UserRepository users;
    private final PasswordResetTokenRepository tokens;
    private final PasswordEncoder passwords;
    private final MailDelivery mail;

    AccountTokens(UserRepository users, PasswordResetTokenRepository tokens, PasswordEncoder passwords, MailDelivery mail) {
        this.users = users;
        this.tokens = tokens;
        this.passwords = passwords;
        this.mail = mail;
    }

    @Transactional
    Optional<MailDelivery.Message> requestReset(String address) {
        String email = AuthSupport.email(address);
        String code = AuthSupport.code();
        String hash = CODE + passwords.encode(code);
        return users.idByNormalizedEmail(email).flatMap(users::lockById)
                .filter(user -> user.isActive() && user.getEmail().equalsIgnoreCase(email))
                .map(user -> {
                    Instant now = Instant.now();
                    tokens.invalidate(user.getId(), CODE + "%", now);
                    tokens.invalidate(user.getId(), RESET + "%", now);
                    store(user, hash, now.plus(CODE_LIFETIME));
                    return new MailDelivery.Message(user.getEmail(), "Recuperação de senha do Ofício",
                            "Seu código é " + code + ". Ele expira em 10 minutos.");
                });
    }

    @Transactional
    ResetToken verify(ResetVerification input) {
        String email = AuthSupport.email(input.email());
        User user = users.idByNormalizedEmail(email).flatMap(users::lockById)
                .filter(account -> account.isActive() && account.getEmail().equalsIgnoreCase(email))
                .orElseThrow(AccountTokens::invalidToken);
        PasswordResetToken code = tokens
                .findFirstByUserIdAndTokenHashStartingWithAndUsedAtIsNullOrderByIdDesc(user.getId(), CODE)
                .orElseThrow(AccountTokens::invalidToken);
        Instant now = Instant.now();
        if (!code.getExpiresAt().isAfter(now) || !passwords.matches(input.code(), code.storedHash().substring(CODE.length()))) {
            throw invalidToken();
        }
        code.setUsedAt(now);

        String token = AuthSupport.token();
        Instant expiration = now.plus(TOKEN_LIFETIME);
        store(user, RESET + AuthSupport.digest(token), expiration);
        return new ResetToken(token, expiration);
    }

    @Transactional
    void confirmReset(ResetConfirmation input) {
        AuthSupport.requirePasswordLength(input.newPassword());
        String hash = RESET + AuthSupport.digest(input.resetToken());
        BigInteger userId = tokens.ownerOfUnusedToken(hash).orElseThrow(AccountTokens::invalidToken);
        User user = users.lockById(userId).filter(User::isActive).orElseThrow(AccountTokens::invalidToken);
        requireUnused(hash, userId);
        Instant now = Instant.now();
        user.replacePasswordHash(passwords.encode(input.newPassword()));
        tokens.invalidate(userId, CODE + "%", now);
        tokens.invalidate(userId, RESET + "%", now);
        tokens.invalidate(userId, EMAIL + "%", now);
    }

    @Transactional
    ProfileUpdate updateProfile(AccountPrincipal principal, ProfilePatch input) {
        User user = users.lockById(principal.userId()).filter(principal::isCurrent)
                .orElseThrow(AuthService::invalidCredentials);
        if (input.fullName() != null) {
            if (input.fullName().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um nome válido.");
            }
            user.rename(input.fullName().trim());
        }
        MailDelivery.Message verification = null;
        if (input.email() != null) {
            if (input.email().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um e-mail válido.");
            }
            String email = AuthSupport.email(input.email());
            if (!email.equalsIgnoreCase(user.getEmail())) {
                if (!AuthSupport.fitsBcrypt(input.currentPassword())
                        || !passwords.matches(input.currentPassword(), user.passwordHash())) {
                    throw AuthService.invalidCredentials();
                }
                requireAvailableEmail(email);
                mail.requireConfigured();
                Instant now = Instant.now();
                String token = AuthSupport.token();
                tokens.invalidate(user.getId(), EMAIL + "%", now);
                store(user, emailHash(email, token), now.plus(TOKEN_LIFETIME));
                verification = new MailDelivery.Message(email, "Confirme seu e-mail no Ofício",
                        "Seu token de confirmação é " + token + ". Ele expira em 15 minutos.");
            }
        }
        return new ProfileUpdate(UserView.from(user), verification);
    }

    @Transactional
    UserView confirmEmail(AccountPrincipal principal, EmailConfirmation input) {
        User user = users.lockById(principal.userId()).filter(principal::isCurrent)
                .orElseThrow(AuthService::invalidCredentials);
        String email = AuthSupport.email(input.email());
        PasswordResetToken token = requireUnused(emailHash(email, input.token()), user.getId());
        requireAvailableEmail(email);
        Instant now = Instant.now();
        user.changeEmail(email);
        token.setUsedAt(now);
        tokens.invalidate(user.getId(), CODE + "%", now);
        tokens.invalidate(user.getId(), RESET + "%", now);
        users.flush();
        return UserView.from(user);
    }

    private void store(User user, String hash, Instant expiresAt) {
        PasswordResetToken token = new PasswordResetToken();
        token.setUser(user);
        token.setTokenHash(hash);
        token.setExpiresAt(expiresAt);
        tokens.save(token);
    }

    private PasswordResetToken requireUnused(String hash, BigInteger userId) {
        return tokens.findByTokenHashAndUserIdAndUsedAtIsNull(hash, userId)
                .filter(token -> token.getExpiresAt().isAfter(Instant.now()))
                .orElseThrow(AccountTokens::invalidToken);
    }

    private String emailHash(String email, String rawToken) {
        return EMAIL + AuthSupport.digest(email + ":" + rawToken);
    }

    private void requireAvailableEmail(String email) {
        if (users.idByNormalizedEmail(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "E-mail já cadastrado.");
        }
    }

    private static ResponseStatusException invalidToken() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Código ou token inválido, usado ou expirado.");
    }

    record ProfileUpdate(UserView user, MailDelivery.Message verification) {
    }
}
