// ===========================
// Web Desktop Pet - v3 with action images
// ===========================
(function() {
    if (window.location.pathname.includes('lovewall')) return;

    const PHRASES = [
        "别摸头啦，发型都乱了～","好无聊呀，陪我聊聊天嘛 💕","今天天气真好，想出去散步！",
        "你工作累不累呀？休息一下～","亲亲抱抱举高高！","不许偷懒，快继续工作！",
        "我饿啦，喂我吃点东西！","你是最棒的！加油加油！","嘿嘿，挠到痒痒肉了～",
        "今天想我了吗？","过来摸摸头呀！","我跳！我跳！我跳跳跳！",
        "最喜欢你了！","咕噜咕噜……肚子在叫","摸摸头嘛～","嗨～你好呀！",
    ];

    const IMG_DEFAULT = 'GH.png';
    const IMG_WAVE = 'GH打招呼.png';
    const IMG_SLEEP = 'GH瞌睡.png';

    let scale = 0.55, petX = window.innerWidth - 260, petY = window.innerHeight - 270;
    let dragging = false, dragOX = 0, dragOY = 0;
    let isAnimating = false, isSleeping = false, currentImg = IMG_DEFAULT;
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
    `;
    document.head.appendChild(style);

    // ===== Create root container =====
    const root = document.createElement('div');
    root.id = 'petRoot';
    root.style.cssText = `position:fixed;z-index:99997;left:${petX}px;top:${petY}px;pointer-events:none;`;

    // Click target wrapper (draggable)
    const clickTarget = document.createElement('div');
    clickTarget.id = 'petClickTarget';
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
            if (!isSleeping) return;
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
        if (isSleeping) {
            img.src = IMG_SLEEP;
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

    function actionWave() {
        // Wave: use wave image + bobbing body + simulate arm wave via quick tiny shakes
        animAction(() => {
            setSprite(IMG_WAVE, 'none', '0');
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

    function actionSleep() {
        isSleeping = !isSleeping;
        if (isSleeping) {
            img.src = IMG_SLEEP;
            img.style.animation = 'petDozing 3s ease-in-out infinite';
            img.style.filter = 'brightness(0.85)';
            clickTarget.style.transform = 'scale(0.7)';
            startZZZ();
            showBubble('呼...呼...💤');
        } else {
            stopZZZ();
            img.style.filter = '';
            clickTarget.style.transform = 'scale(1)';
            resetSprite();
            showBubble('睡醒了！精神满满！✨');
        }
    }

    // Nod-off animation (intermittent during sleep)
    function actionNod() {
        if (!isSleeping) return;
        img.style.animation = 'petNod 1.2s ease-in-out';
        setTimeout(() => { if (isSleeping) img.style.animation = 'petDozing 3s ease-in-out infinite'; }, 1200);
    }
    setInterval(() => { if (isSleeping && !isAnimating) actionNod(); }, 8000);

    // Walk
    function toggleWalk() {
        if (walkTimer) { clearInterval(walkTimer); walkTimer = null; resetSprite(); return; }
        if (isSleeping) return;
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
        if (isSleeping) return;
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
        if (isAnimating || isSleeping) return;
        const r = Math.random();
        if (r < 0.2) actionSpinJump();
        else if (r < 0.4) actionJump();
        else if (r < 0.6) actionWave();
        else if (r < 0.8) actionSquish();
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
            ['👋 打招呼', () => { actionWave(); showPhrase(); }],
            ['💤 ' + (isSleeping?'醒来':'打瞌睡'), actionSleep],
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
    setInterval(() => { if (Math.random()<0.18 && !isSleeping && !isAnimating) { actionWave(); showPhrase(); } }, 25000);

    // ===== Init =====
    resetSprite();
    updatePos();
    setTimeout(() => showBubble('嗨！我来陪你啦 💕'), 1200);
    console.log('🐱 Desktop pet v3 ready!');
})();
