package com.oficioflow.api.auth;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.parameters.Parameter;
import io.swagger.v3.oas.models.media.StringSchema;
import org.springdoc.core.customizers.OpenApiCustomizer;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.concurrent.ThreadPoolExecutor;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.servlet.DelegatingFilterProxyRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.web.filter.OncePerRequestFilter;

@Configuration
@EnableWebSecurity
class AuthSecurity {

    @Bean
    DelegatingFilterProxyRegistrationBean securityFilterRegistration() {
        var registration = new DelegatingFilterProxyRegistrationBean("springSecurityFilterChain");
        registration.setOrder(-100);
        registration.setDispatcherTypes(DispatcherType.REQUEST, DispatcherType.ASYNC, DispatcherType.ERROR);
        return registration;
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    HttpSessionSecurityContextRepository sessionContexts() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    CookieCsrfTokenRepository csrfTokens(@Value("${server.servlet.session.cookie.secure:false}") boolean secure) {
        CookieCsrfTokenRepository tokens = CookieCsrfTokenRepository.withHttpOnlyFalse();
        tokens.setCookieCustomizer(cookie -> cookie.sameSite("Lax").secure(secure));
        return tokens;
    }

    @Bean
    SecurityFilterChain security(HttpSecurity http, HttpSessionSecurityContextRepository contexts,
                                 CookieCsrfTokenRepository csrfTokens, UserRepository users, RememberedSessions rememberedSessions) {
        return http
                .securityContext(security -> security.securityContextRepository(contexts))
                .csrf(csrf -> csrf.csrfTokenRepository(csrfTokens)
                        .csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint((request, response, ex) ->
                                problem(response, 401, "Autenticação necessária."))
                        .accessDeniedHandler((request, response, ex) ->
                                problem(response, 403, "Acesso negado ou token CSRF ausente ou inválido.")))
                .authorizeHttpRequests(requests -> requests
                        .requestMatchers("/error", "/swagger-ui.html", "/swagger-ui/**",
                                "/v3/api-docs", "/v3/api-docs/**").permitAll()
                        .requestMatchers("/api/v1/auth/csrf", "/api/v1/auth/register", "/api/v1/auth/login",
                                "/api/v1/auth/password-reset/requests", "/api/v1/auth/password-reset/verify",
                                "/api/v1/auth/password-reset/confirm").permitAll()
                        .requestMatchers(HttpMethod.GET, WebAppController.PUBLIC_GET_PATHS).permitAll()
                        .requestMatchers(HttpMethod.HEAD, WebAppController.PUBLIC_GET_PATHS).permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/postal-codes/*").permitAll()
                        .anyRequest().authenticated())
                .addFilterBefore(new OncePerRequestFilter() {
                    @Override
                    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                                    FilterChain chain) throws ServletException, IOException {
                        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
                        if (auth != null && auth.getPrincipal() instanceof AccountPrincipal principal
                                && users.findById(principal.userId()).filter(principal::isCurrent).isEmpty()) {
                            new SecurityContextLogoutHandler()
                                    .logout(request, response, auth);
                        }
                        String path = request.getServletPath();
                        boolean canRestore = path.startsWith("/api/v1/") && !path.startsWith("/api/v1/auth/")
                                || path.equals("/api/v1/auth/logout");
                        if ((auth == null || auth instanceof AnonymousAuthenticationToken) && canRestore) {
                            rememberedSessions.read(request).filter(principal ->
                                    users.findById(principal.userId()).filter(principal::isCurrent).isPresent())
                                    .ifPresent(principal -> {
                                        request.getSession(true);
                                        request.changeSessionId();
                                        var restored = SecurityContextHolder.createEmptyContext();
                                        restored.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(
                                                principal, null, List.of()));
                                        SecurityContextHolder.setContext(restored);
                                        contexts.saveContext(restored, request, response);
                                    });
                        }
                        Authentication current = SecurityContextHolder.getContext().getAuthentication();
                        boolean legalRoute = path.equals("/api/v1/me") && request.getMethod().equals("GET")
                                || path.equals("/api/v1/legal/accept") || path.startsWith("/api/v1/auth/");
                        if (path.startsWith("/api/v1/") && !legalRoute && current != null
                                && current.getPrincipal() instanceof AccountPrincipal principal
                                && users.findById(principal.userId()).filter(User::hasAcceptedLegal).isEmpty()) {
                            problem(response, 428, "Leia e aceite os termos atualizados para continuar.");
                            return;
                        }
                        chain.doFilter(request, response);
                    }
                }, AuthorizationFilter.class)
                .build();
    }

    @Bean
    ThreadPoolTaskExecutor authMailExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(1);
        executor.setMaxPoolSize(2);
        executor.setQueueCapacity(64);
        executor.setThreadNamePrefix("auth-mail-");
        executor.setRejectedExecutionHandler(new ThreadPoolExecutor.AbortPolicy());
        return executor;
    }

    @Bean
    OpenApiCustomizer documentCsrfHeader() {
        return api -> api.getPaths().values().forEach(path -> path.readOperationsMap().forEach((method, operation) -> {
            switch (method) {
                case POST, PUT, PATCH, DELETE -> operation.addParametersItem(new Parameter()
                        .in("header").name("X-XSRF-TOKEN").schema(new StringSchema())
                        .description("Se o Swagger não enviar automaticamente, cole o token de GET /api/v1/auth/csrf."));
                default -> { }
            }
        }));
    }

    @Bean
    OpenAPI oficioOpenApi() {
        return new OpenAPI().info(new Info().title("Ofício API").version("v1")
                .description("Execute GET /api/v1/auth/csrf antes de uma escrita. "
                        + "Após cadastro ou login, execute novamente para renovar o token. "
                        + "O navegador envia a sessão por cookie."));
    }

    private static void problem(HttpServletResponse response, int status, String title) throws IOException {
        response.setStatus(status);
        response.setContentType("application/problem+json");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"status\":" + status + ",\"title\":\"" + title + "\"}");
    }
}
