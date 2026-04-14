// 后台管理页面模块
import { getDishes, getCategories, createDish, updateDish, deleteDish } from './api.js';
import { showToast, formatPrice, showModal, closeModal, showConfirm } from './utils.js';

let adminDishes = [];
let adminCategories = [];
let adminCatFilter = '';

// 渲染菜品列表
function renderAdminDishes() {
    const container = document.getElementById('admin-dish-list');
    if (!container) return;

    const filtered = adminCatFilter
        ? adminDishes.filter(d => d.category === adminCatFilter)
        : adminDishes;

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="ri-restaurant-line"></i>
                <p>暂无菜品，点击上方按钮添加</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(dish => `
        <div class="card" style="padding:14px;">
            <div class="flex items-start gap-3">
                ${dish.image_url
                    ? `<div class="dish-img-wrap-sm"><img src="${dish.image_url}" alt="${dish.name}" class="dish-img" loading="lazy"></div>`
                    : `<div class="dish-img-wrap-sm dish-img-placeholder"><i class="ri-restaurant-line text-xl text-orange-300"></i></div>`
                }
                <div class="flex-1 min-w-0">
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
                        <span style="font-weight:700;font-size:15px;color:var(--text-primary);">${dish.name}</span>
                        <span style="font-size:11px;background:var(--primary-light);color:var(--primary-dark);padding:2px 8px;border-radius:20px;font-weight:600;">${dish.category}</span>
                        ${dish.is_active ?
                            '<span style="font-size:11px;background:var(--success-light);color:#059669;padding:2px 8px;border-radius:20px;font-weight:600;">上架</span>' :
                            '<span style="font-size:11px;background:#F3F4F6;color:#9CA3AF;padding:2px 8px;border-radius:20px;font-weight:600;">下架</span>'
                        }
                    </div>
                    <div class="dish-price" style="margin-bottom:10px;">${formatPrice(dish.price)}</div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">
                        <button class="btn-secondary" style="font-size:11px;padding:7px 14px;border-radius:var(--radius-sm);" data-toggle-dish="${dish.id}" data-active="${dish.is_active}">
                            ${dish.is_active ? '<i class="ri-eye-off-line" style="margin-right:3px;"></i>下架' : '<i class="ri-eye-line" style="margin-right:3px;"></i>上架'}
                        </button>
                        <button class="btn-secondary" style="font-size:11px;padding:7px 14px;border-radius:var(--radius-sm);" data-edit-dish="${dish.id}">
                            <i class="ri-edit-line" style="margin-right:3px;"></i>编辑
                        </button>
                        <button class="btn-danger" style="font-size:11px;padding:7px 14px;border-radius:var(--radius-sm);" data-delete-dish="${dish.id}">
                            <i class="ri-delete-bin-line" style="margin-right:3px;"></i>删除
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

// 渲染分类过滤
function renderAdminCategories() {
    const container = document.getElementById('admin-cat-filter');
    if (!container) return;
    const allTag = `<span class="cat-tag ${!adminCatFilter ? 'active' : ''}" data-admin-cat="">
        <i class="ri-apps-line" style="margin-right:3px;font-size:13px;"></i>全部
    </span>`;
    const tags = adminCategories.map(cat =>
        `<span class="cat-tag ${adminCatFilter === cat ? 'active' : ''}" data-admin-cat="${cat}">${cat}</span>`
    ).join('');
    container.innerHTML = allTag + tags;
}

// 显示添加/编辑菜品弹窗
function showDishForm(dish = null) {
    const isEdit = !!dish;
    const title = isEdit ? '编辑菜品' : '添加菜品';
    const defaultCategories = ['烤串', '烤蔬菜', '海鲜', '主食', '饮品', '小吃'];
    const allCats = [...new Set([...adminCategories, ...defaultCategories])];
    const catOptions = allCats.map(c => `<option value="${c}" ${dish && dish.category === c ? 'selected' : ''}>${c}</option>`).join('');

    const currentImgUrl = dish ? (dish.image_url || '') : '';
    const imgPreview = currentImgUrl
        ? `<img src="${currentImgUrl}" alt="菜品图片" class="dish-form-preview">`
        : `<div class="dish-form-preview-empty"><i class="ri-image-add-line text-2xl" style="color:var(--text-muted);"></i><span style="font-size:11px;color:var(--text-muted);margin-top:4px;">暂无图片</span></div>`;

    const html = `
        <div>
            <h3 style="font-size:17px;font-weight:800;color:var(--text-primary);margin-bottom:20px;display:flex;align-items:center;gap:8px;">
                <i class="ri-restaurant-line" style="color:var(--primary);font-size:20px;"></i>${title}
            </h3>
            <div style="margin-bottom:16px;">
                <label style="display:block;font-size:13px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;">菜品图片</label>
                <div style="display:flex;align-items:center;gap:12px;">
                    <div id="img-preview">${imgPreview}</div>
                    <div style="flex:1;">
                        <input class="input-field" id="dish-image-url" placeholder="输入图片URL地址" value="${currentImgUrl}">
                        <p style="font-size:11px;color:var(--text-muted);margin-top:4px;">粘贴图片链接，回车预览</p>
                    </div>
                </div>
            </div>
            <div style="margin-bottom:16px;">
                <label style="display:block;font-size:13px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;">菜品名称</label>
                <input class="input-field" id="dish-name" placeholder="例如：羊肉串" value="${dish ? dish.name : ''}">
            </div>
            <div style="margin-bottom:16px;">
                <label style="display:block;font-size:13px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;">单价（元）</label>
                <input class="input-field" id="dish-price" type="number" step="0.5" min="0" placeholder="例如：5.00" value="${dish ? dish.price : ''}">
            </div>
            <div style="margin-bottom:16px;">
                <label style="display:block;font-size:13px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;">分类</label>
                <select class="table-select" id="dish-category">${catOptions}</select>
            </div>
            <div style="margin-bottom:16px;">
                <label style="display:block;font-size:13px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;">或输入新分类</label>
                <input class="input-field" id="dish-new-category" placeholder="输入新分类名称（可选）">
            </div>
            <div style="display:flex;gap:10px;margin-top:20px;">
                <button class="btn-secondary" style="flex:1;padding:13px 0;text-align:center;" id="dish-form-cancel">取消</button>
                <button class="btn-primary" style="flex:1;" id="dish-form-save">
                    <i class="ri-check-line" style="margin-right:4px;"></i>${isEdit ? '保存修改' : '添加菜品'}
                </button>
            </div>
        </div>
    `;

    const overlay = showModal(html);

    // 图片URL输入预览
    const imgInput = overlay.querySelector('#dish-image-url');
    imgInput.addEventListener('change', () => {
        const url = imgInput.value.trim();
        const previewEl = overlay.querySelector('#img-preview');
        if (url) {
            previewEl.innerHTML = `<img src="${url}" alt="菜品图片" class="dish-form-preview" onerror="this.parentElement.innerHTML='<div class=\\'dish-form-preview-empty\\'><i class=\\'ri-image-add-line text-2xl\\' style=\\'color:#EF4444;\\'></i><span style=\\'font-size:11px;color:#EF4444;margin-top:4px;\\'>加载失败</span></div>'">`;
        } else {
            previewEl.innerHTML = `<div class="dish-form-preview-empty"><i class="ri-image-add-line text-2xl" style="color:var(--text-muted);"></i><span style="font-size:11px;color:var(--text-muted);margin-top:4px;">暂无图片</span></div>`;
        }
    });
    imgInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') imgInput.dispatchEvent(new Event('change'));
    });

    overlay.querySelector('#dish-form-cancel').addEventListener('click', () => closeModal());

    overlay.querySelector('#dish-form-save').addEventListener('click', async () => {
        const name = overlay.querySelector('#dish-name').value.trim();
        const price = parseFloat(overlay.querySelector('#dish-price').value);
        const newCat = overlay.querySelector('#dish-new-category').value.trim();
        const category = newCat || overlay.querySelector('#dish-category').value;
        const image_url = overlay.querySelector('#dish-image-url').value.trim();

        if (!name) { showToast('请输入菜品名称'); return; }
        if (isNaN(price) || price <= 0) { showToast('请输入有效的单价'); return; }
        if (!category) { showToast('请选择或输入分类'); return; }

        try {
            if (isEdit) {
                await updateDish(dish.id, { name, price, category, image_url });
                showToast('修改成功');
            } else {
                await createDish({ name, price, category, image_url });
                showToast('添加成功');
            }
            closeModal();
            await loadAdminData();
        } catch (err) {
            showToast('操作失败: ' + err.message);
        }
    });
}

// 加载后台数据
async function loadAdminData() {
    try {
        const [dishesRes, catsRes] = await Promise.all([
            getDishes(),
            getCategories()
        ]);
        adminDishes = dishesRes.data || [];
        adminCategories = catsRes.data || [];
        renderAdminCategories();
        renderAdminDishes();
    } catch (err) {
        showToast('加载失败: ' + err.message);
    }
}

// 渲染管理页面
export function renderAdminPage() {
    const container = document.getElementById('app-content');
    container.innerHTML = `
        <div class="page-header">
            <div class="page-title"><i class="ri-settings-3-line"></i>菜品管理</div>
            <button class="btn-primary" id="add-dish-btn" style="width:auto;padding:10px 18px;font-size:13px;display:flex;align-items:center;gap:4px;">
                <i class="ri-add-line"></i>添加菜品
            </button>
        </div>
        <div class="stat-row" style="grid-template-columns:repeat(2,1fr);">
            <div class="stat-card">
                <div class="stat-num" id="dish-count">0</div>
                <div class="stat-label">全部菜品</div>
            </div>
            <div class="stat-card">
                <div class="stat-num" id="cat-count" style="color:var(--success);">0</div>
                <div class="stat-label">菜品分类</div>
            </div>
        </div>
        <div class="cat-scroll mb-3" id="admin-cat-filter"></div>
        <div id="admin-dish-list">
            <div class="empty-state">
                <i class="ri-loader-4-line animate-spin" style="color:var(--primary);opacity:0.5;"></i>
                <p>加载中...</p>
            </div>
        </div>
    `;

    loadAdminData().then(() => {
        const countEl = document.getElementById('dish-count');
        const catCountEl = document.getElementById('cat-count');
        if (countEl) countEl.textContent = adminDishes.length;
        if (catCountEl) catCountEl.textContent = adminCategories.length;
    });

    // 添加菜品
    document.getElementById('add-dish-btn').addEventListener('click', () => showDishForm());

    // 分类过滤
    document.getElementById('admin-cat-filter').addEventListener('click', (e) => {
        const tag = e.target.closest('[data-admin-cat]');
        if (tag) {
            adminCatFilter = tag.dataset.adminCat;
            renderAdminCategories();
            renderAdminDishes();
        }
    });

    // 事件委托：菜品操作
    document.getElementById('admin-dish-list').addEventListener('click', async (e) => {
        // 上下架
        const toggleBtn = e.target.closest('[data-toggle-dish]');
        if (toggleBtn) {
            const id = parseInt(toggleBtn.dataset.toggleDish);
            const currentActive = parseInt(toggleBtn.dataset.active);
            const newActive = currentActive ? 0 : 1;
            try {
                await updateDish(id, { is_active: newActive });
                showToast(newActive ? '已上架' : '已下架');
                await loadAdminData();
            } catch (err) {
                showToast('操作失败');
            }
            return;
        }

        // 编辑
        const editBtn = e.target.closest('[data-edit-dish]');
        if (editBtn) {
            const id = parseInt(editBtn.dataset.editDish);
            const dish = adminDishes.find(d => d.id === id);
            if (dish) showDishForm(dish);
            return;
        }

        // 删除
        const deleteBtn = e.target.closest('[data-delete-dish]');
        if (deleteBtn) {
            const id = parseInt(deleteBtn.dataset.deleteDish);
            const dish = adminDishes.find(d => d.id === id);
            const confirmed = await showConfirm(`确认删除"${dish ? dish.name : ''}"？`);
            if (confirmed) {
                try {
                    await deleteDish(id);
                    showToast('删除成功');
                    await loadAdminData();
                } catch (err) {
                    showToast('删除失败');
                }
            }
            return;
        }
    });
}
