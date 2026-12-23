package com.example.digital_fit.dto.Auth;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class BorrarCuentaDTO {

    @NotBlank
    private String password;
}
