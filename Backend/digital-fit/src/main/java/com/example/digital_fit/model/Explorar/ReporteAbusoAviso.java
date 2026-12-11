package com.example.digital_fit.model.Explorar;

import java.time.LocalDateTime;

import com.example.digital_fit.model.Auth.Usuario;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;

/**
 * Reporte de abuso enviado por un usuario autenticado sobre un aviso abierto.
 * Garantiza como máximo un reporte por usuario y aviso.
 */
@Data
@ToString(exclude = { "aviso", "usuario" })
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(
        name = "reportes_abuso_aviso",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_reporte_abuso_aviso_usuario",
                        columnNames = { "aviso_id", "usuario_id" }
                )
        }
)
public class ReporteAbusoAviso {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "aviso_id", nullable = false)
    private AvisoSitio aviso;

    @ManyToOne
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @Column(nullable = false, length = 300)
    private String motivo;

    @Column(name = "fecha_creacion", nullable = false)
    private LocalDateTime fechaCreacion;

    @PrePersist
    protected void asignarFechaCreacionSiAusente() {
        if (this.fechaCreacion == null) {
            this.fechaCreacion = LocalDateTime.now();
        }
    }
}
