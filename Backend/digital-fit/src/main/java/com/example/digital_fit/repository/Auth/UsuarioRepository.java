package com.example.digital_fit.repository.Auth;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.example.digital_fit.model.Auth.Usuario;

@Repository
public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByUsername(String username);

    Optional<Usuario> findByEmail(String email);
    Optional<Usuario> findFirstByEmailIgnoreCase(String email);

    boolean existsByUsernameIgnoreCaseAndIdNot(String username, Long id);

    boolean existsByNombreVisibleIgnoreCaseAndIdNot(String nombreVisible, Long id);

    boolean existsByNombreVisibleIgnoreCase(String nombreVisible);

    boolean existsByUsernameIgnoreCase(String username);
    boolean existsByEmailIgnoreCase(String email);

    java.util.List<Usuario> findTop50ByUsernameContainingIgnoreCaseOrNombreVisibleContainingIgnoreCaseOrderByUsername(
            String username, String nombreVisible);

    long countByRol(com.example.digital_fit.model.Enums.Rol rol);
}
