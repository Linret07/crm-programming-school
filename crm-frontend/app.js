let currentPage = 1;
let currentSort = '-id';
let totalPages = 1;
let filterTimeout = null;
let loadedOrders = [];
let expandedOrderId = null;

// Екрани
const loginView = document.getElementById('login-view');
const activateView = document.getElementById('activate-view');
const crmView = document.getElementById('crm-view');
const ordersPage = document.getElementById('orders-page');
const adminPage = document.getElementById('admin-page');

const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const activateForm = document.getElementById('activate-form');
const activateMsg = document.getElementById('activate-msg');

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

    showOrdersPage();
}

function showOrdersPage() {
    const user = getUser();
    ordersPage.classList.remove('hidden');
    adminPage.classList.add('hidden');
    document.getElementById('btn-back-orders').classList.add('hidden');
    document.getElementById('btn-admin-panel').classList.toggle('hidden', user?.role !== 'ADMIN');
    loadGroups();
    loadOrders();
}

function showAdminPage() {
    ordersPage.classList.add('hidden');
    adminPage.classList.remove('hidden');
    document.getElementById('btn-admin-panel').classList.add('hidden');
    document.getElementById('btn-back-orders').classList.remove('hidden');
    loadAdminData();
}

// Навігація
document.getElementById('go-to-activate').addEventListener('click', (e) => {
    e.preventDefault();
    showActivate();
});
document.getElementById('go-to-login').addEventListener('click', (e) => {
    e.preventDefault();
    showLogin();
});
document.getElementById('btn-admin-panel').addEventListener('click', showAdminPage);
document.getElementById('btn-back-orders').addEventListener('click', showOrdersPage);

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
        if (!res.ok) throw new Error(data.message || 'Невірний email або пароль');
        saveAuth(data);
        showCRM();
    } catch (err) {
        loginError.textContent = err.message;
        loginError.classList.remove('hidden');
    }
});

// Активація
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
        if (!res.ok) throw new Error(data.message || 'Помилка активації');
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

// Закриття модалок
document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.close).classList.add('hidden');
    });
});

