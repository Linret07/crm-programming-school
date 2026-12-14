package org.example.crmprogrammingschool.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "orders")
public class Order {
    @Id
    private String id;

    private String name;
    private String surname;
    private String email;
    private String phone;
    private Integer age;
    private String course;

    @Field("course_format")
    private String courseFormat;

    @Field("course_type")
    private String courseType;

    private String status;
    private Integer sum;

    @Field("alreadyPaid")
    private Integer alreadyPaid;

    @Field("created_at")
    private String createdAt;

    private String utm;
    private String msg;
    private String group;

    private String manager;

    private List<Comment> comments = new ArrayList<>();
}
