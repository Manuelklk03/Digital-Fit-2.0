package com.example.digital_fit.repository.Chat;

import java.time.Instant;
import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import com.example.digital_fit.model.Chat.MensajeChat;

public interface MensajeChatRepository extends JpaRepository<MensajeChat, Long> {

    @EntityGraph(attributePaths = "autor")
    List<MensajeChat> findTop100ByFechaAfterOrderByIdDesc(Instant desde);

    void deleteByFechaBefore(Instant limite);
}
