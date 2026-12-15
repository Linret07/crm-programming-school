package org.example.crmprogrammingschool.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CommentRequest {
    @NotBlank(message = "Текст коментаря не може бути порожнім")
    private String text;
}
