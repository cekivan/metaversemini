// public/js/onboardingQuestHud.js — Paket C: İlk 90 Saniye Hoş Geldin Rehberi (C1) + Aktif Görev Hapı (C2)
(function () {
    'use strict';

    const QUEST_DEST = {
        okey101_play: { room: 'dostlar_kiraathanesi', label: 'Kıraathane' },
        batak_play:   { room: 'dostlar_kiraathanesi', label: 'Kıraathane' },
        tavla_play:   { room: 'dostlar_kiraathanesi', label: 'Kıraathane' },
        drink_tea:    { room: 'dostlar_kiraathanesi', label: 'Kıraathane' },
        go_fishing:   { room: 'sahilv2',              label: 'Sahil V2' }
    };

    const ONBOARDING_STEPS = [
        { key: 'greet',   icon: '👋', title: 'Selam ver veya emoji at', sub: 'Alttan yaz ya da 😊 kullan', btn: 'Yaz',    action: 'focusChat' },
        { key: 'style',   icon: '🧥', title: 'Dolabına veya Mağazaya bak', sub: 'Sağ alttaki 🧥 askıya tıkla', btn: 'Aç →',   action: 'openStyle' },
        { key: 'explore', icon: '🌍', title: 'Başka bir mekana ışınlan',  sub: 'Üst soldaki Dünya Radarı\'nı dene', btn: 'Radar →', action: 'openRadar' }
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
        dismissed: false,
        minimized: false,
        questPillHidden: false,
        questCycleIdx: 0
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
                    greet: false, style: false, explore: false,
                    dismissed: false, minimized: false, questPillHidden: false, questCycleIdx: 0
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
        if (window.playSound) {
            try { window.playSound('uiClick'); } catch (_) {}
        }
        const done = getDoneCount();
        if (done === 3) {
            localState.minimized = false;
            saveLocal();
            toast(`🎉 Hoş geldin adımları tamam! +${onboardingRewardTL} TL ödülün hazır!`);
        }
        renderAll();
    }

    function syncReopenGuideBtn() {
        const btn = document.getElementById('mmReopenGuideBtn');
        if (!btn) return;
        btn.style.display = (!onboardingClaimed && onboardingLoaded) ? 'inline-flex' : 'none';
    }

    function updateRailQuestBadge() {
        const badge = document.getElementById('mmQuestBadge');
        if (!badge) return;
        const claimable = dailyQuests.filter(q => q && q.current >= q.target && !q.claimed).length;
        if (claimable > 0) {
            badge.textContent = String(claimable);
            badge.style.display = 'flex';
        } else {
            badge.style.display = 'none';
        }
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
        if (localState.minimized) {
            card.classList.add('is-min');
            card.innerHTML = `
                <button type="button" class="mm-ob-min-pill ${done === 3 ? 'ready' : ''}" onclick="window.OnboardingHud.toggleMinimize(false)">
                    <span>🧭</span>
                    <span>${done === 3 ? ('🎁 +' + onboardingRewardTL + ' TL Hazır!') : ('Başlangıç ' + done + '/3')}</span>
                </button>
            `;
            return;
        }

        card.classList.remove('is-min');
        const pct = Math.round((done / 3) * 100);
        const rowsHtml = ONBOARDING_STEPS.map(st => {
            const ok = !!localState[st.key];
            return `
                <div class="mm-ob-row ${ok ? 'done' : ''}">
                    <span class="mm-ob-chk">${ok ? '✅' : st.icon}</span>
                    <div class="mm-ob-meta">
                        <div class="mm-ob-row-title">${st.title}</div>
                        ${ok ? '' : `<div class="mm-ob-row-sub">${st.sub}</div>`}
                    </div>
                    ${ok ? '' : `<button type="button" class="mm-ob-go" onclick="window.OnboardingHud.runAction('${st.action}')">${st.btn}</button>`}
                </div>
            `;
        }).join('');

        const footerHtml = done === 3
            ? `<button type="button" class="mm-ob-claim-btn" ${onboardingClaimPending ? 'disabled' : ''} onclick="window.OnboardingHud.claimReward()">
                    ${onboardingClaimPending ? '⏳ Gönderiliyor...' : ('🎁 Hoş Geldin Ödülünü Al (+' + onboardingRewardTL + ' TL)')}
               </button>`
            : `<div class="mm-ob-foot-note">3 adımı tamamla · <b>+${onboardingRewardTL} TL</b> kazan</div>`;

        card.innerHTML = `
            <div class="mm-ob-head">
                <div class="mm-ob-head-left">
                    <span>🧭</span>
                    <span class="mm-ob-title">Hızlı Başlangıç</span>
                    <span class="mm-ob-prog">${done}/3</span>
                </div>
                <div class="mm-ob-head-actions">
                    <button type="button" class="mm-ob-icon-btn" onclick="window.OnboardingHud.toggleMinimize(true)" title="Küçült">−</button>
                    <button type="button" class="mm-ob-icon-btn" onclick="window.OnboardingHud.dismiss()" title="Atla (Görevler içinden tekrar açılabilir)">✕</button>
                </div>
            </div>
            <div class="mm-ob-bar"><span style="width:${pct}%;"></span></div>
            <div class="mm-ob-steps">${rowsHtml}</div>
            ${footerHtml}
        `;
    }

    function renderActiveQuestPill() {
        const pill = document.getElementById('mmActiveQuestPill');
        if (!pill) return;

        const onboardingVisible = isLoggedIn() && onboardingLoaded && !onboardingClaimed && !localState.dismissed;
        if (!isLoggedIn() || onboardingVisible || !Array.isArray(dailyQuests) || dailyQuests.length === 0) {
            pill.style.display = 'none';
            return;
        }

        const claimable = dailyQuests.filter(q => q && q.current >= q.target && !q.claimed);
        const pending = dailyQuests.filter(q => q && q.current < q.target && !q.claimed);

        // Ödül hazırsa gizli olsa bile otomatik parlayarak göster!
        if (claimable.length > 0) {
            const q = claimable[0];
            pill.style.display = 'flex';
            pill.classList.add('is-ready');
            pill.innerHTML = `
                <span class="mm-qp-ic">🎉</span>
                <span class="mm-qp-text"><b>${esc(q.title)}</b> tamamlandı!</span>
                <button type="button" class="mm-qp-claim" onclick="window.OnboardingHud.claimQuest('${esc(q.id)}')">+${q.reward} TL Al!</button>
            `;
            return;
        }

        if (pending.length === 0 || localState.questPillHidden) {
            pill.style.display = 'none';
            return;
        }

        const idx = Math.abs(localState.questCycleIdx || 0) % pending.length;
        const q = pending[idx];
        const dest = QUEST_DEST[q.id];
        const cleanTitle = String(q.title || '').trim();

        pill.style.display = 'flex';
        pill.classList.remove('is-ready');
        pill.innerHTML = `
            <span class="mm-qp-ic">🎯</span>
            <span class="mm-qp-text" onclick="if(typeof openDailyQuestsModal==='function')openDailyQuestsModal();" title="${esc(q.desc || '')}">
                <b>${esc(cleanTitle)}</b>
                <span class="mm-qp-meta">(${q.current}/${q.target}) · +${q.reward} TL</span>
            </span>
            ${dest ? `<button type="button" class="mm-qp-go" onclick="window.OnboardingHud.goQuest('${dest.room}','${esc(dest.label)}')">Git →</button>` : ''}
            ${pending.length > 1 ? `<button type="button" class="mm-qp-mini" onclick="window.OnboardingHud.cycleQuest()" title="Sıradaki Görev">↻</button>` : ''}
            <button type="button" class="mm-qp-mini" onclick="window.OnboardingHud.hideQuestPill()" title="Görev Hapını Gizle">−</button>
        `;
    }

    function renderAll() {
        syncReopenGuideBtn();
        updateRailQuestBadge();
        renderOnboarding();
        renderActiveQuestPill();
    }

    function runAction(action) {
        if (action === 'focusChat') {
            const inp = document.getElementById('bottomChatInput');
            if (inp) {
                inp.focus();
                inp.placeholder = '👋 "Selam!" yazıp Enter\'a bas...';
            }
        } else if (action === 'openStyle') {
            if (typeof window.openDressingRoomModal === 'function') window.openDressingRoomModal();
            else if (typeof window.openWardrobe === 'function') window.openWardrobe();
        } else if (action === 'openRadar') {
            if (typeof window.togglePlacesMenu === 'function') window.togglePlacesMenu();
        }
    }

    function toggleMinimize(min) {
        localState.minimized = !!min;
        saveLocal();
        renderAll();
    }

    function dismiss() {
        localState.dismissed = true;
        saveLocal();
        renderAll();
    }

    function reopenGuide() {
        if (onboardingClaimed) return;
        localState.dismissed = false;
        localState.minimized = false;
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

    function claimQuest(questId) {
        if (typeof window.claimDailyQuest === 'function') {
            window.claimDailyQuest(questId);
        } else if (window.socket && window.socket.connected) {
            window.socket.emit('claimDailyQuest', questId);
        }
    }

    function goQuest(roomId, label) {
        if (!roomId) return;
        const cur = (typeof currentRoom !== 'undefined' && currentRoom) ? currentRoom : window.currentRoom;
        if (cur === roomId) {
            toast(`📍 Zaten ${label} mekanındasın — görevi hemen tamamlayabilirsin!`);
            return;
        }
        if (typeof window.changeRoom === 'function') {
            window.changeRoom(roomId);
            toast(`🎯 Görev için ${label} mekanına geçildi!`);
        }
    }

    function cycleQuest() {
        localState.questCycleIdx = (localState.questCycleIdx || 0) + 1;
        saveLocal();
        renderActiveQuestPill();
    }

    function hideQuestPill() {
        localState.questPillHidden = true;
        saveLocal();
        renderActiveQuestPill();
    }

    function showQuestPill() {
        localState.questPillHidden = false;
        saveLocal();
        renderActiveQuestPill();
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
        wrapFn('openDailyQuestsModal', () => {
            if (localState.questPillHidden) showQuestPill();
        });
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
                    toast(`🎉 "${readyQ.title}" görevi tamamlandı! Sağ üstten +${readyQ.reward} TL ödülünü al!`);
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
        toggleMinimize,
        dismiss,
        reopenGuide,
        claimReward,
        claimQuest,
        goQuest,
        cycleQuest,
        hideQuestPill,
        showQuestPill,
        renderAll
    };
})();
