let currentPage = 1;
let currentSort = '-id';
let totalPages = 1;
let filterTimeout = null;
let loadedOrders = [];
let expandedOrderId = null;

const FILTER_FIELD_MAP = {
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

function readQueryParamsFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const page = parseInt(params.get('page'), 10);
    if (!isNaN(page) && page >= 1) {
        currentPage = page;
    }

    const order = params.get('order') || params.get('sort');
    if (order) {
        currentSort = order;
    }

    Object.entries(FILTER_FIELD_MAP).forEach(([key, id]) => {
        const el = document.getElementById(id);
        const val = params.get(key);
        if (el && val !== null) {
            el.value = val;
        }
    });

    const myCheckbox = document.getElementById('f-my');
    if (myCheckbox) {
        myCheckbox.checked = params.get('my') === 'true';
    }
}

function updateUrlQueryParams() {
    if (window.location.protocol === 'file:') return;

    const params = new URLSearchParams();
    params.set('page', String(currentPage));

    if (currentSort && currentSort !== '-id') {
        params.set('order', currentSort);
    }

    const filterQuery = buildQueryParams(false);
    if (filterQuery) {
        const filterParams = new URLSearchParams(filterQuery);
        filterParams.forEach((value, key) => {
            if (key !== 'page' && key !== 'sort') {
                params.set(key, value);
            }
        });
    }

    const newUrl = `${window.location.pathname}?${params.toString()}${window.location.hash}`;
    window.history.replaceState({}, '', newUrl);
}

const loginView = document.getElementById('login-view');
const activateView = document.getElementById('activate-view');
const crmView = document.getElementById('crm-view');
const ordersPage = document.getElementById('orders-page');
const adminPage = document.getElementById('admin-page');

const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const activateForm = document.getElementById('activate-form');
const activateMsg = document.getElementById('activate-msg');

function getActivationTokenFromUrl() {
    const queryToken = new URLSearchParams(window.location.search).get('token');
    if (queryToken) return queryToken.trim();

    const hash = window.location.hash || '';
    const match = hash.match(/^#activate\/(.+)$/);
    return match ? decodeURIComponent(match[1]).trim() : '';
}

function showLogin(errorText = '') {
    loginView.classList.remove('hidden');
    activateView.classList.add('hidden');
    crmView.classList.add('hidden');
    if (errorText) {
        loginError.textContent = errorText;
        loginError.className = 'error-msg';
    } else {
        loginError.classList.add('hidden');
    }
}

function showActivate(prefilledToken = '') {
    loginView.classList.add('hidden');
    activateView.classList.remove('hidden');
    crmView.classList.add('hidden');
    activateMsg.className = 'error-msg hidden';

    const tokenInput = document.getElementById('activate-token');
    const tokenFromUrl = prefilledToken || getActivationTokenFromUrl();
    if (tokenInput && tokenFromUrl) {
        tokenInput.value = tokenFromUrl;
    }
}

function showCRM() {
    const user = getUser();
    if (!user) return showLogin();

    loginView.classList.add('hidden');
    activateView.classList.add('hidden');
    crmView.classList.remove('hidden');

    document.getElementById('current-user-info').textContent =
        `${user.name || ''} ${user.surname || ''}`.trim();

    if (window.location.hash === '#admin' && user.role === 'ADMIN') {
        showAdminPage();
    } else {
        showOrdersPage();
    }
}

function showOrdersPage() {
    const user = getUser();
    ordersPage.classList.remove('hidden');
    adminPage.classList.add('hidden');
    document.getElementById('btn-back-orders').classList.add('hidden');
    document.getElementById('btn-admin-panel').classList.toggle('hidden', user?.role !== 'ADMIN');
    window.location.hash = '';
    loadGroups();
    loadOrders();
}

function showAdminPage() {
    ordersPage.classList.add('hidden');
    adminPage.classList.remove('hidden');
    document.getElementById('btn-admin-panel').classList.add('hidden');
    document.getElementById('btn-back-orders').classList.remove('hidden');
    window.location.hash = '#admin';
    loadAdminData();
}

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
        if (!res.ok) throw new Error(data.message || 'Invalid email or password');
        saveAuth(data);
        showCRM();
    } catch (err) {
        loginError.textContent = err.message;
        loginError.className = 'error-msg';
    }
});

activateForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    activateMsg.className = 'error-msg hidden';

    const tokenInput = document.getElementById('activate-token');
    const token = (tokenInput?.value || '').trim() || getActivationTokenFromUrl();
    const password = document.getElementById('activate-password').value;
    const confirmEl = document.getElementById('activate-confirm-password');
    const confirmPassword = confirmEl ? confirmEl.value : password;

    if (!token) {
        activateMsg.textContent = 'Activation token is missing in the link.';
        activateMsg.className = 'error-msg';
        return;
    }

    if (confirmEl && password !== confirmPassword) {
        activateMsg.textContent = 'Passwords do not match.';
        activateMsg.className = 'error-msg';
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/auth/activate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token, password })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Activation failed');

        activateForm.reset();
        if (window.location.protocol !== 'file:') {
            window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}`);
        } else {
            window.location.hash = '';
        }
        showLogin(data.message || 'Password set! You can now log in.');
        loginError.className = 'error-msg success-msg';
    } catch (err) {
        activateMsg.textContent = err.message;
        activateMsg.className = 'error-msg';
    }
});

document.getElementById('btn-logout').addEventListener('click', () => {
    clearAuth();
    window.location.hash = '';
    showLogin();
});

document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.close).classList.add('hidden');
    });
});

function buildQueryParams(includePage = true) {
    const params = new URLSearchParams();
    if (includePage) params.set('page', currentPage);
    if (currentSort) params.set('sort', currentSort);

    Object.entries(FILTER_FIELD_MAP).forEach(([key, id]) => {
        const val = document.getElementById(id).value.trim();
        if (val) params.set(key, val);
    });

    if (document.getElementById('f-my').checked) {
        params.set('my', 'true');
    }
    return params.toString();
}

async function loadGroups() {
    try {
        const groups = await apiRequest('/groups');
        const select = document.getElementById('f-group');
        const editSelect = document.getElementById('edit-group-select');
        const urlGroup = new URLSearchParams(window.location.search).get('group');
        const currentVal = select.value || urlGroup || '';

        select.innerHTML = '<option value="">all groups</option>';
        if (editSelect) editSelect.innerHTML = '<option value="">—</option>';

        groups.forEach(g => {
            const opt = document.createElement('option');
            opt.value = g.name;
            opt.textContent = g.name;
            select.appendChild(opt);

            if (editSelect) {
                const eOpt = document.createElement('option');
                eOpt.value = g.name;
                eOpt.textContent = g.name;
                editSelect.appendChild(eOpt);
            }
        });

        if (currentVal && Array.from(select.options).some(opt => opt.value === currentVal)) {
            select.value = currentVal;
        }
    } catch (err) {
        console.error('Error loading groups:', err);
    }
}

async function loadOrders() {
    const tbody = document.getElementById('orders-tbody');
    const countEl = document.getElementById('orders-count');
    if (countEl) countEl.textContent = 'Loading...';
    updateUrlQueryParams();

    try {
        const data = await apiRequest(`/orders?${buildQueryParams(true)}`);
        loadedOrders = data.content || [];
        totalPages = Math.max(1, data.totalPages || 1);

        if (countEl) {
            countEl.textContent = `Orders found: ${data.totalElements ?? loadedOrders.length} | Page ${currentPage} of ${totalPages}`;
        }
        renderOrders(loadedOrders);
        renderPagination();
    } catch (err) {
        if (countEl) countEl.textContent = 'Error loading orders';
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
        tbody.innerHTML = '<tr><td colspan="15" style="text-align:center;">No orders found</td></tr>';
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
                    <span class="comment-text">${c.text}</span>
                    <span class="comment-meta">${c.author || ''} &nbsp; ${c.createdAt ? c.createdAt.substring(0, 10) : ''}</span>
                </div>
            `).join('');

            const canEdit = !o.manager || o.manager === user?.surname || o.manager === user?.email;
            const msgVal = o.msg ?? o.message ?? 'null';
            const utmVal = o.utm || 'null';

            html += `
                <tr class="details-row">
                    <td colspan="15">
                        <div class="details-wrapper">
                            <div class="order-meta">
                                <div>Message: ${msgVal}</div>
                                <div>UTM: ${utmVal}</div>
                            </div>
                            <div class="comments-block">
                                ${comments ? `<div class="comments-list">${comments}</div>` : ''}
                                ${canEdit ? `
                                    <form class="comment-form" data-order-id="${o.id}">
                                        <input type="text" placeholder="Comment" required>
                                        <button type="submit" class="btn-submit-comment">SUBMIT</button>
                                    </form>
                                ` : '<p class="hint">You cannot comment on another manager\'s order.</p>'}
                            </div>
                            <div class="order-actions">
                                ${canEdit ? `<button class="btn-edit-order" data-order-id="${o.id}">EDIT</button>` : ''}
                            </div>
                        </div>
                    </td>
                </tr>
            `;
        }
    });

    tbody.innerHTML = html;

    tbody.querySelectorAll('.order-row').forEach(row => {
        row.addEventListener('click', () => {
            const id = row.dataset.id;
            expandedOrderId = (expandedOrderId === id) ? null : id;
            renderOrders(loadedOrders);
        });
    });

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

    tbody.querySelectorAll('.btn-edit-order').forEach(btn => {
        btn.addEventListener('click', () => {
            const order = loadedOrders.find(x => x.id === btn.dataset.orderId);
            if (order) openEditModal(order);
        });
    });
}

