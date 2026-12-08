package com.csit321G5.Globai.exception;

import java.util.Map;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> handleLinkedRecord() {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("message", "This record is linked to other records, so the action cannot be completed."));
    }

    // Spring Boot 4 renders ResponseStatusException as a ProblemDetail ("detail"), but the
    // frontend reads "message". Without this handler every error showed "Something went wrong."
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handleStatus(ResponseStatusException e) {
        String message = e.getReason() == null ? "Something went wrong." : e.getReason();
        return ResponseEntity.status(e.getStatusCode()).body(Map.of("message", message));
    }
}