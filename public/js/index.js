        document.addEventListener('mousemove', (e) => {
            const bg = document.getElementById('topo-bg');
            if (!bg) return;
            const x = (window.innerWidth - e.pageX * 2) / 100;
            const y = (window.innerHeight - e.pageY * 2) / 100;
            bg.style.transform = `translate(${x}px, ${y}px)`;
        });

        document.addEventListener('DOMContentLoaded', () => {
            const container = document.getElementById('canvas-container');
            if (!container) return;

            if (typeof THREE === 'undefined') {
                console.error('Библиотека Three.js не загружена!');
                container.innerHTML = '<p style="text-align:center; color:red; padding: 20px;">Ошибка загрузки 3D-планеты.</p>';
                return;
            }

            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000);
            camera.position.z = 3;

            const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
            renderer.setSize(container.clientWidth, container.clientHeight);
            renderer.setPixelRatio(window.devicePixelRatio);
            container.appendChild(renderer.domElement);

            const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
            scene.add(ambientLight);
            
            const directionalLight = new THREE.DirectionalLight(0xffffff, 1.5);
            directionalLight.position.set(5, 3, 5);
            scene.add(directionalLight);

            const textureLoader = new THREE.TextureLoader();
            
  const earthTexture = textureLoader.load('https://raw.githubusercontent.com/vasturiano/three-globe/master/example/img/earth-blue-marble.jpg');
const cloudTexture = textureLoader.load('https://threejs.org/examples/textures/planets/earth_clouds_1024.png');
            const geometry = new THREE.SphereGeometry(1, 64, 64);
            const material = new THREE.MeshPhongMaterial({
                map: earthTexture,
                shininess: 10
            });
            const earth = new THREE.Mesh(geometry, material);
            earth.rotation.y = 2;
            scene.add(earth);

            const cloudGeometry = new THREE.SphereGeometry(1.01, 64, 64);
            const cloudMaterial = new THREE.MeshPhongMaterial({
                map: cloudTexture,
                transparent: true,
                opacity: 0.4,
                blending: THREE.AdditiveBlending,
                side: THREE.DoubleSide
            });
            const clouds = new THREE.Mesh(cloudGeometry, cloudMaterial);
            scene.add(clouds);

            let isDragging = false;
            let previousMousePosition = { x: 0, y: 0 };


            container.addEventListener('mousedown', (e) => {
                isDragging = true;
                previousMousePosition = { x: e.offsetX, y: e.offsetY };
            });

            window.addEventListener('mousemove', (e) => {
                if (isDragging) {
                    const deltaMove = {
                        x: e.offsetX - previousMousePosition.x,
                        y: e.offsetY - previousMousePosition.y
                    };

                    earth.rotation.y += deltaMove.x * 0.005;
                    earth.rotation.x += deltaMove.y * 0.005;

                    clouds.rotation.y += deltaMove.x * 0.005;
                    clouds.rotation.x += deltaMove.y * 0.005;

                    previousMousePosition = { x: e.offsetX, y: e.offsetY };
                }
            });

            window.addEventListener('mouseup', () => {
                isDragging = false;
            });

            container.addEventListener('touchstart', (e) => {
                isDragging = true;
                previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            });

            container.addEventListener('touchmove', (e) => {
                if (isDragging) {
                    const deltaMove = {
                        x: e.touches[0].clientX - previousMousePosition.x,
                        y: e.touches[0].clientY - previousMousePosition.y
                    };

                    earth.rotation.y += deltaMove.x * 0.005;
                    earth.rotation.x += deltaMove.y * 0.005;

                    clouds.rotation.y += deltaMove.x * 0.005;
                    clouds.rotation.x += deltaMove.y * 0.005;

                    previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
                }
            });

            container.addEventListener('touchend', () => {
                isDragging = false;
            });

            function animate() {
                requestAnimationFrame(animate);

                if (!isDragging) {
                    earth.rotation.y += 0.001;
                    clouds.rotation.y += 0.0015;
                }

                renderer.render(scene, camera);
            }

            animate();

            window.addEventListener('resize', () => {
                camera.aspect = container.clientWidth / container.clientHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(container.clientWidth, container.clientHeight);
            });
        });

        setTimeout(() => {
            const hash = window.location.hash;
            if (hash) {
                // Ищем элемент с нужным ID
                const targetElement = document.querySelector(hash);
                if (targetElement) {
                    // Вычисляем позицию с учетом высоты фиксированной шапки (80px)
                    const yOffset = -100; 
                    const y = targetElement.getBoundingClientRect().top + window.pageYOffset + yOffset;
                    
                    // Плавно скроллим
                    window.scrollTo({ top: y, behavior: 'smooth' });
                    
                    // Красиво подсвечиваем блок, чтобы пользователь понял, куда приехал
                    targetElement.style.transition = 'box-shadow 0.5s ease';
                    targetElement.style.boxShadow = '0 0 0 4px var(--blue)';
                    
                    // Убираем подсветку через 2 секунды
                    setTimeout(() => {
                        targetElement.style.boxShadow = 'none';
                    }, 2000);
                }
            }
        }, 600); // Задержка 0.6 сек, чтобы места успели подгрузиться из БД
