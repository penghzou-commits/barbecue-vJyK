// 点餐页面模块
import { getDishes, getCategories, createOrder } from './api.js';
import { showToast, formatPrice, showModal, closeModal, getTableNumbers } from './utils.js';

// 购物车数据
let cart = [];
let allDishes = [];
let categories = [];
let currentCategory = '';

export function getCartCount() {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
}

export function getCartTotal() {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

// 添加到购物车
function addToCart(dish) {
    const existing = cart.find(item => item.dish_name === dish.name);
    if (existing) {
        existing.quantity++;
    } else {
        cart.push({ dish_name: dish.name, price: dish.price, quantity: 1 });
    }
    updateCartFab();
    renderDishList();
}

// 从购物车减少
function removeFromCart(dishName) {
    const index = cart.findIndex(item => item.dish_name === dishName);
    if (index > -1) {
        cart[index].quantity--;
        if (cart[index].quantity <= 0) {
            cart.splice(index, 1);
        }
    }
    updateCartFab();
    renderDishList();
}

// 获取某菜品在购物车中的数量
function getCartQty(dishName) {
    const item = cart.find(i => i.dish_name === dishName);
    return item ? item.quantity : 0;
}

// 更新购物车浮动按钮
function updateCartFab() {
    const fab = document.getElementById('cart-fab');
    if (!fab) return;
    const count = getCartCount();
    const total = getCartTotal();
    const badge = fab.querySelector('.cart-badge');
    const totalEl = fab.querySelector('.cart-total-text');
    if (count > 0) {
        fab.style.display = 'flex';
        badge.textContent = count;
        if (totalEl) totalEl.textContent = formatPrice(total);
    } else {
        fab.style.display = 'none';
    }
}

// 生成菜品卡片HTML
function dishCardHtml(dish) {
    const qty = getCartQty(dish.name);
    const imgHtml = dish.image_url
        ? `<div class="dish-img-wrap"><img src="${dish.image_url}" alt="${dish.name}" class="dish-img" loading="lazy"></div>`
        : `<div class="dish-img-wrap dish-img-placeholder"><i class="ri-restaurant-line text-2xl text-orange-300"></i></div>`;
    return `
        <div class="card dish-card">
            <div class="flex items-start gap-3">
                ${imgHtml}
                <div class="flex-1 min-w-0">
                    <div class="flex items-start justify-between gap-2">
                        <div class="flex-1 min-w-0">
                            <div class="dish-name" style="margin-bottom:2px;">${dish.name}</div>
                            <span style="display:inline-flex;align-items:center;gap:3px;font-size:11px;color:var(--text-muted);background:var(--bg);padding:2px 8px;border-radius:20px;">
                                <i class="ri-price-tag-3-line" style="font-size:10px;"></i>${dish.category}
                            </span>
                        </div>
                    </div>
                    <div class="flex items-center justify-between mt-3">
                        <span class="dish-price">${formatPrice(dish.price)}</span>
                        <div class="qty-control">
                            ${qty > 0 ? `
                                <button class="qty-btn minus" data-action="minus" data-name="${dish.name}">
                                    <i class="ri-subtract-line"></i>
                                </button>
                                <span class="qty-value">${qty}</span>
                            ` : ''}
                            <button class="qty-btn plus" data-action="plus" data-id="${dish.id}" data-name="${dish.name}" data-price="${dish.price}">
                                <i class="ri-add-line"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// 渲染菜品列表
function renderDishList() {
    const container = document.getElementById('dish-list');
    if (!container) return;

    const filtered = currentCategory
        ? allDishes.filter(d => d.category === currentCategory)
        : allDishes;

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="ri-restaurant-line"></i>
                <p>暂无菜品</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(dish => dishCardHtml(dish)).join('');
}

// 渲染分类标签
function renderCategories() {
    const container = document.getElementById('cat-list');
    if (!container) return;
    const allTag = `<span class="cat-tag ${!currentCategory ? 'active' : ''}" data-cat="">
        <i class="ri-apps-line" style="margin-right:3px;font-size:13px;"></i>全部
    </span>`;
    const catIcons = {
        '烤串': 'ri-fire-line',
        '烤蔬菜': 'ri-leaf-line',
        '海鲜': 'ri-anchor-line',
        '主食': 'ri-bowl-line',
        '饮品': 'ri-cup-line',
        '小吃': 'ri-cake-3-line'
    };
    const tags = categories.map(cat => {
        const icon = catIcons[cat] || 'ri-price-tag-3-line';
        return `<span class="cat-tag ${currentCategory === cat ? 'active' : ''}" data-cat="${cat}">
            <i class="${icon}" style="margin-right:3px;font-size:13px;"></i>${cat}
        </span>`;
    }).join('');
    container.innerHTML = allTag + tags;
}

// 显示购物车弹窗
function showCartModal() {
    if (cart.length === 0) {
        showToast('购物车是空的');
        return;
    }
    const tableOptions = getTableNumbers().map(t => `<option value="${t}">${t}</option>`).join('');
    const itemsHtml = cart.map((item, idx) => `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 0;border-bottom:1px solid var(--divider);">
            <div style="flex:1;min-width:0;">
                <div style="font-size:14px;font-weight:700;color:var(--text-primary);margin-bottom:2px;">${item.dish_name}</div>
                <div style="font-size:13px;font-weight:700;color:var(--primary);">${formatPrice(item.price)}</div>
            </div>
            <div class="qty-control">
                <button class="qty-btn minus" data-cart-action="minus" data-idx="${idx}"><i class="ri-subtract-line"></i></button>
                <span class="qty-value">${item.quantity}</span>
                <button class="qty-btn plus" data-cart-action="plus" data-idx="${idx}"><i class="ri-add-line"></i></button>
            </div>
        </div>
    `).join('');

    const html = `
        <div>
            <div class="flex items-center justify-between mb-4">
                <h3 style="font-size:17px;font-weight:800;color:var(--text-primary);display:flex;align-items:center;gap:8px;">
                    <i class="ri-shopping-cart-2-line" style="color:var(--primary);font-size:20px;"></i>购物车
                    <span style="font-size:12px;font-weight:500;color:var(--text-muted);background:var(--bg);padding:2px 10px;border-radius:20px;">${getCartCount()}件</span>
                </h3>
                <button style="color:var(--danger);font-size:13px;font-weight:600;display:flex;align-items:center;gap:3px;background:none;border:none;cursor:pointer;padding:6px 10px;border-radius:var(--radius-sm);" id="clear-cart">
                    <i class="ri-delete-bin-line"></i>清空
                </button>
            </div>
            <div style="margin-bottom:16px;">
                <label style="display:block;font-size:13px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;">选择桌号</label>
                <select class="table-select" id="cart-table">${tableOptions}</select>
            </div>
            <div style="margin-bottom:16px;max-height:35vh;overflow-y:auto;" id="cart-items">${itemsHtml}</div>
            <div style="margin-bottom:16px;">
                <label style="display:block;font-size:13px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;">备注</label>
                <input class="input-field" id="cart-remark" placeholder="如: 不要辣、多加孜然...">
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 0 0;border-top:1.5px solid var(--border);">
                <div>
                    <div style="font-size:11px;color:var(--text-muted);margin-bottom:2px;">合计</div>
                    <div style="font-size:24px;font-weight:900;color:var(--primary);line-height:1;">${formatPrice(getCartTotal())}</div>
                </div>
                <button class="btn-primary" style="width:auto;padding:14px 36px;font-size:15px;" id="submit-order">
                    <i class="ri-check-line" style="margin-right:4px;"></i>提交订单
                </button>
            </div>
        </div>
    `;

    const overlay = showModal(html);

    // 绑定购物车内的事件
    overlay.addEventListener('click', (e) => {
        const target = e.target.closest('[data-cart-action]');
        if (target) {
            const idx = parseInt(target.dataset.idx);
            const action = target.dataset.cartAction;
            if (action === 'plus') {
                cart[idx].quantity++;
            } else if (action === 'minus') {
                cart[idx].quantity--;
                if (cart[idx].quantity <= 0) cart.splice(idx, 1);
            }
            updateCartFab();
            if (cart.length === 0) {
                closeModal();
                renderDishList();
                return;
            }
            closeModal();
            showCartModal();
        }
    });

    // 清空购物车
    overlay.querySelector('#clear-cart').addEventListener('click', () => {
        cart = [];
        updateCartFab();
        closeModal();
        renderDishList();
        showToast('购物车已清空');
    });

    // 提交订单
    overlay.querySelector('#submit-order').addEventListener('click', async () => {
        const tableNo = overlay.querySelector('#cart-table').value;
        const remark = overlay.querySelector('#cart-remark').value.trim();
        try {
            await createOrder({
                table_no: tableNo,
                remark: remark,
                items: cart.map(item => ({
                    dish_name: item.dish_name,
                    price: item.price,
                    quantity: item.quantity
                }))
            });
            cart = [];
            updateCartFab();
            closeModal();
            renderDishList();
            showToast('🎉 下单成功！');
        } catch (err) {
            showToast('下单失败: ' + err.message);
        }
    });
}

// 加载数据
async function loadData() {
    try {
        const [dishesRes, catsRes] = await Promise.all([
            getDishes('', true),
            getCategories()
        ]);
        allDishes = dishesRes.data || [];
        categories = catsRes.data || [];
        renderCategories();
        renderDishList();
    } catch (err) {
        showToast('加载失败: ' + err.message);
    }
}

// 搜索过滤
function filterDishes(keyword) {
    const container = document.getElementById('dish-list');
    if (!container) return;

    let filtered = allDishes;
    if (currentCategory) {
        filtered = filtered.filter(d => d.category === currentCategory);
    }
    if (keyword) {
        filtered = filtered.filter(d => d.name.includes(keyword));
    }

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="ri-search-line"></i>
                <p>没有找到匹配的菜品</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(dish => dishCardHtml(dish)).join('');
}

// 渲染点餐页面
export function renderOrderPage() {
    const container = document.getElementById('app-content');
    container.innerHTML = `
        <div class="search-box">
            <i class="ri-search-line"></i>
            <input type="text" id="dish-search" placeholder="搜索菜品...">
        </div>
        <div class="cat-scroll mb-3" id="cat-list"></div>
        <div id="dish-list" class="dish-grid">
            <div class="empty-state">
                <i class="ri-loader-4-line animate-spin" style="color:var(--primary);opacity:0.5;"></i>
                <p>加载中...</p>
            </div>
        </div>
        <div class="cart-fab" id="cart-fab" style="display:none;">
            <i class="ri-shopping-cart-2-fill" style="font-size:24px;"></i>
            <span class="cart-badge">0</span>
        </div>
    `;

    loadData();

    // 事件委托：分类标签
    document.getElementById('cat-list').addEventListener('click', (e) => {
        const tag = e.target.closest('.cat-tag');
        if (tag) {
            currentCategory = tag.dataset.cat;
            renderCategories();
            renderDishList();
        }
    });

    // 事件委托：菜品加减
    document.getElementById('dish-list').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const action = btn.dataset.action;
        if (action === 'plus') {
            addToCart({ id: btn.dataset.id, name: btn.dataset.name, price: parseFloat(btn.dataset.price) });
        } else if (action === 'minus') {
            removeFromCart(btn.dataset.name);
        }
    });

    // 搜索
    document.getElementById('dish-search').addEventListener('input', (e) => {
        filterDishes(e.target.value.trim());
    });

    // 购物车按钮
    document.getElementById('cart-fab').addEventListener('click', showCartModal);

    updateCartFab();
}
