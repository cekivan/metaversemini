// public/js/core/sessionResume.js - Bağlantı koptuğunda oyuncuyu uyarır ve oturumu kaldığı yerden sürdürür.
// Sunucu kopan bağlantının oyuncu kaydını siler; yeniden bağlanınca tekrar giriş yapılmazsa oyun "açık ama ölü" kalıyordu.
// Şifre yalnız bu sekmenin belleğinde tutulur; localStorage'a, çereze ya da günlüğe yazılmaz.
(function () {
    const socket = window.socket;
    if (!socket) return;

    const RETRY_MS = 5000;        // Sunucu eski bağlantıyı düşürene kadar "oyunda aktif" der; giriş limiti 30 sn'de 8 deneme
    const GIVE_UP_MS = 120000;
    const OVERLAY_DELAY_MS = 800; // Anlık kopmalarda ve sayfa kapanırken ekran yanıp sönmesin

    let pending = null;     // Gönderilen, henüz onaylanmayan ad/şifre
    let creds = null;       // Onaylanan ad/şifre
    let resumedAt = 0;      // Oturum en son ne zaman geri açıldı
    let loggedIn = false;
    let lost = null;        // { room, x, y, giveUpAt }
    let retryTimer = null;
    let overlayTimer = null;
    let leavingPage = false;

    function remember(name, pass) { pending = { name, pass }; }

    // Misafir anahtarı: şifre değildir, 5 dakika içinde aynı sekmeden dönmeye yarar. Yalnız bu sekmede durur.
    function guestToken() {
        try { return sessionStorage.getItem('mm_guestToken') || null; } catch (_) { return null; }
    }
    function setGuestToken(token) {
        try {
            if (token) sessionStorage.setItem('mm_guestToken', token);
            else sessionStorage.removeItem('mm_guestToken');
        } catch (_) { }
    }

    function confirmPending(name) {
        if (pending) creds = { name: name || pending.name, pass: pending.pass };
        pending = null;
    }

    function showOverlay(title, text, canReload) {
        let el = document.getElementById('connectionLostOverlay');
        if (!el) {
            el = document.createElement('div');
            el.id = 'connectionLostOverlay';
            el.setAttribute('role', 'alertdialog');
            el.setAttribute('aria-live', 'assertive');
            el.style.cssText = 'position:fixed;inset:0;z-index:200000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(3,7,18,0.82);';
            el.innerHTML = `
                <div style="max-width:360px;width:100%;box-sizing:border-box;background:#0f172a;border:2px solid rgba(56,189,248,0.45);border-radius:18px;padding:22px;text-align:center;color:#f8fafc;">
                    <div data-title style="font-size:18px;font-weight:800;margin-bottom:8px;"></div>
                    <div data-text style="font-size:14px;line-height:1.5;color:#cbd5e1;white-space:pre-line;"></div>
                    <button data-reload type="button" style="margin-top:16px;min-height:44px;padding:10px 22px;border:none;border-radius:12px;background:#0284c7;color:#fff;font-weight:800;font-size:14px;cursor:pointer;">Giriş ekranına dön</button>
                </div>`;
            el.querySelector('[data-reload]').addEventListener('click', () => {
                window.isGuestSession = false; // Oturum zaten kapandı; "çıkarsan silinir" uyarısı çıkmasın
                window.location.reload();
            });
            document.body.appendChild(el);
        }
        el.querySelector('[data-title]').textContent = title;
        el.querySelector('[data-text]').textContent = text;
        el.querySelector('[data-reload]').style.display = canReload ? 'inline-block' : 'none';
        el.style.display = 'flex';
    }

    function hideOverlay() {
        clearTimeout(overlayTimer);
        const el = document.getElementById('connectionLostOverlay');
        if (el) el.style.display = 'none';
    }

    function giveUp(title, text) {
        clearTimeout(retryTimer);
        clearTimeout(overlayTimer);
        lost.failed = true;
        showOverlay(title, text, true);
    }

    function tryLogin() {
        clearTimeout(retryTimer);
        if (!lost || lost.failed || !socket.connected || !(creds || guestToken())) return;
        if (Date.now() > lost.giveUpAt) {
            giveUp('Yeniden bağlanılamadı', 'Oturumun geri açılamadı. Giriş ekranından tekrar girebilirsin.');
            return;
        }
        if (creds) socket.emit('login', { name: creds.name, pass: creds.pass });
        else socket.emit('guestResume', { token: guestToken() });
        retryTimer = setTimeout(tryLogin, RETRY_MS);
    }

    function restorePlace(place) {
        if (typeof window.resetAllTableUIs === 'function') window.resetAllTableUIs();
        // Sunucu yeni girişi Meydan'da başlatır; istemci de önce oraya, sonra kopulan mekâna geçer
        currentRoom = 'sokak';
        window.currentRoom = 'sokak';
        const pos = (Number.isFinite(place.x) && Number.isFinite(place.y)) ? { x: place.x, y: place.y } : null;
        const sameRoom = !place.room || place.room === 'sokak';
        changeRoom('sokak', sameRoom ? pos : null, true);
        if (sameRoom) return;
        changeRoom(place.room, pos);
        // Sunucu mekâna girişte oyuncuyu kapıya koyar; kaldığı noktaya geri alınır
        const asked = Date.now();
        socket.once('currentPlayers', () => {
            if (!pos || currentRoom !== place.room || Date.now() - asked > RETRY_MS || !players[myId]) return;
            players[myId].x = pos.x;
            players[myId].y = pos.y;
            socket.emit('playerMovement', { x: pos.x, y: pos.y, isMoving: false });
        });
    }

    socket.on('disconnect', (reason) => {
        if (!loggedIn || leavingPage) return;
        const me = (typeof players !== 'undefined' && players && myId) ? players[myId] : null;
        if (!lost) lost = { room: currentRoom, x: me ? me.x : NaN, y: me ? me.y : NaN };
        lost.giveUpAt = Infinity;
        window._sessionResuming = true;
        clearTimeout(retryTimer);
        clearTimeout(overlayTimer);
        if (reason === 'io server disconnect') { // Uzaklaştırma ya da bağlantı sınırı: kendiliğinden geri girilmez
            giveUp('Bağlantı kapatıldı', 'Sunucu bağlantını kapattı. Giriş ekranından tekrar girebilirsin.');
            return;
        }
        overlayTimer = setTimeout(() => showOverlay('Bağlantı koptu', 'Yeniden bağlanılıyor, lütfen bekle...', false), OVERLAY_DELAY_MS);
    });

    socket.on('connect', () => {
        if (!lost || lost.failed) return;
        lost.giveUpAt = Date.now() + GIVE_UP_MS;
        if (creds || guestToken()) {
            tryLogin();
        } else {
            giveUp('Oturum kapandı', 'Bağlantı koptuğu için oturumun sona erdi. Giriş ekranından tekrar girebilirsin.');
        }
    });

    socket.on('loginSuccess', (data) => {
        loggedIn = true;
        confirmPending(data && data.username);
        if (data && data.isGuest) creds = null;
        setGuestToken(data && data.isGuest ? data.guestToken : null);
        if (!lost) return;
        const place = lost;
        clearTimeout(retryTimer);
        socket.once('currentPlayers', () => {
            lost = null;
            resumedAt = Date.now();
            window._sessionResuming = false;
            hideOverlay();
            restorePlace(place);
        });
    });

    socket.on('loginFailed', (reason) => {
        pending = null;
        if (!lost || lost.failed) return;
        // Eski bağlantı düşene kadar ya da geçici hatada zamanlayıcı yeniden dener; ban ve yanlış şifrede durulur
        if (/oyunda aktif|Çok fazla|sunucu hatası|devam eden|Sunucu hazırlanıyor/i.test(String(reason))) return;
        if (!creds) {
            setGuestToken(null);
            giveUp('Misafir oturumu kapandı', 'Uzun süre bağlanılamadığı için misafir oturumun sona erdi. Kazandıklarını korumak için kalıcı hesap açabilirsin.');
            return;
        }
        giveUp('Yeniden giriş yapılamadı', String(reason || 'Giriş başarısız.'));
    });
    socket.on('registerFailed', () => { pending = null; });
    socket.on('guestClaimResult', (data) => { if (data && data.success) { confirmPending(data.username); setGuestToken(null); } else pending = null; });
    socket.on('passwordChangeResult', (data) => { if (data && data.success) confirmPending(creds && creds.name); else pending = null; });

    window.addEventListener('pagehide', () => { leavingPage = true; });
    window.addEventListener('pageshow', () => { leavingPage = false; });

    // Kopmadan hemen sonra mı? (Bekleyen masaya sormadan dönmek için)
    const justResumed = () => !!lost || Date.now() - resumedAt < 5000;

    window.SessionResume = { remember, guestToken, justResumed };
})();
