package com.oficioflow.api.auth;

import com.oficioflow.api.auth.AuthModels.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.time.Duration;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Autenticação e conta")
class AuthController {
    private final AuthService accounts;
    private final BusinessLogoStorage logos;
    private final AccountTokens tokens;
    private final AuthRateLimit limits;
    private final MailDelivery mail;
    private final HttpSessionSecurityContextRepository contexts;
    private final CookieCsrfTokenRepository csrfTokens;
    private final RememberedSessions rememberedSessions;

    AuthController(AuthService accounts, BusinessLogoStorage logos, AccountTokens tokens, AuthRateLimit limits, MailDelivery mail,
                   HttpSessionSecurityContextRepository contexts, CookieCsrfTokenRepository csrfTokens,
                   RememberedSessions rememberedSessions) {
        this.accounts = accounts;
        this.logos = logos;
        this.tokens = tokens;
        this.limits = limits;
        this.mail = mail;
        this.contexts = contexts;
        this.csrfTokens = csrfTokens;
        this.rememberedSessions = rememberedSessions;
    }

    @GetMapping("/auth/csrf")
    @Operation(summary = "Iniciar ou renovar a proteção CSRF para requisições de escrita")
    CsrfDetails csrf(CsrfToken csrf, HttpServletResponse response) {
        response.setHeader("Cache-Control", "no-store");
        return new CsrfDetails(csrf.getHeaderName(), csrf.getToken());
    }