const groupSelectMode = document.getElementById('group-select-mode');
const groupAddMode = document.getElementById('group-add-mode');
const editGroupSelect = document.getElementById('edit-group-select');
const editGroupNew = document.getElementById('edit-group-new');

document.getElementById('btn-show-add-group').addEventListener('click', () => {
    groupSelectMode.classList.add('hidden');
    groupAddMode.classList.remove('hidden');
    editGroupNew.value = '';
    editGroupNew.focus();
});

document.getElementById('btn-back-select-group').addEventListener('click', () => {
    groupAddMode.classList.add('hidden');
    groupSelectMode.classList.remove('hidden');
});

document.getElementById('btn-confirm-add-group').addEventListener('click', () => {
    const newName = editGroupNew.value.trim();
    const errEl = document.getElementById('edit-order-error');
    errEl.classList.add('hidden');

    if (!newName) {
        errEl.textContent = 'Enter a group name.';
        errEl.classList.remove('hidden');
        return;
    }

    const exists = Array.from(editGroupSelect.options).some(
        opt => opt.value.toLowerCase() === newName.toLowerCase()
    );
    if (exists) {
        errEl.textContent = `Group "${newName}" already exists.`;
        errEl.classList.remove('hidden');
        return;
    }

    const opt = document.createElement('option');
    opt.value = newName;
    opt.textContent = newName;
    editGroupSelect.appendChild(opt);
    editGroupSelect.value = newName;

    groupAddMode.classList.add('hidden');
    groupSelectMode.classList.remove('hidden');
});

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
    document.getElementById('edit-status').value = o.status || '';
    document.getElementById('edit-sum').value = o.sum ?? '';
    document.getElementById('edit-already-paid').value = o.alreadyPaid ?? '';

    groupAddMode.classList.add('hidden');
    groupSelectMode.classList.remove('hidden');
    if (o.group && !Array.from(editGroupSelect.options).some(opt => opt.value === o.group)) {
        const opt = document.createElement('option');
        opt.value = o.group;
        opt.textContent = o.group;
        editGroupSelect.appendChild(opt);
    }
    editGroupSelect.value = o.group || '';

    document.getElementById('edit-order-error').classList.add('hidden');
    document.getElementById('edit-order-modal').classList.remove('hidden');
}

