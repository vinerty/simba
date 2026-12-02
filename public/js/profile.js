document.addEventListener('mousemove', (e) => {
    const bg = document.getElementById('topo-bg');
    if (!bg) return;
    const x = (window.innerWidth - e.pageX * 2) / 100;
    const y = (window.innerHeight - e.pageY * 2) / 100;
    bg.style.transform = `translate(${x}px, ${y}px)`;
});

const API_URL = 'http://localhost:3000/api/routes';
const USER_KEY = 'turregion_user';
const token = localStorage.getItem('token');
const currentUser = JSON.parse(localStorage.getItem(USER_KEY));

if (!token || !currentUser) {
    window.location.href = 'auth.html';
} else {
    const nameParts = (currentUser.name || 'Гость').trim().split(/\s+/);
    const firstName = nameParts[0] || 'Гость';
    const lastName = nameParts[1] || '';
    const nameEl = document.getElementById('user-name-block');
    if (nameEl) {
        nameEl.innerHTML = lastName ? `${firstName}<br><span>${lastName}</span>` : `${firstName}`;
    }
    const manifestoEl = document.getElementById('user-manifesto');
    if (manifestoEl) {
        manifestoEl.innerHTML = `<strong>${currentUser.name}</strong> — путешественник, исследующий Север России.`;
    }
}

const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
};

let routes = [];
let payRouteId = null;
let selectedDateStr = '';
let selectedTimeStr = '';

// ==================== ГЕНЕРАЦИЯ СЛОТОВ (С 4 ДЕКАБРЯ) ====================
const availableSlots = [];

// Жестко задаем стартовую дату: 4 декабря текущего года
const startDate = new Date();
startDate.setMonth(11); // Декабрь (месяцы в JS считаются с 0, поэтому 11)
startDate.setDate(4);   // 4-е число

for (let i = 0; i < 14; i++) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + i);
    
    const dateStr = date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
    
    availableSlots.push({ id: `slot-${i}-1`, date: dateStr, time: '10:00' });
    availableSlots.push({ id: `slot-${i}-2`, date: dateStr, time: '18:00' });
}

async function loadRoutes() {
    try {
        const res = await fetch(API_URL, { headers });
        if (res.status === 401) {
            localStorage.removeItem('token');
            window.location.href = 'auth.html';
            return;
        }
        routes = await res.json();
        renderRoutes();
    } catch (e) {
        console.error(e);
        showToast('Ошибка загрузки маршрутов');
    }
}

function renderRoutes() {
    const list = document.getElementById('routes-list');
    const statRoutes = document.getElementById('stat-routes');
    const statPlaces = document.getElementById('stat-places');
    const statRating = document.getElementById('stat-rating');

    const totalRoutes = routes.length;
    const totalPlaces = routes.length * 2; 
    const paidCount = routes.filter(r => r.paid).length;

    statRoutes.textContent = String(totalRoutes).padStart(2, '0');
    statPlaces.textContent = String(totalPlaces).padStart(2, '0');
    statRating.textContent = totalRoutes ? (4.5 + paidCount * 0.1).toFixed(1) : '—';

    if (!routes.length) {
        list.innerHTML = `<div class="empty-state">Пока нет маршрутов. <a href="planner.html">Оформите первый</a></div>`;
        return;
    }

    // SVG иконка для блока оплаты (восклицательный знак в круге)
    const alertIconSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;

    list.innerHTML = routes.map(r => {
        const priceStr = Number(r.total_price).toLocaleString('ru-RU') + ' ₽';
        
        const placesList = r.items && r.items.length > 0 
            ? r.items.join(', ') 
            : 'Места не указаны';
        
        if (r.paid) {
            return `
                <div class="route-card">
                    <div class="card-top">
                        <div class="title-block">
                            <h3>${r.name}</h3>
                            <div class="price">${priceStr}</div>
                        </div>
                        <span class="status-badge paid">ОПЛАЧЕН</span>
                    </div>
                    
                    <div class="route-details">
                        <div class="detail-row">
                            <span>Включено:</span>
                            <span>${placesList}</span>
                        </div>
                        <div class="detail-row">
                            <span>Место встречи:</span>
                            <span>Пл. Ленина, 2</span>
                        </div>
                        <div class="detail-row">
                            <span>Дата и время:</span>
                            <span>${r.booking_date || 'Ожидает уточнения'}</span>
                        </div>
                    </div>
                    
                    <div class="card-actions">
                        <button class="btn-action delete" onclick="deleteRoute(${r.id})">УДАЛИТЬ</button>
                    </div>
                </div>
            `;
        }

        // ДЛЯ НЕОПЛАЧЕННЫХ МАРШРУТОВ (Убрал класс unpaid, чтобы не было синей полосы)
        return `
            <div class="route-card">
                <div class="card-top">
                    <div class="title-block">
                        <h3>${r.name}</h3>
                        <div class="price">${priceStr}</div>
                    </div>
                    <span class="status-badge">ОЖИДАЕТ</span>
                </div>
                
                <div class="route-details">
                    <div class="detail-row">
                        <span>Длительность:</span>
                        <span>${r.days} дн.</span>
                    </div>
                </div>
                
                <div class="card-actions">
                    <!-- КРАСИВЫЙ БЛОК С ПОДСКАЗКОЙ -->
                    <div class="pay-alert">
                        ${alertIconSvg}
                        Оплатите маршрут
                    </div>

                    <button class="btn-action pay-btn" onclick="openPayModal(${r.id}, '${r.name}', ${r.total_price})">ОПЛАТИТЬ</button>
                    <button class="btn-action delete" onclick="deleteRoute(${r.id})">УДАЛИТЬ</button>
                </div>
            </div>
        `;
    }).join('');
}

