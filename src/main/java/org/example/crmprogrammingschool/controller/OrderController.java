package org.example.crmprogrammingschool.controller;

import lombok.RequiredArgsConstructor;
import org.example.crmprogrammingschool.dto.OrderFilterRequest;
import org.example.crmprogrammingschool.model.Order;
import org.example.crmprogrammingschool.model.User;
import org.example.crmprogrammingschool.service.OrderService;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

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
}
