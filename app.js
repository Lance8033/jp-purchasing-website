// Supabase Configuration
const SUPABASE_URL = 'https://mlldqnvxsvbazritivqk.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1sbGRxbnZ4c3ZiYXpyaXRpdnFrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ4NTQxMzMsImV4cCI6MjA5MDQzMDEzM30.5k-D5FS9TA8nHrqE8zLsCXL88RDFDgos-dboCD601t0';
let supabaseClient = null;

const initialProducts = [];

// State Management
let products = []; 
let cart = JSON.parse(localStorage.getItem('jp_cart')) || [];
const EXCHANGE_RATE = 0.22;
const SHIPPING_FEE = 150; 

// Auth State
const ADMIN_PASSWORD = "admin888"; 

const checkIsAdmin = () => {
    const role = localStorage.getItem('jp_user_role');
    const result = role && role.toLowerCase().trim() === 'admin';
    console.log('checkIsAdmin verify:', { role, result });
    return result;
};
const checkIsLoggedIn = () => localStorage.getItem('jp_logged_in') === 'true';

// SYSTEM BOOT
document.addEventListener('DOMContentLoaded', async () => {
    console.log('--- System Launching (v3.0) ---');
    console.log('Current Login Status:', checkIsLoggedIn());
    console.log('Current Role:', localStorage.getItem('jp_user_role'));

    // 1. Force initial items so page is NEVER blank
    products = [...initialProducts];
    renderProducts();
    
    // 2. Setup UI
    updateCartIcon();
    initAdminUI();
    
    // 3. Initialize Supabase and Fetch Cloud Data in Background
    if (window.supabase) {
        supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
        console.log('Supabase Engine Loaded');
        fetchProducts(); 
    } else {
        console.error('Supabase library not found!');
    }
});

// Fetching Products from Cloud
async function fetchProducts() {
    if (!supabaseClient) return;
    try {
        console.log('Attempting cloud fetch...');
        const { data, error } = await supabaseClient
            .from('products')
            .select('*')
            .order('created_at', { ascending: false });
            
        if (error) throw error;
        
        if (data && data.length > 0) {
            console.log('Cloud data received:', data.length);
            products = data;
        } else {
            console.log('Cloud is empty, keeping initial products');
            products = [...initialProducts];
        }
        renderProducts();
    } catch (err) {
        console.warn('Cloud sync failed, staying offline:', err);
        products = [...initialProducts];
        renderProducts();
    }
}

// Cloud Operations
async function cloudAddProduct(product) {
    if (!supabaseClient) return;
    const { data, error } = await supabaseClient.from('products').insert([product]);
    if (error) throw error;
    await fetchProducts();
}

async function cloudDeleteProduct(id) {
    if (!supabaseClient) return;
    const { error } = await supabaseClient.from('products').delete().eq('id', id);
    if (error) throw error;
    await fetchProducts();
}

