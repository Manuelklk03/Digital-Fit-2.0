package com.example.digital_fit.config.security;

import java.util.Set;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Tope de escrituras por usuario y minuto en toda la API, para que una cuenta no pueda llenar la base de datos.
 * El acceso y el registro tienen sus propios límites.
 */
@Configuration
public class LimiteEscrituraConfig implements WebMvcConfigurer {

    static final int ESCRITURAS_POR_MINUTO = 60;
    private static final Set<String> ESCRITURAS = Set.of("POST", "PUT", "PATCH", "DELETE");

    // instancia propia: así no depende de que el servicio esté en el contexto (pruebas de controlador)
    private final RateLimiterAccionUsuarioService limitador = new RateLimiterAccionUsuarioService();

    @Override
    public void addInterceptors(InterceptorRegistry registro) {
        registro.addInterceptor(interceptor()).addPathPatterns("/api/**").excludePathPatterns("/api/auth/**");
    }

    HandlerInterceptor interceptor() {
        return new HandlerInterceptor() {
            @Override
            public boolean preHandle(HttpServletRequest peticion, HttpServletResponse respuesta, Object destino) {
                if (ESCRITURAS.contains(peticion.getMethod()) && peticion.getUserPrincipal() != null) {
                    limitador.verificarYRegistrar("ESCRITURA", peticion.getUserPrincipal().getName(),
                            ESCRITURAS_POR_MINUTO, 60, "Has hecho demasiados cambios seguidos. Espera un momento.");
                }
                return true;
            }
        };
    }
}
