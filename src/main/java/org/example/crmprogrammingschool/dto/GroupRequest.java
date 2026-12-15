package org.example.crmprogrammingschool.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class GroupRequest {
    @NotBlank(message = "Назва групи обов'язкова")
    private String name;
}
