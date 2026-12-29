package com.example.digital_fit.repository.Entrenamientos;

import com.example.digital_fit.model.Auth.Usuario;
import com.example.digital_fit.model.Entrenamientos.EjercicioPropio;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EjercicioPropioRepository extends JpaRepository<EjercicioPropio, Long> {

    List<EjercicioPropio> findByUsuarioOrderByNombre(Usuario usuario);

    long countByUsuario(Usuario usuario);
}
