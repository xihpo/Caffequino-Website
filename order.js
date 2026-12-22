(function () {
  'use strict';

  const PRICES = {
    'Espresso': 75, 'Cappuccino': 75, 'Caffè Latte': 75, 'Mocha': 75,
    'Hot Chocolate': 55, 'Iced Americano': 114, 'Cold Brew': 59,
    'Iced Caramel Macchiato': 114,
    'Dirty Matcha': 85, 'Spanish Latte': 85, 'Strawberry Matcha Latte': 95,
    'Chai Latte': 80, 'Biscoff Latte': 90, 'Hojicha Latte': 85,
    'Vanilla Latte': 80, 'Matcha Latte': 85
  };

  let state = {
    drink: 'Caffè Latte',
    quantity: 1,
    qty: 1,
    sizeName: 'Small',
    sizeUp: 0,
    milk: 'Whole',
    milkUp: 0,
    sugar: '75% Regular',
    addOns: [],
    addOnsTotal: 0,
    orderType: 'Pickup',
    paymentMethod: 'Cash',
    customized: false
  };

  let lastSubmittedOrderId = null;

  // --- DOM Element Cache ---
  const getEl = (id) => document.getElementById(id);

  const orderElements = {
    total: getEl('order-total'),
    buttonTotal: getEl('button-total'),
    breakdown: getEl('breakdown'),
    bannerName: getEl('drink-banner-name'),
    bannerPrice: getEl('drink-banner-price'),
    bannerSub: getEl('drink-banner-sub'),
    qtyValue: getEl('qty-value'),
    cashlessDetails: getEl('cashless-details'),
    cashlessProvider: getEl('cashless-provider'),
    cashlessAmount: getEl('cashless-amount'),
    refNumberInput: getEl('ref-number'),
    orderForm: getEl('order-form'),
    receiptModal: getEl('receipt-modal'),
    receiptBody: getEl('receipt-body'),
    receiptTotal: getEl('receipt-total'),
    trackLiveBtn: getEl('track-live-btn'),
    addressField: getEl('address-field'),
    phone: getEl('phone'),
    instructions: getEl('instructions'),
    cashlessPanel: getEl('cashless-details')
  };

  // --- Order Logic ---
  function recalc() {
    const base = PRICES[state.drink] || 0;
    const singleItemTotal = base + state.sizeUp + state.milkUp + state.addOnsTotal;
    const total = singleItemTotal * state.quantity;

    if (orderElements.qtyValue) orderElements.qtyValue.textContent = state.quantity;
    if (orderElements.total) orderElements.total.textContent = total;
    if (orderElements.buttonTotal) orderElements.buttonTotal.textContent = total;
    if (orderElements.cashlessAmount) orderElements.cashlessAmount.textContent = total;
    if (orderElements.bannerName) orderElements.bannerName.textContent = state.drink || '—';
    if (orderElements.bannerPrice) orderElements.bannerPrice.textContent = `PHP ${base}`;

    const extras = state.sizeUp + state.milkUp + state.addOnsTotal;
    if (orderElements.bannerSub) {
      if (extras > 0) {
        orderElements.bannerSub.textContent = `+PHP ${extras} extras`;
        orderElements.bannerSub.removeAttribute('hidden');
      } else {
        orderElements.bannerSub.setAttribute('hidden', '');
      }
    }

    const rows = [];
    if (state.drink) rows.push([`${state.drink} (x${state.quantity})`, `PHP ${base * state.quantity}`]);
    if (state.sizeName !== 'Small' && state.sizeUp > 0) rows.push([`Size: ${state.sizeName}`, `+PHP ${state.sizeUp * state.quantity}`]);
    if (['Almond', 'Oat'].includes(state.milk) && state.milkUp > 0) rows.push([`Milk: ${state.milk}`, `+PHP ${state.milkUp * state.quantity}`]);
    if (state.sugar) rows.push([`Sugar: ${state.sugar}`, 'Included']);

    document.querySelectorAll('.pill.addon.active').forEach(btn => {
      rows.push([`Add-on: ${btn.dataset.name}`, `+PHP ${parseInt(btn.dataset.val, 10) * state.quantity}`]);
    });

    if (orderElements.breakdown) {
      orderElements.breakdown.innerHTML = rows.map(([label, val]) =>
        `<div class="bd-row"><span>${label}</span><span>${val}</span></div>`).join('');
    }
  }

  function selectPill(cls, btn) {
    document.querySelectorAll(`.pill.${cls}`).forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-checked', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-checked', 'true');
    state.customized = true;
    updateStepBar();
  }

  function updateStepBar() {
    setStep(state.customized ? 2 : 1);
  }

  function setStep(stepNumber) {
    const steps = document.querySelectorAll('.step');
    const progressLine = document.querySelector('.step-bar-progress');

    steps.forEach(step => {
      const s = parseInt(step.dataset.step, 10);
      const numEl = step.querySelector('.step-num');
      step.classList.remove('active', 'done');
      step.removeAttribute('aria-current');

      if (s < stepNumber) {
        step.classList.add('done');
        if (numEl) numEl.textContent = '✓';
      } else if (s === stepNumber) {
        step.classList.add('active');
        step.setAttribute('aria-current', 'step');
        if (numEl) numEl.textContent = String(s);
      } else {
        if (numEl) numEl.textContent = String(s);
      }
    });

    if (progressLine) {
      if (stepNumber === 1) progressLine.style.width = '0%';
      else if (stepNumber === 2) progressLine.style.width = '50%';
      else if (stepNumber === 3) progressLine.style.width = '100%';
    }
  }

  function setOrderType(type) {
    state.orderType = type;
    document.querySelectorAll('.pill.order-type').forEach(b => {
      const active = b.dataset.name === type;
      b.classList.toggle('active', active);
      b.setAttribute('aria-checked', active);
    });
    if (orderElements.addressField) {
      const isDelivery = type === 'Delivery';
      orderElements.addressField.hidden = !isDelivery;
      const addrInput = orderElements.addressField.querySelector('input');
      if (addrInput) addrInput.required = isDelivery;
    }
  }

  function setPaymentMethod(method) {
    state.paymentMethod = method;
    document.querySelectorAll('.pill.payment').forEach(b => {
      const active = b.dataset.name === method;
      b.classList.toggle('active', active);
      b.setAttribute('aria-checked', active);
    });
    const isCashless = method === 'GCash' || method === 'Maya';
    if (orderElements.cashlessDetails) orderElements.cashlessDetails.hidden = !isCashless;
    if (orderElements.cashlessProvider) orderElements.cashlessProvider.textContent = `${method} Payment`;
    if (orderElements.refNumberInput) orderElements.refNumberInput.required = isCashless;
  }

  function setDrink(name) {
    state.drink = name;
    document.querySelectorAll('.menu-item').forEach(c => {
      const isSel = c.dataset.drink === name;
      c.classList.toggle('selected', isSel);
      c.setAttribute('aria-pressed', String(isSel));
    });
    updateMilkGroup();
    setStep(2);
    recalc();
  }

  function updateMilkGroup() {
    const milkGrid = document.querySelector('.milk-grid');
    if (!milkGrid) return;
    const milkGroup = milkGrid.closest('.pill-group');
    const hide = ['Espresso', 'Iced Americano', 'Cold Brew'].includes(state.drink);
    if (milkGroup) milkGroup.hidden = hide;
    if (hide && (state.milk !== 'Whole' || state.milkUp !== 0)) {
      state.milk = 'Whole';
      state.milkUp = 0;
      document.querySelectorAll('.pill.milk').forEach(b => {
        const active = b.dataset.name === 'Whole';
        b.classList.toggle('active', active);
        b.setAttribute('aria-checked', String(active));
      });
    }
  }

  function applySoldOutDrinks() {
    let soldOut = [];
    try { soldOut = JSON.parse(localStorage.getItem('caffequino_soldout') || '[]'); } catch (e) { soldOut = []; }
    document.querySelectorAll('.menu-item').forEach(item => {
      const isSold = soldOut.includes(item.dataset.drink);
      item.classList.toggle('sold-out', isSold);
      item.setAttribute('aria-disabled', String(isSold));
      if (isSold && item.classList.contains('selected')) {
        const available = [...document.querySelectorAll('.menu-item')].find(i => !soldOut.includes(i.dataset.drink));
        if (available) setDrink(available.dataset.drink);
      }
    });
  }

  function resetCustomerFields() {
    ['name', 'address', 'phone', 'instructions', 'ref-number'].forEach(id => {
      const el = getEl(id);
      if (el) el.value = '';
    });

    state.drink = 'Caffè Latte';
    state.quantity = 1;
    state.qty = 1;
    state.sizeName = 'Small';
    state.sizeUp = 0;
    state.milk = 'Whole';
    state.milkUp = 0;
    state.sugar = '75% Regular';
    state.addOns = [];
    state.addOnsTotal = 0;
    state.orderType = 'Pickup';
    state.paymentMethod = 'Cash';
    state.customized = false;

    document.querySelectorAll('.menu-item').forEach(c => {
      const sel = c.dataset.drink === state.drink;
      c.classList.toggle('selected', sel);
      c.setAttribute('aria-pressed', String(sel));
    });
    document.querySelectorAll('.pill.size, .pill.milk, .pill.sugar').forEach(b => {
      const active = b.dataset.name === (b.classList.contains('size') ? state.sizeName : b.classList.contains('milk') ? state.milk : state.sugar);
      b.classList.toggle('active', active);
      b.setAttribute('aria-checked', String(active));
    });
    document.querySelectorAll('.pill.addon').forEach(b => {
      const active = state.addOns.includes(b.dataset.name);
      b.classList.remove('active');
      b.setAttribute('aria-checked', String(active));
    });
    document.querySelectorAll('.pill.order-type').forEach(b => {
      const active = b.dataset.name === state.orderType;
      b.classList.toggle('active', active);
      b.setAttribute('aria-checked', active);
    });
    document.querySelectorAll('.pill.payment').forEach(b => {
      const active = b.dataset.name === state.paymentMethod;
      b.classList.toggle('active', active);
      b.setAttribute('aria-checked', active);
    });

    if (orderElements.addressField) orderElements.addressField.hidden = true;
    if (orderElements.phone) orderElements.phone.required = false;
    setPaymentMethod('Cash');
    updateMilkGroup();
    setStep(1);
    updateStepBar();
    recalc();
  }

  function setupCopyBtn(btnId, textToCopy) {
    const btn = getEl(btnId);
    if (!btn) return;
    btn.addEventListener('click', () => {
      const handleSuccess = () => {
        const orig = btn.textContent;
        btn.textContent = 'Copied!';
        btn.style.background = '#2E7D32';
        btn.style.color = '#FFFDF9';
        setTimeout(() => {
          btn.textContent = orig;
          btn.style.background = '#E6DDD0';
          btn.style.color = '#2C1A12';
        }, 1500);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(textToCopy).then(handleSuccess).catch(() => fallbackCopy(textToCopy, handleSuccess));
      } else {
        fallbackCopy(textToCopy, handleSuccess);
      }
    });
  }

  function fallbackCopy(text, cb) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    if (cb) cb();
  }

  function trapFocus(e) {
    if (e.key !== 'Tab') return;
    const focusables = orderElements.receiptModal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      last.focus();
      e.preventDefault();
    } else if (!e.shiftKey && document.activeElement === last) {
      first.focus();
      e.preventDefault();
    }
  }

  // --- Initialization ---
  document.addEventListener('DOMContentLoaded', () => {
    // Track Order Live: switch from receipt to live tracker
    orderElements.trackLiveBtn?.addEventListener('click', () => {
      closeModal();
      window.openTrackerModal?.();
    });

// Bind Order UI (only on menu page with order form)
    if (orderElements.orderForm) {
      setStep(1);
      setOrderType('Pickup');
      setPaymentMethod('Cash');
      applySoldOutDrinks();
      recalc();

      // Live sold-out sync: admin.html updates caffequino_soldout; re-apply without reload.
      window.addEventListener('storage', (e) => {
        if (e.key === 'caffequino_soldout') applySoldOutDrinks();
      });
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) applySoldOutDrinks();
      });
      window.addEventListener('pageshow', applySoldOutDrinks);
      setInterval(applySoldOutDrinks, 3000);
    }

    // Menu Item Clicks
    document.querySelectorAll('.menu-item').forEach(item => {
      item.addEventListener('click', () => {
        if (item.classList.contains('sold-out')) return;
        setDrink(item.dataset.drink);
      });
    });

    // Category Filters
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const filter = btn.dataset.filter;
        document.querySelectorAll('.menu-item').forEach(item => {
          const match = filter === 'all' || item.dataset.category === filter;
          item.hidden = !match;
        });
      });
    });

    // Quantity Controls
    getEl('qty-minus')?.addEventListener('click', () => {
      if (state.quantity > 1) {
        state.quantity--;
        state.qty = state.quantity;
        state.customized = true;
        updateStepBar();
        recalc();
      }
    });

    getEl('qty-plus')?.addEventListener('click', () => {
      if (state.quantity < 20) {
        state.quantity++;
        state.qty = state.quantity;
        state.customized = true;
        updateStepBar();
        recalc();
      }
    });

    // Pill Selection (Size, Milk, Sugar, Add-ons, Order Type, Payment)
    document.querySelectorAll('.size').forEach(btn => {
      btn.addEventListener('click', () => {
        state.sizeName = btn.dataset.name;
        state.sizeUp = parseInt(btn.dataset.val, 10);
        selectPill('size', btn);
        recalc();
      });
    });

    document.querySelectorAll('.milk').forEach(btn => {
      btn.addEventListener('click', () => {
        state.milk = btn.dataset.name;
        state.milkUp = parseInt(btn.dataset.val, 10);
        selectPill('milk', btn);
        recalc();
      });
    });

    document.querySelectorAll('.sugar').forEach(btn => {
      btn.addEventListener('click', () => {
        state.sugar = btn.dataset.name;
        selectPill('sugar', btn);
        recalc();
      });
    });

    document.querySelectorAll('.pill.addon').forEach(btn => {
      btn.addEventListener('click', () => {
        const active = btn.classList.toggle('active');
        btn.setAttribute('aria-checked', active);
        state.addOns = active
          ? [...state.addOns, btn.dataset.name]
          : state.addOns.filter(n => n !== btn.dataset.name);
        state.addOnsTotal = [...document.querySelectorAll('.pill.addon.active')]
          .reduce((sum, b) => sum + parseInt(b.dataset.val, 10), 0);
        state.customized = true;
        updateStepBar();
        recalc();
      });
    });

    document.querySelectorAll('.pill.order-type').forEach(btn => {
      btn.addEventListener('click', () => {
        setOrderType(btn.dataset.name);
        state.customized = true;
        updateStepBar();
        recalc();
      });
    });

    document.querySelectorAll('.pill.payment').forEach(btn => {
      btn.addEventListener('click', () => {
        setPaymentMethod(btn.dataset.name);
        state.customized = true;
        updateStepBar();
        recalc();
      });
    });

    // Step Navigation
    document.querySelectorAll('.step').forEach(step => {
      step.addEventListener('click', () => {
        const s = parseInt(step.dataset.step, 10);
        setStep(s);
        let target = null;
        if (s === 1) target = document.querySelector('.menu-grid');
        else if (s === 2) target = document.querySelector('.pills');
        else if (s === 3) target = document.querySelector('#order-form');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    document.querySelectorAll('#order-form input, #order-form textarea').forEach(f => {
      f.addEventListener('focus', () => setStep(3));
      f.addEventListener('input', () => setStep(3));
    });

    // Order Form Submission
    orderElements.orderForm?.addEventListener('submit', ev => {
      ev.preventDefault();
      const phone = getEl('phone');
      const phoneVal = (phone.value || '').trim();
      if (!phoneVal) {
        phone.setCustomValidity('Please enter your contact number.');
        phone.reportValidity();
        return;
      }
      phone.setCustomValidity('');
      const data = new FormData(ev.target);
      const base = PRICES[state.drink] || 0;
      const total = (base + state.sizeUp + state.milkUp + state.addOnsTotal) * state.quantity;

      let nextNo = parseInt(localStorage.getItem('caffequino_next_orderno') || '101', 10);
      const paymentMethod = state.paymentMethod || 'Cash';
      const refNumber = paymentMethod !== 'Cash' ? (data.get('ref_number') || '').trim() : '';

      const isCashless = paymentMethod === 'GCash' || paymentMethod === 'Maya';
      const newOrder = {
        id: Date.now(),
        orderNo: nextNo,
        createdAt: Date.now(),
        name: data.get('name') || 'Guest',
        total: total,
        quantity: state.qty,
        drink: state.drink,
        sizeName: state.sizeName,
        milk: state.milk,
        sugar: state.sugar,
        orderType: state.orderType,
        paymentMethod: paymentMethod,
        ref_number: refNumber,
        instructions: data.get('notes') || data.get('instructions') || '',
        status: 'Awaiting Payment'
      };

      localStorage.setItem('caffequino_next_orderno', nextNo + 1);
      let existingOrders = [];
      try { existingOrders = JSON.parse(localStorage.getItem('caffequino_orders')) || []; } catch (e) {}
      existingOrders.push(newOrder);
      localStorage.setItem('caffequino_orders', JSON.stringify(existingOrders));

      let myOrders = [];
      try { myOrders = JSON.parse(localStorage.getItem('caffequino_my_orders') || '[]'); } catch (e) {}
      myOrders.push(newOrder.id);
      localStorage.setItem('caffequino_my_orders', JSON.stringify(myOrders));

      window.updateTrackerBadge && window.updateTrackerBadge();
      lastSubmittedOrderId = newOrder.id;

      // Fill Receipt
      const body = orderElements.receiptBody;
      if (body) {
        body.innerHTML = '';
        const rows = [
          ['Order Number', `#${newOrder.orderNo}`],
          ['Drink', `${state.drink} ×${state.quantity} (PHP ${base * state.quantity})`],
          ['Size', state.sizeName === 'Small' ? state.sizeName : `${state.sizeName} (+PHP ${state.sizeUp * state.quantity})`],
          ['Milk', ['Almond', 'Oat'].includes(state.milk) ? `${state.milk} (+PHP ${state.milkUp * state.quantity})` : state.milk],
          ['Sugar', state.sugar],
          ['Order Type', state.orderType],
          ['Payment', state.paymentMethod],
          ['Name', data.get('name')]
        ];
        if (state.orderType === 'Delivery') rows.push(['Address', data.get('address')]);
        rows.push(['Contact', data.get('phone')]);
        if (state.addOns.length > 0) rows.splice(4, 0, ['Add-ons', state.addOns.map(a => `${a} ×${state.quantity}`).join(', ')]);
        const instructions = (data.get('instructions') || '').trim();
        if (instructions) rows.push(['Instructions', instructions]);
        const ref = (data.get('ref_number') || '').trim();
        if (state.paymentMethod !== 'Cash' && ref) rows.push(['Ref / Trans. #', ref]);

        rows.forEach(([k, v]) => {
          const row = document.createElement('div');
          const dt = document.createElement('span'); dt.textContent = k;
          const dd = document.createElement('span'); dd.textContent = v;
          row.append(dt, dd);
          body.append(row);
        });
      }

      if (orderElements.receiptTotal) orderElements.receiptTotal.textContent = `PHP ${total}`;

      if (orderElements.trackLiveBtn) {
        orderElements.trackLiveBtn.onclick = () => {
          window.openTrackerModal?.();
        };
      }

      resetCustomerFields();
      openModal();
    });

    // Modal Control
    function openModal() {
      let lastFocused = document.activeElement;
      document.addEventListener('keydown', trapFocus);
      orderElements.receiptModal.hidden = false;
      requestAnimationFrame(() => orderElements.receiptModal.classList.add('open'));
      const closeBtn = getEl('modal-close');
      if (closeBtn) closeBtn.focus();
    }

    function closeModal() {
      document.removeEventListener('keydown', trapFocus);
      orderElements.receiptModal.classList.remove('open');
      setTimeout(() => {
        orderElements.receiptModal.hidden = true;
        // Re-focus original if possible
      }, 200);
    }

    orderElements.receiptModal?.addEventListener('click', e => { if (e.target === orderElements.receiptModal) closeModal(); });
    getEl('modal-close')?.addEventListener('click', closeModal);
    getEl('modal-done')?.addEventListener('click', closeModal);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !orderElements.receiptModal.hidden) closeModal(); });

    // Cancel Order in Modal
    getEl('cancel-receipt-btn')?.addEventListener('click', () => {
      if (!lastSubmittedOrderId) {
        closeModal();
        resetCustomerFields();
        return;
      }
      if (!confirm('Are you sure you want to cancel this order?')) return;

      let orders = [];
      try { orders = JSON.parse(localStorage.getItem('caffequino_orders') || '[]'); } catch (e) {}
      // Completely remove the cancelled order so it never appears on the barista/bartender page
      orders = orders.filter(o => o.id !== lastSubmittedOrderId);
      localStorage.setItem('caffequino_orders', JSON.stringify(orders));

      let myIds = [];
      try { myIds = JSON.parse(localStorage.getItem('caffequino_my_orders') || '[]'); } catch (e) {}
      myIds = myIds.filter(id => id !== lastSubmittedOrderId);
      localStorage.setItem('caffequino_my_orders', JSON.stringify(myIds));

      window.updateTrackerBadge && window.updateTrackerBadge();
      lastSubmittedOrderId = null;
      closeModal();
      resetCustomerFields();
    });

    // Setup Copy Buttons
    setupCopyBtn('copy-name-btn', 'Caffequino Café');
    setupCopyBtn('copy-number-btn', '09060488692');

    // Suggestion Form
    const suggestionForm = getEl('suggestion-form');
    const suggestionSuccess = getEl('suggestion-success');
    if (suggestionForm) {
      suggestionForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = getEl('suggestion-name').value.trim() || 'Anonymous Guest';
        const text = getEl('suggestion-text').value.trim();
        if (!text) return;

        let suggestions = [];
        try { suggestions = JSON.parse(localStorage.getItem('caffequino_suggestions') || '[]'); } catch (err) {}
        suggestions.push({ id: Date.now(), name, text, createdAt: Date.now() });
        localStorage.setItem('caffequino_suggestions', JSON.stringify(suggestions));

        getEl('suggestion-text').value = '';
        getEl('suggestion-name').value = '';
        if (suggestionSuccess) {
          suggestionSuccess.hidden = false;
          setTimeout(() => { suggestionSuccess.hidden = true; }, 3500);
        }
      });
    }

    // Init
    if (orderElements.orderForm) {
      applySoldOutDrinks();
    }
  });
})();
