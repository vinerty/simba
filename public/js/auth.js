        const visualPanel = document.getElementById('authVisual');
        const visualText = document.getElementById('visualText');

        function switchAuthTab(type) {
            const tabs = document.querySelectorAll('.auth-tab');
            const loginForm = document.getElementById('login-form');
            const registerForm = document.getElementById('register-form');
            
            const loginError = document.getElementById('login-error');
            const registerError = document.getElementById('register-error');
            if (loginError) loginError.classList.remove('show');
            if (registerError) registerError.classList.remove('show');

            if (type === 'login') {
                tabs[0].classList.add('active');
                tabs[1].classList.remove('active');
                loginForm.style.display = 'block';
                registerForm.style.display = 'none';

                visualPanel.classList.remove('register-bg');
                visualText.innerHTML = '<h2>Начни свое<br>путешествие</h2>';
            } else {
                tabs[1].classList.add('active');
                tabs[0].classList.remove('active');
                loginForm.style.display = 'none';
                registerForm.style.display = 'block';

                visualPanel.classList.add('register-bg');
                visualText.innerHTML = '<h2>Открой для себя<br>новые горизонты</h2>';
            }
        }

        async function handleAuth(event, type) {
            event.preventDefault();
            const API_URL = 'http://localhost:3000/api/auth';

            if (type === 'register') {
                const name = document.getElementById('register-name').value.trim();
                const email = document.getElementById('register-email').value.trim();
                const password = document.getElementById('register-password').value;
                const errorEl = document.getElementById('register-error');

                if (name.length < 2 || password.length < 6) {
                    errorEl.textContent = 'Имя мин. 2 символа, пароль мин. 6';
                    errorEl.classList.add('show');
                    return;
                }

                try {
                    const res = await fetch(`${API_URL}/register`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name, email, password })
                    });
                    const data = await res.json();

                    if (!res.ok) {
                        errorEl.textContent = data.error || 'Ошибка регистрации';
                        errorEl.classList.add('show');
                        return;
                    }

                    localStorage.setItem('token', data.token);
                    localStorage.setItem('turregion_user', JSON.stringify(data.user));
                    
                    alert('Регистрация успешна! Перенаправляем в профиль...');
                    window.location.href = 'profile.html';

                } catch (e) {
                    console.error(e);
                    errorEl.textContent = 'Сервер недоступен.';
                    errorEl.classList.add('show');
                }

            } else {
                const email = document.getElementById('login-email').value.trim();
                const password = document.getElementById('login-password').value;
                const errorEl = document.getElementById('login-error');

                try {
                    const res = await fetch(`${API_URL}/login`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email, password })
                    });
                    const data = await res.json();

                    if (!res.ok) {
                        errorEl.textContent = data.error || 'Неверный email или пароль';
                        errorEl.classList.add('show');
                        return;
                    }

                    localStorage.setItem('token', data.token);
                    localStorage.setItem('turregion_user', JSON.stringify(data.user));

                    if (data.user.role === 'admin') {
                        alert('Добро пожаловать, Администратор!');
                        window.location.href = 'admin.html';
                    } else {
                        alert('Вы вошли как пользователь.');
                        window.location.href = 'profile.html';
                    }

                } catch (e) {
                    console.error(e);
                    errorEl.textContent = 'Сервер недоступен. Запущен ли node server.js?';
                    errorEl.classList.add('show');
                }
            }
        }