// Фільтри
function buildQueryParams(includePage = true) {
    const params = new URLSearchParams();
    if (includePage) params.set('page', currentPage);
    if (currentSort) params.set('sort', currentSort);

    const fields = {
        name: 'f-name', surname: 'f-surname', email: 'f-email',
        phone: 'f-phone', age: 'f-age', course: 'f-course',
        courseFormat: 'f-format', courseType: 'f-type', status: 'f-status',
        group: 'f-group', startDate: 'f-start-date', endDate: 'f-end-date'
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

// Завантаження груп (у фільтр і в datalist для модалки)
async function loadGroups() {
    try {
        const groups = await apiRequest('/groups');
        const select = document.getElementById('f-group');
        const datalist = document.getElementById('groups-datalist');
        const currentVal = select.value;

        select.innerHTML = '<option value="">Усі групи</option>';
        datalist.innerHTML = '';

        groups.forEach(g => {
            const opt = document.createElement('option');
            opt.value = g.name;
            opt.textContent = g.name;
            select.appendChild(opt);

            const dlOpt = document.createElement('option');
            dlOpt.value = g.name;
            datalist.appendChild(dlOpt);
        });
        select.value = currentVal;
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
        loadedOrders = data.content || [];
        totalPages = Math.max(1, data.totalPages || 1);

        countEl.textContent = `Знайдено заявок: ${data.totalElements ?? loadedOrders.length} | Сторінка ${currentPage} із ${totalPages}`;
        renderOrders(loadedOrders);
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

    const user = getUser();
    let html = '';

    orders.forEach(o => {
        const statusText = o.status || 'New';
        const shortDate = o.createdAt ? o.createdAt.substring(0, 10) : '';
        html += `
            <tr class="order-row" data-id="${o.id}">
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

        if (expandedOrderId === o.id) {
            const comments = (o.comments || []).map(c => `
                <div class="comment-item">
                    <div>${c.text}</div>
                    <div class="comment-meta">${c.author || ''} • ${c.createdAt ? c.createdAt.substring(0, 16).replace('T', ' ') : ''}</div>
                </div>
            `).join('') || '<p class="hint">Коментарів ще немає.</p>';

            const canEdit = !o.manager || o.manager === user?.surname || user?.role === 'ADMIN';

            html += `
                <tr class="details-row">
                    <td colspan="15">
                        <div class="details-wrapper">
                            <div class="comments-block">
                                <h4>Коментарі</h4>
                                ${comments}
                                ${canEdit ? `
                                    <form class="comment-form" data-order-id="${o.id}">
                                        <input type="text" placeholder="Додати коментар..." required>
                                        <button type="submit" class="btn-primary" style="width:auto;">Додати</button>
                                    </form>
                                ` : '<p class="hint">Ви не можете коментувати чужу заявку.</p>'}
                            </div>
                            <div class="order-actions">
                                ${canEdit ? `<button class="btn-secondary btn-edit-order" data-order-id="${o.id}">Редагувати заявку</button>` : ''}
                            </div>
                        </div>
                    </td>
                </tr>
            `;
        }
    });

    tbody.innerHTML = html;

    // Клік по рядку — розкрити / згорнути
    tbody.querySelectorAll('.order-row').forEach(row => {
        row.addEventListener('click', () => {
            const id = row.dataset.id;
            expandedOrderId = (expandedOrderId === id) ? null : id;
            renderOrders(loadedOrders);
        });
    });

    // Додавання коментаря
    tbody.querySelectorAll('.comment-form').forEach(form => {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const orderId = form.dataset.orderId;
            const text = form.querySelector('input').value.trim();
            if (!text) return;

            try {
                await apiRequest(`/orders/${orderId}/comments`, {
                    method: 'POST',
                    body: JSON.stringify({ text })
                });
                loadOrders();
            } catch (err) {
                alert(err.message);
            }
        });
    });

    // Відкриття модалки редагування
    tbody.querySelectorAll('.btn-edit-order').forEach(btn => {
        btn.addEventListener('click', () => {
            const order = loadedOrders.find(x => x.id === btn.dataset.orderId);
            if (order) openEditModal(order);
        });
    });
}

// Модалка редагування заявки
function openEditModal(o) {
    document.getElementById('edit-order-id').value = o.id;
    document.getElementById('edit-name').value = o.name || '';
    document.getElementById('edit-surname').value = o.surname || '';
    document.getElementById('edit-email').value = o.email || '';
    document.getElementById('edit-phone').value = o.phone || '';
    document.getElementById('edit-age').value = o.age ?? '';
    document.getElementById('edit-course').value = o.course || '';
    document.getElementById('edit-format').value = o.courseFormat || '';
    document.getElementById('edit-type').value = o.courseType || '';
    document.getElementById('edit-status').value = o.status || 'New';
    document.getElementById('edit-sum').value = o.sum ?? '';
    document.getElementById('edit-already-paid').value = o.alreadyPaid ?? '';
    document.getElementById('edit-group').value = o.group || '';
    document.getElementById('edit-order-error').classList.add('hidden');
    document.getElementById('edit-order-modal').classList.remove('hidden');
}

document.getElementById('edit-order-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('edit-order-id').value;
    const errEl = document.getElementById('edit-order-error');
    errEl.classList.add('hidden');

    const payload = {
        name: document.getElementById('edit-name').value.trim() || null,
        surname: document.getElementById('edit-surname').value.trim() || null,
        email: document.getElementById('edit-email').value.trim() || null,
        phone: document.getElementById('edit-phone').value.trim() || null,
        age: document.getElementById('edit-age').value ? Number(document.getElementById('edit-age').value) : null,
        course: document.getElementById('edit-course').value || null,
        courseFormat: document.getElementById('edit-format').value || null,
        courseType: document.getElementById('edit-type').value || null,
        status: document.getElementById('edit-status').value || null,
        sum: document.getElementById('edit-sum').value ? Number(document.getElementById('edit-sum').value) : null,
        alreadyPaid: document.getElementById('edit-already-paid').value ? Number(document.getElementById('edit-already-paid').value) : null,
        group: document.getElementById('edit-group').value.trim() || null
    };

    try {
        await apiRequest(`/orders/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload)
        });
        document.getElementById('edit-order-modal').classList.add('hidden');
        loadGroups();
        loadOrders();
    } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
    }
});

// Пагінація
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
            expandedOrderId = null;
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

// Сортування
document.querySelectorAll('th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
        const field = th.dataset.sort;
        currentSort = (currentSort === field) ? `-${field}` : field;
        currentPage = 1;
        loadOrders();
    });
});

// Реактивні фільтри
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

