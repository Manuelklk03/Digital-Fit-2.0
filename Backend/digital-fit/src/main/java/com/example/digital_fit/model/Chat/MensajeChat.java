package com.example.digital_fit.model.Chat;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

import org.hibernate.annotations.BatchSize;

import com.example.digital_fit.model.Auth.Usuario;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "mensajes_chat")
public class MensajeChat {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "autor_id", nullable = false)
    private Usuario autor;

    /** Vacío en el chat general. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "destinatario_id")
    private Usuario destinatario;

    @Column(nullable = false, length = 500)
    private String texto;

    @Column(nullable = false)
    private Instant fecha;

    /** Solo cuenta en los privados: el destinatario ya ha abierto la conversación. */
    @Column(nullable = false)
    private boolean leido;

    /** Usuarios que lo han denunciado; cada uno cuenta una vez. */
    @ElementCollection
    @CollectionTable(name = "mensajes_chat_denuncias", joinColumns = @JoinColumn(name = "mensaje_id"))
    @Column(name = "usuario_id", nullable = false)
    @BatchSize(size = 100)
    private Set<Long> denunciantes = new HashSet<>();
}
