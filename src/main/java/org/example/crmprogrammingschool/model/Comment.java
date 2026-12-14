package org.example.crmprogrammingschool.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class Comment {
    private String text;
    private String author; // Имя или фамилия менеджера
    private LocalDateTime createdAt;
}
