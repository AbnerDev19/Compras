// --- CONFIGURAÇÃO ---
const CONFIG = {
    keyData: 'smartlist_final_data',
    keyBudget: 'smartlist_final_budget',
    keyTheme: 'smartlist_final_theme'
};

const CATEGORIES = {
    'food': { icon: 'fa-burger' },
    'cleaning': { icon: 'fa-pump-soap' },
    'hygiene': { icon: 'fa-bath' },
    'fruit': { icon: 'fa-carrot' },
    'drink': { icon: 'fa-wine-bottle' },
    'pets': { icon: 'fa-paw' },
    'other': { icon: 'fa-box-open' }
};

// Estado
let items = [];
let isSelectMode = false;
let selectedIds = new Set();
let editId = null;
let quickQty = 1;

// --- INICIALIZAÇÃO ---
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    renderList();
    setupEvents();
});

function loadData() {
    const d = localStorage.getItem(CONFIG.keyData);
    if (d) items = JSON.parse(d);

    const b = localStorage.getItem(CONFIG.keyBudget);
    if (b) document.getElementById('budgetInput').value = b;

    if (localStorage.getItem(CONFIG.keyTheme) === 'dark') {
        document.body.classList.add('dark-mode');
        document.getElementById('themeIcon').className = 'fas fa-sun';
    }
}

function setupEvents() {
    document.getElementById('itemName').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addItem();
    });

    document.getElementById('budgetInput').addEventListener('input', (e) => {
        localStorage.setItem(CONFIG.keyBudget, e.target.value);
        renderList();
    });
}

// --- CORE ---
function addItem() {
    const input = document.getElementById('itemName');
    const name = input.value.trim();
    if (!name) return input.focus();

    items.push({
        id: Date.now(),
        name: name,
        category: document.getElementById('itemCategory').value,
        qty: quickQty,
        price: 0,
        hasPrice: false,
        status: 'to-buy'
    });

    input.value = '';
    quickQty = 1;
    document.getElementById('btnQuickQty').innerText = '1x';
    save();
}

function handleItemClick(id) {
    if (isSelectMode) {
        // Modo Seleção
        if (selectedIds.has(id)) selectedIds.delete(id);
        else selectedIds.add(id);

        renderList();
        updateBulkBar();
    } else {
        // Modo Normal (Mover)
        const item = items.find(i => i.id === id);
        if (item) {
            item.status = item.status === 'to-buy' ? 'in-stock' : 'to-buy';
            save();
        }
    }
}

function deleteItem(id, e) {
    if (e) e.stopPropagation();
    if (confirm('Excluir este item?')) {
        items = items.filter(i => i.id !== id);
        save();
    }
}

// --- SELEÇÃO EM MASSA ---
function toggleSelectionMode() {
    isSelectMode = !isSelectMode;
    selectedIds.clear();

    const btn = document.getElementById('btnSelectMode');
    const bar = document.getElementById('bulkBar');

    if (isSelectMode) {
        btn.classList.add('active');
        bar.classList.add('active');
    } else {
        btn.classList.remove('active');
        bar.classList.remove('active');
    }
    renderList();
}

function updateBulkBar() {
    document.getElementById('selectedCount').innerText = selectedIds.size;
}

function bulkMove() {
    if (!selectedIds.size) return;
    items.forEach(i => {
        if (selectedIds.has(i.id)) {
            i.status = i.status === 'to-buy' ? 'in-stock' : 'to-buy';
        }
    });
    toggleSelectionMode();
    save();
}

function bulkDelete() {
    if (!selectedIds.size) return;
    if (confirm(`Apagar ${selectedIds.size} itens?`)) {
        items = items.filter(i => !selectedIds.has(i.id));
        toggleSelectionMode();
        save();
    }
}

// --- MODAL ---
function openEdit(id, e) {
    if (e) e.stopPropagation();
    if (isSelectMode) return;

    const item = items.find(i => i.id === id);
    if (!item) return;

    editId = id;
    document.getElementById('modalPrice').value = item.hasPrice ? item.price : '';
    document.getElementById('modalQty').value = item.qty;

    const modal = document.getElementById('editModal');
    modal.classList.add('active');
    setTimeout(() => document.getElementById('modalPrice').focus(), 100);
}

function closeModal() {
    document.getElementById('editModal').classList.remove('active');
}

function adjustModalQty(val) {
    const inp = document.getElementById('modalQty');
    let v = parseInt(inp.value) || 1;
    v += val;
    if (v < 1) v = 1;
    inp.value = v;
}

function saveModal() {
    const item = items.find(i => i.id === editId);
    if (item) {
        const p = document.getElementById('modalPrice').value;
        item.qty = parseInt(document.getElementById('modalQty').value) || 1;

        if (p !== '') {
            item.price = parseFloat(p.replace(',', '.'));
            item.hasPrice = true;
        } else {
            item.price = 0;
            item.hasPrice = false;
        }
        save();
        closeModal();
    }
}

