package com.example.digital_fit.handler;

import java.net.URI;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import com.example.digital_fit.exception.DemasiadasPeticionesException;
import com.example.digital_fit.exception.EmailYaExisteException;
import com.example.digital_fit.exception.ErrorArgumentoException;
import com.example.digital_fit.exception.OperacionNoPermitida;
import com.example.digital_fit.exception.RecursoDuplicadoException;
import com.example.digital_fit.exception.RecursoNoEncontradoException;
import com.example.digital_fit.exception.ServicioExternoNoDisponibleException;
import com.example.digital_fit.exception.UsernameYaExiste;

/**
 * Manejador global de excepciones para la API REST.
 * Estandariza todas las respuestas de error bajo la especificación RFC 7807 (ProblemDetail).
 * Resuelve la deuda técnica P5.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(RecursoNoEncontradoException.class)
    public ProblemDetail handleRecursoNoEncontrado(RecursoNoEncontradoException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        problem.setTitle("Recurso no encontrado");
        problem.setType(URI.create("urn:problem-type:recurso-no-encontrado"));
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ProblemDetail handleNoResourceFound(NoResourceFoundException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, "Recurso no encontrado: " + ex.getResourcePath());
        problem.setTitle("Recurso no encontrado");
        problem.setType(URI.create("urn:problem-type:recurso-no-encontrado"));
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }

    @ExceptionHandler(UsernameYaExiste.class)
    public ProblemDetail handleUsernameYaExiste(UsernameYaExiste ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        problem.setTitle("Nombre de usuario no disponible");
        problem.setType(URI.create("urn:problem-type:username-duplicado"));
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }

    @ExceptionHandler(EmailYaExisteException.class)
    public ProblemDetail handleEmailYaExiste(EmailYaExisteException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        problem.setTitle("Correo electrónico duplicado");
        problem.setType(URI.create("urn:problem-type:email-duplicado"));
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }

    @ExceptionHandler(RecursoDuplicadoException.class)
    public ProblemDetail handleRecursoDuplicado(RecursoDuplicadoException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        problem.setTitle("Recurso duplicado");
        problem.setType(URI.create("urn:problem-type:recurso-duplicado"));
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }

    @ExceptionHandler(DemasiadasPeticionesException.class)
    public ResponseEntity<ProblemDetail> handleDemasiadasPeticiones(DemasiadasPeticionesException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS, ex.getMessage());
        problem.setTitle("Demasiadas peticiones");
        problem.setType(URI.create("urn:problem-type:demasiadas-peticiones"));
        problem.setProperty("timestamp", Instant.now());

        HttpHeaders headers = new HttpHeaders();
        if (ex.getRetryAfterSeconds() > 0) {
            headers.set("Retry-After", String.valueOf(ex.getRetryAfterSeconds()));
            problem.setProperty("retryAfterSeconds", ex.getRetryAfterSeconds());
        }
        return new ResponseEntity<>(problem, headers, HttpStatus.TOO_MANY_REQUESTS);
    }

    @ExceptionHandler(ServicioExternoNoDisponibleException.class)
    public ProblemDetail handleServicioExternoNoDisponible(ServicioExternoNoDisponibleException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.SERVICE_UNAVAILABLE, ex.getMessage());
        problem.setTitle("Servicio externo no disponible");
        problem.setType(URI.create("urn:problem-type:servicio-externo-no-disponible"));
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ProblemDetail handleMensajeNoLegible(HttpMessageNotReadableException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                HttpStatus.BAD_REQUEST,
                "El cuerpo de la petición es inválido o contiene valores no admitidos");
        problem.setTitle("Cuerpo de petición inválido");
        problem.setType(URI.create("urn:problem-type:argumento-invalido"));
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }

    @ExceptionHandler(OperacionNoPermitida.class)
    public ProblemDetail handleOperacionNoPermitida(OperacionNoPermitida ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, ex.getMessage());
        problem.setTitle("Operación no permitida");
        problem.setType(URI.create("urn:problem-type:operacion-no-permitida"));
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ProblemDetail handleAccessDenied(AccessDeniedException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, "Acceso denegado: no tienes permisos para este recurso");
        problem.setTitle("Acceso denegado");
        problem.setType(URI.create("urn:problem-type:acceso-denegado"));
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }

    @ExceptionHandler(ErrorArgumentoException.class)
    public ProblemDetail handleErrorArgumento(ErrorArgumentoException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
        problem.setTitle("Parámetro inválido");
        problem.setType(URI.create("urn:problem-type:argumento-invalido"));
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ProblemDetail handleMissingParam(MissingServletRequestParameterException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                HttpStatus.BAD_REQUEST,
                "Falta el parámetro obligatorio '" + ex.getParameterName() + "'");
        problem.setTitle("Parámetro obligatorio ausente");
        problem.setType(URI.create("urn:problem-type:parametro-requerido"));
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ProblemDetail handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                HttpStatus.BAD_REQUEST,
                "El parámetro '" + ex.getName() + "' tiene un formato inválido");
        problem.setTitle("Parámetro inválido");
        problem.setType(URI.create("urn:problem-type:argumento-invalido"));
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail handleValidacionesDTO(MethodArgumentNotValidException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Los datos enviados no superaron las validaciones requeridas");
        problem.setTitle("Error de validación");
        problem.setType(URI.create("urn:problem-type:validacion-datos"));
        problem.setProperty("timestamp", Instant.now());

        Map<String, String> erroresPorCampo = new HashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(error ->
                erroresPorCampo.put(error.getField(), error.getDefaultMessage())
        );
        problem.setProperty("errores", erroresPorCampo);

        return problem;
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ProblemDetail> handleMethodNotSupported(HttpRequestMethodNotSupportedException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                HttpStatus.METHOD_NOT_ALLOWED,
                ex.getMessage() != null ? ex.getMessage() : "Método HTTP no permitido"
        );
        problem.setTitle("Método no permitido");
        problem.setType(URI.create("urn:problem-type:metodo-no-permitido"));
        problem.setProperty("timestamp", Instant.now());

        HttpHeaders headers = new HttpHeaders();
        Set<HttpMethod> supportedMethods = ex.getSupportedHttpMethods();
        if (supportedMethods != null && !supportedMethods.isEmpty()) {
            headers.setAllow(supportedMethods);
        }
        return new ResponseEntity<>(problem, headers, HttpStatus.METHOD_NOT_ALLOWED);
    }

    /** El mensaje repite lo que escribió el cliente, saltos de línea incluidos: ni se registra ni se devuelve. */
    @ExceptionHandler({ org.springframework.data.core.PropertyReferenceException.class,
            org.springframework.dao.InvalidDataAccessApiUsageException.class })
    public ProblemDetail handleConsultaNoValida(Exception ex) {
        log.warn("Parámetros de consulta no válidos: {}", ex.getClass().getSimpleName());
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Parámetros de consulta no válidos");
        problem.setType(URI.create("urn:problem-type:consulta-no-valida"));
        return problem;
    }

    @ExceptionHandler(Exception.class)
    public ProblemDetail handleExcepcionGeneral(Exception ex) {
        log.error("Error no controlado en el servidor: {}", ex.getMessage(), ex);
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR, "Ha ocurrido un error interno en el servidor");
        problem.setTitle("Error interno del servidor");
        problem.setType(URI.create("urn:problem-type:error-interno"));
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }
}
