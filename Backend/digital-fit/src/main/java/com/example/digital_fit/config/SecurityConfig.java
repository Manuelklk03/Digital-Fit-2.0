package com.example.digital_fit.config;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.authentication.www.BasicAuthenticationFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.security.web.header.writers.StaticHeadersWriter;

import com.example.digital_fit.config.security.CsrfCookieFilter;
import com.example.digital_fit.config.security.LoginRateLimiterService;
import com.example.digital_fit.config.security.LoginRateLimitingFilter;
import com.example.digital_fit.config.security.SpaCsrfTokenRequestHandler;

import tools.jackson.databind.ObjectMapper;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Value("${SESSION_COOKIE_SECURE:false}")
    private boolean sessionCookieSecure;

    @Bean
    @SuppressWarnings({"java:S112", "java:S1130", "java:S3330"}) // Requiere HttpOnly=false para que Angular SPA lea la cookie XSRF-TOKEN
    public SecurityFilterChain filterChain(
            HttpSecurity http,
            @Autowired(required = false) LoginRateLimiterService rateLimiterService,
            @Autowired(required = false) ObjectMapper objectMapper,
            @Autowired(required = false) com.example.digital_fit.config.security.TurnstileService turnstile) throws Exception {

        CookieCsrfTokenRepository tokenRepository = CookieCsrfTokenRepository.withHttpOnlyFalse(); // NOSONAR: Necesario para SPA Angular
        tokenRepository.setCookiePath("/");
        tokenRepository.setCookieCustomizer(customizer -> customizer
                .secure(sessionCookieSecure)
                .sameSite("Lax"));

        if (rateLimiterService != null && objectMapper != null) {
            http.addFilterBefore(new LoginRateLimitingFilter(rateLimiterService, objectMapper, turnstile), UsernamePasswordAuthenticationFilter.class);
        }

        http
                .sessionManagement(sesion -> sesion
                        .maximumSessions(-1)
                        .sessionRegistry(sessionRegistry())
                        .expiredSessionStrategy(evento -> evento.getResponse()
                                .sendError(HttpStatus.UNAUTHORIZED.value(), "Sesión cerrada")))
                // La API responde 401: guardar la petición solo crearía sesiones a cualquiera.
                .requestCache(cache -> cache.disable())
                .cors(cors -> {
                })
                .csrf(csrf -> csrf
                        .csrfTokenRepository(tokenRepository)
                        .csrfTokenRequestHandler(new SpaCsrfTokenRequestHandler()))
                .addFilterAfter(new CsrfCookieFilter(), BasicAuthenticationFilter.class)
                .headers(headers -> headers
                        .contentTypeOptions(Customizer.withDefaults())
                        .frameOptions(frame -> frame.deny())
                        .referrerPolicy(referrer -> referrer.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                        .httpStrictTransportSecurity(hsts -> hsts.includeSubDomains(true).maxAgeInSeconds(31536000))
                        .addHeaderWriter(new StaticHeadersWriter("Permissions-Policy", "camera=(), microphone=(), geolocation=()")))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        // Todo lo relacionado con login, registro y usuario actual queda permitido
                        .requestMatchers("/api/auth/**").permitAll()


                        // Avisos de sitios sin verificar: lectura pública visible para todos; /mios y mutaciones requieren sesión
                        .requestMatchers("/api/avisos-sitios/mios").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/avisos-sitios", "/api/avisos-sitios/{id:[0-9]+}").permitAll()

                        // Healthcheck de Docker/Compose: solo {"status":"UP"}, sin detalles
                        .requestMatchers("/actuator/health", "/actuator/health/**").permitAll()

                        // Panel admin protegido
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")

                        // El resto necesita sesión iniciada
                        .anyRequest().authenticated())
                .formLogin(form -> form
                        .loginProcessingUrl("/api/auth/login")
                        .usernameParameter("username")
                        .passwordParameter("password")
                        .successHandler((request, response, authentication) -> {
                            if (rateLimiterService != null) {
                                String ip = rateLimiterService.resolveClientIp(request);
                                rateLimiterService.recordSuccess(ip, authentication.getName());
                            }
                            response.setStatus(HttpStatus.OK.value());
                        })
                        .failureHandler((request, response, exception) -> {
                            if (rateLimiterService != null) {
                                String ip = rateLimiterService.resolveClientIp(request);
                                String username = request.getParameter("username");
                                rateLimiterService.recordFailure(ip, username);
                            }
                            if (exception instanceof org.springframework.security.authentication.DisabledException) {
                                // sendError pasaría por /error, que exige sesión y lo convertiría en 401.
                                response.setStatus(HttpStatus.LOCKED.value());
                                return;
                            }
                            response.sendError(HttpStatus.UNAUTHORIZED.value(), "Credenciales incorrectas");
                        })
                        .permitAll())
                .exceptionHandling(exception -> exception
                        .authenticationEntryPoint((request, response, authException) -> {
                            response.sendError(HttpStatus.UNAUTHORIZED.value(), "No autenticado");
                        }))
                .logout(logout -> logout
                        .logoutUrl("/api/auth/logout")
                        .logoutSuccessHandler((request, response, authentication) -> {
                            response.setStatus(HttpStatus.OK.value());
                        })
                        .permitAll());

        return http.build();
    }

    @Bean
    public org.springframework.security.core.session.SessionRegistry sessionRegistry() {
        return new org.springframework.security.core.session.SessionRegistryImpl();
    }

    @Bean
    public org.springframework.security.web.session.HttpSessionEventPublisher publicadorDeSesiones() {
        return new org.springframework.security.web.session.HttpSessionEventPublisher();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}