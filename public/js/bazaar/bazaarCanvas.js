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
        ctx.drawImage = function (img, ...a) {
            const q = img && img._sharp ? img._sharp.s : 0;
            if (!q) return ctxProto.drawImage.call(ctx, img, ...a);
            if (a.length === 2) return ctxProto.drawImage.call(ctx, img, a[0], a[1], img.width, img.height);
            if (a.length === 8) { a[0] *= q; a[1] *= q; a[2] *= q; a[3] *= q; }
            return ctxProto.drawImage.call(ctx, img, ...a);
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

    // Her karede bazaarLayout çağırır; pixelsPerUnit: bir oyun biriminin ekranda kapladığı CSS pikseli
    function tick(pixelsPerUnit) {
        if (!main) return;
        measure(performance.now());
        const want = Math.ceil(pixelsPerUnit * (window.devicePixelRatio || 1) / STEP) * STEP;
        setScale(Math.max(1, Math.min(limit, want)));
    }

    const el = document.getElementById('gameCanvas');
    if (el) main = wrap(el);

    window.SharpCanvas = { wrap, tick, scale: () => scale };
})();
