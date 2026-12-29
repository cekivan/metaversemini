// public/js/onboardingQuestHud.js — Yalnız yeni oyuncuya görünen 3 adımlık başlangıç kartı
(function () {
    'use strict';

    const ONBOARDING_STEPS = [
        { key: 'greet',   title: 'Birine selam ver',        btn: 'Yaz',   action: 'focusChat' },
        { key: 'style',   title: 'Dolabına göz at',         btn: 'Aç',    action: 'openStyle' },
        { key: 'explore', title: 'Haritadan bir yere git',  btn: 'Harita', action: 'openRadar' }
    ];

    let currentUserKey = '';
    let initialRoomOnLogin = null;
    let onboardingClaimed = true; // Sunucu yanıtı gelene kadar flaş yapmasın
    let onboardingLoaded = false;
    let onboardingRewardTL = 250;
    let onboardingClaimPending = false;
    let localState = {
        greet: false,
        style: false,
        explore: false,
        dismissed: false
    };
    let dailyQuests = [];
    const wrappedFns = new Set();

    function esc(s) {
        if (typeof window.escapeHtml === 'function') return window.escapeHtml(s);
        return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    function storageKey() {
        return 'mm_paketc_v1_' + (currentUserKey || 'default');
    }

    function loadLocal() {
        try {
            const raw = localStorage.getItem(storageKey());
            if (raw) {
                const parsed = JSON.parse(raw);
                localState = Object.assign({
                    greet: false, style: false, explore: false, dismissed: false
                }, parsed);
            }
        } catch (_) {}
    }

    function saveLocal() {
        try { localStorage.setItem(storageKey(), JSON.stringify(localState)); } catch (_) {}
    }

    function toast(msg) {
        if (typeof window.showFloatingToast === 'function') {
            window.showFloatingToast(msg);
            return;
        }
        const t = document.getElementById('reactionToast');
        if (t) {
            t.textContent = msg;
            t.style.display = 'block';
            setTimeout(() => { t.style.display = 'none'; }, 2600);
        }
    }

    function isLoggedIn() {
        const loginEl = document.getElementById('loginScreen');
        return !loginEl || loginEl.style.display === 'none';
    }

    // Adımların doğrusu sunucudadır; ödül de oradaki kayda göre verilir
    function syncSteps(steps) {
        if (!steps) return;
        ['greet', 'style', 'explore'].forEach(k => { localState[k] = !!steps[k]; });
        saveLocal();
    }

    function getDoneCount() {
        return (localState.greet ? 1 : 0) + (localState.style ? 1 : 0) + (localState.explore ? 1 : 0);
    }

    function completeStep(stepKey) {
        if (!onboardingLoaded || onboardingClaimed || !isLoggedIn()) return;
        if (localState[stepKey]) return;
        localState[stepKey] = true;
        saveLocal();
        if (stepKey === 'style' && window.socket && window.socket.connected) {
            window.socket.emit('onboardingStyleOpened'); // diğer iki adımı sunucu kendisi görür
        }
        if (stepKey === 'greet') {
            const inp = document.getElementById('bottomChatInput');
            if (inp && inp.placeholder === 'Selam yaz') {
                const chBtn = document.getElementById('bottomChannelToggleBtn');
                inp.placeholder = (chBtn && chBtn.classList.contains('is-all')) ? 'Herkese yaz' : 'Odaya yaz';
            }
        }
        if (window.playSound) {
            try { window.playSound('uiClick'); } catch (_) {}
        }
        const done = getDoneCount();
        if (done === 3) {
            toast(`🎉 Hoş geldin adımları tamam! +${onboardingRewardTL} TL ödülün hazır!`);
        }
        renderAll();
    }

    function syncReopenGuideBtn() {
        const btn = document.getElementById('mmReopenGuideBtn');
        if (!btn) return;
        btn.style.display = (!onboardingClaimed && onboardingLoaded) ? 'inline-flex' : 'none';
    }

    function renderOnboarding() {
        const card = document.getElementById('mmOnboardingCard');
        if (!card) return;

        const showCard = isLoggedIn() && onboardingLoaded && !onboardingClaimed && !localState.dismissed;
        if (!showCard) {
            card.style.display = 'none';
            return;
        }
        card.style.display = 'flex';

        const done = getDoneCount();
        const step = ONBOARDING_STEPS.find((st) => !localState[st.key]);
        card.innerHTML = step
            ? `<span><small>Başlangıç ${done + 1}/3 · +${onboardingRewardTL} TL</small><b>${step.title}</b></span>
               <button type="button" class="pri" onclick="window.OnboardingHud.runAction('${step.action}')">${step.btn}</button>
               <button type="button" class="x" onclick="window.OnboardingHud.dismiss()" aria-label="Rehberi kapat" title="Kapat (Görevler içinden yeniden açılır)">✕</button>`
            : `<span><small>Başlangıç tamam</small><b>+${onboardingRewardTL} TL seni bekliyor</b></span>
               <button type="button" class="pri" ${onboardingClaimPending ? 'disabled' : ''} onclick="window.OnboardingHud.claimReward()">Ödülü al</button>`;
        if (window.BazaarHud) window.BazaarHud.fitGoal();
    }

    function renderAll() {
        syncReopenGuideBtn();
        renderOnboarding();
    }

    function runAction(action) {
        if (action === 'focusChat') {
            const inp = document.getElementById('bottomChatInput');
            if (inp) {
                inp.focus();
                inp.placeholder = 'Selam yaz';
            }
        } else if (action === 'openStyle') {
            if (typeof window.openDressingRoomModal === 'function') window.openDressingRoomModal();
            else if (typeof window.openWardrobe === 'function') window.openWardrobe();
        } else if (action === 'openRadar') {
            if (typeof window.togglePlacesMenu === 'function') window.togglePlacesMenu();
        }
    }

    function dismiss() {
        localState.dismissed = true;
        saveLocal();
        renderAll();
    }

    function reopenGuide() {
        if (onboardingClaimed) return;
        localState.dismissed = false;
        saveLocal();
        if (typeof window.closeDailyQuestsModal === 'function') window.closeDailyQuestsModal();
        renderAll();
    }

    function claimReward() {
        if (onboardingClaimPending || onboardingClaimed) return;
        if (!window.socket || !window.socket.connected) return;
        onboardingClaimPending = true;
        renderOnboarding();
        window.socket.emit('claimOnboardingReward');
    }

    function installHooks() {
        // 1) Adım 1 (Selam/Emoji) & Adım 2 (Dolap/Mağaza) & Adım 3 (Mekan Değişimi) otomatik algılama
        const wrapFn = (name, onAfter) => {
            if (wrappedFns.has(name)) return;
            const orig = window[name];
            if (typeof orig !== 'function') return;
            wrappedFns.add(name);
            window[name] = function (...args) {
                const res = orig.apply(this, args);
                try { onAfter(args); } catch (_) {}
                return res;
            };
        };

        wrapFn('sendQuickEmoji', () => completeStep('greet'));
        wrapFn('openDressingRoomModal', () => completeStep('style'));
        wrapFn('openWardrobe', () => completeStep('style'));
        wrapFn('changeRoom', (args) => {
            const target = args && args[0];
            if (target && initialRoomOnLogin && target !== initialRoomOnLogin) {
                completeStep('explore');
            }
        });
    }

    function onLoginReady(username, startRoom) {
        currentUserKey = String(username || '').toLowerCase().trim() || 'player';
        initialRoomOnLogin = startRoom || (typeof currentRoom !== 'undefined' ? currentRoom : 'sokak') || 'sokak';
        loadLocal();
        installHooks();
        if (window.socket && window.socket.connected) {
            window.socket.emit('getOnboardingStatus');
            setTimeout(() => {
                if (window.socket && window.socket.connected) window.socket.emit('getDailyQuests');
            }, 900);
        }
    }

    function bindSocket() {
        if (!window.socket) return;

        window.socket.on('loginSuccess', (data) => {
            const uname = (data && (data.username || data.name)) || (typeof myUsername !== 'undefined' ? myUsername : '') || 'player';
            const room = (data && data.room) || 'sokak';
            setTimeout(() => onLoginReady(uname, room), 400);
        });

        window.socket.on('chatUpdate', (data) => {
            const selfId = (typeof myId !== 'undefined' ? myId : window.myId);
            if (data && selfId && data.id === selfId) {
                completeStep('greet');
            }
        });

        window.socket.on('currentPlayers', () => {
            const cur = (typeof currentRoom !== 'undefined' && currentRoom) ? currentRoom : window.currentRoom;
            if (cur && initialRoomOnLogin && cur !== initialRoomOnLogin) {
                completeStep('explore');
            }
        });

        window.socket.on('onboardingStatusData', (data) => {
            onboardingLoaded = true;
            onboardingClaimed = !!(data && data.claimed);
            if (data) syncSteps(data.steps);
            if (data && data.reward) onboardingRewardTL = Number(data.reward) || 250;
            renderAll();
        });

        // Misafir hesabını yeni kalıcı nick'e taşıyınca Hoş Geldin / Görev yerel anahtarını da aktar
        window.socket.on('guestClaimResult', (res) => {
            if (res && res.success && res.username) {
                const oldKey = storageKey();
                currentUserKey = String(res.username).toLowerCase().trim();
                saveLocal();
                try { if (oldKey !== storageKey()) localStorage.removeItem(oldKey); } catch (_) {}
                renderAll();
            }
        });

        window.socket.on('onboardingRewardResult', (res) => {
            onboardingClaimPending = false;
            if (res && res.success) {
                onboardingClaimed = true;
                if (window.playSound) {
                    try { window.playSound('cash'); } catch (_) {}
                }
                toast(res.msg || `🎉 +${onboardingRewardTL} TL hesabına eklendi!`);
            } else if (res && res.alreadyClaimed) {
                onboardingClaimed = true;
            } else if (res && res.msg) {
                syncSteps(res.steps);
                toast(res.msg);
            }
            renderAll();
        });

        window.socket.on('dailyQuestsData', (quests) => {
            if (!Array.isArray(quests)) return;
            const prevClaimable = dailyQuests.filter(q => q && q.current >= q.target && !q.claimed).length;
            dailyQuests = quests;
            const nextClaimable = dailyQuests.filter(q => q && q.current >= q.target && !q.claimed).length;
            if (nextClaimable > prevClaimable && isLoggedIn()) {
                const readyQ = dailyQuests.find(q => q && q.current >= q.target && !q.claimed);
                if (readyQ) {
                    toast(`🎉 "${readyQ.title}" görevi tamamlandı! Görevler'den +${readyQ.reward} TL ödülünü al!`);
                    if (window.playSound) { try { window.playSound('cash'); } catch (_) {} }
                }
            }
            renderAll();
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => { installHooks(); bindSocket(); });
    } else {
        installHooks();
        bindSocket();
    }

    window.OnboardingHud = {
        runAction,
        dismiss,
        reopenGuide,
        claimReward,
        renderAll
    };
})();
