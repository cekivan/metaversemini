// public/js/gameCountdowns.js - Ekrandaki geri sayımlar:
//  - CountdownBanner: üstte ortada "… 30 sn" şeridi (kopan rakibi bekleme, sahne arası)
//  - turnClock: iki kişilik oyunlarda hamle süresi (süreyi sunucu tutar, burada yalnız gösterilir)
(function () {
    const socket = window.socket;

    // --- 1. ÜST ŞERİT ---
    const banners = new Map(); // id -> { el, timer }

    function getStack() {
        let stack = document.getElementById('countdownBannerStack');
        if (!stack) {
            stack = document.createElement('div');
            stack.id = 'countdownBannerStack';
            stack.style.cssText = 'position:fixed;top:calc(10px + env(safe-area-inset-top, 0px));left:50%;transform:translateX(-50%);z-index:99990;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;width:max-content;max-width:calc(100vw - 24px);';
            document.body.appendChild(stack);
        }
        return stack;
    }

    function hideBanner(id) {
        const b = banners.get(id);
        if (!b) return;
        clearInterval(b.timer);
        b.el.remove();
        banners.delete(id);
    }

    // text(saniye) her saniye yeniden yazılır; oyuncu adı içerebildiği için yalnız düz metin basılır
    function showBanner(id, ms, text) {
        hideBanner(id);
        if (!(ms > 0)) return;
        const endsAt = Date.now() + ms;
        const el = document.createElement('div');
        el.dataset.banner = id;
        el.setAttribute('role', 'status');
        el.style.cssText = 'background:#0f172a;border:2px solid #f59e0b;border-radius:14px;padding:10px 18px;color:#f8fafc;font-weight:800;font-size:14px;line-height:1.35;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,0.45);';
        const paint = () => {
            const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
            el.textContent = text(left);
            if (left <= 0) hideBanner(id);
        };
        banners.set(id, { el, timer: setInterval(paint, 250) });
        getStack().appendChild(el);
        paint();
    }

    window.CountdownBanner = { show: showBanner, hide: hideBanner };
    if (!socket) return;

    // --- 2. BAĞLANTISI KOPAN RAKİBİ BEKLEME ---
    socket.on('duelHold', (data) => {
        if (!data) return;
        showBanner('duelHold', data.waitMs, (sec) => `📡 ${data.name} bağlantısı koptu, bekleniyor: ${sec} sn`);
    });
    ['duelHoldEnd', 'opponentLeft', 'tableLeft'].forEach(ev => socket.on(ev, () => hideBanner('duelHold')));

    // --- 3. HAMLE SÜRESİ ---
    // Tavla ve bilardo ortak oyun penceresindeki çubuğu kullanır; XOX ve Amiral Battı kendi penceresinde satır açar
    const OWN_WINDOW = { xox: 'xoxModalBody', amiral: 'amiralModalBody' };
    let rowTimer = null;

    function clearRow() {
        clearInterval(rowTimer);
        rowTimer = null;
        document.querySelectorAll('.turn-clock-row').forEach(el => { el.style.visibility = 'hidden'; });
    }

    function hideBar() {
        if (typeof window.stopTurnTimer === 'function') window.stopTurnTimer();
    }

    function showRow(bodyId, data) {
        const body = document.getElementById(bodyId);
        if (!body) return;
        let row = body.querySelector('.turn-clock-row');
        if (!row) {
            row = document.createElement('div');
            row.className = 'turn-clock-row';
            row.style.cssText = 'height:20px;margin:0 0 8px;text-align:center;font-size:13px;font-weight:800;color:#e2e8f0;';
            body.prepend(row);
        }
        clearInterval(rowTimer);
        const endsAt = Date.now() + data.leftMs;
        const mine = data.playerId === socket.id;
        const label = !data.playerId ? 'Gemilerini yerleştir' : (mine ? 'Sıra sende' : 'Rakip düşünüyor');
        let lastTick = -1;
        const paint = () => {
            const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
            const urgent = left <= 7;
            row.style.visibility = 'visible';
            row.style.color = urgent ? '#fca5a5' : '#e2e8f0';
            row.textContent = `⏱️ ${label}: ${left} sn`;
            if (urgent && mine && left > 0 && left !== lastTick) {
                lastTick = left;
                if (window.playSound) window.playSound('tick');
            }
            if (left <= 0) { clearInterval(rowTimer); rowTimer = null; }
        };
        rowTimer = setInterval(paint, 250);
        paint();
    }

    socket.on('turnClock', (data) => {
        if (!data || typeof data.tableId !== 'string') return;
        const own = Object.keys(OWN_WINDOW).find(k => data.tableId.startsWith(k));
        if (!(data.totalMs > 0)) {
            if (own) clearRow(); else hideBar();
        } else if (own) {
            showRow(OWN_WINDOW[own], data);
        } else if (typeof window.startTurnTimer === 'function') {
            window.startTurnTimer(data.totalMs / 1000, data.leftMs / 1000);
        }
    });
    socket.on('tableLeft', clearRow);
})();
