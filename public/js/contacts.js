        document.addEventListener('mousemove', (e) => {
            const bg = document.getElementById('topo-bg');
            if (!bg) return;
            const x = (window.innerWidth - e.pageX * 2) / 100;
            const y = (window.innerHeight - e.pageY * 2) / 100;
            bg.style.transform = `translate(${x}px, ${y}px)`;
        });


        document.querySelectorAll('.faq-question').forEach(item => {
            item.addEventListener('click', () => {
                const parent = item.parentElement;
                document.querySelectorAll('.faq-item').forEach(other => {
                    if (other !== parent) other.classList.remove('active');
                });
                parent.classList.toggle('active');
            });
        });

        function clearError(input) {
            input.classList.remove('error');
            const errorMsg = document.getElementById(input.id + '-error');
            if (errorMsg) errorMsg.classList.remove('show');
        }

        async function submitContactForm(event) {
            event.preventDefault();

            const nameInput = document.getElementById('name');
            const contactInput = document.getElementById('contact');
            const msgInput = document.getElementById('msg');
            const submitBtn = document.getElementById('submit-btn');

            let isValid = true;

            if (nameInput.value.trim().length < 2) {
                nameInput.classList.add('error');
                document.getElementById('name-error').classList.add('show');
                isValid = false;
            }

            const contactValue = contactInput.value.trim();
            const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactValue);
            const isPhone = /^[\d\s\-\+\(\)]{10,20}$/.test(contactValue);
            
            if (!isEmail && !isPhone) {
                contactInput.classList.add('error');
                document.getElementById('contact-error').classList.add('show');
                isValid = false;
            }


            if (msgInput.value.trim().length < 10) {
                msgInput.classList.add('error');
                document.getElementById('msg-error').classList.add('show');
                isValid = false;
            }

            if (!isValid) return;

            submitBtn.textContent = 'Отправка...';
            submitBtn.disabled = true;

            try {
                await new Promise(resolve => setTimeout(resolve, 1000));

                showToast('Спасибо! Ваше сообщение отправлено.');
                document.getElementById('contact-form').reset();
                
                document.querySelectorAll('.form-control').forEach(el => el.classList.remove('error'));
                document.querySelectorAll('.error-msg').forEach(el => el.classList.remove('show'));

            } catch (e) {
                showToast('Ошибка отправки. Попробуйте позже.');
            } finally {
                submitBtn.textContent = 'Отправить';
                submitBtn.disabled = false;
            }
        }

        function showToast(msg) {
            const t = document.getElementById('toast');
            t.textContent = msg;
            t.classList.add('show');
            setTimeout(() => t.classList.remove('show'), 4000);
        }
