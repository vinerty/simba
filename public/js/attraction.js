        document.addEventListener('mousemove', (e) => {
            const bg = document.getElementById('topo-bg');
            if (!bg) return;
            const x = (window.innerWidth - e.pageX * 2) / 100;
            const y = (window.innerHeight - e.pageY * 2) / 100;
            bg.style.transform = `translate(${x}px, ${y}px)`;
        });

        let currentPlaceId = null;

        async function openReviews(placeId, placeName) {
            currentPlaceId = placeId;
            document.getElementById('modal-place-name').innerText = placeName;
            await loadReviewsFromServer(placeId);
            document.getElementById('reviews-modal').classList.add('active');
            document.body.style.overflow = 'hidden';
        }

        function closeReviews() {
            document.getElementById('reviews-modal').classList.remove('active');
            document.body.style.overflow = '';
            document.getElementById('review-form').reset();
        }

        async function loadReviewsFromServer(placeId) {
            const list = document.getElementById('modal-reviews-list');
            list.innerHTML = '<p style="color: var(--gray);">Загрузка отзывов...</p>';
            
            try {
                const res = await fetch(`http://localhost:3000/api/attractions/${placeId}/reviews`);
                if (!res.ok) throw new Error('Ошибка загрузки отзывов');
                
                const reviews = await res.json();
                
                const countSpan = document.getElementById('count-' + placeId);
                if (countSpan) countSpan.innerText = reviews.length;

                list.innerHTML = '';
                if (reviews.length === 0) {
                    list.innerHTML = '<p style="color: var(--gray);">Пока нет отзывов. Будьте первым!</p>';
                    return;
                }

                reviews.forEach(rev => {
                    const stars = '★'.repeat(rev.rating) + '☆'.repeat(5 - rev.rating);
                    const date = new Date(rev.created_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
                    list.innerHTML += `
                        <div class="modal-review-item">
                            <div class="m-review-header">
                                <span class="m-review-author">${rev.author_name}</span>
                                <span class="m-review-date">${date}</span>
                            </div>
                            <div class="m-review-stars">${stars}</div>
                            <p class="m-review-text">${rev.text}</p>
                        </div>
                    `;
                });

            } catch (e) {
                console.error(e);
                list.innerHTML = '<p style="color: red;">Не удалось загрузить отзывы.</p>';
            }
        }

        async function submitReview(event) {
            event.preventDefault();
            
            const token = localStorage.getItem('token');
            if (!token) {
                alert('Чтобы оставить отзыв, нужно войти в аккаунт.');
                return;
            }

            const rating = parseInt(document.getElementById('rating-input').value);
            const text = document.getElementById('text-input').value;

            try {
                const res = await fetch(`http://localhost:3000/api/attractions/${currentPlaceId}/reviews`, {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ rating, text })
                });

                if (!res.ok) {
                    const err = await res.json();
                    throw new Error(err.error || 'Ошибка отправки');
                }

                document.getElementById('review-form').reset();
                await loadReviewsFromServer(currentPlaceId);
                
            } catch (e) {
                alert(e.message);
            }
        }

        document.getElementById('reviews-modal').addEventListener('click', (e) => {
            if (e.target.id === 'reviews-modal') closeReviews();
        });

        document.addEventListener('DOMContentLoaded', async () => {
            const mainContainer = document.getElementById('places-container');
            
            try {
                const res = await fetch('http://localhost:3000/api/attractions');
                if (!res.ok) throw new Error('Ошибка загрузки');
                
                const places = await res.json();
                if (places.length === 0) {
                    mainContainer.innerHTML = '<p style="text-align:center; padding: 50px; color: var(--gray);">Пока нет добавленных мест.</p>';
                    return;
                }

                for (const place of places) {
                    const placeId = place.id;
                    const article = document.createElement('article');
                    article.className = 'place-block';
                    article.id = `place-${placeId}`;

                    const nameParts = place.name ? place.name.split(' ') : ['Место'];
                    const lastWord = nameParts.pop(); 
                    const firstPart = nameParts.join(' '); 

                    let infraList = '<li>Инфраструктура уточняется</li>';
                    if (place.infrastructure) {
                        const infraItems = place.infrastructure.split(',');
                        infraList = infraItems
                            .map(item => item.trim())
                            .filter(item => item !== "")
                            .map(item => `<li>${item}</li>`)
                            .join('');
                    }

                    article.innerHTML = `
                        <div class="place-top">
                            <div>
                                <h1>${firstPart}<br><span>${lastWord}</span></h1> 
                                <div class="top-meta">
                                    <span>${place.category || 'Природа'}</span>
                                    <span>★ ${place.rating || '5.0'}</span>
                                </div>
                                <button class="btn-reviews-inline" onclick="openReviews(${placeId}, '${place.name.replace(/'/g, "\\'")}')">
                                    Отзывы <span id="count-${placeId}">0</span> <span>→</span>
                                </button>
                            </div>
                            <img src="${place.image_url || 'https://via.placeholder.com/800x500?text=Нет+фото'}" alt="${place.name}">
                        </div>
                        
                        <div class="place-middle">
                            <div class="description">
                                <h2>О месте</h2>
                                <p>${place.description || 'Описание пока не добавлено.'}</p>
                            </div>
                            <div class="infrastructure">
                                <h4>Инфраструктура</h4>
                                <ul>
                                    ${infraList}
                                </ul>
                            </div>
                        </div>

                        <div class="facts-panel">
                            <div class="fact-card">
                                <span class="fact-label">Локация</span>
                                <div class="fact-value">${place.location || 'Не указана'}</div>
                            </div>
                            <div class="fact-card">
                                <span class="fact-label">Сезон</span>
                                <div class="fact-value">${place.season || 'Круглый год'}</div>
                            </div>
                            <div class="fact-card">
                                <span class="fact-label">Как добраться</span>
                                <div class="fact-value">${place.transport || 'Уточняется'}</div>
                            </div>
                            <div class="fact-card">
                                <span class="fact-label">Стоимость</span>
                                <div class="fact-value">${(place.price && place.price !== '0' && place.price !== 0) ? place.price : 'Бесплатно'}</div>
                            </div>
                        </div>
                    `;
                    
                    mainContainer.appendChild(article);

                    try {
                        const reviewsRes = await fetch(`http://localhost:3000/api/attractions/${placeId}/reviews`);
                        if (reviewsRes.ok) {
                            const reviews = await reviewsRes.json();
                            const countSpan = document.getElementById('count-' + placeId);
                            if (countSpan) countSpan.innerText = reviews.length;
                        }
                    } catch (e) {
                        console.error('Не удалось загрузить количество отзывов для', place.name);
                    }
                }
            } catch (err) {
                console.error('Не удалось загрузить места:', err);
                mainContainer.innerHTML = '<p style="text-align:center; padding: 50px; color: red;">Ошибка загрузки мест.</p>';
            }
        });
