package org.example.crmprogrammingschool.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.crmprogrammingschool.dto.ActivateAccountRequest;
import org.example.crmprogrammingschool.dto.AuthResponse;
import org.example.crmprogrammingschool.dto.LoginRequest;
import org.example.crmprogrammingschool.model.User;
import org.example.crmprogrammingschool.repository.UserRepository;
import org.example.crmprogrammingschool.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail()).orElse(null);

        if (user == null || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Невірний email або пароль"));
        }

        if (!user.isActive()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Акаунт ще не активовано"));
        }

        if (user.isBanned()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Ваш акаунт заблоковано адміністратором"));
        }

        user.setLastLogin(LocalDateTime.now());
        userRepository.save(user);

        String token = jwtService.generateToken(user.getEmail(), user.getRole());

        return ResponseEntity.ok(AuthResponse.builder()
                .token(token)
                .email(user.getEmail())
                .name(user.getName())
                .surname(user.getSurname())
                .role(user.getRole())
                .build());
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(@AuthenticationPrincipal User user) {
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(Map.of(
                "email", user.getEmail(),
                "name", user.getName(),
                "surname", user.getSurname(),
                "role", user.getRole()
        ));
    }

    @PostMapping("/activate")
    public ResponseEntity<?> activateAccount(@Valid @RequestBody ActivateAccountRequest request) {
        User user = userRepository.findByActivationToken(request.getToken()).orElse(null);

        if (user == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", "Недійсний або застарілий токен активації"));
        }

        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setActive(true);
        user.setActivationToken(null);
        userRepository.save(user);

        return ResponseEntity.ok(Map.of("message", "Пароль успішно встановлено. Тепер ви можете увійти в систему"));
    }
}
