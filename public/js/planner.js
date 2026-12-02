  
        let map;
        let markersLayer = []; 
        let routingControl = null; 
        let customPolylines = []; 
        
        let totalPrice = 0;
        let totalHours = 0;
        let totalDistanceKm = 0;

        const START_POINT = {
            name: 'г. Петрозаводск (Площадь Ленина)',
            lat: 61.7867,
            lng: 34.3482
        };

        let dbAttractions = [];

        document.addEventListener('DOMContentLoaded', async () => {
            const token = localStorage.getItem('token');
            if (!token) {
                alert('Для создания маршрута нужно войти в аккаунт.');
                window.location.href = 'auth.html';
                return;
            }

            map = L.map('map', { zoomControl: false }).setView([61.5, 30.6], 5);
            L.control.zoom({ position: 'bottomright' }).addTo(map);

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; OpenStreetMap',
                maxZoom: 18
            }).addTo(map);

            const houseIcon = L.divIcon({
                className: 'custom-map-marker',
                html: `<div class="meeting-marker-pulse" style="width: 40px; height: 40px; display: flex; align-items: center; justify-content: center;">
                           <svg width="36" height="36" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                               <path d="M12 3L2 12H5V21H10V14H14V21H19V12H22L12 3Z" fill="#2b4cff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>
                           </svg>
                       </div>`,
                iconSize: [40, 40],
                iconAnchor: [20, 20]
            });

            const startMarker = L.marker([START_POINT.lat, START_POINT.lng], { icon: houseIcon }).addTo(map);
            startMarker.bindPopup(`<b>${START_POINT.name}</b><br>Отсюда начинается и заканчивается маршрут.`);
            
            markersLayer.push({ 
                name: START_POINT.name, 
                lat: START_POINT.lat, 
                lng: START_POINT.lng, 
                isStart: true,
                leafletMarker: startMarker 
            });

            try {
                const res = await fetch('http://localhost:3000/api/attractions');
                if (!res.ok) throw new Error('Ошибка загрузки');
                
                dbAttractions = await res.json(); 
                const listContainer = document.getElementById('places-list');
                listContainer.innerHTML = '';

                if (dbAttractions.length === 0) {
                    listContainer.innerHTML = '<p style="text-align:center; color:var(--gray); padding: 20px;">Пока нет мест.</p>';
                    return;
                }

                dbAttractions.forEach(place => {
                    const item = document.createElement('div');
                    item.className = 'list-item';
                    
                    const lat = Number(place.latitude || (60 + Math.random() * 5));
                    const lng = Number(place.longitude || (28 + Math.random() * 10));

                    item.onclick = () => addPlaceToRoute(lat, lng, place.name);
                    
                    item.innerHTML = `
                        <img src="${place.image_url || 'https://via.placeholder.com/70'}" alt="${place.name}">
                        <div class="list-item-info">
                            <h4>${place.name}</h4>
                            <p>${place.category || 'Природа'}</p>
                        </div>
                    `;
                    listContainer.appendChild(item);
                });

            } catch (e) {
                console.error('Не удалось загрузить места:', e);
                document.getElementById('places-list').innerHTML = '<p style="text-align:center; color:red; padding: 20px;">Ошибка загрузки мест.</p>';
            }
        });

        window.addPlaceToRoute = function(lat, lng, name) {
            if (markersLayer.some(m => m.name === name)) {
                alert('Это место уже добавлено!');
                return;
            }

            const number = markersLayer.length; 
            const customIcon = L.divIcon({
                className: 'custom-map-marker',
                html: `<div style="background: #2b4cff; width: 30px; height: 30px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 15px rgba(43,76,255,0.8); display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 14px;">${number}</div>`,
                iconSize: [30, 30],
                iconAnchor: [15, 15]
            });

            const marker = L.marker([lat, lng], { icon: customIcon }).addTo(map);
            marker.bindPopup(`<b>${name}</b>`);
            
            markersLayer.push({ name, lat, lng, leafletMarker: marker });

            updateRoute();
        };

        function updateRoute() {
            if (routingControl) { map.removeControl(routingControl); routingControl = null; }
            customPolylines.forEach(line => map.removeLayer(line));
            customPolylines = [];

            if (markersLayer.length < 2) {
                resetStats();
                return;
            }

            let autoPoints = [ L.latLng(START_POINT.lat, START_POINT.lng) ];
            let planePoints = [];

            markersLayer.forEach(m => {
                if (m.isStart) return; 
                const dbPlace = dbAttractions.find(p => p.name === m.name);
                const isPlane = dbPlace && dbPlace.transport_type && dbPlace.transport_type.includes('Самолет');

                if (isPlane) {
                    planePoints.push(m); 
                } else {
                    autoPoints.push(L.latLng(m.lat, m.lng)); 
                }
            });

            if (autoPoints.length > 1) {
                autoPoints.push(L.latLng(START_POINT.lat, START_POINT.lng)); 
                
                routingControl = L.Routing.control({
                    waypoints: autoPoints,
                    routeWhileDragging: false,
                    addWaypoints: false,
                    fitSelectedRoutes: false, 
                    show: false, 
                    lineOptions: {
                        styles: [{ color: '#2b4cff', weight: 3, opacity: 0.8, className: 'custom-line' }]
                    },
                    createMarker: function() { return null; } 
                }).addTo(map);

                routingControl.on('routesfound', function(e) {
                    totalDistanceKm = e.routes[0].summary.totalDistance / 1000;
                    const driveHours = e.routes[0].summary.totalTime / 3600;
                    
                    let extraDistance = 0;
                    let extraHours = 0;

                    if (planePoints.length > 0) {
                        planePoints.forEach(p => {
                            extraDistance += L.latLng(START_POINT.lat, START_POINT.lng).distanceTo([p.lat, p.lng]) / 1000 * 2;
                            extraHours += 12; 
                        });
                    }

                    totalDistanceKm += extraDistance;
                    calculateStats(totalDistanceKm, driveHours + extraHours);
                });

                routingControl.on('routingerror', function(e) {
                    let fallbackDist = 0;
                    for (let i = 0; i < autoPoints.length - 1; i++) fallbackDist += autoPoints[i].distanceTo(autoPoints[i + 1]) / 1000;
                    totalDistanceKm = fallbackDist * 1.3;
                    
                    if (planePoints.length > 0) {
                        planePoints.forEach(p => totalDistanceKm += L.latLng(START_POINT.lat, START_POINT.lng).distanceTo([p.lat, p.lng]) / 1000 * 2);
                    }
                    calculateStats(totalDistanceKm, totalDistanceKm / 60);
                });
            } else if (planePoints.length > 0) {
                let fallbackDist = 0;
                planePoints.forEach(p => fallbackDist += L.latLng(START_POINT.lat, START_POINT.lng).distanceTo([p.lat, p.lng]) / 1000 * 2);
                totalDistanceKm = fallbackDist;
                calculateStats(totalDistanceKm, planePoints.length * 12);
            }

            planePoints.forEach(p => {
                const lineGo = L.polyline([[START_POINT.lat, START_POINT.lng], [p.lat, p.lng]], {
                    color: '#2b4cff', weight: 3, opacity: 0.8, className: 'custom-line'
                }).addTo(map);

                const lineBack = L.polyline([[p.lat, p.lng], [START_POINT.lat, START_POINT.lng]], {
                    color: '#2b4cff', weight: 3, opacity: 0.8, className: 'custom-line'
                }).addTo(map);

                customPolylines.push(lineGo, lineBack);
            });

            const allPoints = L.latLngBounds(markersLayer.map(m => [m.lat, m.lng]));
            map.fitBounds(allPoints, { padding: [50, 50] });
        }

        function calculateStats(distanceKm, driveHours) {
            const placesCount = markersLayer.length - 1; 
            const sightseeingHours = placesCount * 2; 
            totalHours = Math.round(driveHours + sightseeingHours);

            let hasPlane = false;
            let hasOtherAuto = false;
            let ticketCost = 0;

            markersLayer.filter(m => !m.isStart).forEach(m => {
                const dbPlace = dbAttractions.find(p => p.name === m.name);
                if (dbPlace) {
                    ticketCost += Number(dbPlace.ticket_price) || 0;
                    const t = dbPlace.transport_type || '';
                    if (t.includes('Самолет')) hasPlane = true;
                    else hasOtherAuto = true; 
                }
            });

            // Логика формирования строки транспорта
            let transportStr = '';
            if (hasPlane && hasOtherAuto) {
                transportStr = 'Самолет + Паром + Автомобиль';
            } else if (hasPlane) {
                transportStr = 'Самолет + Паром';
            } else {
                transportStr = 'Автомобиль';
            }

            // ЦЕНООБРАЗОВАНИЕ (Фикс 20к на Ольхон)
            if (hasPlane) {
                totalPrice = 20000; // Фиксированная цена (самолет + паром + экскурсии)
                
                // Если помимо Ольхона есть другие места на авто, добавляем бензин
                if (hasOtherAuto) {
                    const autoDistance = Math.min(distanceKm, 2000); // Ограничитель, чтобы не считать лишние километры
                    totalPrice += Math.round(autoDistance * 15);
                }
            } else {
                const fuelCost = Math.round(distanceKm * 15);
                totalPrice = fuelCost + ticketCost;
            }

            const formattedPrice = totalPrice.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

            animateValue('stat-count', placesCount);
            animateValue('stat-distance', Math.round(distanceKm) + ' км');
            animateValue('stat-transport', transportStr);
            animateValue('stat-time', totalHours + ' ч');
            animateValue('stat-price', formattedPrice + ' ₽');
        }

        function resetStats() {
            animateValue('stat-count', 0);
            animateValue('stat-distance', '0 км');
            animateValue('stat-transport', '—');
            animateValue('stat-time', '0 ч');
            animateValue('stat-price', '0 ₽');
        }

        function animateValue(id, value) {
            const el = document.getElementById(id);
            if (!el) return;
            el.classList.remove('flip-anim');
            void el.offsetWidth;
            el.innerText = value;
            el.classList.add('flip-anim');
        }

        async function saveRoute() {
            if (markersLayer.length < 2) {
                alert('Добавьте хотя бы одно место (кроме базы)!');
                return;
            }

            const routeName = prompt('Введите название маршрута:', 'Мой маршрут');
            if (!routeName || !routeName.trim()) return;

            const token = localStorage.getItem('token');
            const days = Math.max(1, Math.ceil(totalHours / 8));
            
            const placesData = markersLayer
                .filter(m => !m.isStart)
                .map(m => ({ name: m.name, price: 0, time: 2 }));

            const payload = {
                name: routeName.trim(),
                days: days,
                total_price: totalPrice,
                places: placesData
            };

            try {
                const res = await fetch('http://localhost:3000/api/routes', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify(payload)
                });

                if (!res.ok) throw new Error();

                alert(`Маршрут «${routeName}» сохранен!`);
                window.location.href = 'profile.html';

            } catch (e) {
                console.error(e);
                alert('Ошибка сохранения.');
            }
        }
  