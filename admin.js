const MENU_ITEMS = [
  'Espresso',
  'Cappuccino',
  'Caffè Latte',
  'Mocha',
  'Hot Chocolate',
  'Iced Americano',
  'Cold Brew',
  'Iced Caramel Macchiato',
  'Dirty Matcha',
  'Spanish Latte',
  'Strawberry Matcha Latte',
  'Chai Latte',
  'Biscoff Latte',
  'Hojicha Latte',
  'Vanilla Latte',
  'Matcha Latte'
];

let currentFilter = 'all';
let searchQuery = '';

document.addEventListener('DOMContentLoaded', () => {
  // admin shell — only runs on admin.html
  const loginView = document.getElementById('login-view');
  if (!loginView) return;
  const dashboardView = document.getElementById('dashboard-view');
  const loginForm = document.getElementById('login-form');
  const loginError = document.getElementById('login-error');
  const logoutBtn = document.getElementById('logout-btn');

  // Check initial sessionStorage login state
  const isLoggedIn = sessionStorage.getItem('caffequino_logged_in') === 'true';
  if (isLoggedIn) {
    showDashboard();
  } else {
    showLogin();
  }

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('login-name').value.trim();
    const password = document.getElementById('login-password').value;

    if (name === 'staff1' && password === 'admin123') {
      sessionStorage.setItem('caffequino_logged_in', 'true');
      loginError.hidden = true;
      showDashboard();
    } else {
      loginError.hidden = false;
    }
  });

  logoutBtn.addEventListener('click', () => {
    sessionStorage.removeItem('caffequino_logged_in');
    window.location.reload();
  });

  function showLogin() {
    loginView.hidden = false;
    dashboardView.hidden = true;
  }

  function showDashboard() {
    loginView.hidden = true;
    dashboardView.hidden = false;
    initDashboard();
  }
});

function initDashboard() {
  renderMenuStatus();
  renderLiveOrders();
  renderSuggestions();

  // Search input listener
  const searchInput = document.getElementById('order-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.toLowerCase().trim();
      renderLiveOrders();
    });
  }

  // Filter tabs listeners
  document.querySelectorAll('.filter-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      renderLiveOrders();
    });
  });

  // Clear completed button with confirmation
  const clearBtn = document.getElementById('clear-completed-btn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      let orders = [];
      try {
        orders = JSON.parse(localStorage.getItem('caffequino_orders') || '[]');
      } catch (e) {
        orders = [];
      }
      const completedCount = orders.filter(o => o.status === 'Completed').length;
      if (completedCount === 0) {
        showToast('No completed orders to clear.');
        return;
      }
      if (confirm(`Clear all ${completedCount} completed order(s)?`)) {
        orders = orders.filter(o => o.status !== 'Completed');
        localStorage.setItem('caffequino_orders', JSON.stringify(orders));
        renderLiveOrders();
        showToast('Cleared completed orders.');
      }
    });
  }

  // Listen for storage changes from customer orders in real time
  window.addEventListener('storage', (e) => {
    if (e.key === 'caffequino_orders') {
      let orders = [];
      try { orders = JSON.parse(e.newValue || '[]'); } catch (err) {}
      checkNewOrders(orders);
      renderLiveOrders();
    }
    if (e.key === 'caffequino_suggestions') {
      renderSuggestions();
    }
  });

  // Periodic poll fallback for same-tab or missed storage events
  setInterval(() => {
    let orders = [];
    try { orders = JSON.parse(localStorage.getItem('caffequino_orders') || '[]'); } catch (err) {}
    checkNewOrders(orders);
  }, 5000);
}

let lastOrderCount = 0;
function checkNewOrders(orders) {
  if (lastOrderCount > 0 && orders.length > lastOrderCount) {
    playBeep();
    const latest = orders[orders.length - 1];
    showToast(`[Alert] New order #${latest.orderNo || 101} from ${latest.name || 'Customer'}!`);
  }
  lastOrderCount = orders.length;
}

function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  } catch (e) {}
}

function showToast(msg) {
  const banner = document.getElementById('toast-banner');
  if (banner) {
    banner.textContent = msg;
    banner.style.display = 'block';
    setTimeout(() => { banner.style.display = 'none'; }, 4000);
  }
}

