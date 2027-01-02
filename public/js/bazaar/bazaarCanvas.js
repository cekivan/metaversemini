// public/js/bazaar/bazaarCanvas.js — Sahneyi ekranın gerçek çözünürlüğünde çizer (bulanıklığı giderir)
// Oda kodları 800x500 / 1000x625 birimle çizmeye devam eder: canvas.width/height mantıksal boyu verir,
// tuvalin arkasındaki piksel sayısı ise "scale" kat fazladır. Yavaş cihazda ölçek kendiliğinden düşer.
(function () {
    'use strict';

    const MAX_SCALE = 2;
    const STEP = 0.25;
    const PIXEL_PROPS = ['shadowBlur', 'shadowOffsetX', 'shadowOffsetY']; // tarayıcı bunları ölçekle büyütmez
    const canvasProto = HTMLCanvasElement.prototype;
    const ctxProto = CanvasRenderingContext2D.prototype;
    const native = (proto, prop) => Object.getOwnPropertyDescriptor(proto, prop);
    const size = { width: native(canvasProto, 'width'), height: native(canvasProto, 'height') };

    let scale = 1;
    let main = null;

    // Tuvali mantıksal boyla kullanılır, ölçekli çizilir hâle getirir; ikinci çağrı etkisizdir
    function wrap(canvas) {
        if (canvas._sharp) return canvas;
        const ctx = canvas.getContext('2d');
        const logical = { width: canvas.width, height: canvas.height };
        const state = canvas._sharp = { s: scale };

        function apply() {
            state.s = scale;
            size.width.set.call(canvas, Math.round(logical.width * scale));
            size.height.set.call(canvas, Math.round(logical.height * scale));
            ctxProto.setTransform.call(ctx, scale, 0, 0, scale, 0, 0);
        }
        for (const dim of ['width', 'height']) {
            Object.defineProperty(canvas, dim, {
                configurable: true,
                get: () => logical[dim],
                set: (v) => { logical[dim] = Math.max(0, Math.floor(Number(v)) || 0); apply(); }
            });
        }
        for (const prop of PIXEL_PROPS) {
            const d = native(ctxProto, prop);
            Object.defineProperty(ctx, prop, {
                configurable: true,
                get: () => d.get.call(ctx) / state.s,
                set: (v) => d.set.call(ctx, v * state.s)
            });
        }
        ctx.setTransform = function (a, b, c, d, e, f) {
            const s = state.s;
            if (typeof a === 'object' || a === undefined) {
                const m = a || new DOMMatrix();
                return ctxProto.setTransform.call(ctx, m.a * s, m.b * s, m.c * s, m.d * s, m.e * s, m.f * s);
            }
            return ctxProto.setTransform.call(ctx, a * s, b * s, c * s, d * s, e * s, f * s);
        };
        ctx.resetTransform = () => ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage = function (img, a0, a1, a2, a3, a4, a5, a6, a7) {
            const q = img && img._sharp ? img._sharp.s : 0;
            const n = arguments.length;
            if (!q) {
                if (n === 3) return ctxProto.drawImage.call(ctx, img, a0, a1);
                if (n === 5) return ctxProto.drawImage.call(ctx, img, a0, a1, a2, a3);
                return ctxProto.drawImage.call(ctx, img, a0, a1, a2, a3, a4, a5, a6, a7);
            }
            if (n === 3) return ctxProto.drawImage.call(ctx, img, a0, a1, img.width, img.height);
            if (n === 5) return ctxProto.drawImage.call(ctx, img, a0, a1, a2, a3);
            return ctxProto.drawImage.call(ctx, img, a0 * q, a1 * q, a2 * q, a3 * q, a4, a5, a6, a7);
        };
        canvas._sharp.apply = apply;
        apply();
        return canvas;
    }

    // --- Ölçek seçimi ---
    let limit = MAX_SCALE;   // yavaş cihazda düşen üst sınır
    let trial = null;        // son düşüşten önceki kare süresi; düşüş işe yaramadıysa geri alınır
    let settled = false;
    let last = 0, sum = 0, count = 0, quietUntil = 0;

    function setScale(next) {
        if (next === scale) return;
        scale = next;
        if (main) main._sharp.apply();
        if (window.bgCache) window.bgCache.invalidate();
        quietUntil = performance.now() + 1500; // ilk kareler arka planı yeniden çizer, ölçüme girmez
        sum = count = 0;
    }

    function measure(now) {
        const ms = now - last;
        last = now;
        const loginEl = document.getElementById('loginScreen');
        if (loginEl && loginEl.style.display !== 'none') { sum = count = 0; return; }
        if (window.Okey101_3D && typeof window.Okey101_3D.isActive === 'function' && window.Okey101_3D.isActive()) { sum = count = 0; return; }
        if (settled || now < quietUntil || ms <= 0 || ms > 250) return;
        sum += ms;
        if (++count < 90) return;
        const avg = sum / count;
        sum = count = 0;
        if (trial !== null) {
            // Kare hızı ekranın ya da pil tasarrufunun sınırıysa ölçeği düşürmek bir şey kazandırmaz
            if (avg > trial * 0.85) { limit = Math.min(MAX_SCALE, limit + 0.5); settled = true; }
            trial = null;
        } else if (avg > 26 && scale > 1) {
            trial = avg;
            limit = Math.max(1, scale - 0.5);
        }
    }

    let pendingScale = null;
    let pendingSince = 0;
    let hasInitScale = false;
    let lastCrowdCheck = 0;
    let crowdCap = MAX_SCALE;

    function getCrowdCap(now) {
        if (now - lastCrowdCheck >= 350) {
            lastCrowdCheck = now;
            const map = window.players;
            let n = 0;
            if (map) { for (const k in map) n++; }
            // Kalabalık odada piksel dolgu yükünü %44-%61 düşürür; 15 altı odada tam 2x keskinlik korunur
            crowdCap = n >= 35 ? 1.25 : (n >= 15 ? 1.5 : MAX_SCALE);
        }
        return crowdCap;
    }

    // Her karede bazaarLayout çağırır; pixelsPerUnit: bir oyun biriminin ekranda kapladığı CSS pikseli
    function tick(pixelsPerUnit) {
        if (!main) return;
        const now = performance.now();
        measure(now);
        const cap = Math.min(limit, getCrowdCap(now));
        const want = Math.max(1, Math.min(cap, Math.ceil(pixelsPerUnit * (window.devicePixelRatio || 1) / STEP) * STEP));
        if (!hasInitScale) {
            hasInitScale = true;
            setScale(want);
            return;
        }
        if (want === scale) {
            pendingScale = null;
            return;
        }
        // Zoom/pencere sürüklenirken ara adımlarda bgCache sürekli silinmesin (140ms kararlı kalınca uygula)
        if (pendingScale !== want) {
            pendingScale = want;
            pendingSince = now;
            return;
        }
        if (now - pendingSince >= 140) {
            pendingScale = null;
            setScale(want);
        }
    }

    const el = document.getElementById('gameCanvas');
    if (el) main = wrap(el);

    window.SharpCanvas = { wrap, tick, scale: () => scale };
})();
