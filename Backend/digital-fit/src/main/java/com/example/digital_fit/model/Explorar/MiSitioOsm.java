package com.example.digital_fit.model.Explorar;

import java.time.LocalDateTime;

import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Enums.EstadoMiSitio;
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
import jakarta.persistence.Transient;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;

/**
 * Asociación entre un usuario y un sitio de OpenStreetMap identificado por (osmTipo, osmId),
 * junto con su estado personal, nota privada e instantánea mínima servida desde el backend.
 */
@Data
@ToString(exclude = { "usuario", "avisoSitio" })
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(
        name = "mis_sitios_osm",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_mis_sitios_usuario_osm",
                        columnNames = { "usuario_id", "osm_tipo", "osm_id" }
                ),
                @UniqueConstraint(
                        name = "uk_mis_sitios_usuario_aviso",
                        columnNames = { "usuario_id", "aviso_sitio_id" }
                )
        }
)
public class MiSitioOsm {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @Enumerated(EnumType.STRING)
    @Column(name = "osm_tipo", nullable = true, length = 16)
    private TipoElementoOsm osmTipo;

    @Column(name = "osm_id", nullable = true)
    private Long osmId;

    @ManyToOne
    @JoinColumn(name = "aviso_sitio_id")
    private AvisoSitio avisoSitio;

    /** Centro o lugar del catálogo propio; solo una de las referencias está presente. */
    @Column(name = "centro_base_id")
    private Long centroBaseId;

    @Column(name = "lugar_base_id")
    private Long lugarBaseId;

    @Builder.Default
    @Column(name = "referencia_obsoleta", nullable = false)
    private boolean referenciaObsoleta = false;

    @Column(name = "motivo_obsolescencia", length = 255)
    private String motivoObsolescencia;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private EstadoMiSitio estado;

    @Column(name = "nota_privada", length = 1000)
    private String notaPrivada;

    @Column(name = "nombre_snapshot", nullable = false, length = 255)
    private String nombreSnapshot;

    @Column(name = "latitud_snapshot", nullable = false)
    private Double latitudSnapshot;

    @Column(name = "longitud_snapshot", nullable = false)
    private Double longitudSnapshot;

    @Column(name = "direccion_snapshot", length = 255)
    private String direccionSnapshot;

    @Column(name = "actividades_snapshot", length = 500)
    private String actividadesSnapshot;

    @Column(name = "acceso_snapshot", length = 64)
    private String accesoSnapshot;

    @Column(name = "fecha_actualizacion_osm", nullable = false)
    private LocalDateTime fechaActualizacionOsm;

    @Column(name = "fecha_creacion", nullable = false)
    private LocalDateTime fechaCreacion;

    @PrePersist
    protected void asignarFechaCreacionSiAusente() {
        if (this.fechaCreacion == null) {
            this.fechaCreacion = LocalDateTime.now();
        }
    }

    @Transient
    public ReferenciaOsm getReferenciaOsm() {
        if (osmTipo == null || osmId == null) {
            return null;
        }
        return new ReferenciaOsm(osmTipo, osmId);
    }

    public void asignarReferenciaOsm(ReferenciaOsm referencia) {
        if (referencia == null) {
            throw new IllegalArgumentException("La referencia OSM es obligatoria");
        }
        this.osmTipo = referencia.tipo();
        this.osmId = referencia.id();
    }
}
