package com.example.digital_fit.config.security;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.repository.Auth.UsuarioRepository;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/** Quien no ha aceptado los términos solo puede entrar, salir, aceptarlos o borrar su cuenta. */
@Configuration
public class TerminosConfig implements WebMvcConfigurer {

    private final ObjectProvider<UsuarioRepository> usuarios;

    public TerminosConfig(ObjectProvider<UsuarioRepository> usuarios) {
        this.usuarios = usuarios;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registro) {
        registro.addInterceptor(interceptor()).addPathPatterns("/api/**").excludePathPatterns("/api/auth/**");
    }

    HandlerInterceptor interceptor() {
        return new HandlerInterceptor() {
            @Override
            public boolean preHandle(HttpServletRequest peticion, HttpServletResponse respuesta, Object destino) {
                var principal = peticion.getUserPrincipal();
                boolean borraSuCuenta = "DELETE".equals(peticion.getMethod())
                        && peticion.getRequestURI().endsWith("/api/cuenta");
                UsuarioRepository repositorio = usuarios.getIfAvailable();
                if (principal == null || borraSuCuenta || repositorio == null) {
                    return true;
                }
                if (repositorio.findByUsername(principal.getName())
                        .filter(u -> u.getTerminosAceptados() == null).isPresent()) {
                    throw new OperacionNoPermitida("Tienes que aceptar los términos de uso.");
                }
                return true;
            }
        };
    }
}
