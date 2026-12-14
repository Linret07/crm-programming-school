package org.example.crmprogrammingschool.repository;

import org.example.crmprogrammingschool.model.Order;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface OrderRepository extends MongoRepository<Order, String> {
}
