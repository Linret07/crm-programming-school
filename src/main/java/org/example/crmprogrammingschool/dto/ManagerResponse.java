package org.example.crmprogrammingschool.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.Map;

@Data
@Builder
@AllArgsConstructor
public class ManagerResponse {
    private String id;
    private String email;
    private String name;
    private String surname;
    private String role;
    private boolean active;
    private boolean banned;
    private LocalDateTime lastLogin;
    private Map<String, Long> statistic;
}
