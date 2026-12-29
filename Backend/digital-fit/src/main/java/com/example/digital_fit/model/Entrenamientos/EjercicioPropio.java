package com.example.digital_fit.model.Entrenamientos;

import com.example.digital_fit.model.Auth.Usuario;
import jakarta.persistence.Column;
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
@Table(name = "ejercicios_propios")
public class EjercicioPropio {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @Column(nullable = false, length = 100)
    private String nombre;

    @Column(nullable = false, length = 30)
    private String musculo;

    @Column(length = 30)
    private String material;

    @Column(length = 1500)
    private String pasos;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String posturas;

    @Column(columnDefinition = "TEXT")
    private String miniatura;
}
