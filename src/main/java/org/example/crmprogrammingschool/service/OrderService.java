package org.example.crmprogrammingschool.service;

import lombok.RequiredArgsConstructor;
import org.example.crmprogrammingschool.dto.OrderFilterRequest;
import org.example.crmprogrammingschool.dto.OrderUpdateRequest;
import org.example.crmprogrammingschool.model.Comment;
import org.example.crmprogrammingschool.model.Group;
import org.example.crmprogrammingschool.model.Order;
import org.example.crmprogrammingschool.model.User;
import org.example.crmprogrammingschool.repository.GroupRepository;
import org.example.crmprogrammingschool.repository.OrderRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final MongoTemplate mongoTemplate;
    private final OrderRepository orderRepository;
    private final GroupRepository groupRepository;
    private static final int PAGE_SIZE = 25;

    public Page<Order> getOrders(OrderFilterRequest filter, User currentUser) {
        Query query = buildFilterQuery(filter, currentUser);
        long total = mongoTemplate.count(query, Order.class);

        Sort sort = parseSort(filter.getSort());
        int pageIndex = Math.max(0, filter.getPage() - 1);
        PageRequest pageRequest = PageRequest.of(pageIndex, PAGE_SIZE, sort);

        query.with(pageRequest);
        List<Order> orders = mongoTemplate.find(query, Order.class);

        return new PageImpl<>(orders, pageRequest, total);
    }

    public List<Order> getAllFilteredOrders(OrderFilterRequest filter, User currentUser) {
        Query query = buildFilterQuery(filter, currentUser);
        query.with(parseSort(filter.getSort()));
        return mongoTemplate.find(query, Order.class);
    }

    private Query buildFilterQuery(OrderFilterRequest filter, User currentUser) {
        List<Criteria> criteriaList = new ArrayList<>();

        addRegexCriteria(criteriaList, "name", filter.getName());
        addRegexCriteria(criteriaList, "surname", filter.getSurname());
        addRegexCriteria(criteriaList, "email", filter.getEmail());
        addRegexCriteria(criteriaList, "phone", filter.getPhone());

        if (filter.getAge() != null) {
            criteriaList.add(Criteria.where("age").is(filter.getAge()));
        }
        addExactCriteria(criteriaList, "course", filter.getCourse());
        addExactCriteria(criteriaList, "course_format", filter.getCourseFormat());
        addExactCriteria(criteriaList, "course_type", filter.getCourseType());
        addExactCriteria(criteriaList, "status", filter.getStatus());
        addExactCriteria(criteriaList, "group", filter.getGroup());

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

        if (Boolean.TRUE.equals(filter.getMy()) && currentUser != null) {
            criteriaList.add(Criteria.where("manager").is(currentUser.getEmail()));
        }

        Query query = new Query();
        if (!criteriaList.isEmpty()) {
            query.addCriteria(new Criteria().andOperator(criteriaList.toArray(new Criteria[0])));
        }
        return query;
    }

    public Order addComment(String orderId, String text, User currentUser) {
        Order order = getOrderAndCheckAccess(orderId, currentUser);

        if (order.getComments() == null) {
            order.setComments(new ArrayList<>());
        }

        String authorName = currentUser.getName() + " " + currentUser.getSurname();
        order.getComments().add(new Comment(text.trim(), authorName, LocalDateTime.now()));

        if (order.getManager() == null) {
            order.setManager(currentUser.getEmail());
        }
        if (!StringUtils.hasText(order.getStatus()) || "New".equalsIgnoreCase(order.getStatus())) {
            order.setStatus("In work");
        }

        return orderRepository.save(order);
    }

    public Order updateOrder(String orderId, OrderUpdateRequest req, User currentUser) {
        Order order = getOrderAndCheckAccess(orderId, currentUser);

        if (req.getName() != null) order.setName(req.getName().trim());
        if (req.getSurname() != null) order.setSurname(req.getSurname().trim());
        if (req.getEmail() != null) order.setEmail(req.getEmail().trim());
        if (req.getPhone() != null) order.setPhone(req.getPhone().trim());
        if (req.getAge() != null) order.setAge(req.getAge());
        if (req.getCourse() != null) order.setCourse(req.getCourse());
        if (req.getCourseFormat() != null) order.setCourseFormat(req.getCourseFormat());
        if (req.getCourseType() != null) order.setCourseType(req.getCourseType());
        if (req.getSum() != null) order.setSum(req.getSum());
        if (req.getAlreadyPaid() != null) order.setAlreadyPaid(req.getAlreadyPaid());

        if (req.getGroup() != null) {
            String cleanGroup = req.getGroup().trim();
            order.setGroup(cleanGroup);
            if (StringUtils.hasText(cleanGroup) && !groupRepository.existsByNameIgnoreCase(cleanGroup)) {
                groupRepository.save(new Group(null, cleanGroup));
            }
        }

        if (req.getStatus() != null) {
            order.setStatus(req.getStatus());
            if ("New".equalsIgnoreCase(req.getStatus())) {
                order.setManager(null);
            } else if (order.getManager() == null) {
                order.setManager(currentUser.getEmail());
            }
        } else if (order.getManager() == null) {
            order.setManager(currentUser.getEmail());
        }

        return orderRepository.save(order);
    }

    private Order getOrderAndCheckAccess(String orderId, User currentUser) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Заявку не знайдено"));

        if (order.getManager() != null && !order.getManager().equals(currentUser.getEmail())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Ця заявка вже закріплена за іншим менеджером");
        }
        return order;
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

        if ("courseFormat".equals(field)) field = "course_format";
        if ("courseType".equals(field)) field = "course_type";
        if ("createdAt".equals(field)) field = "created_at";

        return Sort.by(desc ? Sort.Direction.DESC : Sort.Direction.ASC, field);
    }
}
