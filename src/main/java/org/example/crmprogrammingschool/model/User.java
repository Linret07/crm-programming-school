package org.example.crmprogrammingschool.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "users")
public class User {
    @Id
    private String id;

    @Indexed(unique = true)
    private String email;

    private String password;
    private String name;
    private String surname;

    private String role; // "ADMIN" или "MANAGER"
    private boolean active; // false, пока не активирован по токену
    private boolean banned; // статус блокировки админом

    private String activationToken;
    private LocalDateTime tokenExpiry;
    private LocalDateTime lastLogin;
}
