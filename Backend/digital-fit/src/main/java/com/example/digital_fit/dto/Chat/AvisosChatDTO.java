package com.example.digital_fit.dto.Chat;

import java.util.List;
import java.util.Set;

/** Lo que el menú necesita para avisar: los silenciados no cuentan. */
public record AvisosChatDTO(boolean general, long sinLeerGeneral, Set<Long> silenciados, List<SinLeerDTO> privados) {
}
