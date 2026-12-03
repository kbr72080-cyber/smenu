/* Aesthetic mouse trail */
(function () {
    const TRAIL_COUNT = 14;
    const dots = [];
    let mouseX = -100, mouseY = -100;
    let lastMove = 0;

    for (let i = 0; i < TRAIL_COUNT; i++) {
        const d = document.createElement('div');
        d.className = 'mouse-trail-dot';
        d.style.cssText = `
            position: fixed;
            width: ${10 - i * 0.45}px;
            height: ${10 - i * 0.45}px;
            border-radius: 50%;
            pointer-events: none;
            z-index: 99999;
            background: radial-gradient(circle, rgba(167,139,250,${0.9 - i * 0.05}) 0%, rgba(124,58,237,${0.5 - i * 0.03}) 60%, transparent 100%);
            box-shadow: 0 0 ${8 + i}px rgba(124,58,237,${0.45 - i * 0.02});
            transform: translate(-50%, -50%);
            left: -100px;
            top: -100px;
            transition: opacity 0.15s;
        `;
        document.body.appendChild(d);
        dots.push({ el: d, x: -100, y: -100 });
    }

    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        lastMove = Date.now();
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
        mouseX = -100;
        mouseY = -100;
    });

    function animate() {
        let x = mouseX, y = mouseY;
        const idle = Date.now() - lastMove > 80;

        dots.forEach((dot, i) => {
            const lag = 0.28 - i * 0.012;
            dot.x += (x - dot.x) * Math.max(lag, 0.08);
            dot.y += (y - dot.y) * Math.max(lag, 0.08);
            dot.el.style.left = dot.x + 'px';
            dot.el.style.top = dot.y + 'px';
            dot.el.style.opacity = idle && i > 3 ? Math.max(0, 0.4 - (Date.now() - lastMove) / 600) : 1;
            x = dot.x;
            y = dot.y;
        });

        requestAnimationFrame(animate);
    }
    animate();
})();
