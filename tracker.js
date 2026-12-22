(function () {
  'use strict';
  const getEl = (id) => document.getElementById(id);

  const trackerElements = {
    count: getEl('tracker-count'),
    list: getEl('tracker-orders-list'),
    modal: getEl('tracker-modal'),
    close: getEl('tracker-close'),
    openBtn: getEl('open-tracker-link')
  };

  // --- Tracker Logic ---
  function updateTrackerBadge() {
    if (!trackerElements.count) return;
    let myIds = [];
    try { myIds = JSON.parse(localStorage.getItem('caffequino_my_orders') || '[]'); } catch (e) {}
    let orders = [];
    try { orders = JSON.parse(localStorage.getItem('caffequino_orders') || '[]'); } catch (e) {}
    const active = orders.filter(o => myIds.includes(o.id) && o.status !== 'Completed' && o.status !== 'Cancelled');

    if (active.length > 0) {
      trackerElements.count.textContent = active.length;
      trackerElements.count.hidden = false;
    } else {
      trackerElements.count.hidden = true;
    }
  }

  function renderTrackerOrders() {
    if (!trackerElements.list) return;
    let myIds = [];
    try { myIds = JSON.parse(localStorage.getItem('caffequino_my_orders') || '[]'); } catch (e) {}
    let orders = [];
    try { orders = JSON.parse(localStorage.getItem('caffequino_orders') || '[]'); } catch (e) {}

    const myOrders = orders.filter(o => myIds.includes(o.id) && o.status !== 'Completed' && o.status !== 'Cancelled');
    updateTrackerBadge();

    if (myOrders.length === 0) {
      trackerElements.list.innerHTML = `<div style="text-align: center; color: #7A5C48; padding: 25px;">No active orders found. Place an order on the menu to track it live!</div>`;
      return;
    }

    trackerElements.list.innerHTML = myOrders.slice().reverse().map(order => {
      const status = order.status || 'Pending';
      const canCancel = status === 'Pending' || status === 'Awaiting Payment';

      const pendingOrBrewingOrders = orders.filter(o => o.status === 'Awaiting Payment' || o.status === 'Pending' || o.status === 'Brewing');
      const orderIndex = pendingOrBrewingOrders.findIndex(o => o.id === order.id);

      let queueText = '';
      let ewtMinutes = 3;
      if (status === 'Ready') {
        queueText = 'Ready for pickup at counter!';
        ewtMinutes = 0;
      } else if (status === 'Brewing') {
        queueText = 'Brewing now — almost ready!';
        ewtMinutes = 2;
      } else if (status === 'Awaiting Payment') {
        queueText = order.paymentVerified ? 'Payment confirmed!' : 'Waiting for payment verification';
        ewtMinutes = 0;
      } else if (orderIndex !== -1) {
        const aheadCount = orderIndex;
        ewtMinutes = (aheadCount + 1) * 3;
        const paidPrefix = order.paymentVerified ? 'Payment confirmed! ' : '';
        queueText = aheadCount === 0 ? paidPrefix + 'You are next in queue!' : paidPrefix + `You are ${aheadCount} order${aheadCount > 1 ? 's' : ''} away from being brewed`;
      } else {
        queueText = 'In queue';
      }

      const stage1Active = status === 'Awaiting Payment' || status === 'Pending' || status === 'Brewing' || status === 'Ready';
      const stage2Active = status === 'Pending' || status === 'Brewing' || status === 'Ready';
      const stage3Active = status === 'Brewing' || status === 'Ready';
      const stage4Active = status === 'Ready';

      const paymentDone = !!order.paymentVerified;
      const paymentStageLabel = paymentDone ? 'Paid' : 'Awaiting';
      const paymentStageColor = paymentDone ? '#2E7D32' : '#3D2516';

      return `
        <div style="background: #FAF6F0; border: 1px solid #E6DDD0; border-radius: 14px; padding: 16px; margin-bottom: 14px; display: flex; flex-direction: column; gap: 12px; box-shadow: 0 2px 8px rgba(44,26,18,0.06);">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-weight: 700; color: #3D2516; font-family: 'Fraunces', serif; font-size: 1.1em;">Order #${order.orderNo || 101} — ${order.drink} (${order.quantity}x)</span>
            <span style="font-size: 0.8em; padding: 3px 10px; border-radius: 8px; font-weight: 700; background: ${status === 'Ready' ? '#C8E6C9; color: #0F5132;' : status === 'Brewing' ? '#CFF4FC; color: #055160;' : status === 'Awaiting Payment' ? '#FFE0B2; color: #E65100;' : '#FFE5D0; color: #8F4800;'}">${status}</span>
          </div>
          <div style="font-size: 0.85em; color: #7A5C48;">
            ${order.sizeName || 'Regular'}, ${order.milk || 'Whole Milk'}, Sugar: ${order.sugar || 'Normal'}
          </div>

          <div style="display: flex; align-items: center; justify-content: space-between; background: #FFF; border: 1px solid #E6DDD0; border-radius: 10px; padding: 10px 14px; margin-top: 4px;">
            <div style="text-align: center; flex: 1; opacity: ${stage1Active ? '1' : '0.4'};">
              <div style="font-size: 0.85em; font-weight: 700;">[Payment]</div>
              <div style="font-size: 0.75em; font-weight: 700; color: ${paymentStageColor}; margin-top: 2px;">${paymentStageLabel}</div>
            </div>
            <div style="flex: 0 0 24px; text-align: center; color: #B86B35; font-weight: bold;">➔</div>
            <div style="text-align: center; flex: 1; opacity: ${stage2Active ? '1' : '0.4'};">
              <div style="font-size: 0.85em; font-weight: 700;">[Queue]</div>
              <div style="font-size: 0.75em; font-weight: 700; color: #3D2516; margin-top: 2px;">Received</div>
            </div>
            <div style="flex: 0 0 24px; text-align: center; color: #B86B35; font-weight: bold;">➔</div>
            <div style="text-align: center; flex: 1; opacity: ${stage3Active ? '1' : '0.4'};">
              <div style="font-size: 0.85em; font-weight: 700;">[Brew]</div>
              <div style="font-size: 0.75em; font-weight: 700; color: #3D2516; margin-top: 2px;">Brewing</div>
            </div>
            <div style="flex: 0 0 24px; text-align: center; color: #B86B35; font-weight: bold;">➔</div>
            <div style="text-align: center; flex: 1; opacity: ${stage4Active ? '1' : '0.4'};">
              <div style="font-size: 0.85em; font-weight: 700;">[Ready]</div>
              <div style="font-size: 0.75em; font-weight: 700; color: #3D2516; margin-top: 2px;">Pickup</div>
            </div>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; background: #F5EFE6; padding: 8px 12px; border-radius: 8px; font-size: 0.85em;">
            <span style="color: #5C3A22; font-weight: 600;">Queue: ${queueText}</span>
            <span style="color: #B86B35; font-weight: 700;">Est. Wait: ~${ewtMinutes} min</span>
          </div>

          ${canCancel ? `<div style="display: flex; justify-content: flex-end; margin-top: 4px;"><button type="button" onclick="cancelCustomerOrder(${order.id})" style="background: #FFF1F0; color: #A94442; border: 1px solid #EBCCD1; border-radius: 6px; padding: 4px 10px; font-size: 0.75em; font-weight: 600; cursor: pointer;">Cancel Order</button></div>` : ''}
        </div>
      `;
    }).join('');
  }

  function cancelCustomerOrder(orderId) {
    if (!confirm('Are you sure you want to cancel this order?')) return false;
    let orders = [];
    try { orders = JSON.parse(localStorage.getItem('caffequino_orders') || '[]'); } catch (e) {}
    // Completely remove the cancelled order so it never appears on the barista/bartender page
    orders = orders.filter(o => o.id !== orderId);
    localStorage.setItem('caffequino_orders', JSON.stringify(orders));

    let myIds = [];
    try { myIds = JSON.parse(localStorage.getItem('caffequino_my_orders') || '[]'); } catch (e) {}
    myIds = myIds.filter(id => id !== orderId);
    localStorage.setItem('caffequino_my_orders', JSON.stringify(myIds));

    renderTrackerOrders();
    updateTrackerBadge();
    return true;
  }

  function openTrackerModal() {
    const modal = trackerElements.modal || getEl('tracker-modal');
    if (!modal) return;
    renderTrackerOrders();
    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add('open'));
  }

  document.addEventListener('DOMContentLoaded', () => {
    const isStaffPortal = document.getElementById('login-view') || document.getElementById('dashboard-view');

    // Initialize Tracker for customer pages (Floating Button & Modal)
    if (!isStaffPortal) {
      if (!getEl('open-tracker-link')) {
        const trackerBtn = document.createElement('button');
        trackerBtn.type = 'button';
        trackerBtn.id = 'open-tracker-link';
        trackerBtn.className = 'floating-tracker-btn';
        trackerBtn.setAttribute('aria-label', 'Track My Order');
        trackerBtn.innerHTML = `
          <span>Track My Order</span>
          <span id="tracker-count" class="tracker-badge" hidden>0</span>
        `;
        document.body.appendChild(trackerBtn);
      }

      if (!getEl('tracker-modal')) {
        const trackerModalDiv = document.createElement('div');
        trackerModalDiv.className = 'modal-overlay';
        trackerModalDiv.id = 'tracker-modal';
        trackerModalDiv.hidden = true;
        trackerModalDiv.innerHTML = `
          <div class="modal" role="dialog" aria-modal="true" aria-labelledby="tracker-title" style="max-width: 560px;">
            <button type="button" class="modal-close" id="tracker-close" aria-label="Close tracker">×</button>
            <h3 id="tracker-title">Live Order Tracking Queue</h3>
            <p class="modal-sub">Real-time status, queue position, and estimated wait times for your coffee.</p>
            <div id="tracker-orders-list"></div>

                        </div>
          </div>
        `;
        document.body.appendChild(trackerModalDiv);
      }

      // Refresh tracker cache — elements above were created after the top-level cache ran
      trackerElements.count = getEl('tracker-count');
      trackerElements.list = getEl('tracker-orders-list');
      trackerElements.modal = getEl('tracker-modal');
      trackerElements.close = getEl('tracker-close');
      trackerElements.openBtn = getEl('open-tracker-link');

      // Bind Tracker UI
      const openBtn = getEl('open-tracker-link');
      const modal = getEl('tracker-modal');
      const close = getEl('tracker-close');
      if (openBtn && modal) {
        openBtn.addEventListener('click', (e) => {
          e.preventDefault();
          renderTrackerOrders();
          modal.hidden = false;
          requestAnimationFrame(() => modal.classList.add('open'));
        });
        const closeTracker = () => { modal.classList.remove('open'); setTimeout(() => { modal.hidden = true; }, 200); };
        if (close) close.addEventListener('click', closeTracker);
        modal.addEventListener('click', (e) => { if (e.target === modal) closeTracker(); });
      }

      updateTrackerBadge();
    }

    // Storage Listener
    window.addEventListener('storage', (e) => {
      if (e.key === 'caffequino_orders') {
        updateTrackerBadge();
        if (trackerElements.modal && !trackerElements.modal.hidden) {
          renderTrackerOrders();
        }
      }
    });

    // 3s poll fallback so status/badge stay live even without storage events
    setInterval(() => {
      updateTrackerBadge();
      if (trackerElements.modal && !trackerElements.modal.hidden) {
        renderTrackerOrders();
      }
    }, 3000);
  });

  window.cancelCustomerOrder = cancelCustomerOrder;
  window.updateTrackerBadge = updateTrackerBadge;
  window.renderTrackerOrders = renderTrackerOrders;
  window.openTrackerModal = openTrackerModal;
})();
