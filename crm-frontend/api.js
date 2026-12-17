const API_BASE = 'http://localhost:5000/api';

function getToken() {
    return localStorage.getItem('crm_token');
}

function getUser() {
    const raw = localStorage.getItem('crm_user');
    return raw ? JSON.parse(raw) : null;
}

function saveAuth(data) {
    localStorage.setItem('crm_token', data.token);
    localStorage.setItem('crm_user', JSON.stringify({
        email: data.email,
        name: data.name,
        surname: data.surname,
        role: data.role
    }));
}

function clearAuth() {
    localStorage.removeItem('crm_token');
    localStorage.removeItem('crm_user');
}

async function apiRequest(path, options = {}) {
    const headers = {
        ...(options.headers || {})
    };

    const token = getToken();
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    if (options.body && !(options.body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers
    });

    if (response.status === 401) {
        clearAuth();
        if (typeof showLogin === 'function') {
            showLogin('Сесія закінчилася. Увійдіть ще раз.');
        }
        throw new Error('Unauthorized');
    }

    if (!response.ok) {
        let message = `Помилка ${response.status}`;
        try {
            const errData = await response.json();
            message = errData.message || message;
        } catch (_) {}
        throw new Error(message);
    }

    return response.json();
}

async function downloadExcel(queryString) {
    const token = getToken();
    const response = await fetch(`${API_BASE}/orders/excel?${queryString}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
    });

    if (!response.ok) {
        throw new Error('Не вдалося завантажити Excel-файл');
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'orders.xlsx';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
}
