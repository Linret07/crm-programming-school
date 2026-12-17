let currentPage = 1;
let currentSort = '-id';
let totalPages = 1;
let filterTimeout = null;

// Елементи інтерфейсу
const loginView = document.getElementById('login-view');
const activateView = document.getElementById('activate-view');
const crmView = document.getElementById('crm-view');

const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const activateForm = document.getElementById('activate-form');
const activateMsg = document.getElementById('activate-msg');

// Перемикання екранів
function showLogin(errorText = '') {
    loginView.classList.remove('hidden');
    activateView.classList.add('hidden');
    crmView.classList.add('hidden');
    if (errorText) {
        loginError.textContent = errorText;
        loginError.classList.remove('hidden');
    } else {
        loginError.classList.add('hidden');
    }
}

function showActivate() {
    loginView.classList.add('hidden');
    activateView.classList.remove('hidden');
    crmView.classList.add('hidden');
    activateMsg.classList.add('hidden');
}

function showCRM() {
    const user = getUser();
    if (!user) return showLogin();

    loginView.classList.add('hidden');
    activateView.classList.add('hidden');
    crmView.classList.remove('hidden');

    document.getElementById('current-user-info').textContent =
        `${user.name} ${user.surname} (${user.role})`;

    const adminBtn = document.getElementById('btn-admin-panel');
    if (user.role === 'ADMIN') {
        adminBtn.classList.remove('hidden');
    } else {
        adminBtn.classList.add('hidden');
    }

    loadGroups();
    loadOrders();
}

// Навігація між логіном та активацією
document.getElementById('go-to-activate').addEventListener('click', (e) => {
    e.preventDefault();
    showActivate();
});

document.getElementById('go-to-login').addEventListener('click', (e) => {
    e.preventDefault();
    showLogin();
});

// Логін
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.classList.add('hidden');

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    try {
        const res = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.message || 'Невірний email або пароль');
        }

        saveAuth(data);
        showCRM();
    } catch (err) {
        loginError.textContent = err.message;
        loginError.classList.remove('hidden');
    }
});

