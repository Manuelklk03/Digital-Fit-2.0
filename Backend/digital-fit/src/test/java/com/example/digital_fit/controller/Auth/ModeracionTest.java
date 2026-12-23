package com.example.digital_fit.controller.Auth;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import org.junit.jupiter.api.Test;

import com.example.digital_fit.service.Entrenamientos.EntrenamientoComunidadService;
import com.example.digital_fit.service.Valoracion.ValoracionService;

class ModeracionTest {

    private final EntrenamientoComunidadService comunidad = mock(EntrenamientoComunidadService.class);
    private final ValoracionService valoraciones = mock(ValoracionService.class);
    private final ModeracionRestController controlador = new ModeracionRestController(comunidad, valoraciones);

    @Test
    void borraLoQueSeLePide() {
        controlador.publicacion(3L);
        controlador.valoracion(4L);

        verify(comunidad).moderar(3L);
        verify(valoraciones).moderar(4L);
    }
}
