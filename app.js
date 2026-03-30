// Mock Initial Data
const initialProducts = [
    {
        id: 1,
        title: "銀座白金禮盒 | 木盒裝精緻和果子",
        price_jpy: 3500,
        category: "美食甜點",
        image: "images/snacks.png",
        description: "東京銀座限定，嚴選和果子，極簡木盒包裝，送禮首選。"
    },
    {
        id: 2,
        title: "日本神級保養 | 煥采能量精華液",
        price_jpy: 12800,
        category: "美妝保養",
        image: "images/skincare.png",
        description: "日本藥妝店銷量 NO.1，深層修護肌膚，恢復自然光澤。"
    }
];

// State Management
let products = JSON.parse(localStorage.getItem('jp_products')) || initialProducts;
let cart = JSON.parse(localStorage.getItem('jp_cart')) || [];
const EXCHANGE_RATE = 0.22; // JPY to TWD
const SHIPPING_FEE = 150; // Manual shipping fee for example

// Auth State
const ADMIN_PASSWORD = "admin888"; 
const checkIsAdmin = () => localStorage.getItem('jp_user_role') === 'admin';
const checkIsLoggedIn = () => localStorage.getItem('jp_logged_in') === 'true';

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('productGrid')) {
        renderProducts();
    }
    updateCartIcon();
    initAdminUI();
});

// Admin UI & Auth Logic
function initAdminUI() {
    const adminBtn = document.getElementById('adminNavLink');
    const authBtn = document.getElementById('authBtn');
    const username = localStorage.getItem('jp_username');
    
    if (adminBtn) {
        adminBtn.style.display = checkIsAdmin() ? 'block' : 'none';
    }
    
    if (authBtn) {
        if (checkIsLoggedIn()) {
            authBtn.innerHTML = `Hi, ${username} <span style="margin-left:8px; opacity:0.6; font-size:0.8rem;">(登出)</span>`;
            authBtn.onclick = handleLogout;
            authBtn.href = '#';
        } else {
            authBtn.textContent = '登入';
            authBtn.onclick = null;
            authBtn.href = 'login.html';
        }
    }
}

function handleLogout(e) {
    if (e) e.preventDefault();
    localStorage.removeItem('jp_logged_in');
    localStorage.removeItem('jp_user_role');
    localStorage.removeItem('jp_username');
    showToast('已安全登出');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 800);
}

// Removing previous hidden trigger logic as requested for visible UI

// Render Product Grid
function renderProducts() {
    const grid = document.getElementById('productGrid');
    if (!grid) return;

    grid.innerHTML = products.map(product => `
        <div class="card" onclick="openDetail(${product.id})" data-aos>
            <div class="card-img">
                <img src="${product.image}" alt="${product.title}">
            </div>
            <div class="card-content">
                <div class="category">${product.category}</div>
                <div class="title">${product.title}</div>
                <div class="price-row">
                    <div class="price">NT$ ${Math.round(product.price_jpy * EXCHANGE_RATE).toLocaleString()}</div>
                    <button class="btn-order" onclick="event.stopPropagation(); addToCart(${product.id})">立即預訂</button>
                </div>
            </div>
        </div>
    `).join('');
}

// Shopping Cart Functions
function addToCart(id) {
    const product = products.find(p => p.id === id);
    cart.push(product);
    localStorage.setItem('jp_cart', JSON.stringify(cart));
    updateCartIcon();
    showToast(`已將 ${product.title} 加入清單`);
}

function updateCartIcon() {
    const btn = document.querySelector('.nav-links .btn-order');
    if (btn) {
        btn.innerHTML = `🛒 我的清單 (${cart.length})`;
    }
}

