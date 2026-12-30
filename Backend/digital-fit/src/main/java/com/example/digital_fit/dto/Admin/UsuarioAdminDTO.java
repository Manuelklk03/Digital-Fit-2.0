package com.example.digital_fit.dto.Admin;

import com.example.digital_fit.model.Enums.Rol;

/** Lo que ve un administrador para moderar: sin correo ni nada privado. */
public record UsuarioAdminDTO(Long id, String username, String nombreVisible, Rol rol, boolean bloqueado,
        boolean foto) {
}
