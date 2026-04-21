// Hash for "asperite.dev" (SHA-256)
const ADMIN_HASH = "1948d075f19b0ec4c99a9d2a7f14e4f6dd8dd4587b84b6d4d8d5cf918b64e279";

// Initial Demo State
const defaultCategories = ['Game Assets', 'UI Kits', 'Templates'];
const defaultAssets = [
    {
        id: "demo-1",
        name: "Cyber Grid Pack",
        category: "Game Assets",
        description: "A high-contrast, black-and-white futuristic asset pack perfect for cyberpunk UI, stylized backgrounds, and minimal overlays. Includes seamless patterns.",
        image: "assets/cyber_grid_thumb.png"
    }
];

let categories = JSON.parse(localStorage.getItem('quantix_categories')) || defaultCategories;
let assets = JSON.parse(localStorage.getItem('quantix_assets')) || defaultAssets;
let currentUser = sessionStorage.getItem('quantix_admin') === 'true';

// DOM Elements
const assetsGrid = document.getElementById('assetsGrid');
const categoryFilters = document.getElementById('categoryFilters');
const assetModal = document.getElementById('assetModal');
const adminLoginModal = document.getElementById('adminLoginModal');
const adminDashboardModal = document.getElementById('adminDashboardModal');
let currentDownloadAsset = null;

// Smooth Scrolling for Nav
document.querySelectorAll('nav a').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const targetId = this.getAttribute('href');
        document.querySelector(targetId).scrollIntoView({ behavior: 'smooth' });

        document.querySelectorAll('nav a').forEach(a => a.classList.remove('active'));
        this.classList.add('active');
    });
});

// Render Categories
function renderCategories() {
    const currentActive = document.querySelector('.cat-btn.active')?.dataset.cat || 'all';

    categoryFilters.innerHTML = `<button class="cat-btn ${currentActive === 'all' ? 'active' : ''}" data-cat="all">All</button>`;

    categories.forEach(cat => {
        categoryFilters.innerHTML += `<button class="cat-btn ${currentActive === cat ? 'active' : ''}" data-cat="${cat}">${cat}</button>`;
    });

    document.querySelectorAll('.cat-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            renderAssets(e.target.dataset.cat);
            // Smoothly scroll to assets grid after picking a category
            document.getElementById('assets').scrollIntoView({ behavior: 'smooth' });
        });
    });
}

// Render Assets
function renderAssets(filterCat = 'all') {
    assetsGrid.innerHTML = '';

    let filtered = assets.filter(asset => filterCat === 'all' || asset.category === filterCat);

    if (filtered.length === 0) {
        assetsGrid.innerHTML = '<p style="color: #666; text-align: center; grid-column: 1/-1;">No assets found.</p>';
        return;
    }

    filtered.forEach(asset => {
        const card = document.createElement('div');
        card.className = 'asset-card';
        card.innerHTML = `
            <img class="asset-img" src="${asset.image}" alt="${asset.name}" onerror="this.src='https://via.placeholder.com/400x300/111/555?text=Missing+Image'">
            <div class="asset-info">
                <div class="asset-title">${asset.name}</div>
                <div class="asset-meta">
                    <span>${asset.category}</span>
                    <span class="free-tag">FREE</span>
                </div>
            </div>
        `;

        card.addEventListener('click', () => openAssetModal(asset));
        assetsGrid.appendChild(card);
    });
}

// Asset Modal
function openAssetModal(asset) {
    currentDownloadAsset = asset;
    document.getElementById('modalImg').src = asset.image;
    document.getElementById('modalTitle').textContent = asset.name;
    document.getElementById('modalCategory').textContent = asset.category;
    document.getElementById('modalDesc').textContent = asset.description;

    assetModal.style.display = 'flex';
    requestAnimationFrame(() => assetModal.classList.add('show'));
}

function closeModal(modal) {
    modal.classList.remove('show');
    setTimeout(() => {
        modal.style.display = 'none';
        if (modal === adminLoginModal) {
            document.getElementById('adminPassword').value = '';
            document.getElementById('loginError').textContent = '';
        }
        if (modal === assetModal) {
            currentDownloadAsset = null;
        }
    }, 300);
}

