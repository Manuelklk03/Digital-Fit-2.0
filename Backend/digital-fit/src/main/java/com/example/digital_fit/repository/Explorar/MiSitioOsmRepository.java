package com.example.digital_fit.repository.Explorar;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Enums.EstadoMiSitio;
import com.example.digital_fit.model.Enums.TipoElementoOsm;
import com.example.digital_fit.model.Explorar.AvisoSitio;
import com.example.digital_fit.model.Explorar.MiSitioOsm;

/**
 * Repositorio JPA para gestionar los sitios OpenStreetMap y avisos guardados por cada usuario.
 */
@Repository
public interface MiSitioOsmRepository extends JpaRepository<MiSitioOsm, Long> {

    Page<MiSitioOsm> findByUsuario(Usuario usuario, Pageable pageable);

    Page<MiSitioOsm> findByUsuarioAndEstado(Usuario usuario, EstadoMiSitio estado, Pageable pageable);

    Optional<MiSitioOsm> findByUsuarioAndOsmTipoAndOsmId(Usuario usuario, TipoElementoOsm osmTipo, Long osmId);

    boolean existsByUsuarioAndOsmTipoAndOsmId(Usuario usuario, TipoElementoOsm osmTipo, Long osmId);

    boolean existsByUsuarioAndAvisoSitio(Usuario usuario, AvisoSitio avisoSitio);

    boolean existsByUsuarioAndCentroBaseId(Usuario usuario, Long centroBaseId);

    boolean existsByUsuarioAndLugarBaseId(Usuario usuario, Long lugarBaseId);

    List<MiSitioOsm> findByAvisoSitio(AvisoSitio avisoSitio);

    /** Los sitios que otros guardaron a partir de sus avisos se conservan, marcados como obsoletos. */
    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("""
            update MiSitioOsm s set s.avisoSitio = null, s.referenciaObsoleta = true,
                s.motivoObsolescencia = 'El autor del aviso borró su cuenta'
            where s.usuario <> :autor
                and s.avisoSitio in (select a from AvisoSitio a where a.autor = :autor)
            """)
    void desvincularAvisosDe(
            @org.springframework.data.repository.query.Param("autor") com.example.digital_fit.model.Auth.Usuario autor);
}
