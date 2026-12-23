package com.example.digital_fit.dto.Auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CambiarPasswordDTO {

    @NotBlank
    private String actual;

    @NotBlank
    @Size(min = 6, max = 72)
    private String nueva;
}
