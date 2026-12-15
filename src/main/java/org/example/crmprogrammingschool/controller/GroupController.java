package org.example.crmprogrammingschool.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.crmprogrammingschool.dto.GroupRequest;
import org.example.crmprogrammingschool.model.Group;
import org.example.crmprogrammingschool.repository.GroupRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/groups")
@RequiredArgsConstructor
public class GroupController {

    private final GroupRepository groupRepository;

    @GetMapping
    public ResponseEntity<List<Group>> getAllGroups() {
        return ResponseEntity.ok(groupRepository.findAll());
    }

    @PostMapping
    public ResponseEntity<Group> createGroup(@Valid @RequestBody GroupRequest request) {
        String cleanName = request.getName().trim();
        if (groupRepository.existsByNameIgnoreCase(cleanName)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Група з такою назвою вже існує");
        }
        Group group = new Group();
        group.setName(cleanName);
        return ResponseEntity.status(HttpStatus.CREATED).body(groupRepository.save(group));
    }
}
