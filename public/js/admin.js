        const API_URL = 'http://localhost:3000/api/admin';
        const token = localStorage.getItem('token');
        const currentUser = JSON.parse(localStorage.getItem('turregion_user'));

        if (!token || !currentUser || currentUser.role !== 'admin') {
            window.location.href = 'auth.html';
        } else {
            document.getElementById('admin-name').textContent = currentUser.name;
        }

        const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };
        let users = [], routes = [], attractions = [];

        async function loadAllData() {
            try {
                const [u, r, a] = await Promise.all([
                    fetch(`${API_URL}/users`, { headers }),
                    fetch(`${API_URL}/routes`, { headers }),
                    fetch(`${API_URL}/attractions`, { headers })
                ]);
                
                if (!u.ok || !r.ok || !a.ok) throw new Error('Ошибка загрузки');
                
                users = await u.json();
                routes = await r.json();
                attractions = await a.json();
                renderAll();
            } catch (e) { 
                console.error(e);
                showToast('Ошибка загрузки данных'); 
            }
        }

        function renderAll() {
            document.getElementById('kpi-users').textContent = users.length || 0;
            document.getElementById('kpi-routes').textContent = routes.length || 0;
            document.getElementById('kpi-paid').textContent = routes.filter(r => r.paid).length || 0;
            document.getElementById('kpi-attractions').textContent = attractions.length || 0;

            document.getElementById('users-body').innerHTML = users.map(u => `
                <tr>
                    <td>#${u.id}</td><td class="cell-strong">${u.name}</td><td>${u.email}</td>
                    <td><span class="badge ${u.role === 'admin' ? 'blue' : ''}">${u.role}</span></td>
                    <td><span class="badge ${u.status === 'active' ? 'green' : 'red'}">${u.status || 'active'}</span></td>
                    <td><div class="row-actions"><button class="act-btn danger" onclick="deleteUser(${u.id})">Удалить</button></div></td>
                </tr>
            `).join('');

            document.getElementById('routes-body').innerHTML = routes.map(r => `
                <tr>
                    <td>#${r.id}</td><td class="cell-strong">${r.name}</td>
                    <td>${r.total_price} ₽</td>
                    <td><span class="badge ${r.paid ? 'green' : 'yellow'}">${r.paid ? 'Оплачен' : 'Ожидает'}</span></td>
                    <td><button class="act-btn danger" onclick="deleteRoute(${r.id})">Удалить</button></td>
                </tr>
            `).join('');

            document.getElementById('attractions-body').innerHTML = attractions.length ? attractions.map(a => `
                <tr>
                    <td><img src="${a.image_url || 'https://via.placeholder.com/50'}" style="width:50px; height:50px; object-fit:cover; border-radius:4px;"></td>
                    <td class="cell-strong">${a.name}</td>
                    <td>${a.category || 'Природа'}</td>
                    <td>
                        <div class="row-actions">
                            <button class="act-btn edit" onclick="openAttractionModal(${a.id})">Изменить</button>
                            <button class="act-btn danger" onclick="deleteAttraction(${a.id})">Удалить</button>
                        </div>
                    </td>
                </tr>
            `).join('') : '<tr><td colspan="4" style="text-align:center; color:#999;">Мест пока нет</td></tr>';
        }

        async function deleteUser(id) {
            if (!confirm('Удалить пользователя?')) return;
            await fetch(`${API_URL}/users/${id}`, { method: 'DELETE', headers });
            loadAllData();
        }
        async function deleteRoute(id) {
            if (!confirm('Удалить маршрут?')) return;
            await fetch(`${API_URL}/routes/${id}`, { method: 'DELETE', headers });
            loadAllData();
        }
        async function deleteAttraction(id) {
            if (!confirm('Удалить это место?')) return;
            await fetch(`${API_URL}/attractions/${id}`, { method: 'DELETE', headers });
            loadAllData();
        }

        function openUserModal() { document.getElementById('user-modal').classList.add('active'); }
        function closeModal(id) { document.getElementById(id).classList.remove('active'); }

  
        function openAttractionModal(id = null) {
            const form = document.querySelector('#attraction-modal form');
            form.reset();
            document.getElementById('attr-id').value = '';
            document.getElementById('modal-title-text').innerHTML = 'Новое <span>место</span>';

            if (id) {
                const place = attractions.find(a => a.id === id);
                if (place) {
                    document.getElementById('modal-title-text').innerHTML = 'Изменить <span>место</span>';
                    document.getElementById('attr-id').value = place.id;
                    document.getElementById('attr-name').value = place.name || '';
                    document.getElementById('attr-image').value = place.image_url || '';
                    document.getElementById('attr-category').value = place.category || 'Природа';
                    document.getElementById('attr-desc').value = place.description || '';
                    document.getElementById('attr-infra').value = place.infrastructure || '';
                    document.getElementById('attr-location').value = place.location || '';
                    document.getElementById('attr-season').value = place.season || '';
                    document.getElementById('attr-transport').value = place.transport || '';
                    document.getElementById('attr-lat').value = place.latitude || '';
                    document.getElementById('attr-lng').value = place.longitude || '';
                    document.getElementById('attr-price').value = place.price || ''; 
                }
            }
            document.getElementById('attraction-modal').classList.add('active');
        }

        async function saveUser(event) {
            event.preventDefault();
            const name = document.getElementById('user-name').value;
            const email = document.getElementById('user-email').value;
            const password = document.getElementById('user-password').value;
            const role = document.getElementById('user-role').value;
            
            try {
                const res = await fetch(`${API_URL}/users`, { method: 'POST', headers, body: JSON.stringify({ name, email, password, role }) });
                if(res.ok) { 
                    closeModal('user-modal'); 
                    loadAllData(); 
                    showToast('Пользователь добавлен'); 
                    document.getElementById('user-name').value = '';
                    document.getElementById('user-email').value = '';
                    document.getElementById('user-password').value = '';
                }
                else { 
                    const err = await res.json();
                    alert(err.error || 'Ошибка добавления'); 
                }
            } catch(e) { alert('Ошибка сети'); }
        }

        async function saveAttraction(event) {
            event.preventDefault();
            
            const id = document.getElementById('attr-id').value;
            const payload = {
                name: document.getElementById('attr-name').value,
                image_url: document.getElementById('attr-image').value,
                category: document.getElementById('attr-category').value,
                description: document.getElementById('attr-desc').value,
                infrastructure: document.getElementById('attr-infra').value,
                location: document.getElementById('attr-location').value,
                season: document.getElementById('attr-season').value,
                transport: document.getElementById('attr-transport').value,
                latitude: document.getElementById('attr-lat').value || null,
                longitude: document.getElementById('attr-lng').value || null,
                price: document.getElementById('attr-price').value || null // 
            };

            const method = id ? 'PUT' : 'POST';
            const url = id ? `${API_URL}/attractions/${id}` : `${API_URL}/attractions`;

            try {
                const res = await fetch(url, { method, headers, body: JSON.stringify(payload) });
                
                if(res.ok) { 
                    closeModal('attraction-modal'); 
                    loadAllData(); 
                    showToast(id ? 'Место обновлено!' : 'Место добавлено!'); 
                 
                    document.getElementById('attr-name').value = '';
                    document.getElementById('attr-image').value = '';
                    document.getElementById('attr-desc').value = '';
                    document.getElementById('attr-infra').value = '';
                    document.getElementById('attr-location').value = '';
                    document.getElementById('attr-season').value = '';
                    document.getElementById('attr-transport').value = '';
                    document.getElementById('attr-lat').value = '';
                    document.getElementById('attr-lng').value = '';
                    document.getElementById('attr-price').value = ''; 
                }
                else { 
                    const err = await res.json();
                    alert(err.error || 'Ошибка сохранения'); 
                }
            } catch(e) { alert('Ошибка сети'); }
        }

        function adminLogout() {
            localStorage.clear();
            window.location.href = 'auth.html';
        }
        function showToast(msg) {
            const t = document.getElementById('toast');
            t.textContent = msg; t.classList.add('show');
            setTimeout(() => t.classList.remove('show'), 3000);
        }
        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
                tab.classList.add('active');
                document.getElementById('panel-' + tab.dataset.tab).classList.add('active');
            });
        });

        loadAllData();
