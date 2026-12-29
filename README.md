# CRM — Programming School

Повноцінна CRM-система для управління заявками студентів школи програмування з розмежуванням прав доступу (`ADMIN` / `MANAGER`), гнучкою фільтрацією, сортуванням, пагінацією, експортом у Excel, коментуванням, редагуванням та адмін-панеллю.

---

## 🛠 Стек технологій

- **Backend:** Java 17+, Spring Boot, Spring Security, JWT (Bearer token), Spring Data MongoDB, Apache POI (експорт у `.xlsx`)
- **Database:** MongoDB Atlas (`Cluster0`, база `crm_school`, імпортовано 500 заявок)
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (без сторонніх фреймворків)
- **Tools:** Postman, Git/GitHub, IntelliJ IDEA / WebStorm / VS Code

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
├── pom.xml
└── README.md
```

---

## ⚙️ Змінні оточення

Перед запуском бекенду задайте змінні оточення (`MONGODB_URI` та `JWT_SECRET`). Самі значення в репозиторії не зберігаються — актуальні ключі оновлюються окремо та передаються ментору під час перевірки:

| Змінна | Опис |
|---|---|
| `MONGODB_URI` | Рядок підключення до MongoDB Atlas (`crm_school`) |
| `JWT_SECRET` | Секретний ключ для підпису JWT-токенів |

---

## 🚀 Локальний запуск

### 1. Запуск Backend (Spring Boot)

1. Клонуйте репозиторій:
   ```bash
   git clone <URL_ВАШОГО_РЕПОЗИТОРІЮ>
   cd crm-programming-school
   ```

2. Задайте змінні оточення (`MONGODB_URI` і `JWT_SECRET`):
   - **Windows (PowerShell):**
     ```powershell
     $env:MONGODB_URI="<MONGODB_URI>"
     $env:JWT_SECRET="<JWT_SECRET>"
     ```
   - **Linux / macOS:**
     ```bash
     export MONGODB_URI="<MONGODB_URI>"
     export JWT_SECRET="<JWT_SECRET>"
     ```
   *(Або додайте їх у Run Configuration в IntelliJ IDEA / VS Code).*

3. Запустіть застосунок:
   ```bash
   ./mvnw spring-boot:run
   ```
   *(Для Windows CMD: `mvnw.cmd spring-boot:run` — або запустіть `CrmProgrammingSchoolApplication.java` напряму з IDE).*

   Бекенд стартує на **`http://localhost:5000`**.

### 2. Запуск Frontend

Відкрийте папку `crm-frontend` через локальний сервер (щоб коректно працювали URL-параметри й запити):

- **Варіант 1 (Node.js):**
  ```bash
  cd crm-frontend
  npx serve -l 3000
  ```
- **Варіант 2 (Python):**
  ```bash
  cd crm-frontend
  python -m http.server 3000
  ```
- **Варіант 3 (VS Code):** розширення **Live Server** для `crm-frontend/index.html`.

Фронтенд буде доступний за адресою **`http://localhost:3000`**.

---

## 🔌 Основні запити (REST API)

Усі захищені запити потребують заголовка:
`Authorization: Bearer <token>`

### Auth
- `POST /api/auth/login` — авторизація (`ADMIN` / `MANAGER`) та отримання JWT-токена
- `POST /api/auth/activate` — активація акаунта / встановлення пароля за токеном

### Orders
- `GET /api/orders` — список заявок (підтримує `page`, `sort`, фільтри за полями та `my=true`)
- `PATCH /api/orders/{id}` — редагування заявки (поля, статус, сума, оплата, група)
- `POST /api/orders/{id}/comments` — додавання коментаря до заявки
- `GET /api/orders/excel` — експорт відфільтрованих заявок у файл `.xlsx`

### Groups
- `GET /api/groups` — отримання списку всіх груп

### Admin *(лише для ролі `ADMIN`)*
- `GET /api/admin/statistics` — глобальна статистика по заявках
- `GET /api/admin/managers` — список менеджерів із їхньою статистикою
- `POST /api/admin/managers` — створення нового менеджера
- `POST /api/admin/managers/{id}/activate-token` — генерація токена активації / відновлення пароля
- `PATCH /api/admin/managers/{id}/ban` — блокування менеджера
- `PATCH /api/admin/managers/{id}/unban` — розблокування менеджера

---

## ✅ Швидка перевірка (Smoke Test) після клонування

Після запуску бекенду та фронтенду на новому комп’ютері виконайте ці 5 кроків:

1. **Авторизація (`ADMIN`):** увійдіть на `http://localhost:3000` під `admin@gmail.com` — має відкритися таблиця заявок (`Orders`) і кнопка переходу до адмін-панелі.
2. **Адмін-панель (`#admin`):** відкрийте панель керування, переконайтеся, що відображається глобальна статистика (`Global Orders Statistics`) і список менеджерів.
3. **Активація менеджера:** створіть тестового менеджера (або використайте існуючого), натисніть `ACTIVATE`, перейдіть за скопійованим посиланням `#activate/<token>` і встановіть пароль.
4. **Робота із заявками (`MANAGER`):** увійдіть під активованим менеджером — адмін-панель має бути прихована, а фільтри, пагінація, додавання коментаря, редагування заявки та експорт `XLS` мають працювати без помилок.
5. **API (Postman):** імпортуйте `postman/crm-programming-school.postman_collection.json`, виконайте `POST Login - Admin` (автоматично збереже `{{token}}`), а потім прожените `GET Orders`, `GET All Groups` і `GET Statistics` — усі мають повернути `200 OK`.
