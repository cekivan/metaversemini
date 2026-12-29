// public/js/bazaar/bazaarLayout.js — Çarşı arayüzü: ekran düzeni ve kamera
// Oda çizimleri 800x500 / 1000x625'lik tuvale yapılmaya devam eder.
// Mobilde (bz-tall, bz-side) sahne ekranı kaplar ve kamera oyuncuyu izler.
// Masaüstünde (bz-desk) haritanın etrafını saran tek birleşik çerçeve paneli haritanın gerçek
// boyut/oranına milimetrik oturur (harita kesilmez, paneller haritanın üstüne binmez).
(function () {
    'use strict';

    const SIDE_DOCK_WIDTH = 104;   // yan telefonda soldaki menü şeridi (bazaar.css .bz-side .bz-dock)
    const TALL_DOCK_HEIGHT = 70;   // dik telefonda alttaki menü
    const FOLLOW_SPEED = 9;
    const FEET_OFFSET = 34;        // oyuncu merkezinden ayağına kadar (dünya birimi)

    // Masaüstü birleşik ince çerçeve ölçüleri (Gece Cam)
    // DESK_REF_W/H sabit dünya ölçeği sağlar (800x500 ve 1000x625 haritalarda karakter boyu birebir aynı kalır)
    // DESK_FIT = 0.92: %100 zoom'da pencerenin etrafında ~%8 ferah nefes alma payı bırakır
    const DESK_PAD = 12;
    const DESK_BORDER = 3;
    const DESK_TOP_H = 58;
    const DESK_BOT_H = 64;
    const DESK_SIDE_W = 14;
    const DESK_REF_W = 1000;
    const DESK_REF_H = 625;
    const DESK_FIT = 0.92;

    const shell = document.getElementById('mmGameShell');
    const stage = document.getElementById('bzStage');
    const canvasEl = document.getElementById('gameCanvas');
    let mode = '';
    let cam = { x: null, y: 0, k: 1 };
    let lastRoom = '';
    let lastW = window.innerWidth;
    let viewW = window.innerWidth;
    let viewH = window.innerHeight;
    let safeLeft = 0;
    let lastCssW = '';
    let lastCssH = '';
    let lastDeskKey = '';
    let lastDeskRect = null;

    function isTouch() {
        return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    }

    function pickMode() {
        const w = window.innerWidth, h = window.innerHeight;
        if (w > h) return h < 560 ? 'side' : 'desk';
        return 'tall';
    }

    function readMetrics() {
        const dock = document.getElementById('bzDock');
        safeLeft = (mode === 'side' && dock) ? Math.max(0, dock.offsetWidth - SIDE_DOCK_WIDTH) : 0;
        viewW = (shell && shell.clientWidth) ? shell.clientWidth : window.innerWidth;
        viewH = (shell && shell.clientHeight) ? shell.clientHeight : window.innerHeight;
        lastDeskKey = '';
    }

    function getZoomPct() {
        const z = Number(window.currentGameZoom);
        return (Number.isFinite(z) && z >= 70 && z <= 200) ? z : 100;
    }

    function computeDeskFrame(cw, ch, zoomPct) {
        const safeW = Math.max(1, cw || 800);
        const safeH = Math.max(1, ch || 500);
        const zoom = (zoomPct || 100) / 100;
        const availW = Math.max(420, viewW - DESK_PAD * 2 - DESK_SIDE_W * 2 - DESK_BORDER * 2);
        const availH = Math.max(260, viewH - DESK_PAD * 2 - DESK_TOP_H - DESK_BOT_H - DESK_BORDER * 2);
        // Sabit dünya ölçeği: tüm haritalar 1000x625 referansına göre ölçeklenir -> karakter boyu her odada eşit kalır
        // DESK_FIT (%92) ile varsayılan %100 zoom'da etrafta ferah boşluk kalır; kullanıcı >%100 zoom yaparsa tam ekrana kadar genişleyebilir
        const refK = Math.min((availW * DESK_FIT) / DESK_REF_W, (availH * DESK_FIT) / DESK_REF_H);
        const k = refK * zoom;
        const rawMw = Math.floor(safeW * k);
        const rawMh = Math.floor(safeH * k);
        const minMw = Math.min(availW, 560);
        const minMh = Math.min(availH, 320);
        const mw = Math.max(minMw, Math.min(availW, rawMw));
        const mh = Math.max(minMh, Math.min(availH, rawMh));
        const fw = mw + DESK_SIDE_W * 2 + DESK_BORDER * 2;
        const fh = mh + DESK_TOP_H + DESK_BOT_H + DESK_BORDER * 2;
        const fx = Math.max(0, Math.round((viewW - fw) / 2));
        const fy = Math.max(0, Math.round((viewH - fh) / 2));
        const fr = Math.max(0, viewW - fx - fw);
        const fb = Math.max(0, viewH - fy - fh);
        const mx = fx + DESK_BORDER + DESK_SIDE_W;
        const my = fy + DESK_BORDER + DESK_TOP_H;
        return { fx, fy, fr, fb, fw, fh, mx, my, mw, mh, baseK: refK, k, topH: DESK_TOP_H, botH: DESK_BOT_H, sideW: DESK_SIDE_W };
    }

    function syncDeskFrameVars(cw, ch) {
        if (!shell || mode !== 'desk') return null;
        const zoomPct = getZoomPct();
        const key = `${viewW}x${viewH}:${cw}x${ch}:${zoomPct}`;
        if (key === lastDeskKey && lastDeskRect) return lastDeskRect;
        lastDeskKey = key;

        const d = computeDeskFrame(cw, ch, zoomPct);
        lastDeskRect = d;
        const s = shell.style;
        s.setProperty('--df-x', d.fx + 'px');
        s.setProperty('--df-y', d.fy + 'px');
        s.setProperty('--df-r', d.fr + 'px');
        s.setProperty('--df-b', d.fb + 'px');
        s.setProperty('--df-w', d.fw + 'px');
        s.setProperty('--df-h', d.fh + 'px');
        s.setProperty('--df-mx', d.mx + 'px');
        s.setProperty('--df-my', d.my + 'px');
        s.setProperty('--df-mw', d.mw + 'px');
        s.setProperty('--df-mh', d.mh + 'px');
        s.setProperty('--df-top-h', d.topH + 'px');
        s.setProperty('--df-bot-h', d.botH + 'px');
        s.setProperty('--df-side-w', d.sideW + 'px');

        document.documentElement.style.setProperty('--bz-desk-above', (d.fb + d.botH + 12) + 'px');
        document.body.classList.toggle('bz-desk-compact', d.fw < 940);
        document.body.classList.toggle('bz-desk-tight', d.fw < 760);

        requestAnimationFrame(() => {
            const topEl = document.getElementById('bzTop');
            if (shell && topEl && topEl.offsetWidth > 0) {
                shell.style.setProperty('--df-top-w', topEl.offsetWidth + 'px');
            }
            if (typeof window.updateCanvasRect === 'function') window.updateCanvasRect();
        });
        return d;
    }

    function updateMode(force) {
        const el = document.activeElement;
        const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA');
        // Klavye açılınca da pencere küçülür; genişlik aynıysa düzen değişmez
        if (!force && typing && isTouch() && window.innerWidth === lastW) return;
        lastW = window.innerWidth;
        const next = pickMode();
        const list = document.body.classList;
        list.toggle('bz-touch', isTouch());
        if (next !== mode) {
            list.remove('bz-side', 'bz-tall', 'bz-desk', 'bz-desk-compact', 'bz-desk-tight');
            list.add('bz-' + next);
            mode = next;
        }
        readMetrics();
        if (mode === 'desk' && canvasEl) {
            syncDeskFrameVars(canvasEl.width || 800, canvasEl.height || 500);
        } else {
            lastDeskRect = null;
            document.documentElement.style.removeProperty('--bz-desk-above');
        }
        cam.x = null;
        window.dispatchEvent(new CustomEvent('bazaar:layout', { detail: { mode } }));
    }

    // Sahnenin görünen bölümü (önbellekten okunur; 60 FPS döngüsünde reflow tetiklemez)
    function viewBox() {
        const w = viewW, h = viewH;
        if (mode === 'side') {
            const l = SIDE_DOCK_WIDTH + safeLeft;
            return { l, t: 0, w: w - l, h, foot: 74 };
        }
        if (mode === 'tall') return { l: 0, t: 0, w, h: h - TALL_DOCK_HEIGHT, foot: 90 };
        if (lastDeskRect) return { l: 0, t: 0, w: lastDeskRect.mw, h: lastDeskRect.mh, foot: 0 };
        return { l: 0, t: 0, w, h, foot: 0 };
    }

    function clamp(v, a, b) {
        return a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v));
    }

    function myPlayer() {
        const id = (typeof myId !== 'undefined' && myId) ? myId : window.myId;
        return (typeof players !== 'undefined' && players && id) ? players[id] : null;
    }

    // Oyuncunun tuval üzerindeki yeri (kayan 1. Cadde ve yakınlaştırılmış mağazalar dahil)
    function playerOnCanvas(p) {
        const z = (typeof window.getRoomCameraZoom === 'function') ? window.getRoomCameraZoom(window.currentRoom) : null;
        if (z) return { x: p.x * z.k + z.tx, y: p.y * z.k + z.ty, s: z.k };
        const c = window.sanalikaCamera || { x: 0, y: 0 };
        return { x: p.x - c.x, y: p.y - c.y, s: 1 };
    }

    function frame(dt) {
        if (!canvasEl || !mode) return;
        const cw = canvasEl.width, ch = canvasEl.height;
        const desk = mode === 'desk' ? syncDeskFrameVars(cw, ch) : null;
        const v = viewBox();
        if (v.w <= 0 || v.h <= 0) return;

        const zoom = (window.currentGameZoom || 100) / 100;
        const k = (mode === 'desk' && desk)
            ? desk.k
            : (Math.max(v.w / cw, v.h / ch) * zoom);
        const room = window.currentRoom || '';
        if (room !== lastRoom) { lastRoom = room; cam.x = null; }

        const p = myPlayer();
        const at = (p && isFinite(p.x) && isFinite(p.y)) ? playerOnCanvas(p) : { x: cw / 2, y: ch / 2, s: 1 };
        const tx = clamp(v.l + v.w / 2 - at.x * k, v.l + v.w - cw * k, v.l);
        let ty = clamp(v.t + v.h * 0.55 - at.y * k, v.t + v.h - ch * k, v.t);
        if (v.foot > 0) {
            // Alt kenardaki kapılar sohbet kutusunun ve menünün altında kalmasın: gerekince sahne biraz daha kayar
            const feet = ty + (at.y + FEET_OFFSET * at.s) * k;
            ty -= clamp(feet - (v.t + v.h - v.foot), 0, v.foot);
        }

        const snap = cam.x === null;
        const e = snap ? 1 : 1 - Math.exp(-Math.min(dt || 0.016, 0.1) * FOLLOW_SPEED);
        const nx = snap ? tx : cam.x + (tx - cam.x) * e;
        const ny = snap ? ty : cam.y + (ty - cam.y) * e;

        const css = canvasEl.style;
        if (snap || k !== cam.k) {
            const wpx = (cw * k).toFixed(2) + 'px', hpx = (ch * k).toFixed(2) + 'px';
            if (lastCssW !== wpx) { css.setProperty('width', wpx, 'important'); lastCssW = wpx; }
            if (lastCssH !== hpx) { css.setProperty('height', hpx, 'important'); lastCssH = hpx; }
        }
        if (snap || Math.abs(nx - cam.x) > 0.02 || Math.abs(ny - cam.y) > 0.02 || k !== cam.k) {
            css.transform = `translate3d(${nx.toFixed(2)}px,${ny.toFixed(2)}px,0)`;
        }
        cam = { x: nx, y: ny, k };
        if (window.SharpCanvas && typeof window.SharpCanvas.tick === 'function') window.SharpCanvas.tick(k);
        placeRing(at, v, desk);
    }

    // Hareket halkası karakterin üstünde durur; ekrana sığmıyorsa küçülür
    const ring = document.getElementById('emoteDropdownMenu');
    function placeRing(at, v, desk) {
        if (!ring || ring.style.display === 'none') return;
        const offX = (mode === 'desk' && desk) ? desk.mx : 0;
        const offY = (mode === 'desk' && desk) ? desk.my : 0;
        const bottom = offY + v.t + v.h - (mode === 'desk' ? 0 : v.foot - 6);
        const top = offY + v.t;
        const s = Math.min(1, (bottom - top - 4) / 218);
        const r = 109 * s;
        const x = clamp(offX + cam.x + at.x * cam.k, offX + v.l + r + 4, offX + v.l + v.w - r - 4);
        const y = clamp(offY + cam.y + (at.y - 8 * at.s) * cam.k, top + r + 2, bottom - r);
        ring.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(3)})`;
    }

    window.addEventListener('resize', () => updateMode(false));
    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', () => {
            const el = document.activeElement;
            const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA');
            if (typing && isTouch()) return;
            readMetrics();
        });
    }
    window.addEventListener('orientationchange', () => setTimeout(() => updateMode(true), 60));
    document.addEventListener('focusout', () => setTimeout(() => { if (pickMode() !== mode) updateMode(true); }, 150));
    updateMode(true);

    // Kadife Gece Kararması (Yumuşak) + Süzülen Mekân Tabelası
    // Akış: 1) Eski harita hiç bozulmadan perde 270ms'de tam kapanır
    //       2) Tam karanlıkta onSwap() ile oda + çerçeve değişir, lazy script & 2 kare çizim beklenir (~190ms)
    //       3) Hazır yeni haritanın üstünden perde 440ms'de yumuşakça açılır + altın çizgili tabela süzülür
    let transSeq = 0;
    let roomSwapTimer = null;
    let roomBannerInTimer = null;
    let roomBannerOutTimer = null;

    function showRoomBanner(roomKey) {
        const banner = document.getElementById('bzRoomBanner');
        if (!banner) return;
        const titleEl = document.getElementById('bzRoomBannerTitle');
        const subEl = document.getElementById('bzRoomBannerSub');
        const label = (window.RoomManifest && typeof window.RoomManifest.getRoomLabel === 'function')
            ? window.RoomManifest.getRoomLabel(roomKey)
            : (roomKey || 'Mekân');
        const sub = (window.RoomManifest && typeof window.RoomManifest.getRoomSubtitle === 'function')
            ? window.RoomManifest.getRoomSubtitle(roomKey)
            : '';
        if (titleEl) titleEl.textContent = label;
        if (subEl) {
            subEl.textContent = sub;
            subEl.style.display = sub ? '' : 'none';
        }
        banner.classList.remove('is-show');
        void banner.offsetWidth;
        banner.classList.add('is-show');
        banner.setAttribute('aria-hidden', 'false');
        if (roomBannerOutTimer) clearTimeout(roomBannerOutTimer);
        roomBannerOutTimer = setTimeout(() => {
            roomBannerOutTimer = null;
            banner.classList.remove('is-show');
            banner.setAttribute('aria-hidden', 'true');
        }, 1750);
    }

    function runRoomTransition(roomKey, onSwap, loadPromise) {
        const loginEl = document.getElementById('loginScreen');
        const overlay = document.getElementById('bzRoomTransition');
        if (!overlay || (loginEl && loginEl.style.display !== 'none')) {
            if (typeof onSwap === 'function') onSwap();
            return false;
        }

        const seq = ++transSeq;
        if (roomSwapTimer) { clearTimeout(roomSwapTimer); roomSwapTimer = null; }
        if (roomBannerInTimer) { clearTimeout(roomBannerInTimer); roomBannerInTimer = null; }
        if (roomBannerOutTimer) { clearTimeout(roomBannerOutTimer); roomBannerOutTimer = null; }

        const banner = document.getElementById('bzRoomBanner');
        if (banner) {
            banner.classList.remove('is-show');
            banner.setAttribute('aria-hidden', 'true');
        }

        const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        const alreadyClosed = overlay.classList.contains('is-active');
        const closeMs = reduced ? 60 : (alreadyClosed ? 40 : 275);
        const minHoldMs = reduced ? 40 : 190;

        // 1) Eski harita yerindeyken perdeyi yumuşakça kapat
        overlay.classList.add('is-active');
        overlay.setAttribute('aria-hidden', 'false');

        const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        const waitFrames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

        roomSwapTimer = setTimeout(async () => {
            roomSwapTimer = null;
            if (seq !== transSeq) return;

            // 2) Ekran %100 karanlıkken haritayı, tuvali ve çerçeve boyutunu sessizce değiştir
            if (typeof onSwap === 'function') {
                try { onSwap(); } catch (err) { console.error('[RoomTransition] onSwap hatası:', err); }
            }
            cam.x = null;
            if (mode === 'desk' && canvasEl) {
                syncDeskFrameVars(canvasEl.width || 800, canvasEl.height || 500);
            }

            // Lazy oda scripti iniyorsa bitmesini bekle (en fazla 750ms) + en az minHoldMs kadife duraklama
            const waits = [sleep(minHoldMs)];
            if (loadPromise && typeof loadPromise.then === 'function') {
                waits.push(Promise.race([loadPromise.catch(() => {}), sleep(750)]));
            }
            await Promise.all(waits);
            if (seq !== transSeq) return;

            // Yeni haritanın bgCache ve kamerayla en az 2 kare çizilmesini bekle ki açılırken hazır olsun
            await waitFrames();
            if (seq !== transSeq) return;

            // 3) Hazır yeni mekânın üstünden kadife perdeyi yumuşakça aç
            overlay.classList.remove('is-active');
            overlay.setAttribute('aria-hidden', 'true');

            roomBannerInTimer = setTimeout(() => {
                roomBannerInTimer = null;
                if (seq !== transSeq) return;
                showRoomBanner(roomKey);
            }, reduced ? 40 : 150);
        }, closeMs);

        return true;
    }

    function showRoomTransition(roomKey) {
        return runRoomTransition(roomKey, null, null);
    }

    window.BazaarLayout = {
        frame,
        refresh: () => updateMode(true),
        snap: () => {
            cam.x = null;
            if (mode === 'desk' && canvasEl) {
                syncDeskFrameVars(canvasEl.width || 800, canvasEl.height || 500);
            }
        },
        runRoomTransition,
        showRoomTransition,
        showRoomBanner,
        getMode: () => mode,
        getDeskRect: () => lastDeskRect,
        isTouch
    };
})();
