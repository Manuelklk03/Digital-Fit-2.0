package com.example.digital_fit.repository.Chat;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.example.digital_fit.model.Chat.Amistad;

public interface AmistadRepository extends JpaRepository<Amistad, Long> {

    @Query("select a from Amistad a where (a.solicitante.id = ?1 and a.destinatario.id = ?2) "
            + "or (a.solicitante.id = ?2 and a.destinatario.id = ?1)")
    Optional<Amistad> entre(Long uno, Long otro);

    @Query("select a from Amistad a join fetch a.solicitante join fetch a.destinatario "
            + "where a.solicitante.id = ?1 or a.destinatario.id = ?1")
    List<Amistad> de(Long usuarioId);
}
