package com.example.digital_fit.model.Explorar;

import java.time.LocalDateTime;

import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Enums.EstadoAvisoSitio;
import com.example.digital_fit.model.Enums.TipoElementoOsm;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;

/**
 * Aviso comunitario sobre un sitio deportivo que falta en OpenStreetMap.
 * Posee identidad y ciclo de vida propios («Sin verificar» mientras no se resuelva
 * contra un objeto OSM verificado) y nunca inventa un osmId ficticio.
 */
@Data
@ToString(exclude = { "autor", "moderadoPor", "avisoDuplicadoDe" })
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "avisos_sitios")
public class AvisoSitio {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario autor;

    @Column(nullable = false, length = 120)
    private String nombre;

    @Column(nullable = false, length = 32)
    private String actividad;

    @Column(nullable = false)
    private Double latitud;

    @Column(nullable = false)
    private Double longitud;

    @Column(name = "direccion_aproximada", length = 255)
    private String direccionAproximada;

    @Column(name = "nota_autor", length = 500)
    private String notaAutor;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private EstadoAvisoSitio estado = EstadoAvisoSitio.SIN_VERIFICAR;

    @Column(name = "nota_osm_url", length = 500)
    private String notaOsmUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "osm_resuelto_tipo", length = 16)
    private TipoElementoOsm osmResueltoTipo;

    @Column(name = "osm_resuelto_id")
    private Long osmResueltoId;

    @ManyToOne
    @JoinColumn(name = "aviso_duplicado_de_id")
    private AvisoSitio avisoDuplicadoDe;

    @ManyToOne
    @JoinColumn(name = "moderado_por_id")
    private Usuario moderadoPor;

    @Column(name = "comentario_moderacion", length = 500)
    private String comentarioModeracion;

    @Column(name = "fecha_moderacion")
    private LocalDateTime fechaModeracion;

    @Column(name = "fecha_resolucion")
    private LocalDateTime fechaResolucion;

    @Column(name = "fecha_creacion", nullable = false)
    private LocalDateTime fechaCreacion;

    @PrePersist
    protected void inicializarCamposPorDefecto() {
        if (this.fechaCreacion == null) {
            this.fechaCreacion = LocalDateTime.now();
        }
        if (this.estado == null) {
            this.estado = EstadoAvisoSitio.SIN_VERIFICAR;
        }
    }
}