    @PostMapping(value = "/auth/register", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cadastrar a proprietária e o negócio e iniciar a sessão")
    SessionView register(@Valid @RequestBody Registration input, HttpServletRequest request,
                         HttpServletResponse response) {
        limit("register", request, input.account().email(), 5, 20, Duration.ofHours(1));
        var authenticated = accounts.register(input, null);
        rememberedSessions.forget(request, response);
        return startSession(authenticated, request, response);
    }

    @PostMapping(value = "/auth/register", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    SessionView registerWithLogo(@Valid @RequestPart("registration") Registration input,
                                 @RequestPart("logo") MultipartFile logo,
                                 HttpServletRequest request, HttpServletResponse response) {
        limit("register", request, input.account().email(), 5, 20, Duration.ofHours(1));
        BusinessLogoStorage.UploadedLogo uploaded = logos.upload(logo);
        AuthService.Authenticated authenticated;
        try {
            authenticated = accounts.register(input, uploaded.url());
        } catch (RuntimeException error) {
            logos.delete(uploaded.publicId());
            throw error;
        }
        rememberedSessions.forget(request, response);
        return startSession(authenticated, request, response);
    }

    @PostMapping("/auth/login")
    @Operation(summary = "Entrar com e-mail e senha")
    SessionView login(@Valid @RequestBody Login input, HttpServletRequest request, HttpServletResponse response) {
        limit("login", request, input.email(), 10, 50, Duration.ofMinutes(5));
        var authenticated = accounts.login(input);
        if (input.rememberDevice()) rememberedSessions.remember(authenticated.principal(), request, response);
        else rememberedSessions.forget(request, response);
        return startSession(authenticated, request, response);
    }

    @PostMapping("/auth/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Encerrar a sessão atual")
    void logout(HttpServletRequest request, HttpServletResponse response) {
        rememberedSessions.forget(request, response);
        new SecurityContextLogoutHandler().logout(request, response,
                SecurityContextHolder.getContext().getAuthentication());
        csrfTokens.saveToken(null, request, response);
    }

    @PostMapping("/auth/password-reset/requests")
    @ResponseStatus(HttpStatus.ACCEPTED)
    @Operation(summary = "Solicitar código de recuperação por e-mail")
    Message requestReset(@Valid @RequestBody ResetRequest input, HttpServletRequest request) {
        mail.requireConfigured();
        limit("reset-request", request, input.email(), 3, 20, Duration.ofMinutes(15));
        tokens.requestReset(input.email()).ifPresent(mail::enqueue);
        return new Message("Se existir uma conta ativa para esse e-mail, você receberá um código.");
    }

    @PostMapping("/auth/password-reset/verify")
    @Operation(summary = "Trocar o código recebido por um token de redefinição")
    ResetToken verify(@Valid @RequestBody ResetVerification input, HttpServletRequest request,
                      HttpServletResponse response) {
        limit("reset-verify", request, input.email(), 5, 30, Duration.ofMinutes(15));
        response.setHeader("Cache-Control", "no-store");
        return tokens.verify(input);
    }

    @PostMapping("/auth/password-reset/confirm")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Redefinir a senha e invalidar sessões anteriores")
    void confirmReset(@Valid @RequestBody ResetConfirmation input, HttpServletRequest request) {
        limit("reset-confirm", request, input.resetToken(), 5, 30, Duration.ofMinutes(15));
        tokens.confirmReset(input);
    }

    @GetMapping("/me")
    @Operation(summary = "Consultar o perfil, o negócio e o papel da conta")
    ProfileView profile(@AuthenticationPrincipal AccountPrincipal principal) {
        return accounts.profile(principal.userId());
    }

    @PostMapping("/legal/accept")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void acceptLegal(@AuthenticationPrincipal AccountPrincipal principal, @Valid @RequestBody LegalAcceptance input) {
        accounts.acceptLegal(principal.userId(), input);
    }

    @PatchMapping("/me")
    @Operation(summary = "Editar o nome ou solicitar a troca de e-mail com a senha atual")
    UserView updateProfile(@AuthenticationPrincipal AccountPrincipal principal,
                           @Valid @RequestBody ProfilePatch input, HttpServletRequest request) {
        if (input.email() != null && !input.email().isBlank()) {
            limit("email-request", request, principal.getName(), 5, 20, Duration.ofMinutes(15));
        }
        AccountTokens.ProfileUpdate result = tokens.updateProfile(principal, input);
        if (result.verification() != null) {
            mail.enqueue(result.verification());
        }
        return result.user();
    }

    @PostMapping("/me/email/confirm")
    @Operation(summary = "Confirmar a troca de e-mail com o token enviado ao novo endereço")
    UserView confirmEmail(@AuthenticationPrincipal AccountPrincipal principal,
                          @Valid @RequestBody EmailConfirmation input, HttpServletRequest request) {
        limit("email-confirm", request, principal.getName(), 5, 30, Duration.ofMinutes(15));
        return tokens.confirmEmail(principal, input);
    }

    @GetMapping("/me/business/address")
    BusinessAddressInput businessAddress(@AuthenticationPrincipal AccountPrincipal principal) {
        return accounts.businessAddress(principal.userId());
    }

    @PutMapping("/me/business/address")
    BusinessAddressInput updateBusinessAddress(@AuthenticationPrincipal AccountPrincipal principal,
                                               @Valid @RequestBody BusinessAddressInput input) {
        return accounts.updateBusinessAddress(principal.userId(), input);
    }

    @GetMapping("/me/business")
    BusinessSettings businessSettings(@AuthenticationPrincipal AccountPrincipal principal) {
        return accounts.businessSettings(principal.userId());
    }

    @PutMapping("/me/business")
    BusinessSettings updateBusinessSettings(@AuthenticationPrincipal AccountPrincipal principal,
                                            @Valid @RequestBody BusinessSettingsInput input) {
        return accounts.updateBusinessSettings(principal.userId(), input);
    }

    @GetMapping("/me/stats")
    @Operation(summary = "Consultar a contagem de orçamentos publicados")
    Stats stats(@AuthenticationPrincipal AccountPrincipal principal) {
        return accounts.stats(principal.userId());
    }

    private SessionView startSession(AuthService.Authenticated authenticated, HttpServletRequest request,
                                     HttpServletResponse response) {
        request.getSession(true);
        request.changeSessionId();
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(
                authenticated.principal(), null, List.of()));
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context, request, response);
        csrfTokens.saveToken(null, request, response);
        return authenticated.view();
    }

    private void limit(String action, HttpServletRequest request, String account,
                       int accountLimit, int ipLimit, Duration period) {
        limits.check(action, request.getRemoteAddr(), AuthSupport.email(account), accountLimit, ipLimit, period);
    }

    record CsrfDetails(String headerName, String token) {
    }
}