// Modal Interaction
function openDetail(id) {
    const p = products.find(product => product.id === id);
    const modal = document.getElementById('productModal');
    const overlay = document.getElementById('modalOverlay');

    modal.innerHTML = `
        <div style="flex: 1; min-height: 400px; background: #f9f9f9;">
            <img src="${p.image}" style="width: 100%; height: 100%; object-fit: cover;">
        </div>
        <div style="flex: 1; padding: 3rem; display: flex; flex-direction: column;">
            <div style="font-size: 0.8rem; color: #e63946; font-weight: 700; margin-bottom: 1rem;">${p.category}</div>
            <h2 style="font-size: 2rem; margin-bottom: 1.5rem;">${p.title}</h2>
            <p style="color: #666; font-size: 1.1rem; line-height: 1.8; flex-grow: 1;">${p.description}</p>
            <div style="margin-top: 2rem; border-top: 1px solid #eee; padding-top: 2rem;">
                <div style="font-size: 0.9rem; color: #999;">預估代購金額</div>
                <div style="font-size: 2.2rem; font-weight: 600; color: #333;">NT$ ${Math.round(p.price_jpy * EXCHANGE_RATE).toLocaleString()}</div>
                <button class="btn-order" style="width: 100%; padding: 1.2rem; margin-top: 1.5rem; font-size: 1.1rem;" onclick="addToCart(${p.id})">確認加入清單</button>
            </div>
        </div>
        <button onclick="closeModal()" style="position: absolute; top: 20px; right: 20px; border: none; background: none; font-size: 1.5rem; cursor: pointer;">✕</button>
    `;

    overlay.style.display = 'flex';
    setTimeout(() => {
        overlay.style.opacity = '1';
        modal.classList.add('active');
    }, 10);
}

function closeModal() {
    const overlay = document.getElementById('modalOverlay');
    const modal = document.getElementById('productModal');
    overlay.style.opacity = '0';
    modal.classList.remove('active');
    setTimeout(() => {
        overlay.style.display = 'none';
    }, 300);
}

// Toast Notification
function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;

    toast.textContent = msg;
    toast.style.display = 'block';
    
    // Trigger transition
    setTimeout(() => toast.classList.add('active'), 10);
    
    setTimeout(() => {
        toast.classList.remove('active');
        // Wait for animation to finish before hiding
        setTimeout(() => toast.style.display = 'none', 400);
    }, 3000);
}

// Cart Modal Toggle
function openCart() {
    const list = document.getElementById('cartList');
    const totalEl = document.getElementById('cartTotal');
    const overlay = document.getElementById('cartOverlay');
    const modal = document.getElementById('cartModal');

    if (cart.length === 0) {
        list.innerHTML = '<div style="text-align:center; padding: 2rem; color: #999;">您的清單目前是空的</div>';
        totalEl.textContent = 'NT$ 0';
    } else {
        let total = 0;
        list.innerHTML = cart.map((item, index) => {
            const price = Math.round(item.price_jpy * EXCHANGE_RATE);
            total += price;
            return `
                <div style="display: flex; gap: 1rem; margin-bottom: 1.5rem; padding-bottom: 1rem; border-bottom: 1px solid #f0f0f0; align-items: center;">
                    <img src="${item.image}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px;">
                    <div style="flex-grow: 1;">
                        <div style="font-weight: 600;">${item.title}</div>
                        <div style="font-size: 0.9rem; color: #e63946;">NT$ ${price.toLocaleString()}</div>
                    </div>
                    <button onclick="removeFromCart(${index})" style="background: none; border: none; color: #ccc; cursor: pointer;">✕</button>
                </div>
            `;
        }).join('');
        totalEl.textContent = `NT$ ${total.toLocaleString()}`;
    }

    overlay.style.display = 'flex';
    setTimeout(() => {
        overlay.style.opacity = '1';
        modal.classList.add('active');
    }, 10);
}

function closeCart() {
    const overlay = document.getElementById('cartOverlay');
    const modal = document.getElementById('cartModal');
    overlay.style.opacity = '0';
    modal.classList.remove('active');
    setTimeout(() => {
        overlay.style.display = 'none';
    }, 300);
}

function removeFromCart(index) {
    cart.splice(index, 1);
    localStorage.setItem('jp_cart', JSON.stringify(cart));
    updateCartIcon();
    openCart();
}

function submitOrder() {
    if (cart.length === 0) return;
    
    let total = 0;
    const orderText = cart.map(item => {
        const price = Math.round(item.price_jpy * EXCHANGE_RATE);
        total += price;
        return `- ${item.title}: NT$ ${price.toLocaleString()}`;
    }).join('\n');
    
    const finalMsg = `【JP Proxy 訂單預約】\n\n${orderText}\n\n預估總計：NT$ ${total.toLocaleString()}\n\n---\n請將此訊息傳給代購確認！`;
    
    // Copy to clipboard
    navigator.clipboard.writeText(finalMsg).then(() => {
        showToast('📋 訂單已複製到剪貼簿！請傳送到 Line 給我們。');
        closeCart();
    });
}
