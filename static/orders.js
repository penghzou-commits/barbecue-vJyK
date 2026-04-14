// 订单管理页面模块
import { getOrders, updateOrderStatus, deleteOrder, addOrderItems, getDishes } from './api.js';
import { showToast, formatPrice, showModal, closeModal, showConfirm, STATUS_MAP, STATUS_FLOW, printReceipt } from './utils.js';

let ordersList = [];
let statusFilter = '';

// 渲染订单列表
function renderOrderList() {
    const container = document.getElementById('orders-list');
    if (!container) return;

    const filtered = statusFilter
        ? ordersList.filter(o => o.status === statusFilter)
        : ordersList;

    // 更新统计数字
    updateStats();

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="ri-file-list-3-line"></i>
                <p>${statusFilter ? '该状态下暂无订单' : '暂无订单'}</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(order => {
        const statusInfo = STATUS_MAP[order.status] || STATUS_MAP.pending;
        const nextStatuses = STATUS_FLOW[order.status] || [];
        const flowBtns = nextStatuses.map(s => {
            const info = STATUS_MAP[s];
            let btnStyle = '';
            if (s === 'cooking') btnStyle = 'background:var(--danger-light);border-color:rgba(239,68,68,0.15);color:#DC2626;';
            else if (s === 'served') btnStyle = 'background:var(--success-light);border-color:rgba(16,185,129,0.15);color:#059669;';
            else if (s === 'paid') btnStyle = 'background:var(--info-light);border-color:rgba(59,130,246,0.15);color:#2563EB;';
            else if (s === 'cancelled') btnStyle = 'background:#F9FAFB;border-color:rgba(107,114,128,0.12);color:#6B7280;';
            return `<button class="flow-btn" style="${btnStyle}" data-order-id="${order.id}" data-status="${s}">
                <i class="${info.icon}"></i>${info.text}
            </button>`;
        }).join('');

        const itemsPreview = order.items.slice(0, 3).map(i => i.dish_name).join('、');
        const moreCount = order.items.length > 3 ? `等${order.items.length}道` : `共${order.items.length}道`;

        return `
            <div class="card order-card" data-order-card="${order.id}">
                <div class="order-top">
                    <div class="table-name">
                        <i class="ri-store-2-line" style="color:var(--primary);font-size:18px;"></i>
                        ${order.table_no}
                        <span class="order-id">#${String(order.id).padStart(4, '0')}</span>
                    </div>
                    <span class="status-badge ${statusInfo.class}">
                        <i class="${statusInfo.icon}"></i>${statusInfo.text}
                    </span>
                </div>
                <div class="order-dishes">${itemsPreview} ${moreCount}</div>
                <div class="order-bottom">
                    <span class="order-price">${formatPrice(order.total_price)}</span>
                    <span class="order-time"><i class="ri-time-line"></i>${order.created_at}</span>
                </div>
                ${order.remark ? `<div class="order-remark"><i class="ri-chat-3-line"></i>${order.remark}</div>` : ''}
                <div class="order-actions">
                    <div class="flow-btns" style="margin-top:0;">${flowBtns}</div>
                    <div style="display:flex;gap:6px;align-items:center;">
                        ${order.status !== 'paid' && order.status !== 'cancelled' ? `
                            <button class="btn-secondary" style="font-size:12px;padding:7px 12px;border-radius:var(--radius-sm);" data-add-items="${order.id}">
                                <i class="ri-add-circle-line" style="margin-right:2px;"></i>加菜
                            </button>
                        ` : ''}
                        <button class="btn-secondary" style="font-size:12px;padding:7px 12px;border-radius:var(--radius-sm);" data-view-order="${order.id}">
                            <i class="ri-eye-line" style="margin-right:2px;"></i>详情
                        </button>
                        <button class="btn-secondary" style="font-size:12px;padding:7px 10px;border-radius:var(--radius-sm);" data-print-order="${order.id}">
                            <i class="ri-printer-line"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// 更新统计数字
function updateStats() {
    const pending = ordersList.filter(o => o.status === 'pending').length;
    const cooking = ordersList.filter(o => o.status === 'cooking').length;
    const today = ordersList.length;
    const revenue = ordersList.filter(o => o.status === 'paid').reduce((s, o) => s + Number(o.total_price), 0);
    const el1 = document.getElementById('stat-pending');
    const el2 = document.getElementById('stat-cooking');
    const el3 = document.getElementById('stat-total');
    const el4 = document.getElementById('stat-revenue');
    if (el1) el1.textContent = pending;
    if (el2) el2.textContent = cooking;
    if (el3) el3.textContent = today;
    if (el4) el4.textContent = formatPrice(revenue);
}

// 渲染状态过滤标签
function renderStatusFilter() {
    const container = document.getElementById('status-filter');
    if (!container) return;
    const statuses = [
        { key: '', text: '全部', icon: 'ri-apps-line' },
        { key: 'pending', text: '待处理', icon: 'ri-time-line' },
        { key: 'cooking', text: '制作中', icon: 'ri-fire-line' },
        { key: 'served', text: '已上齐', icon: 'ri-check-line' },
        { key: 'paid', text: '已结账', icon: 'ri-money-cny-circle-line' },
        { key: 'cancelled', text: '已取消', icon: 'ri-close-circle-line' },
    ];
    container.innerHTML = statuses.map(s => `
        <span class="cat-tag ${statusFilter === s.key ? 'active' : ''}" data-status-filter="${s.key}">
            <i class="${s.icon}" style="margin-right:3px;font-size:13px;"></i>${s.text}
        </span>
    `).join('');
}

// 查看订单详情
function showOrderDetail(orderId) {
    const order = ordersList.find(o => o.id === orderId);
    if (!order) return;
    const statusInfo = STATUS_MAP[order.status];
    const itemsHtml = order.items.map(item => `
        <tr>
            <td style="padding:12px 0;font-size:14px;font-weight:600;">${item.dish_name}</td>
            <td style="padding:12px 0;font-size:13px;text-align:center;color:var(--text-muted);">${formatPrice(item.price)}</td>
            <td style="padding:12px 0;font-size:14px;text-align:center;font-weight:700;">×${item.quantity}</td>
            <td style="padding:12px 0;font-size:14px;text-align:right;font-weight:800;color:var(--primary);">${formatPrice(item.subtotal)}</td>
        </tr>
    `).join('');

    const html = `
        <div>
            <div class="flex items-center justify-between" style="margin-bottom:18px;">
                <h3 style="font-size:17px;font-weight:800;color:var(--text-primary);display:flex;align-items:center;gap:8px;">
                    <i class="ri-file-list-3-line" style="color:var(--primary);"></i>订单详情
                </h3>
                <span class="status-badge ${statusInfo.class}"><i class="${statusInfo.icon}" style="margin-right:3px;"></i>${statusInfo.text}</span>
            </div>
            <div style="background:var(--bg);border-radius:var(--radius-md);padding:16px;margin-bottom:18px;">
                <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:8px;">
                    <span style="color:var(--text-muted);">桌号</span>
                    <span style="font-weight:700;color:var(--text-primary);">${order.table_no}</span>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:8px;">
                    <span style="color:var(--text-muted);">单号</span>
                    <span style="font-weight:600;color:var(--text-secondary);">#${String(order.id).padStart(4, '0')}</span>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:13px;">
                    <span style="color:var(--text-muted);">下单时间</span>
                    <span style="font-weight:500;color:var(--text-secondary);">${order.created_at}</span>
                </div>
                ${order.remark ? `
                    <div style="display:flex;justify-content:space-between;font-size:13px;margin-top:8px;padding-top:8px;border-top:1px solid var(--border-light);">
                        <span style="color:var(--text-muted);">备注</span>
                        <span style="font-weight:600;color:var(--primary);">${order.remark}</span>
                    </div>
                ` : ''}
            </div>
            <table style="width:100%;margin-bottom:18px;">
                <thead>
                    <tr style="border-bottom:1.5px solid var(--border);">
                        <th style="text-align:left;padding:8px 0;font-size:12px;color:var(--text-muted);font-weight:600;">菜品</th>
                        <th style="text-align:center;padding:8px 0;font-size:12px;color:var(--text-muted);font-weight:600;">单价</th>
                        <th style="text-align:center;padding:8px 0;font-size:12px;color:var(--text-muted);font-weight:600;">数量</th>
                        <th style="text-align:right;padding:8px 0;font-size:12px;color:var(--text-muted);font-weight:600;">小计</th>
                    </tr>
                </thead>
                <tbody>${itemsHtml}</tbody>
            </table>
            <div style="display:flex;justify-content:space-between;align-items:center;padding:16px 0;border-top:1.5px solid var(--border);">
                <span style="font-size:14px;color:var(--text-muted);font-weight:600;">合计</span>
                <span style="font-size:26px;font-weight:900;color:var(--primary);">${formatPrice(order.total_price)}</span>
            </div>
            <div style="display:flex;gap:10px;margin-top:16px;">
                <button class="btn-secondary" style="flex:1;padding:13px 0;text-align:center;" id="detail-close-btn">关闭</button>
                <button class="btn-primary" style="flex:1;" id="detail-print-btn">
                    <i class="ri-printer-line" style="margin-right:4px;"></i>打印小票
                </button>
            </div>
        </div>
    `;

    const overlay = showModal(html);
    overlay.querySelector('#detail-close-btn').addEventListener('click', () => overlay.remove());
    overlay.querySelector('#detail-print-btn').addEventListener('click', () => {
        printReceipt(order);
    });
}

// 加菜弹窗
async function showAddItemsModal(orderId) {
    const order = ordersList.find(o => o.id === orderId);
    if (!order) return;

    let dishes = [];
    try {
        const res = await getDishes('', true);
        dishes = res.data || [];
    } catch (err) {
        showToast('加载菜品失败');
        return;
    }

    let addCart = [];

    function renderAddItems() {
        const itemsContainer = document.getElementById('add-items-list');
        if (!itemsContainer) return;
        itemsContainer.innerHTML = dishes.map(dish => {
            const cartItem = addCart.find(i => i.dish_name === dish.name);
            const qty = cartItem ? cartItem.quantity : 0;
            const imgHtml = dish.image_url
                ? `<img src="${dish.image_url}" alt="${dish.name}" class="dish-img-sm">`
                : `<div class="dish-img-sm-placeholder"><i class="ri-restaurant-line text-orange-300"></i></div>`;
            return `
                <div class="dish-item">
                    <div style="display:flex;align-items:center;gap:10px;flex:1;min-width:0;">
                        ${imgHtml}
                        <div>
                            <div class="dish-name" style="font-size:14px;">${dish.name}</div>
                            <div class="dish-price" style="font-size:13px;margin-top:2px;">${formatPrice(dish.price)}</div>
                        </div>
                    </div>
                    <div class="qty-control">
                        ${qty > 0 ? `
                            <button class="qty-btn minus" data-add-minus="${dish.name}"><i class="ri-subtract-line"></i></button>
                            <span class="qty-value">${qty}</span>
                        ` : ''}
                        <button class="qty-btn plus" data-add-plus="${dish.name}" data-price="${dish.price}"><i class="ri-add-line"></i></button>
                    </div>
                </div>
            `;
        }).join('');

        const totalEl = document.getElementById('add-items-total');
        if (totalEl) {
            const total = addCart.reduce((s, i) => s + i.price * i.quantity, 0);
            totalEl.textContent = formatPrice(total);
        }
    }

    const html = `
        <div>
            <h3 style="font-size:17px;font-weight:800;color:var(--text-primary);margin-bottom:16px;display:flex;align-items:center;gap:8px;">
                <i class="ri-add-circle-line" style="color:var(--primary);font-size:20px;"></i>加菜
                <span style="font-size:12px;font-weight:500;color:var(--text-muted);background:var(--bg);padding:2px 10px;border-radius:20px;">${order.table_no}</span>
            </h3>
            <div id="add-items-list" style="max-height:50vh;overflow-y:auto;"></div>
            <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 0 0;border-top:1.5px solid var(--border);margin-top:14px;">
                <div>
                    <div style="font-size:11px;color:var(--text-muted);margin-bottom:2px;">加菜金额</div>
                    <div style="font-size:22px;font-weight:900;color:var(--primary);line-height:1;" id="add-items-total">¥0.00</div>
                </div>
                <button class="btn-primary" style="width:auto;padding:13px 28px;" id="confirm-add-items">确认加菜</button>
            </div>
        </div>
    `;

    const overlay = showModal(html);
    renderAddItems();

    overlay.addEventListener('click', (e) => {
        const plusBtn = e.target.closest('[data-add-plus]');
        const minusBtn = e.target.closest('[data-add-minus]');
        if (plusBtn) {
            const name = plusBtn.dataset.addPlus;
            const price = parseFloat(plusBtn.dataset.price);
            const existing = addCart.find(i => i.dish_name === name);
            if (existing) existing.quantity++;
            else addCart.push({ dish_name: name, price, quantity: 1 });
            renderAddItems();
        }
        if (minusBtn) {
            const name = minusBtn.dataset.addMinus;
            const idx = addCart.findIndex(i => i.dish_name === name);
            if (idx > -1) {
                addCart[idx].quantity--;
                if (addCart[idx].quantity <= 0) addCart.splice(idx, 1);
            }
            renderAddItems();
        }
    });

    overlay.querySelector('#confirm-add-items').addEventListener('click', async () => {
        if (addCart.length === 0) {
            showToast('请先选择要加的菜');
            return;
        }
        try {
            await addOrderItems(orderId, addCart.map(i => ({
                dish_name: i.dish_name,
                price: i.price,
                quantity: i.quantity
            })));
            closeModal();
            showToast('🎉 加菜成功！');
            await loadOrders();
        } catch (err) {
            showToast('加菜失败: ' + err.message);
        }
    });
}

// 加载订单数据
async function loadOrders() {
    try {
        const res = await getOrders();
        ordersList = res.data || [];
        renderOrderList();
    } catch (err) {
        showToast('加载订单失败: ' + err.message);
    }
}

// 渲染订单页面
export function renderOrdersPage() {
    const container = document.getElementById('app-content');
    container.innerHTML = `
        <div class="page-header">
            <div class="page-title"><i class="ri-file-list-3-line"></i>订单管理</div>
            <button class="btn-secondary" style="font-size:12px;padding:8px 14px;display:flex;align-items:center;gap:4px;" id="refresh-orders">
                <i class="ri-refresh-line"></i>刷新
            </button>
        </div>
        <div class="stat-row" style="grid-template-columns:repeat(4,1fr);">
            <div class="stat-card">
                <div class="stat-num" id="stat-pending">0</div>
                <div class="stat-label">待处理</div>
            </div>
            <div class="stat-card">
                <div class="stat-num" id="stat-cooking" style="color:#DC2626;">0</div>
                <div class="stat-label">制作中</div>
            </div>
            <div class="stat-card">
                <div class="stat-num" id="stat-total" style="color:var(--success);">0</div>
                <div class="stat-label">全部</div>
            </div>
            <div class="stat-card">
                <div class="stat-num" id="stat-revenue" style="color:var(--info);font-size:16px;">¥0</div>
                <div class="stat-label">已收款</div>
            </div>
        </div>
        <div class="cat-scroll mb-3" id="status-filter"></div>
        <div id="orders-list">
            <div class="empty-state">
                <i class="ri-loader-4-line animate-spin" style="color:var(--primary);opacity:0.5;"></i>
                <p>加载中...</p>
            </div>
        </div>
    `;

    renderStatusFilter();
    loadOrders();

    // 状态过滤
    document.getElementById('status-filter').addEventListener('click', (e) => {
        const tag = e.target.closest('[data-status-filter]');
        if (tag) {
            statusFilter = tag.dataset.statusFilter;
            renderStatusFilter();
            renderOrderList();
        }
    });

    // 刷新
    document.getElementById('refresh-orders').addEventListener('click', () => {
        loadOrders();
        showToast('已刷新');
    });

    // 事件委托：订单操作
    document.getElementById('orders-list').addEventListener('click', async (e) => {
        // 状态流转
        const flowBtn = e.target.closest('.flow-btn');
        if (flowBtn) {
            const orderId = parseInt(flowBtn.dataset.orderId);
            const newStatus = flowBtn.dataset.status;
            const statusText = STATUS_MAP[newStatus]?.text || newStatus;
            const confirmed = await showConfirm(`确认将订单状态改为"${statusText}"？`);
            if (confirmed) {
                try {
                    await updateOrderStatus(orderId, newStatus);
                    showToast('状态更新成功');
                    await loadOrders();
                } catch (err) {
                    showToast('操作失败: ' + err.message);
                }
            }
            return;
        }

        // 查看详情
        const viewBtn = e.target.closest('[data-view-order]');
        if (viewBtn) {
            showOrderDetail(parseInt(viewBtn.dataset.viewOrder));
            return;
        }

        // 打印
        const printBtn = e.target.closest('[data-print-order]');
        if (printBtn) {
            const order = ordersList.find(o => o.id === parseInt(printBtn.dataset.printOrder));
            if (order) printReceipt(order);
            return;
        }

        // 加菜
        const addBtn = e.target.closest('[data-add-items]');
        if (addBtn) {
            showAddItemsModal(parseInt(addBtn.dataset.addItems));
            return;
        }
    });
}