document.getElementById('btn-reset-filters').addEventListener('click', () => {
    document.querySelectorAll('.filters-grid input, .filters-grid select').forEach(el => el.value = '');
    document.getElementById('f-my').checked = false;
    currentSort = '-id';
    currentPage = 1;
    loadOrders();
});

document.getElementById('btn-export-excel').addEventListener('click', async () => {
    try {
        await downloadExcel(buildQueryParams(false));
    } catch (err) {
        alert(err.message);
    }
});

// --- АДМІН-ПАНЕЛЬ ---
async function loadAdminData() {
    try {
        const [stats, managers] = await Promise.all([
            apiRequest('/admin/statistics'),
            apiRequest('/admin/managers')
        ]);

        const statsEl = document.getElementById('admin-total-stats');
        const entries = Object.entries(stats || {});
        statsEl.innerHTML = entries.map(([label, val]) => `
            <div class="stat-card">
                <div class="stat-value">${val}</div>
                <div class="stat-label">${label}</div>
            </div>
        `).join('');

        const listEl = document.getElementById('managers-list');
        listEl.innerHTML = managers.map(m => {
            const st = m.stats || {};
            return `
                <div class="manager-card" data-id="${m.id}">
                    <h3>${m.name} ${m.surname}</h3>
                    <div class="manager-email">${m.email}</div>
                    <div class="manager-badges">
                        <span class="${m.active ? 'badge-active' : 'badge-pending'}">${m.active ? 'Активний' : 'Очікує активації'}</span>
                        ${m.banned ? '<span class="badge-banned">Заблокований</span>' : ''}
                    </div>
                    <div class="manager-stats-line">
                        Всього: <b>${st.total ?? 0}</b> |
                        In work: <b>${st['In work'] ?? 0}</b> |
                        Agree: <b>${st.Agree ?? 0}</b> |
                        Disagree: <b>${st.Disagree ?? 0}</b> |
                        Dubbing: <b>${st.Dubbing ?? 0}</b>
                    </div>
                    <div class="manager-actions">
                        <button class="btn-secondary btn-gen-token" data-id="${m.id}">Токен активації</button>
                        <button class="btn-danger-outline btn-toggle-ban" data-id="${m.id}" data-banned="${m.banned}">
                            ${m.banned ? 'Розблокувати' : 'Заблокувати'}
                        </button>
                    </div>
                    <div class="token-output"></div>
                </div>
            `;
        }).join('');

        listEl.querySelectorAll('.btn-gen-token').forEach(btn => {
            btn.addEventListener('click', async () => {
                try {
                    const res = await apiRequest(`/admin/managers/${btn.dataset.id}/activate-token`, { method: 'POST' });
                    const card = btn.closest('.manager-card');
                    card.querySelector('.token-output').innerHTML =
                        `<div class="token-box"><b>Токен:</b> ${res.token || res.activationToken || JSON.stringify(res)}</div>`;
                } catch (err) {
                    alert(err.message);
                }
            });
        });

        listEl.querySelectorAll('.btn-toggle-ban').forEach(btn => {
            btn.addEventListener('click', async () => {
                const isBanned = btn.dataset.banned === 'true';
                const endpoint = isBanned ? 'unban' : 'ban';
                try {
                    await apiRequest(`/admin/managers/${btn.dataset.id}/${endpoint}`, { method: 'PATCH' });
                    loadAdminData();
                } catch (err) {
                    alert(err.message);
                }
            });
        });
    } catch (err) {
        alert('Помилка завантаження адмін-панелі: ' + err.message);
    }
}

document.getElementById('btn-open-create-manager').addEventListener('click', () => {
    document.getElementById('create-manager-msg').classList.add('hidden');
    document.getElementById('create-manager-form').reset();
    document.getElementById('create-manager-modal').classList.remove('hidden');
});

document.getElementById('create-manager-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById('create-manager-msg');
    msgEl.className = 'error-msg hidden';

    const payload = {
        email: document.getElementById('m-email').value.trim(),
        name: document.getElementById('m-name').value.trim(),
        surname: document.getElementById('m-surname').value.trim()
    };

    try {
        await apiRequest('/admin/managers', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
        msgEl.textContent = 'Менеджера створено! Тепер згенеруйте для нього токен активації.';
        msgEl.className = 'error-msg success-msg';
        loadAdminData();
    } catch (err) {
        msgEl.textContent = err.message;
        msgEl.className = 'error-msg';
    }
});

// Старт додатку
if (getToken() && getUser()) {
    showCRM();
} else {
    showLogin();
}