// UI Logic
function initAdminUI() {
    const adminBtn = document.getElementById('adminNavLink');
    const authBtn = document.getElementById('authBtn');
    const username = localStorage.getItem('jp_username');
    
    console.log('Initializing Admin UI. IsAdmin:', checkIsAdmin(), 'Stored Role:', localStorage.getItem('jp_user_role'));

    if (adminBtn) {
        const isAdm = checkIsAdmin();
        adminBtn.style.display = isAdm ? 'block' : 'none';
        console.log('Admin Button found, setting display to:', isAdm ? 'block' : 'none');
    } else {
        console.warn('Admin Nav Link element NOT found in DOM');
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
    setTimeout(() => { window.location.href = 'index.html'; }, 800);
}

function renderProducts() {
    console.log('Rendering products grid, count:', products.length);
    const grid = document.getElementById('productGrid');
    if (!grid) return;

    if (products.length === 0) {
        grid.innerHTML = '<div style="padding:4rem; grid-column:1/-1; text-align:center; color:#999;">目前型錄沒有商品</div>';
        return;
    }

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

function addToCart(id, qty = 1) {
    const product = products.find(p => p.id === id);
    if (!product) return;
    
    // Check if item already in cart
    const existingIndex = cart.findIndex(item => item.id === id);
    if (existingIndex !== -1) {
        cart[existingIndex].qty += qty;
    } else {
        cart.push({ ...product, qty: qty });
    }
    
    localStorage.setItem('jp_cart', JSON.stringify(cart));
    updateCartIcon();
    showToast(`已將 ${product.title} (${qty}件) 加入清單`);
}

function updateCartIcon() {
    const btn = document.querySelector('.nav-links .btn-order');
    if (btn) {
        const totalQty = cart.reduce((sum, item) => sum + (item.qty || 1), 0);
        btn.innerHTML = `🛒 我的清單 (${totalQty})`;
    }
}

function openDetail(id) {
    const p = products.find(product => product.id === id);
    if (!p) return;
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
            
            <div class="qty-wrapper">
                <div class="qty-btn" onclick="updateModalQty(-1)">-</div>
                <div id="modalQtyDisplay" class="qty-input">1</div>
                <div class="qty-btn" onclick="updateModalQty(1)">+</div>
            </div>

            <div style="margin-top: 2rem; border-top: 1px solid #eee; padding-top: 2rem;">
                <div style="font-size: 0.9rem; color: #999;">預估代購單價</div>
                <div style="font-size: 2.2rem; font-weight: 600; color: #333;">NT$ ${Math.round(p.price_jpy * EXCHANGE_RATE).toLocaleString()}</div>
                <button class="btn-order" style="width: 100%; padding: 1.2rem; margin-top: 1.5rem; font-size: 1.1rem;" onclick="addToCartFromModal(${p.id})">確認加入清單</button>
            </div>
        </div>
        <button onclick="closeModal()" style="position: absolute; top: 20px; right: 20px; border: none; background: none; font-size: 1.5rem; cursor: pointer;">✕</button>
    `;

    overlay.style.display = 'flex';
    setTimeout(() => { overlay.style.opacity = '1'; modal.classList.add('active'); }, 10);
}

function closeModal() {
    const overlay = document.getElementById('modalOverlay');
    const modal = document.getElementById('productModal');
    overlay.style.opacity = '0';
    modal.classList.remove('active');
    setTimeout(() => { overlay.style.display = 'none'; }, 300);
}

function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.style.display = 'block';
    setTimeout(() => { toast.classList.add('active'); }, 10);
    setTimeout(() => {
        toast.classList.remove('active');
        setTimeout(() => { toast.style.display = 'none'; }, 400);
    }, 3000);
}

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
            const unitPrice = Math.round(item.price_jpy * EXCHANGE_RATE);
            const qty = item.qty || 1;
            const linePrice = unitPrice * qty;
            total += linePrice;
            return `
                <div style="display: flex; gap: 1rem; margin-bottom: 1.5rem; padding-bottom: 1rem; border-bottom: 1px solid #f0f0f0; align-items: center;">
                    <img src="${item.image}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px;">
                    <div style="flex-grow: 1;">
                        <div style="font-weight: 600;">${item.title}</div>
                        <div style="font-size: 0.9rem; color: #e63946;">NT$ ${unitPrice.toLocaleString()} × ${qty}</div>
                        <div style="font-size: 0.8rem; opacity: 0.5;">小計: NT$ ${linePrice.toLocaleString()}</div>
                    </div>
                    <button onclick="removeFromCart(${index})" style="background: none; border: none; color: #ccc; cursor: pointer;">✕</button>
                </div>
            `;
        }).join('');
        totalEl.textContent = `NT$ ${total.toLocaleString()}`;
    }
    overlay.style.display = 'flex';
    setTimeout(() => { overlay.style.opacity = '1'; modal.classList.add('active'); }, 10);
}

function closeCart() {
    const overlay = document.getElementById('cartOverlay');
    const modal = document.getElementById('cartModal');
    overlay.style.opacity = '0';
    modal.classList.remove('active');
    setTimeout(() => { overlay.style.display = 'none'; }, 300);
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
        const unitPrice = Math.round(item.price_jpy * EXCHANGE_RATE);
        const qty = item.qty || 1;
        const linePrice = unitPrice * qty;
        total += linePrice;
        return `- ${item.title} × ${qty}: NT$ ${linePrice.toLocaleString()}`;
    }).join('\n');
    const finalMsg = `【JP Proxy 訂單預約】\n\n${orderText}\n\n預估總計：NT$ ${total.toLocaleString()}\n\n---\n請將此訊息傳給代購確認！`;
    navigator.clipboard.writeText(finalMsg).then(() => {
        showToast('📋 訂單已複製到剪貼簿！請以此訊息聯絡代購。');
        closeCart();
    });
}

// Helpers for Quantity
function updateModalQty(delta) {
    const el = document.getElementById('modalQtyDisplay');
    if (!el) return;
    let val = parseInt(el.textContent);
    val = Math.max(1, val + delta);
    el.textContent = val;
}

function addToCartFromModal(id) {
    const el = document.getElementById('modalQtyDisplay');
    const qty = el ? parseInt(el.textContent) : 1;
    addToCart(id, qty);
    closeModal();
}
