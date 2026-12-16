package org.example.crmprogrammingschool.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.crmprogrammingschool.dto.CreateManagerRequest;
import org.example.crmprogrammingschool.dto.ManagerResponse;
import org.example.crmprogrammingschool.model.User;
import org.example.crmprogrammingschool.service.AdminService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/managers")
    public ResponseEntity<List<ManagerResponse>> getManagers() {
        return ResponseEntity.ok(adminService.getAllManagers());
    }

    @PostMapping("/managers")
    public ResponseEntity<?> createManager(@Valid @RequestBody CreateManagerRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createManager(request));
    }

    @PostMapping("/managers/{id}/activate-token")
    public ResponseEntity<?> generateToken(@PathVariable String id) {
        return ResponseEntity.ok(adminService.generateActivationToken(id));
    }

    @PatchMapping("/managers/{id}/ban")
    public ResponseEntity<ManagerResponse> banManager(
            @PathVariable String id,
            @AuthenticationPrincipal User currentAdmin) {
        return ResponseEntity.ok(adminService.setBanStatus(id, true, currentAdmin));
    }

    @PatchMapping("/managers/{id}/unban")
    public ResponseEntity<ManagerResponse> unbanManager(
            @PathVariable String id,
            @AuthenticationPrincipal User currentAdmin) {
        return ResponseEntity.ok(adminService.setBanStatus(id, false, currentAdmin));
    }

    @GetMapping("/statistics")
    public ResponseEntity<?> getStatistics() {
        return ResponseEntity.ok(adminService.getGlobalStatistics());
    }
}
