package com.oficioflow.api;

import java.sql.SQLException;
import java.util.Map;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
@Order(Ordered.LOWEST_PRECEDENCE)
class ApiValidationErrors {
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail invalidBody(MethodArgumentNotValidException error) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Confira os campos enviados.");
        problem.setProperty("code", "VALIDATION_ERROR");
        problem.setProperty("errors", error.getBindingResult().getFieldErrors().stream().map(field ->
                Map.of("field", field.getField(), "message",
                        field.getDefaultMessage() == null ? "Valor inválido." : field.getDefaultMessage())).toList());
        return problem;
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ProblemDetail integrity(DataIntegrityViolationException error) {
        if (error.getMostSpecificCause() instanceof SQLException cause) {
            if ("23505".equals(cause.getSQLState())) {
                return problem(HttpStatus.CONFLICT, "DUPLICATE_RECORD", "Já existe um registro com esses dados.");
            }
            if ("23503".equals(cause.getSQLState())) {
                return problem(HttpStatus.CONFLICT, "REFERENCE_CONFLICT", "Um registro relacionado mudou durante a operação.");
            }
            if ("23514".equals(cause.getSQLState())) {
                return problem(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Os dados enviados não atendem às regras do cadastro.");
            }
        }
        return problem(HttpStatus.INTERNAL_SERVER_ERROR, "PERSISTENCE_ERROR", "Falha ao gravar os dados.");
    }

    private static ProblemDetail problem(HttpStatus status, String code, String detail) {
        ProblemDetail result = ProblemDetail.forStatusAndDetail(status, detail);
        result.setProperty("code", code);
        return result;
    }
}
