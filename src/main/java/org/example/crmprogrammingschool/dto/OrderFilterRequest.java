package org.example.crmprogrammingschool.dto;

import lombok.Data;

@Data
public class OrderFilterRequest {
    private int page = 1; // За замовчуванням 1-ша сторінка (по 25 елементів)
    private String sort = "-id"; // За замовчуванням сортування за спаданням id

    private String name;
    private String surname;
    private String email;
    private String phone;
    private Integer age;
    private String course;
    private String courseFormat;
    private String courseType;
    private String status;
    private String group;
    private String startDate;
    private String endDate;
    private Boolean my;
}
