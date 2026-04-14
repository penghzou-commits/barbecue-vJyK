// API请求封装
const BASE_URL = '/api';

async function request(url, options = {}) {
    const defaultOptions = {
        headers: { 'Content-Type': 'application/json' },
    };
    const mergedOptions = { ...defaultOptions, ...options };
    if (mergedOptions.body && typeof mergedOptions.body === 'object') {
        mergedOptions.body = JSON.stringify(mergedOptions.body);
    }
    const response = await fetch(`${BASE_URL}${url}`, mergedOptions);
    if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: '请求失败' }));
        throw new Error(error.detail || '请求失败');
    }
    return response.json();
}

// ========== 菜品API ==========
export async function getDishes(category = '', activeOnly = false) {
    let url = '/dishes?';
    if (category) url += `category=${encodeURIComponent(category)}&`;
    if (activeOnly) url += 'active_only=true&';
    return request(url);
}

export async function getCategories() {
    return request('/dishes/categories');
}

export async function createDish(data) {
    return request('/dishes', { method: 'POST', body: data });
}

export async function updateDish(id, data) {
    return request(`/dishes/${id}`, { method: 'PUT', body: data });
}

export async function deleteDish(id) {
    return request(`/dishes/${id}`, { method: 'DELETE' });
}

// ========== 订单API ==========
export async function getOrders(status = '', tableNo = '') {
    let url = '/orders?';
    if (status) url += `status=${encodeURIComponent(status)}&`;
    if (tableNo) url += `table_no=${encodeURIComponent(tableNo)}&`;
    return request(url);
}

export async function getOrder(id) {
    return request(`/orders/${id}`);
}

export async function createOrder(data) {
    return request('/orders', { method: 'POST', body: data });
}

export async function updateOrderStatus(id, status) {
    return request(`/orders/${id}/status`, { method: 'PUT', body: { status } });
}

export async function addOrderItems(id, items) {
    return request(`/orders/${id}/items`, { method: 'POST', body: { items } });
}

export async function deleteOrder(id) {
    return request(`/orders/${id}`, { method: 'DELETE' });
}
