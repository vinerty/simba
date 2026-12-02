        document.addEventListener('mousemove', (e) => {
            const bg = document.getElementById('topo-bg');
            if (!bg) return;
            const x = (window.innerWidth - e.pageX * 2) / 100;
            const y = (window.innerHeight - e.pageY * 2) / 100;
            bg.style.transform = `translate(${x}px, ${y}px)`;
        });
