package com.example.digital_fit.model.Auth;

import com.example.digital_fit.model.Enums.Rol;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Entity
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "usuarios")
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String username;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    private Rol rol;

    @Column(name = "nombre_visible", length = 40)
    private String nombreVisible;

    @Column(length = 30)
    private String avatar;

    /** Lo pone un administrador: la cuenta no puede entrar. */
    @Column(nullable = false)
    private boolean bloqueado;

    /** El chat general solo avisa a quien lo activa. */
    @Column(name = "avisos_general", nullable = false)
    private boolean avisosGeneral;

    /** Último mensaje del general que ha visto, para contar los nuevos. */
    @Column(name = "general_visto", nullable = false)
    private long generalVisto;

    /** Vacío en las cuentas anteriores a los términos. */
    @Column(name = "terminos_aceptados")
    private java.time.Instant terminosAceptados;

    /** Lo que ven los demás usuarios. */
    public String getNombrePublico() {
        return nombreVisible != null ? nombreVisible : username;
    }
}
