package com.example.digital_fit.model.Auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "fotos_perfil")
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class FotoPerfil {

    @Id
    @Column(name = "usuario_id")
    private Long usuarioId;

    @Column(nullable = false, columnDefinition = "text")
    private String datos;
}
