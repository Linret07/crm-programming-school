package org.example.crmprogrammingschool.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import lombok.Data;

@Data
public class OrderUpdateRequest {
    private String name;
    private String surname;

    @Email(message = "Некоректний формат email")
    private String email;

    private String phone;

    @Min(value = 1, message = "Вік має бути додатним числом")
    private Integer age;

    private String course;
    private String courseFormat;
    private String courseType;
    private String status;

    @Min(value = 0, message = "Сума не може бути від'ємною")
    private Integer sum;

    @Min(value = 0, message = "Сплачена сума не може бути від'ємною")
    private Integer alreadyPaid;

    private String group;
}
