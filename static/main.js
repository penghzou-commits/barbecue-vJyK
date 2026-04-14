// 主入口模块
import { renderOrderPage } from './order.js';
import { renderOrdersPage } from './orders.js';
import { renderAdminPage } from './admin.js';

// 当前激活的Tab
let currentTab = 'order';

// Tab页面映射
const TAB_RENDERERS = {
    order: renderOrderPage,
    orders: renderOrdersPage,
    admin: renderAdminPage,
};

// 切换Tab
function switchTab(tab) {
    if (currentTab === tab) return;
    currentTab = tab;

    // 更新Tab按钮状态
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tab);
    });

    // 渲染对应页面
    const renderer = TAB_RENDERERS[tab];
    if (renderer) renderer();
}

// 初始化
function init() {
    // 绑定Tab切换事件
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            switchTab(btn.dataset.tab);
        });
    });

    // 默认渲染点餐页面
    renderOrderPage();
}

// DOM加载完成后初始化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