function openPayModal(id, name, amount) {
    payRouteId = id;
    selectedDateStr = '';
    selectedTimeStr = '';
    
    document.getElementById('card-number').value = '';
    document.getElementById('card-expiry').value = '';
    document.getElementById('card-cvv').value = '';
    document.getElementById('pay-error').classList.remove('show');
    document.getElementById('payment-fields').classList.remove('active');
    
    document.getElementById('pay-amount').textContent = Number(amount).toLocaleString('ru-RU') + ' ₽';
    
    const container = document.getElementById('time-slots-container');
    container.innerHTML = availableSlots.map(slot => `
        <div class="time-slot" id="${slot.id}" onclick="selectSlot('${slot.id}', '${slot.date}', '${slot.time}')">
            <div class="date">${slot.date}</div>
            <div class="time">${slot.time}</div>
        </div>
    `).join('');

    document.getElementById('pay-modal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function selectSlot(id, date, time) {
    document.querySelectorAll('.time-slot').forEach(el => el.classList.remove('selected'));
    document.getElementById(id).classList.add('selected');
    
    selectedDateStr = date;
    selectedTimeStr = time;

    document.getElementById('payment-fields').classList.add('active');
}

function closePayModal() {
    document.getElementById('pay-modal').classList.remove('active');
    document.body.style.overflow = '';
    payRouteId = null;
}

// ФУНКЦИИ ДЛЯ ОКНА УСПЕХА
function openSuccessModal(routeName, dateTime) {
    document.getElementById('success-route-name').textContent = routeName;
    document.getElementById('success-date-time').textContent = dateTime;
    document.getElementById('success-modal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeSuccessModal() {
    document.getElementById('success-modal').classList.remove('active');
    document.body.style.overflow = '';
}

document.getElementById('success-modal').addEventListener('click', (e) => {
    if (e.target.id === 'success-modal') closeSuccessModal();
});

function formatCard(input) {
    let v = input.value.replace(/\D/g, '').slice(0, 16);
    input.value = v.replace(/(.{4})/g, '$1 ').trim();
}

function formatExpiry(input) {
    let v = input.value.replace(/\D/g, '').slice(0, 4);
    if (v.length >= 3) v = v.slice(0, 2) + '/' + v.slice(2);
    input.value = v;
}

async function submitPayment(event) {
    event.preventDefault();
    if (!payRouteId) return;

    const cardNum = document.getElementById('card-number').value.replace(/\s/g, '');
    const expiry = document.getElementById('card-expiry').value;
    const cvv = document.getElementById('card-cvv').value;
    const errorEl = document.getElementById('pay-error');

    if (cardNum.length !== 16) {
        errorEl.textContent = 'Номер карты должен содержать 16 цифр.';
        errorEl.classList.add('show');
        return;
    }

    const [month, year] = expiry.split('/');
    if (!month || !year || Number(month) > 12 || Number(month) < 1 || year.length !== 2) {
        errorEl.textContent = 'Неверный формат срока действия (ММ/ГГ).';
        errorEl.classList.add('show');
        return;
    }

    const now = new Date();
    const currentYear = now.getFullYear() % 100;
    const currentMonth = now.getMonth() + 1;
    if (Number(year) < currentYear || (Number(year) === currentYear && Number(month) < currentMonth)) {
        errorEl.textContent = 'Срок действия карты истек.';
        errorEl.classList.add('show');
        return;
    }

    if (cvv.length !== 3) {
        errorEl.textContent = 'CVV должен содержать 3 цифры.';
        errorEl.classList.add('show');
        return;
    }

    errorEl.classList.remove('show');
    const btn = event.target.querySelector('.btn-submit');
    btn.textContent = 'Обработка...';
    btn.disabled = true;

    const last4 = cardNum.slice(-4);

    try {
        const res = await fetch(`${API_URL}/${payRouteId}/pay`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ 
                card_last4: last4,
                booking_date: `${selectedDateStr}, ${selectedTimeStr}` 
            })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Ошибка сервера');

        // 1. Закрываем окно оплаты
        closePayModal();
        
        // 2. Находим название маршрута
        const card = document.querySelector(`.route-card button[onclick*="openPayModal(${payRouteId}"]`);
        const routeName = card ? card.closest('.route-card').querySelector('h3').textContent : 'Ваш маршрут';
        const dateTimeStr = `${selectedDateStr}, ${selectedTimeStr}`;

        // 3. Открываем окно успеха
        openSuccessModal(routeName, dateTimeStr);

        // 4. Обновляем список маршрутов
        loadRoutes(); 

    } catch (e) {
        errorEl.textContent = e.message || 'Не удалось провести платеж.';
        errorEl.classList.add('show');
    } finally {
        btn.textContent = 'Оплатить';
        btn.disabled = false;
    }
}

async function deleteRoute(id) {
    if (!confirm('Удалить маршрут?')) return;
    try {
        const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE', headers });
        const data = await res.json();
        if (res.ok) {
            loadRoutes();
            showToast('Маршрут удалён');
        } else {
            alert('Ошибка удаления: ' + (data.error || 'Неизвестная ошибка'));
        }
    } catch (e) {
        showToast('Ошибка сети при удалении');
    }
}

document.getElementById('pay-modal').addEventListener('click', (e) => {
    if (e.target.id === 'pay-modal') closePayModal();
});

let toastTimer = null;
function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}

function logout() {
    if (!confirm('Выйти из аккаунта?')) return;
    localStorage.removeItem('token');
    localStorage.removeItem(USER_KEY);
    window.location.href = 'auth.html';
}

if (token && currentUser) {
    loadRoutes();
}