package org.example.crmprogrammingschool.service;

import lombok.RequiredArgsConstructor;
import org.example.crmprogrammingschool.dto.OrderFilterRequest;
import org.example.crmprogrammingschool.model.Order;
import org.example.crmprogrammingschool.model.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final MongoTemplate mongoTemplate;
    private static final int PAGE_SIZE = 25;

    public Page<Order> getOrders(OrderFilterRequest filter, User currentUser) {
        List<Criteria> criteriaList = new ArrayList<>();

        // Текстові поля (пошук за частковим збігом, case-insensitive)
        addRegexCriteria(criteriaList, "name", filter.getName());
        addRegexCriteria(criteriaList, "surname", filter.getSurname());
        addRegexCriteria(criteriaList, "email", filter.getEmail());
        addRegexCriteria(criteriaList, "phone", filter.getPhone());

        // Точні фільтри
        if (filter.getAge() != null) {
            criteriaList.add(Criteria.where("age").is(filter.getAge()));
        }
        addExactCriteria(criteriaList, "course", filter.getCourse());
        addExactCriteria(criteriaList, "course_format", filter.getCourseFormat());
        addExactCriteria(criteriaList, "course_type", filter.getCourseType());
        addExactCriteria(criteriaList, "status", filter.getStatus());
        addExactCriteria(criteriaList, "group", filter.getGroup());

        // Фільтрація за датою створення (рядок ISO формату YYYY-MM-DD...)
        if (StringUtils.hasText(filter.getStartDate()) || StringUtils.hasText(filter.getEndDate())) {
            Criteria dateCriteria = Criteria.where("created_at");
            if (StringUtils.hasText(filter.getStartDate())) {
                dateCriteria = dateCriteria.gte(filter.getStartDate());
            }
            if (StringUtils.hasText(filter.getEndDate())) {
                dateCriteria = dateCriteria.lte(filter.getEndDate() + "T23:59:59");
            }
            criteriaList.add(dateCriteria);
        }

        // Фільтр "Мої заявки"
        if (Boolean.TRUE.equals(filter.getMy()) && currentUser != null) {
            criteriaList.add(Criteria.where("manager").is(currentUser.getEmail()));
        }

        Query query = new Query();
        if (!criteriaList.isEmpty()) {
            query.addCriteria(new Criteria().andOperator(criteriaList.toArray(new Criteria[0])));
        }

        long total = mongoTemplate.count(query, Order.class);

        // Налаштування сортування (наприклад: "-id" -> DESC по id, "name" -> ASC по name)
        Sort sort = parseSort(filter.getSort());
        int pageIndex = Math.max(0, filter.getPage() - 1);
        PageRequest pageRequest = PageRequest.of(pageIndex, PAGE_SIZE, sort);

        query.with(pageRequest);
        List<Order> orders = mongoTemplate.find(query, Order.class);

        return new PageImpl<>(orders, pageRequest, total);
    }

    private void addRegexCriteria(List<Criteria> list, String field, String value) {
        if (StringUtils.hasText(value)) {
            list.add(Criteria.where(field).regex(Pattern.quote(value.trim()), "i"));
        }
    }

    private void addExactCriteria(List<Criteria> list, String field, String value) {
        if (StringUtils.hasText(value)) {
            list.add(Criteria.where(field).is(value.trim()));
        }
    }

    private Sort parseSort(String sortParam) {
        if (!StringUtils.hasText(sortParam)) {
            return Sort.by(Sort.Direction.DESC, "id");
        }
        boolean desc = sortParam.startsWith("-");
        String field = desc ? sortParam.substring(1) : sortParam;

        // Мапінг camelCase параметрів фронтенду на назви полів у MongoDB
        if ("courseFormat".equals(field)) field = "course_format";
        if ("courseType".equals(field)) field = "course_type";
        if ("createdAt".equals(field)) field = "created_at";

        return Sort.by(desc ? Sort.Direction.DESC : Sort.Direction.ASC, field);
    }
}
