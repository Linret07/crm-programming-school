package org.example.crmprogrammingschool.service;

import lombok.RequiredArgsConstructor;
import org.example.crmprogrammingschool.dto.CreateManagerRequest;
import org.example.crmprogrammingschool.dto.ManagerResponse;
import org.example.crmprogrammingschool.model.Order;
import org.example.crmprogrammingschool.model.User;
import org.example.crmprogrammingschool.repository.UserRepository;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final MongoTemplate mongoTemplate;

    public List<ManagerResponse> getAllManagers() {
        return userRepository.findAll().stream()
                .map(this::mapToManagerResponse)
                .toList();
    }

    public Map<String, Object> createManager(CreateManagerRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Користувач із таким email вже існує");
        }

        String token = UUID.randomUUID().toString();

        User manager = User.builder()
                .email(email)
                .name(request.getName().trim())
                .surname(request.getSurname().trim())
                .role("MANAGER")
                .active(false)
                .banned(false)
                .activationToken(token)
                .build();

        User saved = userRepository.save(manager);

        return Map.of(
                "manager", mapToManagerResponse(saved),
                "activationToken", token
        );
    }

    public Map<String, String> generateActivationToken(String managerId) {
        User user = userRepository.findById(managerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Менеджера не знайдено"));

        String token = UUID.randomUUID().toString();
        user.setActivationToken(token);
        userRepository.save(user);

        return Map.of("activationToken", token);
    }

    public ManagerResponse setBanStatus(String managerId, boolean banned, User currentAdmin) {
        User user = userRepository.findById(managerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Менеджера не знайдено"));

        if (user.getEmail().equalsIgnoreCase(currentAdmin.getEmail())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Неможливо заблокувати власний обліковий запис");
        }

        user.setBanned(banned);
        return mapToManagerResponse(userRepository.save(user));
    }

    public Map<String, Long> getGlobalStatistics() {
        Map<String, Long> stats = new LinkedHashMap<>();
        stats.put("total", mongoTemplate.count(new Query(), Order.class));
        stats.put("New", countOrdersByStatus("New") + countNullStatus());
        stats.put("In work", countOrdersByStatus("In work"));
        stats.put("Agree", countOrdersByStatus("Agree"));
        stats.put("Disagree", countOrdersByStatus("Disagree"));
        stats.put("Dubbing", countOrdersByStatus("Dubbing"));
        return stats;
    }

    private ManagerResponse mapToManagerResponse(User user) {
        Map<String, Long> personalStats = new LinkedHashMap<>();
        personalStats.put("total", countByManager(user.getEmail(), null));
        personalStats.put("In work", countByManager(user.getEmail(), "In work"));
        personalStats.put("Agree", countByManager(user.getEmail(), "Agree"));
        personalStats.put("Disagree", countByManager(user.getEmail(), "Disagree"));
        personalStats.put("Dubbing", countByManager(user.getEmail(), "Dubbing"));

        return ManagerResponse.builder()
                .id(user.getId())
                .email(user.getEmail())
                .name(user.getName())
                .surname(user.getSurname())
                .role(user.getRole())
                .active(user.isActive())
                .banned(user.isBanned())
                .lastLogin(user.getLastLogin())
                .statistic(personalStats)
                .build();
    }

    private long countOrdersByStatus(String status) {
        Query query = new Query(Criteria.where("status").is(status));
        return mongoTemplate.count(query, Order.class);
    }

    private long countNullStatus() {
        Query query = new Query(Criteria.where("status").is(null));
        return mongoTemplate.count(query, Order.class);
    }

    private long countByManager(String email, String status) {
        Criteria criteria = Criteria.where("manager").is(email);
        if (status != null) {
            criteria = criteria.and("status").is(status);
        }
        return mongoTemplate.count(new Query(criteria), Order.class);
    }
}
