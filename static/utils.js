// 工具函数模块

// Toast提示
export function showToast(message, duration = 1800) {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), duration);
}

// 状态文本映射
export const STATUS_MAP = {
    pending: { text: '待处理', class: 'status-pending', icon: 'ri-time-line' },
    cooking: { text: '制作中', class: 'status-cooking', icon: 'ri-fire-line' },
    served: { text: '已上齐', class: 'status-served', icon: 'ri-check-line' },
    paid: { text: '已结账', class: 'status-paid', icon: 'ri-money-cny-circle-line' },
    cancelled: { text: '已取消', class: 'status-cancelled', icon: 'ri-close-circle-line' },
};

// 状态流转规则
export const STATUS_FLOW = {
    pending: ['cooking', 'cancelled'],
    cooking: ['served', 'cancelled'],
    served: ['paid'],
    paid: [],
    cancelled: [],
};

// 格式化价格
export function formatPrice(price) {
    return '¥' + Number(price).toFixed(2);
}

// 创建弹窗
export function showModal(content) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `<div class="modal-content">${content}</div>`;
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.remove();
    });
    document.body.appendChild(overlay);
    return overlay;
}

// 关闭弹窗
export function closeModal() {
    const overlay = document.querySelector('.modal-overlay');
    if (overlay) overlay.remove();
}

// 确认弹窗
export function showConfirm(message) {
    return new Promise((resolve) => {
        const html = `
            <div style="text-align:center;padding:16px 0 8px;">
                <div style="width:56px;height:56px;margin:0 auto 16px;background:linear-gradient(135deg,var(--primary-light),#FEF3C7);border-radius:50%;display:flex;align-items:center;justify-content:center;">
                    <i class="ri-question-line" style="font-size:28px;color:var(--primary);"></i>
                </div>
                <p style="font-size:15px;font-weight:600;color:var(--text-primary);margin-bottom:24px;line-height:1.5;">${message}</p>
                <div class="flex gap-3">
                    <button class="btn-secondary flex-1 confirm-cancel" style="padding:13px 0;">取消</button>
                    <button class="btn-primary flex-1 confirm-ok">确认</button>
                </div>
            </div>
        `;
        const overlay = showModal(html);
        overlay.querySelector('.confirm-cancel').addEventListener('click', () => {
            overlay.remove();
            resolve(false);
        });
        overlay.querySelector('.confirm-ok').addEventListener('click', () => {
            overlay.remove();
            resolve(true);
        });
    });
}

// 生成桌号列表 (1-20桌)
export function getTableNumbers() {
    return Array.from({ length: 20 }, (_, i) => `${i + 1}号桌`);
}

// 打印小票
export function printReceipt(order) {
    const printArea = document.getElementById('print-area');
    const itemsHtml = order.items.map(item => `
        <tr>
            <td style="padding:2px 0;font-size:12px;">${item.dish_name}</td>
            <td style="padding:2px 4px;font-size:12px;text-align:center;">×${item.quantity}</td>
            <td style="padding:2px 0;font-size:12px;text-align:right;">¥${Number(item.subtotal).toFixed(2)}</td>
        </tr>
    `).join('');

    printArea.innerHTML = `
        <div style="width:72mm;padding:8px;font-family:monospace;">
            <div style="text-align:center;border-bottom:1px dashed #000;padding-bottom:8px;margin-bottom:8px;">
                <div style="font-size:16px;font-weight:bold;">🔥 烧烤店</div>
                <div style="font-size:11px;margin-top:4px;">消费小票</div>
            </div>
            <div style="font-size:12px;margin-bottom:8px;">
                <div>桌号: ${order.table_no}</div>
                <div>单号: #${String(order.id).padStart(4, '0')}</div>
                <div>时间: ${order.created_at}</div>
            </div>
            <div style="border-top:1px dashed #000;border-bottom:1px dashed #000;padding:8px 0;">
                <table style="width:100%;">
                    <tr style="font-size:12px;font-weight:bold;">
                        <td>菜品</td><td style="text-align:center;">数量</td><td style="text-align:right;">小计</td>
                    </tr>
                    ${itemsHtml}
                </table>
            </div>
            <div style="text-align:right;padding:8px 0;font-size:14px;font-weight:bold;border-bottom:1px dashed #000;">
                合计: ¥${Number(order.total_price).toFixed(2)}
            </div>
            ${order.remark ? `<div style="font-size:11px;padding-top:4px;">备注: ${order.remark}</div>` : ''}
            <div style="text-align:center;font-size:10px;padding-top:12px;color:#666;">
                谢谢惠顾，欢迎再来！
            </div>
        </div>
    `;

    printArea.style.display = 'block';
    window.print();
    setTimeout(() => { printArea.style.display = 'none'; }, 500);
}
