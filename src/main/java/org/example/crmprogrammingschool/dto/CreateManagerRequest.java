package org.example.crmprogrammingschool.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateManagerRequest {
    @NotBlank(message = "Email обов'язковий")
    @Email(message = "Некоректний формат email")
    private String email;

    @NotBlank(message = "Ім'я обов'язкове")
    private String name;

    @NotBlank(message = "Прізвище обов'язкове")
    private String surname;
}
