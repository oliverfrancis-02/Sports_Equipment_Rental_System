/* SportsRent browser demo. Data is stored locally in this browser; this is not a production authentication system. */
(() => {
  'use strict';
  const KEYS = { users: 'sportsRent.users.v1', rentals: 'sportsRent.rentals.v1', session: 'sportsRent.session.v1' };
  const CATALOGUE = [
    { id: 'EQ001', name: 'Football', category: 'Team sports', icon: '⚽', stock: 12, rate: 80, description: 'Match and training football' },
    { id: 'EQ002', name: 'Cricket Bat', category: 'Team sports', icon: '🏏', stock: 8, rate: 120, description: 'Cricket bat for practice and matches' },
    { id: 'EQ003', name: 'Badminton Racket', category: 'Racquet sports', icon: '🏸', stock: 10, rate: 60, description: 'Lightweight badminton racket' },
    { id: 'EQ004', name: 'Basketball', category: 'Team sports', icon: '🏀', stock: 9, rate: 90, description: 'Indoor and outdoor basketball' },
    { id: 'EQ005', name: 'Tennis Racket', category: 'Racquet sports', icon: '🎾', stock: 7, rate: 100, description: 'Tennis racket for recreational play' },
    { id: 'EQ006', name: 'Volleyball', category: 'Team sports', icon: '🏐', stock: 11, rate: 75, description: 'Volleyball for court or beach use' }
  ];
  const $ = id => document.getElementById(id);
  let currentUser = null;
  let toastTimer;
  const money = amount => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(amount);
  const dateToday = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const formatDate = value => { if (!value) return '—'; const d = new Date(`${value}T00:00:00`); return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }); };
  function read(key, fallback) { try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; } catch (error) { console.warn('Could not read browser storage', error); return fallback; } }
  function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (error) { console.error(error); showToast('Browser storage is unavailable. Try enabling site storage.'); return false; } }
  const getUsers = () => read(KEYS.users, []);
  const getRentals = () => read(KEYS.rentals, []);
  const userRentals = () => getRentals().filter(r => r.username === currentUser);
  const equipmentById = id => CATALOGUE.find(item => item.id === id);
  function availableStock(item) { return Math.max(0, item.stock - getRentals().filter(r => r.equipmentId === item.id && r.status === 'ACTIVE').reduce((sum, r) => sum + r.quantity, 0)); }
  function showPage(id) { document.querySelectorAll('.page').forEach(page => page.classList.toggle('active', page.id === id)); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function showView(id) { document.querySelectorAll('.view').forEach(view => view.classList.toggle('active', view.id === id)); document.querySelectorAll('.nav-link').forEach(link => link.classList.toggle('active', link.dataset.view === id)); if (id === 'overviewView') renderCatalogue(); if (id === 'rentView') { fillEquipmentSelect(); updateRentalEstimate(); } if (id === 'activeView') renderActiveRentals(); if (id === 'historyView') renderHistory(); if (id === 'paymentsView') renderPayments(); }
  function showToast(message) { const node = $('toast'); node.textContent = message; node.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove('show'), 3000); }
  function setMessage(id, text, success = false) { const node = $(id); node.textContent = text; node.classList.toggle('success', success); }
  function escapeText(value) { return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char])); }
  function make(tag, className, text) { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; }

  function registerUser() {
    const username = $('registerUsername').value.trim(); const password = $('registerPassword').value;
    setMessage('registerMessage', '');
    if (username.length < 3) return setMessage('registerMessage', 'Username must contain at least 3 characters.');
    if (password.length < 6) return setMessage('registerMessage', 'Password must contain at least 6 characters.');
    const users = getUsers();
    if (users.some(user => user.username.toLowerCase() === username.toLowerCase())) return setMessage('registerMessage', 'That username already exists. Please sign in instead.');
    users.push({ username, password });
    if (!write(KEYS.users, users)) return;
    $('loginUsername').value = username; $('loginPassword').value = ''; setMessage('loginMessage', 'Account created. Please sign in to continue.', true); showPage('loginPage');
  }
  function loginUser() {
    const username = $('loginUsername').value.trim(); const password = $('loginPassword').value;
    const user = getUsers().find(item => item.username.toLowerCase() === username.toLowerCase() && item.password === password);
    if (!user) return setMessage('loginMessage', 'Invalid username or password.');
    currentUser = user.username; write(KEYS.session, { username: currentUser }); setMessage('loginMessage', ''); enterDashboard();
  }
  function enterDashboard() { $('welcomeMessage').textContent = `Welcome, ${currentUser}!`; $('topbarUsername').textContent = currentUser; showPage('dashboardPage'); showView('overviewView'); refreshStats(); }
  function logoutUser() { currentUser = null; localStorage.removeItem(KEYS.session); $('loginPassword').value = ''; showPage('loginPage'); }
  function refreshStats() {
    const mine = userRentals(); const active = mine.filter(r => r.status === 'ACTIVE'); const complete = mine.filter(r => r.status === 'RETURNED');
    $('equipmentTypeCount').textContent = CATALOGUE.length;
    $('availableItemCount').textContent = CATALOGUE.reduce((sum, item) => sum + availableStock(item), 0);
    $('activeRentalCount').textContent = active.length; $('completedRentalCount').textContent = complete.length; $('activeNavCount').textContent = active.length;
    $('pendingReturnCount').textContent = active.length; $('historyReturnCount').textContent = complete.length;
    if ($('unpaidCount')) { $('unpaidCount').textContent = mine.filter(r => r.paymentStatus !== 'PAID').length; $('paidCount').textContent = mine.filter(r => r.paymentStatus === 'PAID').length; }
  }
  function renderCatalogue() {
    const grid = $('equipmentGrid'); grid.replaceChildren();
    const query = $('equipmentSearch').value.trim().toLowerCase(); const category = $('categoryFilter').value; const availability = $('availabilityFilter').value;
    const filtered = CATALOGUE.filter(item => (item.name.toLowerCase().includes(query) || item.category.toLowerCase().includes(query) || item.description.toLowerCase().includes(query)) && (category === 'all' || item.category === category) && (availability === 'all' || (availability === 'available' ? availableStock(item) > 0 : availableStock(item) === 0)));
    filtered.forEach(item => {
      const stock = availableStock(item); const card = make('article', 'equipment-card');
      const top = make('div', 'equipment-top'); top.append(make('div', 'equipment-icon', item.icon)); top.append(make('span', `status ${stock > 0 ? 'available' : 'unavailable'}`, stock > 0 ? '● Available' : '● Unavailable')); card.append(top);
      card.append(make('h3', '', item.name)); card.append(make('p', 'equipment-category', item.category));
      const bottom = make('div', 'equipment-bottom'); const stockBox = make('div'); stockBox.append(make('div', 'stock-label', 'AVAILABLE STOCK')); stockBox.append(make('div', 'stock-value', `${stock} of ${item.stock} items`)); bottom.append(stockBox);
      const price = make('div', 'price', `${money(item.rate)} / day`); bottom.append(price); card.append(bottom);
      const button = make('button', 'primary small-button', stock > 0 ? 'Rent this item' : 'Currently unavailable'); button.type = 'button'; button.disabled = stock < 1; button.addEventListener('click', () => { showView('rentView'); $('rentalEquipment').value = item.id; updateSelectedEquipmentInfo(); updateRentalEstimate(); }); card.append(button); grid.append(card);
    });
    $('catalogueEmpty').classList.toggle('hidden', filtered.length !== 0); refreshStats();
  }
  function fillEquipmentSelect() {
    const select = $('rentalEquipment'); const previous = select.value; select.replaceChildren();
    CATALOGUE.forEach(item => { const option = document.createElement('option'); option.value = item.id; option.textContent = `${item.name} — ${money(item.rate)}/day`; select.append(option); });
    if (previous && equipmentById(previous)) select.value = previous;
    updateSelectedEquipmentInfo();
  }
  function updateSelectedEquipmentInfo() { const item = equipmentById($('rentalEquipment').value); if (!item) return; const stock = availableStock(item); $('selectedEquipmentInfo').textContent = `${item.description}. ${stock} item${stock === 1 ? '' : 's'} currently available.`; $('rentalQuantity').max = Math.max(stock, 1); $('rentalQuantity').disabled = stock < 1; }
  function updateRentalEstimate() { const item = equipmentById($('rentalEquipment').value); const quantity = Math.max(0, Number($('rentalQuantity').value) || 0); const days = Math.max(0, Number($('rentalDays').value) || 0); $('rentalEstimate').textContent = money(item ? item.rate * quantity * days : 0); }
  function submitRental() {
    const item = equipmentById($('rentalEquipment').value); const quantity = Number($('rentalQuantity').value); const days = Number($('rentalDays').value); const startDate = $('rentalStartDate').value;
    setMessage('rentalMessage', '');
    if (!item) return setMessage('rentalMessage', 'Please choose equipment.');
    if (!Number.isInteger(quantity) || quantity < 1) return setMessage('rentalMessage', 'Quantity must be a whole number greater than zero.');
    if (quantity > availableStock(item)) return setMessage('rentalMessage', `Only ${availableStock(item)} item(s) are currently available.`);
    if (!Number.isInteger(days) || days < 1 || days > 60) return setMessage('rentalMessage', 'Rental duration must be between 1 and 60 days.');
    if (!startDate || startDate < dateToday()) return setMessage('rentalMessage', 'Start date must be today or a future date.');
    const expectedDate = new Date(`${startDate}T00:00:00`); expectedDate.setDate(expectedDate.getDate() + days); const expectedReturn = `${expectedDate.getFullYear()}-${String(expectedDate.getMonth()+1).padStart(2,'0')}-${String(expectedDate.getDate()).padStart(2,'0')}`;
    const rentals = getRentals(); const rental = { id: `R${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2,5).toUpperCase()}`, username: currentUser, equipmentId: item.id, equipmentName: item.name, icon: item.icon, quantity, days, startDate, expectedReturn, total: item.rate * quantity * days, status: 'ACTIVE', createdAt: Date.now(), returnedAt: null, paymentStatus: 'UNPAID', paidAt: null, receiptId: null };
    rentals.push(rental); if (!write(KEYS.rentals, rentals)) return;
    $('rentalQuantity').value = '1'; $('rentalDays').value = '3'; $('rentalStartDate').value = dateToday(); updateSelectedEquipmentInfo(); updateRentalEstimate(); setMessage('rentalMessage', `Request submitted! Rental ID: ${rental.id}`, true); showToast('Rental request submitted successfully.'); refreshStats(); renderCatalogue();
    window.setTimeout(() => showView('activeView'), 700);
  }
  function createRecordCard(rental, allowReturn) {
    const card = make('article', 'record-card'); card.append(make('div', 'record-icon', rental.icon || '🎽'));
    const main = make('div', 'record-main'); main.append(make('h3', '', rental.equipmentName));
    main.append(make('div', 'record-meta', `ID: ${rental.id} · Qty: ${rental.quantity} · Start: ${formatDate(rental.startDate)}`));
    main.append(make('div', 'record-meta', `Expected return: ${formatDate(rental.expectedReturn)}`)); card.append(main);
    const side = make('div', 'record-side'); side.append(make('span', 'record-price', money(rental.total)));
    side.append(make('span', `status ${rental.status === 'RETURNED' ? 'returned' : 'active-status'}`, rental.status === 'RETURNED' ? '✓ Returned' : '● Active'));
    if (allowReturn) { const button = make('button', 'return-button', 'Mark returned'); button.type = 'button'; button.addEventListener('click', () => returnRental(rental.id)); side.append(button); }
    card.append(side); return card;
  }
  function renderActiveRentals() { const list = $('activeRentalsList'); list.replaceChildren(); const active = userRentals().filter(r => r.status === 'ACTIVE').sort((a,b) => a.createdAt - b.createdAt); active.forEach(r => list.append(createRecordCard(r, false))); $('activeRentalsEmpty').classList.toggle('hidden', active.length !== 0); refreshStats(); }
  function renderHistory() {
    const mine = userRentals(); const active = mine.filter(r => r.status === 'ACTIVE').sort((a,b) => a.createdAt - b.createdAt); const complete = mine.filter(r => r.status === 'RETURNED').sort((a,b) => (b.returnedAt || 0) - (a.returnedAt || 0));
    const pendingList = $('pendingReturnsList'); pendingList.replaceChildren(); active.forEach(r => pendingList.append(createRecordCard(r, true))); $('pendingReturnsEmpty').classList.toggle('hidden', active.length !== 0);
    const completedList = $('completedRentalsList'); completedList.replaceChildren(); complete.forEach(r => completedList.append(createRecordCard(r, false))); $('completedRentalsEmpty').classList.toggle('hidden', complete.length !== 0); refreshStats();
  }
  function returnRental(id) {
    const rentals = getRentals(); const rental = rentals.find(r => r.id === id && r.username === currentUser && r.status === 'ACTIVE');
    if (!rental) return showToast('This rental is already returned or could not be found.');
    rental.status = 'RETURNED'; rental.returnedAt = Date.now();
    if (!write(KEYS.rentals, rentals)) return;
    renderHistory(); renderCatalogue(); showToast(`${rental.equipmentName} marked as returned. Stock is available again.`);
  }
  function renderPayments() {
    const list = $('paymentsList'); list.replaceChildren();
    const mine = userRentals().slice().sort((a, b) => b.createdAt - a.createdAt);
    $('paymentsEmpty').classList.toggle('hidden', mine.length !== 0);
    mine.forEach(rental => {
      const card = make('article', 'record-card payment-card');
      card.append(make('div', 'record-icon', '₹'));
      const main = make('div', 'record-main');
      main.append(make('h3', '', rental.equipmentName));
      main.append(make('div', 'record-meta', `Rental ID: ${rental.id} · Qty: ${rental.quantity} · ${rental.days} day(s)`));
      main.append(make('div', 'record-meta', `Rental total: ${money(rental.total)} · ${rental.status === 'RETURNED' ? 'Returned' : 'Active rental'}`));
      card.append(main);
      const side = make('div', 'record-side');
      side.append(make('span', 'record-price', money(rental.total)));
      const isPaid = rental.paymentStatus === 'PAID';
      side.append(make('span', `status ${isPaid ? 'returned' : 'active-status'}`, isPaid ? '✓ Payment recorded' : '● Payment pending'));
      if (isPaid) {
        const receipt = make('button', 'return-button', 'Print receipt');
        receipt.type = 'button';
        receipt.addEventListener('click', () => printReceipt(rental));
        side.append(receipt);
      } else {
        const pay = make('button', 'return-button', 'Record demo payment');
        pay.type = 'button';
        pay.addEventListener('click', () => recordDemoPayment(rental.id));
        side.append(pay);
      }
      card.append(side); list.append(card);
    });
    refreshStats();
  }
  function recordDemoPayment(id) {
    const rentals = getRentals();
    const rental = rentals.find(r => r.id === id && r.username === currentUser);
    if (!rental || rental.paymentStatus === 'PAID') return showToast('Payment is already recorded or the rental could not be found.');
    rental.paymentStatus = 'PAID';
    rental.paidAt = Date.now();
    rental.receiptId = `RCPT-${Date.now().toString(36).toUpperCase()}`;
    if (!write(KEYS.rentals, rentals)) return;
    renderPayments();
    showToast('Demo payment recorded. You can now print the receipt.');
  }
  function printReceipt(rental) {
    if (!rental || rental.paymentStatus !== 'PAID') return showToast('Record the payment before printing a receipt.');
    const receiptWindow = window.open('', '_blank', 'width=720,height=780');
    if (!receiptWindow) return showToast('Allow pop-ups to open the printable receipt.');
    const receiptId = rental.receiptId || `RCPT-${String(rental.id).replace(/[^A-Za-z0-9]/g, '').slice(-12)}`;
    const paidDate = rental.paidAt ? new Date(rental.paidAt).toLocaleString('en-IN') : 'Recorded';
    receiptWindow.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SportsRent Receipt</title><style>body{font:16px Arial,sans-serif;color:#17211d;max-width:680px;margin:40px auto;padding:24px}header{border-bottom:2px solid #16734b;padding-bottom:16px;margin-bottom:24px}h1{margin:0;color:#16734b}small{color:#69766f}.row{display:flex;justify-content:space-between;gap:20px;padding:12px 0;border-bottom:1px solid #e4eae6}.total{font-size:22px;font-weight:bold}.note{margin-top:28px;padding:14px;background:#f5f8f6;font-size:13px}@media print{button{display:none}body{margin:0}}</style></head><body><header><h1>SportsRent</h1><p>Sports Equipment Rental Payment Receipt</p><small>Receipt: ${escapeText(receiptId)} · Printed: ${escapeText(new Date().toLocaleString('en-IN'))}</small></header><div class="row"><span>Customer</span><strong>${escapeText(rental.username)}</strong></div><div class="row"><span>Rental ID</span><strong>${escapeText(rental.id)}</strong></div><div class="row"><span>Equipment</span><strong>${escapeText(rental.equipmentName)}</strong></div><div class="row"><span>Quantity</span><strong>${Number(rental.quantity)}</strong></div><div class="row"><span>Duration</span><strong>${Number(rental.days)} day(s)</strong></div><div class="row"><span>Start date</span><strong>${escapeText(formatDate(rental.startDate))}</strong></div><div class="row"><span>Payment recorded</span><strong>${escapeText(paidDate)}</strong></div><div class="row"><span>Payment status</span><strong>PAID (demo record)</strong></div><div class="row total"><span>Total</span><strong>${escapeText(money(rental.total))}</strong></div><div class="note">This is a student project demonstration receipt. No real payment was processed and this document is not a tax invoice.</div><p><button onclick="window.print()">Print receipt</button></p><script>window.onload=()=>window.print();</script></body></html>`);
    receiptWindow.document.close();
  }
  function bindEvents() {
    $('registerForm').addEventListener('submit', event => { event.preventDefault(); registerUser(); });
    $('loginForm').addEventListener('submit', event => { event.preventDefault(); loginUser(); });
    $('rentalForm').addEventListener('submit', event => { event.preventDefault(); submitRental(); });
    $('showLoginButton').addEventListener('click', () => { setMessage('registerMessage',''); showPage('loginPage'); });
    $('showRegisterButton').addEventListener('click', () => { setMessage('loginMessage',''); showPage('registrationPage'); });
    $('logoutButton').addEventListener('click', logoutUser);
    document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => showView(button.dataset.view)));
    document.querySelectorAll('[data-go-view]').forEach(button => button.addEventListener('click', () => showView(button.dataset.goView)));
    ['equipmentSearch','categoryFilter','availabilityFilter'].forEach(id => $(id).addEventListener(id === 'equipmentSearch' ? 'input' : 'change', renderCatalogue));
    $('rentalEquipment').addEventListener('change', () => { updateSelectedEquipmentInfo(); updateRentalEstimate(); });
    ['rentalQuantity','rentalDays'].forEach(id => $(id).addEventListener('input', updateRentalEstimate));
    $('rentalStartDate').min = dateToday(); $('rentalStartDate').value = dateToday();
  }
  function init() { bindEvents(); const session = read(KEYS.session, null); const user = session && getUsers().find(item => item.username === session.username); if (user) { currentUser = user.username; enterDashboard(); } else { showPage('registrationPage'); } }
  document.addEventListener('DOMContentLoaded', init);
})();
