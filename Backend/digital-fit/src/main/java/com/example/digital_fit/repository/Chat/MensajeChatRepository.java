package com.example.digital_fit.repository.Chat;

import java.time.Instant;
import java.util.List;

import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.example.digital_fit.model.Chat.MensajeChat;

public interface MensajeChatRepository extends JpaRepository<MensajeChat, Long> {

    /** Solo el chat general: sin destinatario. */
    @EntityGraph(attributePaths = "autor")
    List<MensajeChat> findTop100ByDestinatarioIsNullAndFechaAfterOrderByIdDesc(Instant desde);

    @EntityGraph(attributePaths = "autor")
    @Query("select m from MensajeChat m where ((m.autor.id = ?1 and m.destinatario.id = ?2) "
            + "or (m.autor.id = ?2 and m.destinatario.id = ?1)) and m.fecha > ?3 order by m.id desc")
    List<MensajeChat> privados(Long uno, Long otro, Instant desde, Limit limite);

    @EntityGraph(attributePaths = "autor")
    List<MensajeChat> findTop50ByDenunciantesIsNotEmptyAndFechaAfterOrderByIdDesc(Instant desde);

    void deleteByFechaBefore(Instant limite);
}
