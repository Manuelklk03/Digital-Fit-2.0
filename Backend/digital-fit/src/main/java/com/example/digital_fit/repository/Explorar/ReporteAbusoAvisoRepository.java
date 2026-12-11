package com.example.digital_fit.repository.Explorar;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Explorar.AvisoSitio;
import com.example.digital_fit.model.Explorar.ReporteAbusoAviso;

/**
 * Repositorio JPA para gestionar reportes de abuso asociados a avisos de sitios.
 */
@Repository
public interface ReporteAbusoAvisoRepository extends JpaRepository<ReporteAbusoAviso, Long> {

    boolean existsByAvisoAndUsuario(AvisoSitio aviso, Usuario usuario);

    long countByAviso(AvisoSitio aviso);
}
