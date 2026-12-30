package com.example.digital_fit.dto.Chat;

import java.util.List;

public record AmigosDTO(List<AmigoDTO> amigos, List<AmigoDTO> recibidas, List<AmigoDTO> enviadas) {
}
