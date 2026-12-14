package org.example.crmprogrammingschool.repository;

import org.example.crmprogrammingschool.model.Group;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface GroupRepository extends MongoRepository<Group, String> {
    boolean existsByNameIgnoreCase(String name);
}