// Admin Hash Function
async function sha256(message) {
    const msgBuffer = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Admin Listeners
document.getElementById('adminTrigger').addEventListener('click', () => {
    if (currentUser) {
        openAdminDashboard();
    } else {
        adminLoginModal.style.display = 'flex';
        requestAnimationFrame(() => adminLoginModal.classList.add('show'));
    }
});

document.querySelectorAll('.close-btn').forEach(btn => {
    btn.addEventListener('click', function () {
        const modal = this.closest('.modal');
        closeModal(modal);
    });
});

window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        closeModal(e.target);
    }
});

// Admin Login
document.getElementById('loginBtn').addEventListener('click', async () => {
    const pwd = document.getElementById('adminPassword').value;
    const err = document.getElementById('loginError');
    if (!pwd) return;

    const hash = await sha256(pwd);
    if (hash === ADMIN_HASH) {
        sessionStorage.setItem('quantix_admin', 'true');
        currentUser = true;
        closeModal(adminLoginModal);
        openAdminDashboard();
    } else {
        err.textContent = 'Invalid credentials. Access denied.';
    }
});

function openAdminDashboard() {
    renderAdminList();
    renderAdminCategoryList();
    adminDashboardModal.style.display = 'flex';
    requestAnimationFrame(() => adminDashboardModal.classList.add('show'));
}

// Category Management
document.getElementById('addCategoryBtn').addEventListener('click', () => {
    const name = document.getElementById('newCategoryName').value.trim();
    if (!name) return;

    if (!categories.includes(name)) {
        categories.push(name);
        saveData();
        renderAdminCategoryList();
        renderCategories();

        const activeCat = document.querySelector('.cat-btn.active')?.dataset.cat || 'all';
        renderAssets(activeCat);
    }
    document.getElementById('newCategoryName').value = '';
});

function renderAdminCategoryList() {
    const list = document.getElementById('adminCategoryList');
    list.innerHTML = '';
    categories.forEach((cat) => {
        const item = document.createElement('div');
        item.className = 'admin-list-item';
        item.innerHTML = `
            <span>${cat}</span>
            <button onclick="removeCategory('${cat}')">Delete</button>
        `;
        list.appendChild(item);
    });
}

function removeCategory(catName) {
    if (confirm(`Delete the category "${catName}"?`)) {
        categories = categories.filter(c => c !== catName);
        saveData();
        renderAdminCategoryList();
        renderCategories();
        const activeCat = document.querySelector('.cat-btn.active')?.dataset.cat || 'all';
        renderAssets(activeCat);
    }
}

// Helper to read local files to base64
function readFileAsDataURL(file) {
    return new Promise((resolve) => {
        if (!file) return resolve(null);
        const reader = new FileReader();
        reader.onload = e => resolve(e.target.result);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
    });
}

// Asset Management
document.getElementById('addAssetBtn').addEventListener('click', async () => {
    const name = document.getElementById('newAssetName').value;
    const cat = document.getElementById('newAssetCat').value;
    const desc = document.getElementById('newAssetDesc').value;

    // File inputs
    const imgFile = document.getElementById('newAssetImg').files[0];
    const assetFile = document.getElementById('newAssetFile').files[0];

    if (!name || !cat) return alert('Name and Category required.');

    const btn = document.getElementById('addAssetBtn');
    const ogText = btn.textContent;
    btn.textContent = 'Saving...';
    btn.disabled = true;

    // Convert file object to Base64 so it can stick around in Local Storage
    let imgBase64 = await readFileAsDataURL(imgFile);
    let fileBase64 = await readFileAsDataURL(assetFile);

    // Provide a simple blank placeholder if no image URL is provided by user, instead of cyber_grid
    let img = imgBase64;

    // Provide a simple blank placeholder if no image URL is provided by user, instead of cyber_grid
    if (!img) {
        img = `https://via.placeholder.com/600x400/111/fff?text=${encodeURIComponent(name)}`;
    }

    const newAsset = {
        id: 'asset-' + Date.now(),
        name,
        category: cat,
        description: desc,
        image: img,
        fileData: fileBase64,
        fileName: assetFile ? assetFile.name : null
    };

    assets.unshift(newAsset);
    saveData();
    renderAdminList();

    if (!categories.includes(cat)) {
        categories.push(cat);
        saveData();
        renderAdminCategoryList();
        renderCategories();
    }

    const activeCat = document.querySelector('.cat-btn.active')?.dataset.cat || 'all';
    renderAssets(activeCat);

    document.getElementById('newAssetName').value = '';
    document.getElementById('newAssetCat').value = '';
    document.getElementById('newAssetDesc').value = '';
    document.getElementById('newAssetImg').value = '';
    document.getElementById('newAssetFile').value = '';

    btn.textContent = ogText;
    btn.disabled = false;
});

