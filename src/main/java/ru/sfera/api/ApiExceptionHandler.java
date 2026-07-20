package ru.sfera.api;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;

@RestControllerAdvice
public class ApiExceptionHandler {
  public record ApiError(int status, String message, Instant timestamp) {}

  @ExceptionHandler(ResponseStatusException.class)
  ResponseEntity<ApiError> status(ResponseStatusException exception) {
    int status=exception.getStatusCode().value();
    String message=exception.getReason()==null?"Ошибка запроса":exception.getReason();
    return ResponseEntity.status(exception.getStatusCode()).body(new ApiError(status,message,Instant.now()));
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  ResponseEntity<ApiError> validation(MethodArgumentNotValidException exception) {
    String message=exception.getBindingResult().getFieldErrors().stream()
      .findFirst().map(error->"Поле «"+error.getField()+"»: "+error.getDefaultMessage())
      .orElse("Проверьте введённые данные");
    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new ApiError(400,message,Instant.now()));
  }
}