// --- RENDER ---
function renderList() {
    const listShop = document.getElementById('shoppingList');
    const listStock = document.getElementById('stockList');
    const budget = parseFloat(document.getElementById('budgetInput').value.replace(',', '.')) || 0;

    listShop.innerHTML = '';
    listStock.innerHTML = '';

    let tShop = 0,
        tStock = 0,
        cShop = 0,
        cStock = 0;

    // Ordenação
    items.sort((a, b) => b.id - a.id).forEach(item => {
                const isShop = item.status === 'to-buy';
                const cat = CATEGORIES[item.category] || CATEGORIES['other'];
                const total = item.price * item.qty;

                if (isShop) {
                    tShop += item.hasPrice ? total : 0;
                    cShop++;
                } else {
                    tStock += item.hasPrice ? total : 0;
                    cStock++;
                }

                // Render Item
                const li = document.createElement('li');
                const isSelected = selectedIds.has(item.id);

                li.className = `item ${isSelected ? 'selected' : ''}`;
                if (!isShop) li.classList.add('stock-list');
                li.onclick = () => handleItemClick(item.id);

                const priceTxt = item.hasPrice ?
                    total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) :
                    'Definir';

                const actions = isSelectMode ? '' : `
            <div class="quick-actions">
                <button class="act-btn" onclick="openEdit(${item.id}, event)"><i class="fas fa-pencil-alt"></i></button>
                <button class="act-btn del" onclick="deleteItem(${item.id}, event)"><i class="fas fa-trash"></i></button>
            </div>
        `;

                li.innerHTML = `
            <div class="item-left">
                <div class="check"><i class="fas fa-check"></i></div>
                <div class="item-icon"><i class="fas ${cat.icon}"></i></div>
                <div class="item-info">
                    <span class="item-name">${item.name} ${item.qty>1 ? `(${item.qty}x)` : ''}</span>
                    <span class="item-cat">${isShop ? 'Comprar' : 'Estoque'}</span>
                </div>
            </div>
            <div class="item-right">
                <div class="price-tag ${!item.hasPrice ? 'empty' : ''}" onclick="openEdit(${item.id}, event)">${priceTxt}</div>
                ${actions}
            </div>
        `;

        (isShop ? listShop : listStock).appendChild(li);
    });

    // Atualiza Totais
    document.getElementById('totalShop').textContent = tShop.toLocaleString('pt-BR', {style:'currency', currency:'BRL'});
    document.getElementById('totalStock').textContent = tStock.toLocaleString('pt-BR', {style:'currency', currency:'BRL'});
    document.getElementById('countShop').innerText = cShop;
    document.getElementById('countStock').innerText = cStock;
    document.getElementById('emptyShop').style.display = cShop === 0 ? 'block' : 'none';

    // Barra Progresso
    updateProgress(budget, tShop);
}

function updateProgress(budget, current) {
    const remain = budget - current;
    const elRem = document.getElementById('budgetRemaining');
    const elBar = document.getElementById('progressBar');
    const elCard = document.getElementById('budgetCard');

    elRem.textContent = remain.toLocaleString('pt-BR', {style:'currency', currency:'BRL'});

    // Cores
    if(remain < 0) {
        elRem.style.color = 'var(--danger)';
        elBar.style.background = 'var(--danger)';
        elCard.classList.add('alert');
    } else {
        elRem.style.color = 'var(--success)';
        elBar.style.background = 'var(--success)';
        elCard.classList.remove('alert');
    }

    if(budget > 0) {
        let pct = (current / budget) * 100;
        if(pct > 100) pct = 100;
        elBar.style.width = pct + '%';
        if(pct > 90 && remain >= 0) elBar.style.background = 'var(--warning)';
    } else {
        elBar.style.width = '0%';
    }
}

// --- UTILS ---
function save() {
    localStorage.setItem(CONFIG.keyData, JSON.stringify(items));
    renderList();
}

function cycleQuickQty() {
    quickQty = quickQty >= 5 ? 1 : quickQty + 1;
    document.getElementById('btnQuickQty').innerText = quickQty + 'x';
}

function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem(CONFIG.keyTheme, isDark ? 'dark' : 'light');
}

function exportWhatsApp() {
    const list = items.filter(i => i.status === 'to-buy');
    if(!list.length) return alert('Lista vazia!');
    
    let t = "*🛒 SmartList - Compras*\n\n";
    let tot = 0;
    
    list.forEach(i => {
        let p = i.hasPrice ? (i.price * i.qty) : 0;
        tot += p;
        t += `▫️ ${i.qty}x ${i.name} ${i.hasPrice ? `(R$ ${p.toFixed(2)})` : ''}\n`;
    });
    
    if(tot > 0) t += `\n*Total Estimado: R$ ${tot.toFixed(2)}*`;
    
    window.open(`https://wa.me/?text=${encodeURIComponent(t)}`);
}