function renderAdminList() {
    const list = document.getElementById('adminAssetList');
    list.innerHTML = '';
    assets.forEach((asset, idx) => {
        const item = document.createElement('div');
        item.className = 'admin-list-item';
        item.innerHTML = `
            <div style="display:flex; align-items:center; gap: 10px;">
                <img src="${asset.image}" style="width: 40px; height: 30px; object-fit: cover; border-radius: 4px;" onerror="this.src='https://via.placeholder.com/40x30/111/555'">
                <span>${asset.name} <small style="color:#666">(${asset.category})</small></span>
            </div>
            <button onclick="removeAsset(${idx})">Delete</button>
        `;
        list.appendChild(item);
    });
}

function removeAsset(index) {
    if (confirm('Delete this asset?')) {
        assets.splice(index, 1);
        saveData();
        renderAdminList();
        const activeCat = document.querySelector('.cat-btn.active')?.dataset.cat || 'all';
        renderAssets(activeCat);
    }
}

function saveData() {
    localStorage.setItem('quantix_assets', JSON.stringify(assets));
    localStorage.setItem('quantix_categories', JSON.stringify(categories));
}

document.getElementById('logoutBtn').addEventListener('click', () => {
    sessionStorage.removeItem('quantix_admin');
    currentUser = false;
    closeModal(adminDashboardModal);
});

// Download System - Now downloads the actual image file / URL provided for the asset
document.querySelector('.download-btn').addEventListener('click', function () {
    if (!currentDownloadAsset) return;

    const btn = this;
    const ogText = btn.textContent;
    btn.textContent = 'Generating...';
    btn.style.background = '#4CAF50';

    setTimeout(async () => {
        try {
            if (currentDownloadAsset.fileData) {
                // If they attached a real asset file, download that base64 file string!
                const a = document.createElement('a');
                a.href = currentDownloadAsset.fileData;
                a.download = currentDownloadAsset.fileName || `${currentDownloadAsset.name.replace(/\s+/g, '_').toLowerCase()}_quantix.zip`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
            } else {
                // Fallback: Fetch the image from URL as blob to ensure true download
                const response = await fetch(currentDownloadAsset.image);
                if (!response.ok) throw new Error('Network response was not ok');
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);

                const a = document.createElement('a');
                a.href = url;

                // Extract a reasonable file extension like .png or .jpg, default to .png
                let ext = '.png';
                if (currentDownloadAsset.image.includes('.jpg')) ext = '.jpg';
                if (currentDownloadAsset.image.includes('.gif')) ext = '.gif';

                a.download = `${currentDownloadAsset.name.replace(/\s+/g, '_').toLowerCase()}_quantix${ext}`;
                document.body.appendChild(a);
                a.click();

                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
            }
        } catch (error) {
            // Fallback strategy if fetch fails (e.g. CORS issues)
            const a = document.createElement('a');
            a.href = currentDownloadAsset.image;
            a.target = '_blank';
            a.download = `${currentDownloadAsset.name.replace(/\s+/g, '_').toLowerCase()}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        }

        btn.textContent = 'Downloaded!';

        setTimeout(() => {
            btn.textContent = ogText;
            btn.style.background = '';
        }, 3000);
    }, 800);
});

// Initialize
renderCategories();
renderAssets();
