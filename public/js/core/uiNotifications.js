// public/js/core/uiNotifications.js - Oyun İçi Bildirim Çubuğu, Uyarı Modalı, Jammer Sayacı ve Tur Zamanlayıcısı
// (main.js dosyasından ayrıştırılmıştır)
(function (global) {
    'use strict';

    let turnTimerInterval = null;
    let jammerTimerInterval = null;

    // --- TUR SÜRESİ GERİ SAYIM ÇUBUĞU ---
    function startTurnTimer(durationSec, leftSec = durationSec) {
        const container = document.getElementById('turnTimerContainer');
        const bar = document.getElementById('turnTimerBar');
        if (!container || !bar) return;

        container.style.display = 'block';
        bar.style.transition = 'none';
        bar.style.width = '100%';
        bar.style.backgroundColor = '#22c55e';
        bar.classList.remove('timer-urgent-pulse');

        if (turnTimerInterval) clearInterval(turnTimerInterval);

        const totalMs = (durationSec || 30) * 1000;
        const start = Date.now() - Math.max(0, totalMs - (leftSec || durationSec || 30) * 1000);
        let lastTickSec = -1;

        turnTimerInterval = setInterval(() => {
            const elapsed = Date.now() - start;
            const leftMs = Math.max(0, totalMs - elapsed);
            const leftRatio = Math.max(0, leftMs / totalMs);
            const sec = Math.ceil(leftMs / 1000);
            bar.style.width = (leftRatio * 100) + '%';

            if (sec <= 7 && sec > 0) {
                bar.style.backgroundColor = '#ef4444';
                bar.classList.add('timer-urgent-pulse');
                if (sec !== lastTickSec) {
                    lastTickSec = sec;
                    if (global.playSound) global.playSound('tick');
                }
            } else if (leftRatio > 0.5) {
                bar.style.backgroundColor = '#22c55e';
                bar.classList.remove('timer-urgent-pulse');
            } else if (leftRatio > 0.25) {
                bar.style.backgroundColor = '#f59e0b';
                bar.classList.remove('timer-urgent-pulse');
            } else {
                bar.style.backgroundColor = '#ef4444';
            }

            if (leftRatio <= 0) {
                bar.classList.remove('timer-urgent-pulse');
                clearInterval(turnTimerInterval);
                turnTimerInterval = null;
            }
        }, 100);
    }

    function stopTurnTimer() {
        if (turnTimerInterval) {
            clearInterval(turnTimerInterval);
            turnTimerInterval = null;
        }
        const container = document.getElementById('turnTimerContainer');
        if (container) container.style.display = 'none';
    }

    // --- OYUN İÇİ NON-POPUP BİLDİRİM YÖNETİCİSİ ---
    function showGameNotificationText(msg, durationMs = 5000) {
        const bar = document.getElementById('gameNotificationTextBar');
        const content = document.getElementById('gameNotificationTextContent');
        if (!bar || !content) return;
        content.innerHTML = msg;
        bar.style.display = 'block';
        bar.style.opacity = '1';
        bar.style.transform = 'translateX(-50%) translateY(0)';
        if (global._gameNotifTimeout) clearTimeout(global._gameNotifTimeout);
        global._gameNotifTimeout = setTimeout(() => {
            bar.style.opacity = '0';
            bar.style.transform = 'translateX(-50%) translateY(-10px)';
            setTimeout(() => { bar.style.display = 'none'; }, 400);
        }, durationMs);
    }

    function showGameNotification(msg) {
        const holder = document.createElement('div');
        holder.textContent = String(msg == null ? '' : msg);
        showGameNotificationText(holder.innerHTML, 3500);
    }

    // --- JAMMER ENGEL MODALI ---
    function openJammerBlockedModal(expiresAt) {
        global.myJammerExpiresAt = expiresAt;
        const modal = document.getElementById('jammerBlockedModal');
        const timerEl = document.getElementById('jammerCountdownTimer');
        if (!modal) return;
        modal.style.display = 'flex';

        if (jammerTimerInterval) clearInterval(jammerTimerInterval);

        function updateJammerTimer() {
            const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
            const min = Math.floor(remaining / 60);
            const sec = remaining % 60;
            if (timerEl) {
                timerEl.textContent = `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
            }
            if (remaining <= 0) {
                clearInterval(jammerTimerInterval);
                jammerTimerInterval = null;
                global.myJammerExpiresAt = 0;
                closeJammerBlockedModal();
                showGameNotificationText("✅ Sinyaliniz yeniden bağlandı! Konuşabilir ve mikrofon kullanabilirsiniz.");
            }
        }
        updateJammerTimer();
        jammerTimerInterval = setInterval(updateJammerTimer, 1000);

        if (typeof global.leaveTableVoiceChat === 'function') {
            global.leaveTableVoiceChat();
        }
    }

    function closeJammerBlockedModal() {
        if (jammerTimerInterval) {
            clearInterval(jammerTimerInterval);
            jammerTimerInterval = null;
        }
        const modal = document.getElementById('jammerBlockedModal');
        if (modal) modal.style.display = 'none';
    }

    // --- OYUN İÇİ UYARI / BİLGİLENDİRME POP-UP SİSTEMİ ---
    function showInGameAlert(message, title = 'Bildirim', icon = '⚠️', btnText = 'Tamam', callback = null) {
        const modal = document.getElementById('inGameAlertModal');
        if (!modal) {
            console.warn("inGameAlertModal bulunamadı:", message);
            return;
        }
        const iconEl = document.getElementById('inGameAlertIcon');
        const titleEl = document.getElementById('inGameAlertTitle');
        const msgEl = document.getElementById('inGameAlertMessage');
        const btnEl = document.getElementById('inGameAlertBtn');

        if (iconEl) iconEl.innerText = icon || '⚠️';
        if (titleEl) titleEl.innerText = title || 'Bildirim';
        if (msgEl) {
            const escFn = (typeof global.escapeHtml === 'function')
                ? global.escapeHtml
                : (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            msgEl.innerHTML = escFn(message).replace(/\n/g, '<br>');
        }
        if (btnEl) btnEl.innerText = btnText || 'Tamam';

        global._inGameAlertCallback = callback;
        modal.style.display = 'flex';
    }

    function closeInGameAlert() {
        const modal = document.getElementById('inGameAlertModal');
        if (modal) modal.style.display = 'none';
        if (typeof global._inGameAlertCallback === 'function') {
            const cb = global._inGameAlertCallback;
            global._inGameAlertCallback = null;
            try { cb(); } catch (err) { console.error(err); }
        }
        const canvas = document.getElementById('gameCanvas');
        if (canvas) canvas.focus();
        if (typeof global.focus === 'function') global.focus();
    }

    global.startTurnTimer = startTurnTimer;
    global.stopTurnTimer = stopTurnTimer;
    global.showGameNotificationText = showGameNotificationText;
    global.showGameNotification = showGameNotification;
    global.showNotification = showGameNotification;
    global.openJammerBlockedModal = openJammerBlockedModal;
    global.closeJammerBlockedModal = closeJammerBlockedModal;
    global.showInGameAlert = showInGameAlert;
    global.closeInGameAlert = closeInGameAlert;
})(typeof window !== 'undefined' ? window : globalThis);
