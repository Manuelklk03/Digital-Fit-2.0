package com.example.digital_fit.model.Entrenamientos;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Un ejercicio dentro de una rutina; el nombre y las imágenes están en la biblioteca de la web. */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Embeddable
public class EjercicioRutina {

    @Column(name = "ejercicio_id", nullable = false, length = 80)
    private String ejercicioId;

    @Column(nullable = false)
    private Integer series;

    @Column(nullable = false, length = 20)
    private String repeticiones;

    /** Segundos entre series; opcional. */
    @Column
    private Integer descanso;
}
