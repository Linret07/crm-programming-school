package org.example.crmprogrammingschool.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ActivateAccountRequest {
    @NotBlank(message = "Токен активації обов'язковий")
    private String token;

    @NotBlank(message = "Пароль обов'язковий")
    @Size(min = 5, message = "Пароль має містити щонайменше 5 символів")
    private String password;
}
