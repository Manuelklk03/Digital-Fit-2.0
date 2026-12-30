package com.example.digital_fit.repository;

import org.springframework.data.jpa.repository.Query;
import java.util.Set;
import java.util.Collection;
import org.springframework.data.jpa.repository.JpaRepository;

import com.example.digital_fit.model.Auth.FotoPerfil;

public interface FotoPerfilRepository extends JpaRepository<FotoPerfil, Long> {
    /** Sin cargar las imágenes. */
    @Query("select f.usuarioId from FotoPerfil f where f.usuarioId in ?1")
    Set<Long> conFoto(Collection<Long> usuarioIds);
}
