# CRM — Programming School

Повноцінна CRM-система для управління заявками студентів школи програмування з розмежуванням прав доступу (`ADMIN` / `MANAGER`), гнучкою фільтрацією, експортом у Excel, коментуванням, редагуванням та адмін-панеллю.

---

## 🛠 Стек технологій

- **Backend:** Java 17+, Spring Boot, Spring Security, JWT (Access/Refresh або Bearer token), Spring Data MongoDB, Apache POI (експорт у `.xlsx`)
- **Database:** MongoDB Atlas (`crm_school`)
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (без сторонніх фреймворків)
- **Tools:** Postman, Git/GitHub, IntelliJ IDEA / WebStorm

---

## 📁 Структура проєкту

```text
crm-programming-school/
├── src/main/java/org/example/crmprogrammingschool/
│   ├── controller/     # REST-контролери (AuthController, OrderController, GroupController, AdminController)
│   ├── dto/            # DTO для запитів і відповідей
│   ├── model/          # MongoDB-документи (User, Order, Group, Comment тощо)
│   ├── repository/     # Інтерфейси Spring Data MongoDB
│   ├── security/       # Конфігурація безпеки та JWT-фільтр
│   └── service/        # Бізнес-логіка (OrderService, AdminService, ExcelService, AuthService)
├── src/main/resources/
│   └── application.properties   # Конфігурація з використанням змінних оточення
├── crm-frontend/
│   ├── index.html      # Сторінки логіну, активації, заявок та адмін-панелі
│   ├── style.css       # Адаптивні стилі та модальні вікна
│   ├── api.js          # Клієнт до REST API, робота з JWT та завантаження Excel
│   └── app.js          # Клієнтська логіка фільтрів, пагінації, сортування, адмінки
├── postman/
│   └── crm-programming-school.postman_collection.json
└── README.md
---

## ✅ Швидка перевірка (Smoke Test) після клонування

Після запуску бекенду та фронтенду на новому комп’ютері виконайте ці 5 кроків:

1. **Авторизація (`ADMIN`):** увійдіть на `http://localhost:3000` під `admin@gmail.com` — має відкритися таблиця заявок (`Orders`) і кнопка переходу до адмін-панелі.
2. **Адмін-панель (`#admin`):** відкрийте панель керування, переконайтеся, що відображається глобальна статистика (`Global Orders Statistics`) і список менеджерів.
3. **Активація менеджера:** створіть тестового менеджера (або використайте існуючого), натисніть `ACTIVATE`, перейдіть за скопійованим посиланням `#activate/<token>` і встановіть пароль.
4. **Робота із заявками (`MANAGER`):** увійдіть під активованим менеджером — адмін-панель має бути прихована, а фільтри, пагінація, додавання коментаря, редагування заявки та експорт `XLS` мають працювати без помилок.
5. **API (Postman):** імпортуйте `postman/crm-programming-school.postman_collection.json`, виконайте `POST Login - Admin` (автоматично збереже `{{token}}`), а потім прожените `GET Orders`, `GET All Groups` і `GET Statistics` — усі мають повернути `200 OK`.