function formatAge(createdAt) {
  if (!createdAt) return '';
  const mins = Math.floor((Date.now() - createdAt) / 60000);
  if (mins < 1) return 'Just now';
  if (mins === 1) return '1 min ago';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ago`;
}

function renderLiveOrders() {
  let orders = [];
  try {
    orders = JSON.parse(localStorage.getItem('caffequino_orders') || '[]');
  } catch (e) {
    orders = [];
  }

  if (lastOrderCount === 0) lastOrderCount = orders.length;

  renderStats(orders);

  const container = document.getElementById('orders-container');
  const countBadge = document.getElementById('order-count-badge');

  // Update active count badge
  const activeCount = orders.filter(o => o.status !== 'Completed' && o.status !== 'Cancelled').length;
  if (countBadge) countBadge.textContent = activeCount;

  // Filter orders
  const filtered = orders.map((order, idx) => ({ ...order, originalIndex: idx })).filter(order => {
    const status = order.status || 'Pending';
    if (status === 'Cancelled' && currentFilter !== 'Cancelled') return false;
    const matchesFilter = currentFilter === 'all' || status === currentFilter;
    const ordNum = order.orderNo || (101 + order.originalIndex);
    const matchesSearch = !searchQuery || order.name.toLowerCase().includes(searchQuery) || String(ordNum).includes(searchQuery);
    return matchesFilter && matchesSearch;
  });

  if (filtered.length === 0) {
    container.innerHTML = `<div style="text-align: center; color: var(--ink-soft); padding: 30px; background: var(--panel); border: 1px dashed var(--rule);">No matching orders found.</div>`;
    return;
  }

  container.innerHTML = filtered.map(order => {
    const idx = order.originalIndex;
    const status = order.status || 'Pending';
    const ordNum = order.orderNo || (101 + idx);
    const ageMins = order.createdAt ? (Date.now() - order.createdAt) / 60000 : 0;
    const isAging = (status === 'Pending' || status === 'Brewing') && ageMins > 10;
    const isReadyAging = status === 'Ready' && ageMins > 5;

    let statusClass = 'status-pending';
    if (status === 'Awaiting Payment') statusClass = 'status-awaiting';
    else if (status === 'Brewing') statusClass = 'status-brewing';
    else if (status === 'Ready') statusClass = 'status-ready';
    else if (status === 'Completed' || status === 'Cancelled') statusClass = 'status-completed';

    if (isAging) statusClass += ' status-aging';

    let tagHtml = '';
    if (isAging) tagHtml = '<span class="status-badge" style="border-color:var(--danger);color:var(--danger);margin-right:6px;">Overdue</span>';
    else if (isReadyAging) tagHtml = `<span class="status-badge" style="border-color:var(--danger);color:var(--danger);margin-right:6px;">Waiting ${Math.floor(ageMins)}m</span>`;

    const paymentMethod = order.paymentMethod || 'Cash';
    const isCashless = paymentMethod === 'GCash' || paymentMethod === 'Maya';
    const paymentVerified = order.paymentVerified;

    let paymentLine = '';
    if (paymentMethod === 'Cash') {
      paymentLine = paymentVerified
        ? `<br><small>Cash: received</small>`
        : `<br><small style="color: var(--pending); font-weight: 500;">Cash: not received yet</small>`;
    } else if (isCashless) {
      if (paymentVerified) {
        paymentLine = `<br><small>${escapeHtml(paymentMethod)}, ref ${escapeHtml(order.ref || order.ref_number || 'N/A')}: verified</small>`;
      } else {
        paymentLine = `<br><small style="color: var(--pending); font-weight: 500;">${escapeHtml(paymentMethod)}, ref ${escapeHtml(order.ref || order.ref_number || 'N/A')}: not verified yet</small>`;
      }
    }

    // 5 segments: Received / Awaiting Payment / Brewing / Ready / Handed over
    const stNum = status === 'Awaiting Payment' ? 1
      : status === 'Pending' ? 2
      : status === 'Brewing' ? 3
      : status === 'Ready' ? 4
      : status === 'Completed' ? 5 : 0;
    const seg1 = stNum >= 1 ? 'done' : '';
    const seg2 = stNum === 2 ? 'current' : stNum > 2 ? 'done' : '';
    const seg3 = stNum === 3 ? 'current' : stNum > 3 ? 'done' : '';
    const seg4 = stNum === 4 ? 'current' : stNum > 4 ? 'done' : '';
    const seg5 = stNum === 5 ? 'current' : '';

    let primaryAction = '';
    const unpaid = !paymentVerified;
    if (status === 'Awaiting Payment') {
      // Payment gate: staff must confirm payment before brewing unlocks
      primaryAction = `<button type="button" class="action-btn" onclick="verifyPayment(${idx})">Done Payment — ${isCashless ? escapeHtml(paymentMethod) : 'Cash'} received</button>`;
    } else if (status === 'Pending' && unpaid) {
      // Legacy unpaid order: gate applies too
      primaryAction = `<button type="button" class="action-btn" onclick="verifyPayment(${idx})">Done Payment — ${isCashless ? escapeHtml(paymentMethod) : 'Cash'} received</button>`;
    } else if (status === 'Pending') {
      primaryAction = `<button type="button" class="action-btn" onclick="updateOrderStatus(${idx}, 'Brewing')">Start brewing</button>`;
    } else if (status === 'Brewing') {
      primaryAction = `<button type="button" class="action-btn" onclick="updateOrderStatus(${idx}, 'Ready')">Mark ready</button>`;
    } else if (status === 'Ready') {
      primaryAction = `<button type="button" class="action-btn" onclick="updateOrderStatus(${idx}, 'Completed')">Hand over</button>`;
    } else if (status === 'Completed') {
      primaryAction = `<button type="button" class="action-btn" onclick="completeOrder(${idx})">Remove</button>`;
    } else if (status === 'Cancelled') {
      const reopenTo = paymentVerified ? 'Pending' : 'Awaiting Payment';
      primaryAction = `<button type="button" class="action-btn" onclick="updateOrderStatus(${idx}, '${reopenTo}')">Reopen</button>`;
    }

    let secondaryActions = '';
    if (status === 'Brewing' || status === 'Ready') {
      const prev = status === 'Ready' ? 'Brewing' : 'Pending';
      secondaryActions += `<button type="button" class="text-link-btn" onclick="stepBack(${idx}, '${prev}')">Back a step</button>`;
    }
    if (status === 'Awaiting Payment' || status === 'Pending' || status === 'Brewing') {
      secondaryActions += `
        <details class="cancel-details">
          <summary>Cancel order</summary>
          <div class="cancel-reasons">
            <button type="button" class="cancel-reason-btn" onclick="cancelOrder(${idx}, 'Out of stock')">Out of stock</button>
            <button type="button" class="cancel-reason-btn" onclick="cancelOrder(${idx}, 'Payment not received')">Payment not received</button>
            <button type="button" class="cancel-reason-btn" onclick="cancelOrder(${idx}, 'Customer request')">Customer request</button>
          </div>
        </details>
      `;
    }

    if (order.cancelReason) {
      paymentLine += `<br><small style="color: var(--danger);">Cancelled: ${escapeHtml(order.cancelReason)}</small>`;
    }

    return `
      <div class="order-card ${statusClass}" data-order-index="${idx}">
        <div style="flex: 1; min-width: 0;">
          <div class="order-card-header">
            <div>
              <span class="micro-label">Order #${ordNum} • PHP ${escapeHtml(order.total)} ${order.createdAt ? '• ' + formatAge(order.createdAt) : ''}</span>
              <h4 class="order-customer">${escapeHtml(order.name)} <span class="order-type">(${escapeHtml(order.orderType)})</span></h4>
            </div>
            <div style="display: flex; align-items: center;">
              ${tagHtml}
              ${status === 'Pending' && paymentVerified
                ? `<span class="status-badge" style="background: var(--status-ready); color: var(--paper); border-color: var(--status-ready);">Done Payment</span>`
                : `<span class="status-badge">${status === 'Awaiting Payment' ? 'Awaiting Payment' : status === 'Pending' ? 'New' : status}</span>`}
            </div>
          </div>
          <div class="order-items-list">
            <strong>${escapeHtml(order.quantity)}× ${escapeHtml(order.drink)}</strong> (${escapeHtml(order.sizeName)}, ${escapeHtml(order.milk)}, ${escapeHtml(order.sugar)})
            ${paymentLine}
            ${order.instructions ? `<br><small>Note: ${escapeHtml(order.instructions)}</small>` : ''}
          </div>
          <div class="order-progress-bar">
            <div class="progress-seg ${seg1}">${paymentVerified ? 'Paid' : 'Awaiting Payment'}</div>
            <div class="progress-seg ${seg2}">Received</div>
            <div class="progress-seg ${seg3}">Brewing</div>
            <div class="progress-seg ${seg4}">Ready</div>
            <div class="progress-seg ${seg5}">Handed over</div>
          </div>
        </div>
        <div class="order-actions">
          ${primaryAction}
          ${secondaryActions}
        </div>
      </div>
    `;
  }).join('');
}

function renderStats(orders) {
  const statAwaiting = document.getElementById('stat-awaiting');
  const statPending = document.getElementById('stat-pending');
  const statBrewing = document.getElementById('stat-brewing');
  const statReady = document.getElementById('stat-ready');
  if (statAwaiting) statAwaiting.textContent = orders.filter(o => o.status === 'Awaiting Payment').length;
  if (statPending) statPending.textContent = orders.filter(o => !o.status || o.status === 'Pending').length;
  if (statBrewing) statBrewing.textContent = orders.filter(o => o.status === 'Brewing').length;
  if (statReady) statReady.textContent = orders.filter(o => o.status === 'Ready').length;

  const validOrders = orders.filter(o => o.status !== 'Cancelled');
  const totalRevenue = validOrders.reduce((sum, o) => sum + (parseFloat(o.total) || 0), 0);
  const totalCups = validOrders.reduce((sum, o) => sum + (parseInt(o.quantity) || 1), 0);

  const readyReached = orders.filter(o => o.readyAt && o.createdAt);
  let avgPrep = '—';
  if (readyReached.length > 0) {
    const minsSum = readyReached.reduce((acc, o) => acc + (o.readyAt - o.createdAt) / 60000, 0);
    const avgMins = Math.round(minsSum / readyReached.length);
    avgPrep = avgMins + 'm';
  }

  const drinkCounts = {};
  validOrders.forEach(o => {
    if (o.drink) {
      drinkCounts[o.drink] = (drinkCounts[o.drink] || 0) + (parseInt(o.quantity) || 1);
    }
  });
  let topSeller = '—';
  let maxCount = 0;
  for (const [drink, count] of Object.entries(drinkCounts)) {
    if (count > maxCount) {
      maxCount = count;
      topSeller = drink;
    }
  }

  const shiftRevEl = document.getElementById('shift-revenue');
  const shiftPrepEl = document.getElementById('shift-prep');
  const shiftCupsEl = document.getElementById('shift-cups');
  const shiftTopEl = document.getElementById('shift-topseller');
  if (shiftRevEl) shiftRevEl.textContent = `PHP ${totalRevenue.toLocaleString()}`;
  if (shiftPrepEl) shiftPrepEl.textContent = avgPrep;
  if (shiftCupsEl) shiftCupsEl.textContent = totalCups;
  if (shiftTopEl) shiftTopEl.textContent = topSeller;
}

window.renderLiveOrders = renderLiveOrders;

window.verifyPayment = function(index) {
  let orders = [];
  try { orders = JSON.parse(localStorage.getItem('caffequino_orders') || '[]'); } catch (e) {}
  if (orders[index]) {
    // Badge click = payment received: badge turns to "Done Payment", order enters queue
    orders[index].paymentVerified = true;
    orders[index].verifiedAt = Date.now();
    if (orders[index].status === 'Awaiting Payment') {
      orders[index].status = 'Pending';
      orders[index].createdAt = Date.now();
    }
    localStorage.setItem('caffequino_orders', JSON.stringify(orders));
    renderLiveOrders();
    renderStats(orders);
  }
};

window.stepBack = function(index, prevStatus) {
  let orders = [];
  try { orders = JSON.parse(localStorage.getItem('caffequino_orders') || '[]'); } catch (e) {}
  if (orders[index]) {
    orders[index].status = prevStatus;
    localStorage.setItem('caffequino_orders', JSON.stringify(orders));
    renderLiveOrders();
  }
};

window.cancelOrder = function(index, reason) {
  let orders = [];
  try { orders = JSON.parse(localStorage.getItem('caffequino_orders') || '[]'); } catch (e) {}
  if (orders[index]) {
    orders[index].status = 'Cancelled';
    orders[index].cancelReason = reason;
    orders[index].cancelledAt = Date.now();
    localStorage.setItem('caffequino_orders', JSON.stringify(orders));
    renderLiveOrders();
  }
};

window.updateOrderStatus = function(index, newStatus) {
  let orders = [];
  try { orders = JSON.parse(localStorage.getItem('caffequino_orders') || '[]'); } catch (e) {}
  if (orders[index]) {
    orders[index].status = newStatus;
    const now = Date.now();
    if (newStatus === 'Brewing' && !orders[index].startedAt) orders[index].startedAt = now;
    if (newStatus === 'Ready' && !orders[index].readyAt) orders[index].readyAt = now;
    if (newStatus === 'Completed' && !orders[index].completedAt) orders[index].completedAt = now;
    localStorage.setItem('caffequino_orders', JSON.stringify(orders));
    renderLiveOrders();
    renderStats(orders);
  }
};

window.completeOrder = function(index) {
  let orders = [];
  try { orders = JSON.parse(localStorage.getItem('caffequino_orders') || '[]'); } catch (e) {}
  if (orders[index]) {
    if (orders[index].status === 'Completed') {
      orders.splice(index, 1);
    } else {
      orders[index].status = 'Completed';
      orders[index].completedAt = Date.now();
    }
    localStorage.setItem('caffequino_orders', JSON.stringify(orders));
    renderLiveOrders();
  }
};

// Storage events only fire in *other* tabs; keep this one in sync after a save.

// Render Menu Status and handle localStorage persistence
function renderMenuStatus() {
  const grid = document.getElementById('menu-status-grid');
  let soldOutList = [];
  try {
    soldOutList = JSON.parse(localStorage.getItem('caffequino_soldout') || '[]');
  } catch (e) {
    soldOutList = [];
  }

  grid.innerHTML = MENU_ITEMS.map(item => {
    const isSoldOut = soldOutList.includes(item);
    return `
      <div class="menu-status-row">
        <span style="font-weight: 600; font-size: 0.9em;">${item}</span>
        <button type="button" class="sold-out-toggle ${isSoldOut ? 'active' : ''}" onclick="toggleSoldOutItem('${item}')">
          ${isSoldOut ? 'Sold Out' : 'Available'}
        </button>
      </div>
    `;
  }).join('');
}

window.toggleSoldOutItem = function(itemName) {
  let soldOutList = [];
  try {
    soldOutList = JSON.parse(localStorage.getItem('caffequino_soldout') || '[]');
  } catch (e) {
    soldOutList = [];
  }

  if (soldOutList.includes(itemName)) {
    soldOutList = soldOutList.filter(i => i !== itemName);
  } else {
    soldOutList.push(itemName);
  }

  localStorage.setItem('caffequino_soldout', JSON.stringify(soldOutList));
  renderMenuStatus();
};

function renderSuggestions() {
  const container = document.getElementById('suggestions-container');
  const countBadge = document.getElementById('suggestion-count-badge');
  if (!container) return;

  let suggestions = [];
  try {
    suggestions = JSON.parse(localStorage.getItem('caffequino_suggestions') || '[]');
  } catch (e) {
    suggestions = [];
  }

  if (countBadge) countBadge.textContent = suggestions.length;

  if (suggestions.length === 0) {
    container.innerHTML = `<div style="text-align: center; color: #7A5C48; padding: 20px; background: #FAF6F0; border-radius: 10px; border: 1px dashed #E6DDD0; font-size: 0.9em;">No suggestions yet.</div>`;
    return;
  }

  container.innerHTML = suggestions.slice().reverse().map((item, idx) => {
    const origIdx = suggestions.length - 1 - idx;
    const dateStr = item.createdAt ? formatAge(item.createdAt) : '';
    return `
      <div style="background: #FAF6F0; border: 1px solid #E6DDD0; border-radius: 10px; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <strong style="font-size: 0.9em; color: #3D2516;">${escapeHtml(item.name)}</strong>
          <span style="font-size: 0.75em; color: #7A5C48;">${dateStr}</span>
        </div>
        <p style="font-size: 0.85em; color: #2C1A12; margin: 0; line-height: 1.4; word-break: break-word;">${escapeHtml(item.text)}</p>
        <div style="display: flex; justify-content: flex-end; margin-top: 4px;">
          <button type="button" onclick="deleteSuggestion(${origIdx})" style="background: #FFF1F0; color: #A94442; border: 1px solid #EBCCD1; border-radius: 6px; padding: 2px 8px; font-size: 11px; font-weight: 600; cursor: pointer;">Delete</button>
        </div>
      </div>
    `;
  }).join('');
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

window.deleteSuggestion = function(index) {
  let suggestions = [];
  try {
    suggestions = JSON.parse(localStorage.getItem('caffequino_suggestions') || '[]');
  } catch (e) {
    suggestions = [];
  }
  if (suggestions[index]) {
    suggestions.splice(index, 1);
    localStorage.setItem('caffequino_suggestions', JSON.stringify(suggestions));
    renderSuggestions();
  }
};

