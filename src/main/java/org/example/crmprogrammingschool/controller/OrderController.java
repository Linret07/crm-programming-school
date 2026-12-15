package org.example.crmprogrammingschool.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.crmprogrammingschool.dto.CommentRequest;
import org.example.crmprogrammingschool.dto.OrderFilterRequest;
import org.example.crmprogrammingschool.dto.OrderUpdateRequest;
import org.example.crmprogrammingschool.model.Order;
import org.example.crmprogrammingschool.model.User;
import org.example.crmprogrammingschool.service.OrderService;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @GetMapping
    public ResponseEntity<Page<Order>> getOrders(
            @ModelAttribute OrderFilterRequest filter,
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(orderService.getOrders(filter, currentUser));
    }

    @PostMapping("/{id}/comments")
    public ResponseEntity<Order> addComment(
            @PathVariable String id,
            @Valid @RequestBody CommentRequest request,
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(orderService.addComment(id, request.getText(), currentUser));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<Order> updateOrder(
            @PathVariable String id,
            @Valid @RequestBody OrderUpdateRequest request,
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(orderService.updateOrder(id, request, currentUser));
    }
}
