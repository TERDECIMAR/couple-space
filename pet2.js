// ===========================
// Web Desktop Pet 2 - 均乐宝
// ===========================
(function() {
    if (window.location.pathname.includes('lovewall')) return;

    const PHRASES = [
        "今天也要开心哦！✨","想你了，来看看你～","有没有好好吃饭呀？",
        "加油！你是最棒的！💪","别太累啦，休息一下～","嘿嘿，给你比个心 ❤️",
        "生日快乐！每天都快乐！🎂","哈哈哈今天心情超好！",
        "均乐宝在此，谁敢欺负你！","抱抱！充电完毕 ⚡",
    ];

    const IMG_DEFAULT = 'YZJ.png';
    const IMG_HEART = 'YZJ比心.png';
    const IMG_BDAY = 'YZJ生日.png';

    let scale = 0.55, petX = 50, petY = window.innerHeight - 270;
    let dragging = false, dragOX = 0, dragOY = 0;
    let isAnimating = false, isBday = false, currentImg = IMG_DEFAULT;
    let followMouse = false, walkTimer = null, walkDir = 1;

    // ===== CSS Animations =====
    const style = document.createElement('style');
    style.textContent = `
        @keyframes petBreathe {
            0%,100% { transform: scale(1); }
            50% { transform: scale(1.03); }
        }
        @keyframes petJump {
            0% { transform: translateY(0) scaleX(1) scaleY(1); }
            15% { transform: translateY(-15px) scaleX(0.85) scaleY(1.15); }
            35% { transform: translateY(-85px) scaleX(1) scaleY(1); }
            50% { transform: translateY(-80px) scaleX(1.05) scaleY(0.95); }
            70% { transform: translateY(-15px) scaleX(0.9) scaleY(1.1); }
            85% { transform: translateY(5px) scaleX(1.12) scaleY(0.82); }
            100% { transform: translateY(0) scaleX(1) scaleY(1); }
        }
        @keyframes petSpinJump {
            0% { transform: translateY(0) rotate(0deg) scale(1); }
            25% { transform: translateY(-30px) rotate(90deg) scale(0.85); }
            50% { transform: translateY(-80px) rotate(210deg) scale(0.9); }
            75% { transform: translateY(-30px) rotate(330deg) scale(0.95); }
            100% { transform: translateY(0) rotate(360deg) scale(1); }
        }
        @keyframes petSquish {
            0% { transform: scaleX(1) scaleY(1) translateY(0); }
            18% { transform: scaleX(0.65) scaleY(1.45) translateY(20px); }
            30% { transform: scaleX(1.35) scaleY(0.6) translateY(-12px); }
            45% { transform: scaleX(0.78) scaleY(1.25) translateY(8px); }
            60% { transform: scaleX(1.1) scaleY(0.88) translateY(-3px); }
            75% { transform: scaleX(0.95) scaleY(1.06) translateY(1px); }
            100% { transform: scaleX(1) scaleY(1) translateY(0); }
        }
        @keyframes petShake {
            0% { transform: translateX(0) rotate(0); }
            8% { transform: translateX(-16px) rotate(-6deg); }
            16% { transform: translateX(14px) rotate(5deg); }
            24% { transform: translateX(-11px) rotate(-4deg); }
            32% { transform: translateX(9px) rotate(3deg); }
            40% { transform: translateX(-6px) rotate(-2deg); }
            48% { transform: translateX(4px) rotate(1.5deg); }
            56% { transform: translateX(-3px) rotate(-0.8deg); }
            64% { transform: translateX(1.5px) rotate(0.4deg); }
            100% { transform: translateX(0) rotate(0); }
        }
        @keyframes petWaveBody {
            0%,100% { transform: translateY(0); }
            25% { transform: translateY(-10px); }
            75% { transform: translateY(-5px); }
        }
        @keyframes armWave {
            0%,100% { transform: rotate(0deg) translateX(0); }
            25% { transform: rotate(-25deg) translateX(-8px); }
            50% { transform: rotate(15deg) translateX(3px); }
            75% { transform: rotate(-30deg) translateX(-10px); }
        }
        @keyframes petDozing {
            0% { transform: translateY(0) rotate(0); }
            30% { transform: translateY(-4px) rotate(-3deg); }
            60% { transform: translateY(2px) rotate(2deg); }
            80% { transform: translateY(-3px) rotate(-1deg); }
            100% { transform: translateY(0) rotate(0); }
        }
        @keyframes petNod {
            0% { transform: translateY(0) rotate(0); }
            40% { transform: translateY(6px) rotate(5deg); }
            70% { transform: translateY(10px) rotate(8deg); }
            85% { transform: translateY(5px) rotate(3deg); }
            100% { transform: translateY(0) rotate(0); }
        }
        @keyframes zzzFloat {
            0% { opacity:0; transform: translate(0,0) scale(0.4); }
            25% { opacity:1; }
            80% { opacity:0.6; }
            100% { opacity:0; transform: translate(5px,-70px) scale(1.3); }
        }
        @keyframes heartFloat {
            0% { opacity:0; transform: translateY(0) scale(0.3); }
            30% { opacity:1; }
            100% { opacity:0; transform: translateY(-110px) translateX(-15px) scale(1); }
        }
        @keyframes heartFloatR {
            0% { opacity:0; transform: translateY(0) scale(0.3); }
            30% { opacity:1; }
            100% { opacity:0; transform: translateY(-110px) translateX(15px) scale(1); }
        }
        @keyframes walkBounce {
            0%,100% { transform: translateY(0); }
            50% { transform: translateY(-7px); }
        }
        @keyframes bdayBounce {
            0%,100% { transform: translateY(0) rotate(-3deg) scale(1.1); }
            25% { transform: translateY(-20px) rotate(0deg) scale(1.15); }
            50% { transform: translateY(-5px) rotate(3deg) scale(1.08); }
            75% { transform: translateY(-25px) rotate(-2deg) scale(1.18); }
        }
        @keyframes fireworkBurst {
            0% { opacity:1; transform: translate(0,0) scale(0.3); }
            50% { opacity:1; transform: translate(calc(var(--dx,10px)*0.5), calc(var(--dy,-40px)*0.5)) scale(1.2); }
            100% { opacity:0; transform: translate(var(--dx,30px), var(--dy,-100px)) scale(0.4); }
        }
    `;
    document.head.appendChild(style);

    // ===== Create root container =====
    const root = document.createElement('div');
    root.id = 'petRoot2';
    root.style.cssText = `position:fixed;z-index:99997;left:${petX}px;top:${petY}px;pointer-events:none;`;

    // Click target wrapper (draggable)
    const clickTarget = document.createElement('div');
    clickTarget.id = 'petClickTarget2';
    clickTarget.style.cssText = 'width:180px;height:240px;cursor:grab;pointer-events:auto;position:relative;z-index:99999;';

    // Sprite image
    const img = document.createElement('img');
    img.id = 'petImg';
    img.src = IMG_DEFAULT;
    img.style.cssText = `max-width:100%;max-height:100%;pointer-events:none;object-fit:contain;display:block;`;
    img.draggable = false;

    // ZZZ container
    const zzzC = document.createElement('div');
    zzzC.id = 'zzzC';
    zzzC.style.cssText = 'position:absolute;top:-30px;right:-40px;pointer-events:none;display:none;';

    // Heart container
    const heartC = document.createElement('div');
    heartC.id = 'heartC';
    heartC.style.cssText = 'position:absolute;top:-20px;left:50%;transform:translateX(-50%);pointer-events:none;';

    clickTarget.appendChild(img);
    clickTarget.appendChild(zzzC);
    clickTarget.appendChild(heartC);
    root.appendChild(clickTarget);
    document.body.appendChild(root);

    // ===== Bubble =====
    const bubble = document.createElement('div');
    bubble.id = 'petBubble';
    bubble.style.cssText = `
        position:fixed;z-index:100001;display:none;
        background:rgba(255,255,255,0.95);border:2px solid #ff6b9d;
        border-radius:18px;padding:10px 18px;font-size:14px;
        font-family:'Microsoft YaHei',sans-serif;font-weight:bold;
        color:#502830;max-width:240px;text-align:center;
        box-shadow:0 4px 16px rgba(0,0,0,0.15);pointer-events:auto;cursor:pointer;
    `;
    bubble.onclick = () => { bubble.style.display = 'none'; showPhrase(); };
    document.body.appendChild(bubble);

    // ===== Helpers =====
    function updatePos() { root.style.left = petX + 'px'; root.style.top = petY + 'px'; updateBubble(); }

    function updateBubble() {
        if (bubble.style.display === 'none') return;
        const r = root.getBoundingClientRect();
        bubble.style.left = (r.left + 90 - 110) + 'px';
        bubble.style.top = (r.top - 75) + 'px';
    }

    function showBubble(text) {
        updateBubble();
        bubble.innerHTML = text +
            '<div style="position:absolute;bottom:-14px;left:50%;transform:translateX(-50%);width:0;height:0;border-left:12px solid transparent;border-right:12px solid transparent;border-top:14px solid #ff6b9d;"></div>' +
            '<div style="position:absolute;bottom:-9px;left:50%;transform:translateX(-50%);width:0;height:0;border-left:10px solid transparent;border-right:10px solid transparent;border-top:12px solid #fff;"></div>';
        bubble.style.display = 'block';
        clearTimeout(bubble._t); bubble._t = setTimeout(() => bubble.style.display = 'none', 3500);
    }

    function showPhrase() { showBubble(PHRASES[Math.floor(Math.random()*PHRASES.length)]); }

    function spawnHearts(n) {
        heartC.innerHTML = '';
        for (let i = 0; i < n; i++) {
            setTimeout(() => {
                const h = document.createElement('div');
                h.textContent = ['💕','💖','💗','❤️','✨'][i%5];
                h.style.cssText = `position:absolute;font-size:${16+Math.random()*18}px;animation:${i%2?'heartFloatR':'heartFloat'} ${0.7+Math.random()*0.6}s ease-out forwards;pointer-events:none;`;
                heartC.appendChild(h); setTimeout(() => h.remove(), 1500);
            }, i * 80);
        }
    }

    let zzzInterval = null;
    function startZZZ() {
        zzzC.style.display = 'block';
        if (zzzInterval) return;
        const add = () => {
            if (!isBday) return;
            const z = document.createElement('div');
            z.textContent = 'z';
            z.style.cssText = `font-size:${12+Math.random()*12}px;color:#a0c0e8;font-weight:bold;font-family:Arial;animation:zzzFloat ${2+Math.random()*2}s ease-out forwards;text-align:right;margin-bottom:1px;pointer-events:none;`;
            zzzC.appendChild(z); setTimeout(() => z.remove(), 3500);
        };
        add();
        zzzInterval = setInterval(add, 2000);
    }
    function stopZZZ() { zzzC.style.display = 'none'; if (zzzInterval) { clearInterval(zzzInterval); zzzInterval = null; } zzzC.innerHTML = ''; }

    // ===== Set image + animation =====
    function setSprite(src, animName, duration) {
        img.src = src;
        currentImg = src;
        if (animName) {
            img.style.animation = `${animName} ${duration || '0.5s'} ease-in-out`;
        }
    }

    function resetSprite() {
        if (isBday) {
            img.src = IMG_BDAY;
            img.style.animation = 'petDozing 3s ease-in-out infinite';
        } else {
            img.src = IMG_DEFAULT;
            img.style.animation = 'petBreathe 2.5s ease-in-out infinite';
        }
        currentImg = img.src.split('/').pop();
    }

    function animAction(fn, duration) {
        if (isAnimating) return;
        isAnimating = true;
        fn();
        setTimeout(() => { isAnimating = false; resetSprite(); }, duration);
    }

    // ===== Actions =====
    function actionJump() {
        animAction(() => { setSprite(IMG_DEFAULT, 'petJump 0.75s', '0.75s'); }, 750);
    }

    function actionSpinJump() {
        animAction(() => { setSprite(IMG_DEFAULT, 'petSpinJump 1.0s', '1.0s'); }, 1000);
        setTimeout(() => spawnHearts(6), 400);
    }

    function actionSquish() {
        animAction(() => { setSprite(IMG_DEFAULT, 'petSquish 0.85s', '0.85s'); }, 850);
        setTimeout(() => spawnHearts(4), 300);
    }

    function actionShake() {
        animAction(() => { setSprite(IMG_DEFAULT, 'petShake 0.7s', '0.7s'); }, 700);
    }

    function actionHeart() {
        // Wave: use wave image + bobbing body + simulate arm wave via quick tiny shakes
        animAction(() => {
            setSprite(IMG_HEART, 'none', '0');
            img.style.animation = 'petWaveBody 0.4s ease-in-out';
            // Add arm wave effect by toggling a subtle rotation
            let count = 0, max = 6;
            const waveInterval = setInterval(() => {
                if (count >= max || !isAnimating) { clearInterval(waveInterval); return; }
                img.style.transform = `rotate(${count%2===0?-15:10}deg) scaleX(${count%2===0?1:0.95})`;
                count++;
            }, 200);
            // Cleanup after animation
            setTimeout(() => { clearInterval(waveInterval); img.style.transform = ''; }, max * 200 + 50);
        }, 1600);
    }

    function actionBday() {
        isBday = !isBday;
        if (isBday) {
            img.src = IMG_BDAY;
            img.style.animation = 'bdayBounce 0.6s ease-in-out infinite';
            img.style.filter = '';
            clickTarget.style.transform = 'scale(1.1)';
            stopZZZ();
            spawnFireworks();
            playBirthdayVideo();
            showBubble('生日快乐！🎂🎉🎊');
        } else {
            img.style.filter = '';
            clickTarget.style.transform = 'scale(1)';
            resetSprite();
            closeVideo();
            showBubble('每一天都要快乐哦 ❤️');
        }
    }

    function playBirthdayVideo() {
        // Remove existing video overlay if any
        const existing = document.getElementById('bdayVideoOverlay');
        if (existing) existing.remove();

        const overlay = document.createElement('div');
        overlay.id = 'bdayVideoOverlay';
        overlay.style.cssText = `
            position:fixed; top:50%; left:50%; transform:translate(-50%,-50%);
            z-index:200000; background:rgba(0,0,0,0.9); border-radius:20px;
            padding:10px; box-shadow:0 0 60px rgba(255,107,157,0.5);
            border:3px solid #ff6b9d;
        `;

        const closeBtn = document.createElement('div');
        closeBtn.textContent = '✕';
        closeBtn.style.cssText = `
            position:absolute; top:-15px; right:-15px; width:36px; height:36px;
            background:#ff6b9d; color:#fff; border-radius:50%; display:flex;
            align-items:center; justify-content:center; cursor:pointer;
            font-size:18px; font-weight:bold; z-index:1;
        `;
        closeBtn.onclick = () => { overlay.remove(); };

        const video = document.createElement('video');
        video.src = 'birthday.mp4';
        video.controls = true;
        video.autoplay = true;
        video.muted = false;
        video.style.cssText = 'max-width:80vw; max-height:70vh; border-radius:12px; display:block;';
        video.onerror = () => { overlay.remove(); };

        overlay.appendChild(closeBtn);
        overlay.appendChild(video);
        document.body.appendChild(overlay);
    }

    function closeVideo() {
        const overlay = document.getElementById('bdayVideoOverlay');
        if (overlay) overlay.remove();
    }

    function spawnFireworks() {
        if (!isBday) return;
        const container = document.getElementById('heartC2');
        if (!container) return;
        const emojis = ['🎆','🎇','✨','🎉','🎊','🎂','🧨','💥','🌟','🎀'];
        for (let i = 0; i < 12; i++) {
            setTimeout(() => {
                if (!isBday) return;
                const fw = document.createElement('div');
                fw.textContent = emojis[i % emojis.length];
                fw.style.cssText = `
                    position:absolute; font-size:${18+Math.random()*24}px;
                    animation: fireworkBurst ${0.6+Math.random()*0.8}s ease-out forwards;
                    left:${Math.random()*120-60}px; top:${Math.random()*40-80}px;
                    pointer-events:none;
                `;
                container.appendChild(fw);
                setTimeout(() => fw.remove(), 1500);
            }, i * 80);
        }
        if (isBday) setTimeout(() => spawnFireworks(), 2000);
    }

    // Remove old nod interval - no longer needed

    // Walk
    function toggleWalk() {
        if (walkTimer) { clearInterval(walkTimer); walkTimer = null; resetSprite(); return; }
        if (isBday) return;
        img.style.animation = 'walkBounce 0.35s ease-in-out infinite';
        walkTimer = setInterval(() => {
            petX += walkDir * 2;
            if (petX <= 5 || petX + 180 > window.innerWidth) walkDir *= -1;
            clickTarget.style.transform = `scaleX(${walkDir})`;
            updatePos();
        }, 16);
    }

    // Follow
    let followRAF = null;
    function toggleFollow() {
        followMouse = !followMouse;
        if (!followMouse) { if (followRAF) cancelAnimationFrame(followRAF); resetSprite(); return; }
        if (isBday) return;
        img.style.animation = 'walkBounce 0.35s ease-in-out infinite';
        const loop = () => {
            if (!followMouse) return;
            const mx = window.mouseX || petX, my = window.mouseY || petY;
            const tx = mx - 90, ty = my - 70;
            petX += (tx - petX) * 0.06;
            petY += (ty - petY) * 0.06;
            if (Math.abs(tx - petX) > 3) clickTarget.style.transform = `scaleX(${tx>petX?1:-1})`;
            updatePos();
            followRAF = requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
    }

    function changeSize(d) {
        scale = Math.max(0.2, Math.min(2.0, scale + d));
        clickTarget.style.width = (180 * scale) + 'px';
        clickTarget.style.height = (240 * scale) + 'px';
    }

    function hidePet() {
        root.style.display = 'none'; bubble.style.display = 'none';
        setTimeout(() => { root.style.display = 'block'; showBubble('我回来啦！💕'); }, 25000);
    }

    // ===== Events =====
    clickTarget.addEventListener('mousedown', function(e) {
        if (e.button !== 0) return;
        dragging = true; dragOX = e.clientX - petX; dragOY = e.clientY - petY;
        clickTarget.style.cursor = 'grabbing'; e.preventDefault();
    });

    document.addEventListener('mousemove', function(e) {
        window.mouseX = e.clientX; window.mouseY = e.clientY;
        if (!dragging) return;
        petX = e.clientX - dragOX; petY = e.clientY - dragOY; updatePos();
    });

    document.addEventListener('mouseup', function() {
        if (!dragging) return;
        dragging = false; clickTarget.style.cursor = 'grab';
    });

    clickTarget.addEventListener('click', function(e) {
        if (isAnimating || isBday) return;
        const r = Math.random();
        if (r < 0.3) actionHeart();
        else if (r < 0.5) actionJump();
        else if (r < 0.7) actionSpinJump();
        else if (r < 0.9) actionSquish();
        else actionShake();
        showPhrase();
    });

    clickTarget.addEventListener('wheel', function(e) {
        e.preventDefault(); changeSize(e.deltaY < 0 ? 0.07 : -0.07);
    });

    clickTarget.addEventListener('contextmenu', function(e) {
        e.preventDefault();
        const menu = document.createElement('div');
        menu.style.cssText = `
            position:fixed;z-index:100002;left:${e.clientX}px;top:${e.clientY}px;
            background:rgba(255,255,255,0.97);border:2px solid #ff6b9d;
            border-radius:14px;padding:6px 0;min-width:165px;
            box-shadow:0 8px 30px rgba(0,0,0,0.25);
            font-family:'Microsoft YaHei',sans-serif;
        `;
        const items = [
            ['❤️ 比心', () => { actionHeart(); showBubble('爱你哟 ❤️'); }],
            ['🎂 ' + (isBday?'收起来':'生日快乐'), actionBday],
            ['🔍 大一些', ()=>changeSize(0.1)],
            ['🔎 小一些', ()=>changeSize(-0.1)],
            ['🙈 躲一会儿', hidePet],
        ];
        items.forEach(([l,fn]) => {
            const d = document.createElement('div');
            d.textContent = l;
            d.style.cssText = 'padding:8px 24px;cursor:pointer;font-size:13px;border-radius:8px;margin:0 4px;color:#1a1a1a;';
            d.onmouseenter = ()=>d.style.background='rgba(255,107,157,0.15)';
            d.onmouseleave = ()=>d.style.background='transparent';
            d.onclick = ()=>{fn();menu.remove();};
            menu.appendChild(d);
        });
        document.body.appendChild(menu);
        setTimeout(()=>document.addEventListener('click',function h(){if(menu.parentNode)menu.remove();document.removeEventListener('click',h);},{once:true}),10);
    });

    // ===== Periodic =====
    setInterval(() => { if (Math.random()<0.18 && !isBday && !isAnimating) { actionWave(); showPhrase(); } }, 25000);

    // ===== Init =====
    resetSprite();
    updatePos();
    setTimeout(() => showBubble('均乐宝来啦！❤️'), 1200);
    console.log('🐱 Pet2 均乐宝 ready!');
})();