// Активація акаунту
activateForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    activateMsg.className = 'error-msg hidden';

    const token = document.getElementById('activate-token').value.trim();
    const password = document.getElementById('activate-password').value;

    try {
        const res = await fetch(`${API_BASE}/auth/activate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token, password })
        });
        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.message || 'Помилка активації');
        }

        activateMsg.textContent = data.message || 'Пароль встановлено! Можете увійти.';
        activateMsg.className = 'error-msg success-msg';
        activateForm.reset();
    } catch (err) {
        activateMsg.textContent = err.message;
        activateMsg.className = 'error-msg';
    }
});

// Вихід
document.getElementById('btn-logout').addEventListener('click', () => {
    clearAuth();
    showLogin();
});

// Збір параметрів фільтрів
function buildQueryParams(includePage = true) {
    const params = new URLSearchParams();
    if (includePage) params.set('page', currentPage);
    if (currentSort) params.set('sort', currentSort);

    const fields = {
        name: 'f-name',
        surname: 'f-surname',
        email: 'f-email',
        phone: 'f-phone',
        age: 'f-age',
        course: 'f-course',
        courseFormat: 'f-format',
        courseType: 'f-type',
        status: 'f-status',
        group: 'f-group',
        startDate: 'f-start-date',
        endDate: 'f-end-date'
    };

    Object.entries(fields).forEach(([key, id]) => {
        const val = document.getElementById(id).value.trim();
        if (val) params.set(key, val);
    });

    if (document.getElementById('f-my').checked) {
        params.set('my', 'true');
    }

    return params.toString();
}

// Завантаження списку груп у селект
async function loadGroups() {
    try {
        const groups = await apiRequest('/groups');
        const select = document.getElementById('f-group');
        select.innerHTML = '<option value="">Усі групи</option>';
        groups.forEach(g => {
            const opt = document.createElement('option');
            opt.value = g.name;
            opt.textContent = g.name;
            select.appendChild(opt);
        });
    } catch (err) {
        console.error('Помилка завантаження груп:', err);
    }
}

// Завантаження заявок
async function loadOrders() {
    const tbody = document.getElementById('orders-tbody');
    const countEl = document.getElementById('orders-count');
    countEl.textContent = 'Завантаження...';

    try {
        const data = await apiRequest(`/orders?${buildQueryParams(true)}`);
        const orders = data.content || [];
        totalPages = Math.max(1, data.totalPages || 1);

        countEl.textContent = `Знайдено заявок: ${data.totalElements ?? orders.length} | Сторінка ${currentPage} із ${totalPages}`;
        renderOrders(orders);
        renderPagination();
    } catch (err) {
        countEl.textContent = 'Помилка завантаження заявок';
        tbody.innerHTML = `<tr><td colspan="15" style="text-align:center;color:#b91c1c;">${err.message}</td></tr>`;
    }
}

function getStatusClass(status) {
    const s = (status || 'New').toLowerCase();
    if (s === 'in work') return 'status-inwork';
    if (s === 'agree') return 'status-agree';
    if (s === 'disagree') return 'status-disagree';
    if (s === 'dubbing') return 'status-dubbing';
    return 'status-new';
}

function renderOrders(orders) {
    const tbody = document.getElementById('orders-tbody');
    if (orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="15" style="text-align:center;">Заявок не знайдено</td></tr>';
        return;
    }

    tbody.innerHTML = orders.map(o => {
        const statusText = o.status || 'New';
        const shortDate = o.createdAt ? o.createdAt.substring(0, 10) : '';
        return `
            <tr>
                <td>${o.id ? o.id.slice(-6) : ''}</td>
                <td>${o.name || ''}</td>
                <td>${o.surname || ''}</td>
                <td>${o.email || ''}</td>
                <td>${o.phone || ''}</td>
                <td>${o.age ?? ''}</td>
                <td>${o.course || ''}</td>
                <td>${o.courseFormat || ''}</td>
                <td>${o.courseType || ''}</td>
                <td><span class="status-badge ${getStatusClass(statusText)}">${statusText}</span></td>
                <td>${o.sum ?? ''}</td>
                <td>${o.alreadyPaid ?? ''}</td>
                <td>${o.group || ''}</td>
                <td>${shortDate}</td>
                <td>${o.manager || ''}</td>
            </tr>
        `;
    }).join('');
}

// Пагінація з трьома крапками
function renderPagination() {
    const container = document.getElementById('pagination');
    container.innerHTML = '';

    const addBtn = (label, page, disabled = false, active = false) => {
        const btn = document.createElement('button');
        btn.className = `page-btn${active ? ' active' : ''}`;
        btn.textContent = label;
        btn.disabled = disabled;
        btn.addEventListener('click', () => {
            currentPage = page;
            loadOrders();
        });
        container.appendChild(btn);
    };

    const addDots = () => {
        const span = document.createElement('span');
        span.className = 'page-dots';
        span.textContent = '...';
        container.appendChild(span);
    };

    addBtn('<', currentPage - 1, currentPage <= 1);

    const pages = [];
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
            pages.push(i);
        }
    }

    let prev = 0;
    pages.forEach(p => {
        if (p - prev > 1) addDots();
        addBtn(String(p), p, false, p === currentPage);
        prev = p;
    });

    addBtn('>', currentPage + 1, currentPage >= totalPages);
}

// Сортування по заголовках таблиці
document.querySelectorAll('th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
        const field = th.dataset.sort;
        if (currentSort === field) {
            currentSort = `-${field}`;
        } else {
            currentSort = field;
        }
        currentPage = 1;
        loadOrders();
    });
});

// Реактивні фільтри з невеликою затримкою
document.querySelectorAll('.filters-grid input, .filters-grid select, #f-my').forEach(el => {
    const eventName = el.tagName === 'INPUT' && el.type === 'text' ? 'input' : 'change';
    el.addEventListener(eventName, () => {
        clearTimeout(filterTimeout);
        filterTimeout = setTimeout(() => {
            currentPage = 1;
            loadOrders();
        }, 300);
    });
});

// Скинути фільтри
document.getElementById('btn-reset-filters').addEventListener('click', () => {
    document.querySelectorAll('.filters-grid input, .filters-grid select').forEach(el => el.value = '');
    document.getElementById('f-my').checked = false;
    currentSort = '-id';
    currentPage = 1;
    loadOrders();
});

// Експорт в Excel
document.getElementById('btn-export-excel').addEventListener('click', async () => {
    try {
        await downloadExcel(buildQueryParams(false));
    } catch (err) {
        alert(err.message);
    }
});

// Старт додатку
if (getToken() && getUser()) {
    showCRM();
} else {
    showLogin();
}
