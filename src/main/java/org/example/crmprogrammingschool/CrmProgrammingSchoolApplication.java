package org.example.crmprogrammingschool;

import org.bson.BsonArray;
import org.bson.BsonValue;
import org.bson.Document;
import org.example.crmprogrammingschool.model.User;
import org.example.crmprogrammingschool.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.core.io.ClassPathResource;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

@SpringBootApplication
public class CrmProgrammingSchoolApplication {

    public static void main(String[] args) {
        SpringApplication.run(CrmProgrammingSchoolApplication.class, args);
    }

    @Bean
    CommandLineRunner importDump(MongoTemplate mongoTemplate) {
        return args -> {
            if (!mongoTemplate.collectionExists("orders") || mongoTemplate.getCollection("orders").countDocuments() == 0) {
                String raw = new String(new ClassPathResource("orders.dump").getInputStream().readAllBytes(), StandardCharsets.UTF_8);

                int start = raw.indexOf('[');
                int end = raw.lastIndexOf(']');
                String cleanJson = raw.substring(start, end + 1);

                BsonArray bsonArray = BsonArray.parse(cleanJson);
                List<Document> orders = new ArrayList<>();
                for (BsonValue value : bsonArray) {
                    orders.add(Document.parse(value.asDocument().toJson()));
                }

                mongoTemplate.insert(orders, "orders");
                System.out.println("УСПІШНО ІМПОРТОВАНО ЗАЯВОК: " + orders.size());
            } else {
                System.out.println("База вже заповнена. Заявок у колекції: " + mongoTemplate.getCollection("orders").countDocuments());
            }
        };
    }

    @Bean
    CommandLineRunner initAdmin(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        return args -> {
            if (!userRepository.existsByEmail("admin@gmail.com")) {
                User admin = User.builder()
                        .email("admin@gmail.com")
                        .password(passwordEncoder.encode("admin"))
                        .name("Admin")
                        .surname("Super")
                        .role("ADMIN")
                        .active(true)
                        .banned(false)
                        .build();
                userRepository.save(admin);
                System.out.println("СУПЕРАДМІНА СТВОРЕНО: admin@gmail.com / admin");
            } else {
                System.out.println("Суперадмін admin@gmail.com вже існує в базі.");
            }
        };
    }
}