document.getElementById('edit-order-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('edit-order-id').value;
    const errEl = document.getElementById('edit-order-error');
    errEl.classList.add('hidden');

    const groupVal = !groupAddMode.classList.contains('hidden')
        ? editGroupNew.value.trim()
        : editGroupSelect.value.trim();

    const payload = {
        name: document.getElementById('edit-name').value.trim() || null,
        surname: document.getElementById('edit-surname').value.trim() || null,
        email: document.getElementById('edit-email').value.trim() || null,
        phone: document.getElementById('edit-phone').value.trim() || null,
        age: document.getElementById('edit-age').value !== '' ? Number(document.getElementById('edit-age').value) : null,
        course: document.getElementById('edit-course').value || null,
        courseFormat: document.getElementById('edit-format').value || null,
        courseType: document.getElementById('edit-type').value || null,
        status: document.getElementById('edit-status').value || null,
        sum: document.getElementById('edit-sum').value !== '' ? Number(document.getElementById('edit-sum').value) : null,
        alreadyPaid: document.getElementById('edit-already-paid').value !== '' ? Number(document.getElementById('edit-already-paid').value) : null,
        group: groupVal || null
    };

    try {
        await apiRequest(`/orders/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload)
        });
        document.getElementById('edit-order-modal').classList.add('hidden');
        await loadGroups();
        loadOrders();
    } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
    }
});

function getPaginationItems(currentPage, totalPages, delta = 2) {
    if (totalPages <= 1) return [1];

    const range = [];
    const left = Math.max(2, currentPage - delta);
    const right = Math.min(totalPages - 1, currentPage + delta);

    range.push(1);

    if (left > 2) {
        range.push('...');
    }

    for (let i = left; i <= right; i++) {
        range.push(i);
    }

    if (right < totalPages - 1) {
        range.push('...');
    }

    range.push(totalPages);

    return range;
}

function renderPagination() {
    const container = document.getElementById('pagination');
    container.innerHTML = '';

    const addBtn = (label, page, active = false, isArrow = false, disabled = false) => {
        const btn = document.createElement('button');
        btn.className = `page-btn${active ? ' active' : ''}${isArrow ? ' page-btn-arrow' : ''}`;
        btn.textContent = label;
        btn.disabled = disabled;
        btn.addEventListener('click', () => {
            if (page === currentPage || page < 1 || page > totalPages) return;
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

    if (totalPages > 1) {
        addBtn('<', currentPage - 1, false, true, currentPage === 1);
    }

    const items = getPaginationItems(currentPage, totalPages, 2);
    items.forEach(item => {
        if (item === '...') {
            addDots();
        } else {
            addBtn(String(item), item, item === currentPage);
        }
    });

    if (totalPages > 1) {
        addBtn('>', currentPage + 1, false, true, currentPage === totalPages);
    }
}

document.querySelectorAll('th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
        const field = th.dataset.sort;
        currentSort = (currentSort === field) ? `-${field}` : field;
        currentPage = 1;
        loadOrders();
    });
});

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

document.getElementById('btn-refresh-orders')?.addEventListener('click', () => {
    loadOrders();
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

// --- ADMIN PANEL ---
const MANAGERS_PAGE_SIZE = 6;
let allManagers = [];
let managersCurrentPage = 1;

function formatManagerDate(val) {
    if (!val) return 'null';
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function renderManagersPage() {
    const listEl = document.getElementById('managers-list');
    const pagEl = document.getElementById('managers-pagination');

    const sorted = [...allManagers].sort((a, b) => {
        const aNum = Number(a.id);
        const bNum = Number(b.id);
        if (!isNaN(aNum) && !isNaN(bNum)) return bNum - aNum;
        return String(b.id || '').localeCompare(String(a.id || ''));
    });

    const totalManagerPages = Math.max(1, Math.ceil(sorted.length / MANAGERS_PAGE_SIZE));
    if (managersCurrentPage > totalManagerPages) managersCurrentPage = totalManagerPages;

    const start = (managersCurrentPage - 1) * MANAGERS_PAGE_SIZE;
    const pageManagers = sorted.slice(start, start + MANAGERS_PAGE_SIZE);

    listEl.innerHTML = pageManagers.map(m => {
        const st = m.statistic || {};
        const isActive = Boolean(m.active ?? m.is_active);
        const isBanned = Boolean(m.banned);
        const lastLogin = m.lastLogin ?? m.last_login ?? null;

        return `
            <div class="manager-card" data-id="${m.id}">
                <h3>${m.name || ''} ${m.surname || ''}</h3>
                <div class="manager-email">${m.email || ''}</div>

                <div class="manager-meta-list">
                    <div><b>id:</b> ${m.id ?? 'null'}</div>
                    <div><b>email:</b> ${m.email ?? 'null'}</div>
                    <div><b>name:</b> ${m.name ?? 'null'}</div>
                    <div><b>surname:</b> ${m.surname ?? 'null'}</div>
                    <div><b>is_active:</b> ${isActive}</div>
                    <div><b>last_login:</b> ${formatManagerDate(lastLogin)}</div>
                </div>

                <div class="manager-stats-col">
                    <div><b>total:</b> ${st.total ?? 0}</div>
                    <div class="manager-stats-line">
                        In work: <b>${st['In work'] ?? 0}</b> |
                        Agree: <b>${st.Agree ?? 0}</b> |
                        Disagree: <b>${st.Disagree ?? 0}</b> |
                        Dubbing: <b>${st.Dubbing ?? 0}</b> |
                        New: <b>${st.New ?? 0}</b>
                    </div>
                    <div class="manager-badges">
                        <span class="${isActive ? 'badge-active' : 'badge-pending'}">${isActive ? 'Active' : 'Pending activation'}</span>
                        ${isBanned ? '<span class="badge-banned">Banned</span>' : ''}
                    </div>
                    <div class="token-output"></div>
                </div>

                <div class="manager-actions">
                    <button class="btn-admin-action btn-gen-token" data-id="${m.id}">
                        ${isActive ? 'RECOVERY PASSWORD' : 'ACTIVATE'}
                    </button>
                    <button class="btn-admin-action btn-toggle-ban" data-id="${m.id}" data-action="ban" ${isBanned ? 'disabled style="opacity:.55"' : ''}>
                        BAN
                    </button>
                    <button class="btn-admin-action btn-toggle-ban" data-id="${m.id}" data-action="unban" ${!isBanned ? 'disabled style="opacity:.55"' : ''}>
                        UNBAN
                    </button>
                </div>
            </div>
        `;
    }).join('');

    listEl.querySelectorAll('.btn-gen-token').forEach(btn => {
        btn.addEventListener('click', async () => {
            try {
                const res = await apiRequest(`/admin/managers/${btn.dataset.id}/activate-token`, { method: 'POST' });
                const token = res.token || res.activationToken || '';
                const basePath = `${window.location.origin}${window.location.pathname}`;
                const link = token ? `${basePath}#activate/${encodeURIComponent(token)}` : JSON.stringify(res);

                let copied = false;
                if (token && navigator.clipboard?.writeText) {
                    try {
                        await navigator.clipboard.writeText(link);
                        copied = true;
                    } catch (_) {
                        copied = false;
                    }
                }

                const card = btn.closest('.manager-card');
                card.querySelector('.token-output').innerHTML = `
                    <div class="token-box">
                        <b>Link (30 min):</b> <a href="${link}">${link}</a>
                        <div>${copied ? 'Copied to clipboard.' : 'Copy the link manually.'}</div>
                    </div>
                `;
            } catch (err) {
                alert(err.message);
            }
        });
    });

    listEl.querySelectorAll('.btn-toggle-ban').forEach(btn => {
        btn.addEventListener('click', async () => {
            const endpoint = btn.dataset.action;
            try {
                await apiRequest(`/admin/managers/${btn.dataset.id}/${endpoint}`, { method: 'PATCH' });
                await loadAdminData();
            } catch (err) {
                alert(err.message);
            }
        });
    });

    if (!pagEl) return;
    pagEl.innerHTML = '';
    if (totalManagerPages <= 1) return;

    for (let i = 1; i <= totalManagerPages; i++) {
        const btn = document.createElement('button');
        btn.className = `page-btn${i === managersCurrentPage ? ' active' : ''}`;
        btn.textContent = String(i);
        btn.addEventListener('click', () => {
            managersCurrentPage = i;
            renderManagersPage();
        });
        pagEl.appendChild(btn);
    }
}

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

        allManagers = Array.isArray(managers) ? managers : (managers?.content || []);
        renderManagersPage();
    } catch (err) {
        alert('Error loading admin panel: ' + err.message);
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
        msgEl.textContent = 'Manager created! Now generate an activation token.';
        msgEl.className = 'error-msg success-msg';
        managersCurrentPage = 1;
        await loadAdminData();
        document.getElementById('create-manager-modal').classList.add('hidden');
    } catch (err) {
        msgEl.textContent = err.message;
        msgEl.className = 'error-msg';
    }
});

window.addEventListener('hashchange', () => {
    if (getActivationTokenFromUrl()) {
        showActivate();
    } else if (window.location.hash === '#admin' && getToken() && getUser()?.role === 'ADMIN') {
        showAdminPage();
    }
});

readQueryParamsFromUrl();
if (getActivationTokenFromUrl()) {
    showActivate();
} else if (getToken() && getUser()) {
    showCRM();
} else {
    showLogin();
}
