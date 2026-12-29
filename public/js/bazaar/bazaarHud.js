// public/js/bazaar/bazaarHud.js — Çarşı arayüzü: para yazıları, menü düğmeleri ve açık pencerelerin takibi
(function () {
    'use strict';

    const $ = (id) => document.getElementById(id);
    const call = (name) => () => { if (typeof window[name] === 'function') window[name](); };

    // Menüdeki her düğmenin açtığı pencere. Aynı anda biri açık durur; aynı düğmeye yeniden basınca kapanır.
    const WINDOWS = {
        map: { id: 'placesDropdownMenu', close: call('togglePlacesMenu') },
        task: { id: 'dailyQuestsModal', close: call('closeDailyQuestsModal') },
        look: { id: 'dressingRoomModal', close: call('closeDressingRoomModal') },
        bag: { id: 'itemInventoryModal', close: call('closeItemInventoryModal') },
        move: { id: 'emoteDropdownMenu', close: call('toggleEmoteMenu') },
        market: { id: 'wardrobeModal', close: call('closeWardrobe') },
        gear: { id: 'settingsModal', close: call('closeSettingsModal') }
    };

    const winEls = {};
    const dockBtns = {};
    let goalEl = null;
    let chatEl = null;

    const isOpen = (key) => {
        const el = winEls[key] || (winEls[key] = $(WINDOWS[key].id));
        return !!el && el.style.display !== 'none' && el.style.display !== '';
    };

    function closeOthers(keep) {
        Object.keys(WINDOWS).forEach((k) => { if (k !== keep && isOpen(k)) WINDOWS[k].close(); });
        const prof = $('playerInteractionModal');
        if (prof && prof.style.display === 'flex' && typeof window.closePlayerInteractionModal === 'function') window.closePlayerInteractionModal();
    }

    function bindDock() {
        const dock = $('bzDock');
        if (!dock) return;
        Object.keys(WINDOWS).forEach((k) => {
            dockBtns[k] = dock.querySelector(`[data-panel="${k}"]`);
        });
        dock.addEventListener('click', (e) => {
            const btn = e.target.closest('button[data-panel]');
            if (!btn) return;
            const key = btn.dataset.panel;
            const wasOpen = isOpen(key);
            closeOthers(key);
            if (wasOpen) {
                WINDOWS[key].close();
                e.stopPropagation();
                e.preventDefault();
            }
        }, true);
    }

    function syncDock() {
        for (const k in WINDOWS) {
            const btn = dockBtns[k];
            if (btn) btn.setAttribute('aria-expanded', String(isOpen(k)));
        }
        document.body.classList.toggle('bz-ring-on', isOpen('move'));
        const goal = goalEl || (goalEl = $('mmOnboardingCard'));
        document.body.classList.toggle('bz-goal-on', !!goal && goal.style.display !== 'none');
        const chat = chatEl || (chatEl = $('sideChatContainer'));
        document.body.classList.toggle('bz-chat-on', !!chat && chat.style.display === 'flex' && chat.classList.contains('bz-docked'));
    }

    function watchWindows() {
        const obs = new MutationObserver(syncDock);
        Object.values(WINDOWS).map((w) => w.id).concat('mmOnboardingCard', 'sideChatContainer').forEach((id) => {
            const el = $(id);
            if (el) obs.observe(el, { attributes: true, attributeFilter: ['style', 'class'] });
        });
        syncDock();
    }

    // --- Para ve elmas: dar ekranda kısa yazılır (12,8 Mn / 100 B) ---
    function short(n) {
        if (n >= 1e6) return (Math.floor(n / 1e4) / 100).toLocaleString('tr-TR') + ' Mn';
        if (n >= 1e5) return Math.floor(n / 1e3) + ' B';
        return n.toLocaleString('tr-TR');
    }
    function readNumber(id) {
        const el = $(id);
        const n = parseInt(String(el ? el.textContent : '0').replace(/[^\d-]/g, ''), 10);
        return isNaN(n) ? 0 : n;
    }
    function syncDeskTopWidth() {
        if (!document.body.classList.contains('bz-desk')) return;
        const shell = $('mmGameShell'), top = $('bzTop');
        if (shell && top && top.offsetWidth > 0) {
            shell.style.setProperty('--df-top-w', top.offsetWidth + 'px');
        }
    }
    function syncMoney() {
        const mode = document.body.classList.contains('bz-tall') ? 'tall' : (document.body.classList.contains('bz-side') ? 'side' : 'desk');
        const money = readNumber('userMoneyDisplay'), gems = readNumber('myDiamonds');
        const full = money.toLocaleString('tr-TR') + ' TL';
        const m = $('bzMoney'), g = $('bzGem');
        if (m) m.textContent = (mode === 'tall' || (mode === 'side' && money >= 1e5)) ? short(money) : full;
        if (g) g.textContent = short(gems);
        const mc = $('moneyBadgeContainer'), gc = $('diamondBadgeContainer');
        if (mc) mc.title = 'TL Bakiyen: ' + full;
        if (gc) gc.title = 'Elmas Bakiyen: ' + gems.toLocaleString('tr-TR');
        if (mode === 'desk') requestAnimationFrame(syncDeskTopWidth);
    }
    function watchMoney() {
        const obs = new MutationObserver(syncMoney);
        ['userMoneyDisplay', 'myDiamonds'].forEach((id) => {
            const el = $(id);
            if (el) obs.observe(el, { childList: true, characterData: true, subtree: true });
        });
        window.addEventListener('bazaar:layout', () => { syncMoney(); fitGoal(); });
        syncMoney();
    }

    // Yan telefonda başlangıç kartı para satırına değmesin; sığmazsa altına iner
    function fitGoal() {
        const goal = $('mmOnboardingCard'), top = $('bzTop'), extra = $('bzExtra');
        if (!goal || !top || goal.style.display === 'none') return;
        goal.style.maxWidth = goal.style.top = '';
        if (!document.body.classList.contains('bz-side')) return;
        const room = Math.min(top.offsetLeft, extra ? extra.offsetLeft : Infinity) - goal.offsetLeft - 8;
        if (room >= 225) goal.style.maxWidth = Math.min(290, room) + 'px';
        else { goal.style.top = '72px'; goal.style.maxWidth = '290px'; }
    }

    function init() {
        bindDock();
        watchWindows();
        watchMoney();
    }

    window.BazaarHud = { syncMoney, fitGoal, closeOthers, isOpen: (k) => !!WINDOWS[k] && isOpen(k) };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
