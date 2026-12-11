package com.example.digital_fit.repository.Explorar;

import java.util.Collection;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Enums.EstadoAvisoSitio;
import com.example.digital_fit.model.Explorar.AvisoSitio;

/**
 * Repositorio JPA para consultar, filtrar y moderar avisos de sitios sin verificar.
 */
@Repository
public interface AvisoSitioRepository extends JpaRepository<AvisoSitio, Long> {

    long countByAutorAndEstadoIn(Usuario autor, Collection<EstadoAvisoSitio> estados);

    List<AvisoSitio> findByEstadoIn(Collection<EstadoAvisoSitio> estados);

    List<AvisoSitio> findByEstadoInAndActividadIgnoreCase(Collection<EstadoAvisoSitio> estados, String actividad);

    Page<AvisoSitio> findByEstadoIn(Collection<EstadoAvisoSitio> estados, Pageable pageable);

    Page<AvisoSitio> findByEstadoInAndActividadIgnoreCase(
            Collection<EstadoAvisoSitio> estados,
            String actividad,
            Pageable pageable);

    Page<AvisoSitio> findByAutor(Usuario autor, Pageable pageable);

    Page<AvisoSitio> findByEstado(EstadoAvisoSitio estado, Pageable pageable);

    @Query("""
            SELECT a FROM AvisoSitio a
            WHERE EXISTS (
                SELECT r.id FROM ReporteAbusoAviso r WHERE r.aviso = a
            )
            """)
    Page<AvisoSitio> findReportados(Pageable pageable);

    @Query("""
            SELECT a FROM AvisoSitio a
            WHERE a.estado = :estado
              AND EXISTS (
                  SELECT r.id FROM ReporteAbusoAviso r WHERE r.aviso = a
              )
            """)
    Page<AvisoSitio> findReportadosPorEstado(@Param("estado") EstadoAvisoSitio estado, Pageable pageable);
}
