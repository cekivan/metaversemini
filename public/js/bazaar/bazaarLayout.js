// public/js/bazaar/bazaarLayout.js — Çarşı arayüzü: ekran düzeni ve kamera
// Oda çizimleri 800x500 / 1000x625'lik tuvale yapılmaya devam eder; burada yalnızca tuvalin ekrandaki
// boyu ve yeri değişir: sahne ekranı kaplar ve kamera oyuncuyu izler. Dünya koordinatları değişmediği
// için çarpışma, kapı ve koltuk kodları etkilenmez; tıklamalar getCanvasEventCoords ile çevrilir.
(function () {
    'use strict';

    const SIDE_DOCK_WIDTH = 104;   // yan telefonda soldaki menü şeridi (bazaar.css .bz-side .bz-dock)
    const TALL_DOCK_HEIGHT = 70;   // dik telefonda alttaki menü
    const FOLLOW_SPEED = 9;
    const FEET_OFFSET = 34;        // oyuncu merkezinden ayağına kadar (dünya birimi)

    const stage = document.getElementById('bzStage');
    const canvasEl = document.getElementById('gameCanvas');
    let mode = '';
    let cam = { x: null, y: 0, k: 1 };
    let lastRoom = '';
    let lastW = window.innerWidth;
    let safeLeft = 0;

    function isTouch() {
        return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    }

    function pickMode() {
        const w = window.innerWidth, h = window.innerHeight;
        if (w > h) return h < 560 ? 'side' : 'desk';
        return 'tall';
    }

    function readSafeLeft() {
        const dock = document.getElementById('bzDock');
        safeLeft = (mode === 'side' && dock) ? Math.max(0, dock.offsetWidth - SIDE_DOCK_WIDTH) : 0;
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
            list.remove('bz-side', 'bz-tall', 'bz-desk');
            list.add('bz-' + next);
            mode = next;
        }
        readSafeLeft();
        cam.x = null;
        window.dispatchEvent(new CustomEvent('bazaar:layout', { detail: { mode } }));
    }

    // Sahnenin görünen bölümü (menünün arkasında kalmayan yer) ve sohbet kutusunun kapladığı alt pay
    function viewBox() {
        const w = window.innerWidth, h = stage ? stage.clientHeight : window.innerHeight;
        if (mode === 'side') {
            const l = SIDE_DOCK_WIDTH + safeLeft;
            return { l, t: 0, w: w - l, h, foot: 74 };
        }
        if (mode === 'tall') return { l: 0, t: 0, w, h: h - TALL_DOCK_HEIGHT, foot: 90 };
        return { l: 0, t: 0, w, h, foot: 96 };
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
        const v = viewBox();
        if (v.w <= 0 || v.h <= 0) return;
        const cw = canvasEl.width, ch = canvasEl.height;
        const zoom = (window.currentGameZoom || 100) / 100;
        const k = Math.max(v.w / cw, v.h / ch) * zoom;
        const room = window.currentRoom || '';
        if (room !== lastRoom) { lastRoom = room; cam.x = null; }

        const p = myPlayer();
        const at = (p && isFinite(p.x) && isFinite(p.y)) ? playerOnCanvas(p) : { x: cw / 2, y: ch / 2, s: 1 };
        const tx = clamp(v.l + v.w / 2 - at.x * k, v.l + v.w - cw * k, v.l);
        let ty = clamp(v.t + v.h * 0.55 - at.y * k, v.t + v.h - ch * k, v.t);
        // Alt kenardaki kapılar sohbet kutusunun ve menünün altında kalmasın: gerekince sahne biraz daha kayar
        const feet = ty + (at.y + FEET_OFFSET * at.s) * k;
        ty -= clamp(feet - (v.t + v.h - v.foot), 0, v.foot);

        const snap = cam.x === null;
        const e = snap ? 1 : 1 - Math.exp(-Math.min(dt || 0.016, 0.1) * FOLLOW_SPEED);
        const nx = snap ? tx : cam.x + (tx - cam.x) * e;
        const ny = snap ? ty : cam.y + (ty - cam.y) * e;

        const css = canvasEl.style;
        const wpx = (cw * k).toFixed(2) + 'px', hpx = (ch * k).toFixed(2) + 'px';
        if (css.width !== wpx) css.setProperty('width', wpx, 'important');
        if (css.height !== hpx) css.setProperty('height', hpx, 'important');
        if (snap || Math.abs(nx - cam.x) > 0.02 || Math.abs(ny - cam.y) > 0.02 || k !== cam.k) {
            css.transform = `translate3d(${nx.toFixed(2)}px,${ny.toFixed(2)}px,0)`;
        }
        cam = { x: nx, y: ny, k };
        window.SharpCanvas.tick(k);
        placeRing(at, v);
    }

    // Hareket halkası karakterin üstünde durur; ekrana sığmıyorsa küçülür
    const ring = document.getElementById('emoteDropdownMenu');
    function placeRing(at, v) {
        if (!ring || ring.style.display === 'none') return;
        const bottom = v.t + v.h - (mode === 'desk' ? 0 : v.foot - 6);
        const top = v.t;
        const s = Math.min(1, (bottom - top - 4) / 218);
        const r = 109 * s;
        const x = clamp(cam.x + at.x * cam.k, v.l + r + 4, v.l + v.w - r - 4);
        const y = clamp(cam.y + (at.y - 8 * at.s) * cam.k, top + r + 2, bottom - r);
        ring.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(3)})`;
    }

    window.addEventListener('resize', () => updateMode(false));
    window.addEventListener('orientationchange', () => setTimeout(() => updateMode(true), 60));
    document.addEventListener('focusout', () => setTimeout(() => { if (pickMode() !== mode) updateMode(true); }, 150));
    updateMode(true);

    window.BazaarLayout = {
        frame,
        refresh: () => updateMode(true),
        snap: () => { cam.x = null; },
        getMode: () => mode,
        isTouch
    };
})();
