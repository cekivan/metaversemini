// public/js/renderers/wardrobe/hatEngine.js
// Evrensel Şapka & Baret Motoru (Universal Head Contract v2)
// Tüm noktalar rig.head (rx, ry, cx, view, style) oranlarıyla hesaplanır.
// K4C ve gelecekteki tüm karakterler (K5, K6, chibi, uzun vb.) yalnızca rig.head vererek
// oyundaki tüm şapkaları, taçları, kulaklıkları ve 6 İSG baretini otomatik takar.
(function (global) {
    'use strict';

    const HAT_CATALOG = {
        bere:             { kind: 'beanie',   color: '#dc2626', accent: '#f8fafc', pom: true },
        k4c_hat_beanie:   { kind: 'beanie',   color: '#334155', accent: '#94a3b8', pom: false },
        kasket:           { kind: 'flatcap',  color: '#475569', accent: '#1e293b' },
        fes:              { kind: 'fez',      color: '#b91c1c', accent: '#18181b' },
        cowboy:           { kind: 'cowboy',   color: '#78350f', accent: '#f59e0b' },
        korsan:           { kind: 'pirate',   color: '#18181b', accent: '#eab308' },
        sihirbaz:         { kind: 'tophat',   color: '#18181b', accent: '#dc2626' },
        kulaklik:         { kind: 'headset',  color: '#0ea5e9', accent: '#1e293b' },
        k2_skater_bucket: { kind: 'bucket',   color: '#1e293b', accent: '#f59e0b' },
        beret_pink:       { kind: 'beret',    color: '#ec4899', accent: '#9d174d' },
        crown:            { kind: 'crown',    color: '#eab308', accent: '#dc2626' },
        baret_beyaz:      { kind: 'hardhat',  color: '#f8fafc', accent: '#0284c7' },
        baret_sari:       { kind: 'hardhat',  color: '#facc15', accent: '#1e293b' },
        baret_turuncu:    { kind: 'hardhat',  color: '#f97316', accent: '#fef08a' },
        baret_mavi:       { kind: 'hardhat',  color: '#0284c7', accent: '#e0f2fe' },
        baret_kirmizi:    { kind: 'hardhat',  color: '#dc2626', accent: '#fef08a' },
        baret_yesil:      { kind: 'hardhat',  color: '#16a34a', accent: '#fef08a' }
    };

    const _hatPalCache = new Map();

    function _pal(style, hex) {
        const key = String(hex || '');
        const cached = _hatPalCache.get(key);
        if (cached) return cached;
        const shade = style.shade;
        const lineRaw = shade(hex, -108);
        const m = String(lineRaw).match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
        const line = m
            ? `rgb(${Math.min(86, +m[1])},${Math.min(90, +m[2])},${Math.min(98, +m[3])})`
            : lineRaw;
        const pal = {
            hex,
            base: shade(hex, 0),
            light: shade(hex, 24),
            shadow: shade(hex, -34),
            deep: shade(hex, -58),
            line
        };
        if (_hatPalCache.size >= 128) _hatPalCache.clear();
        _hatPalCache.set(key, pal);
        return pal;
    }

    function _paint(ctx, rig, pathFn, pal, lw) {
        const st = rig.style;
        const w = lw || (st.lineWidth || 0.72);
        ctx.beginPath();
        pathFn(ctx);
        ctx.strokeStyle = pal.line;
        ctx.lineWidth = w * 2;
        ctx.stroke();
        st.celN(ctx, [pathFn], pal.base, pal.shadow, 1.3, 0.9);
    }

    class HatEngine {
        static resolve(id, colorOverride) {
            if (!id || id === 'none') return null;
            let key = String(id);
            if (key.startsWith('hats_')) key = key.slice(5);
            let spec = HAT_CATALOG[key];
            if (!spec && key.startsWith('baret_')) {
                spec = { kind: 'hardhat', color: '#facc15', accent: '#1e293b' };
            }
            if (!spec) return null;
            const isCustomColor = !!(colorOverride && colorOverride !== 'original' && colorOverride !== 'none' && String(colorOverride).startsWith('#'));
            const col = isCustomColor ? colorOverride : spec.color;
            return { id: key, kind: spec.kind, color: col, accent: spec.accent, pom: !!spec.pom, isCustomColor };
        }

        static draw(ctx, rig, item) {
            if (!ctx || !rig || !rig.head || !item) return;
            const h = rig.head;

            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            if (item.kind === 'hardhat') {
                this._hardhat(ctx, rig, h, item);
                ctx.restore();
                return;
            }

            const pal = _pal(rig.style, item.color);
            const acc = _pal(rig.style, item.accent || '#facc15');

            switch (item.kind) {
                case 'beanie':  this._beanie(ctx, rig, h, item, pal, acc); break;
                case 'flatcap': this._flatcap(ctx, rig, h, pal, acc); break;
                case 'fez':     this._fez(ctx, rig, h, pal, acc); break;
                case 'cowboy':  this._cowboy(ctx, rig, h, pal, acc); break;
                case 'pirate':  this._pirate(ctx, rig, h, pal, acc); break;
                case 'tophat':  this._tophat(ctx, rig, h, pal, acc); break;
                case 'headset': this._headset(ctx, rig, h, pal, acc); break;
                case 'bucket':  this._bucket(ctx, rig, h, pal, acc); break;
                case 'beret':   this._beret(ctx, rig, h, pal, acc); break;
                case 'crown':   this._crown(ctx, rig, h, pal, acc); break;
                default:        this._beanie(ctx, rig, h, item, pal, acc); break;
            }
            ctx.restore();
        }

        // 1. Örgü Bere (Kırmızı Bere / K4C Bere)
        static _beanie(ctx, rig, h, item, pal, acc) {
            const rx = h.rx * 1.07, ry = h.ry * 0.96, cx = h.cx;
            const brimY = -0.34 * ry;
            const dome = c => {
                c.moveTo(cx - rx, brimY);
                c.bezierCurveTo(cx - rx * 1.02, -1.28 * ry, cx + rx * 1.02, -1.28 * ry, cx + rx, brimY);
                c.quadraticCurveTo(cx, brimY + 0.14 * ry, cx - rx, brimY);
                c.closePath();
            };
            _paint(ctx, rig, dome, pal);
            // Örgü dikey kaburga çizgileri
            ctx.save();
            ctx.beginPath(); dome(ctx); ctx.clip();
            ctx.strokeStyle = pal.deep;
            ctx.globalAlpha = 0.35;
            ctx.lineWidth = 0.55;
            for (const u of [-0.55, -0.18, 0.18, 0.55]) {
                ctx.beginPath();
                ctx.moveTo(cx + u * rx * 0.5, -1.16 * ry);
                ctx.quadraticCurveTo(cx + u * rx * 1.05, -0.72 * ry, cx + u * rx * 0.96, brimY + 0.1 * ry);
                ctx.stroke();
            }
            ctx.restore();
            // Katlı alt manşet
            const cuff = c => {
                c.roundRect(cx - rx * 1.04, brimY - 0.18 * ry, rx * 2.08, 0.34 * ry, 0.14 * ry);
            };
            _paint(ctx, rig, cuff, { ...pal, base: pal.shadow, shadow: pal.deep });
            // Ponpon
            if (item.pom) {
                const pom = c => c.arc(cx, -1.24 * ry, 0.22 * rx, 0, Math.PI * 2);
                _paint(ctx, rig, pom, acc, 0.55);
            }
        }

        // 2. Kıraathane Kasketi (Flat Cap + Yönlü Siperlik)
        static _flatcap(ctx, rig, h, pal, acc) {
            const rx = h.rx * 1.08, ry = h.ry, cx = h.cx, v = h.view;
            const brimY = -0.38 * ry;
            // Siperlik yönü (ön, çapraz, yan)
            if (v === 'front' || v === 'frontDiag' || v === 'side') {
                const vx = v === 'side' ? cx + rx * 0.78 : (v === 'frontDiag' ? cx + rx * 0.45 : cx);
                const vw = v === 'side' ? rx * 0.72 : (v === 'frontDiag' ? rx * 0.88 : rx * 0.95);
                const visor = c => {
                    c.ellipse(vx, brimY + 0.08 * ry, vw, 0.18 * ry, v === 'side' ? 0.12 : 0, 0, Math.PI * 2);
                };
                _paint(ctx, rig, visor, acc, 0.6);
            }
            const crown = c => {
                c.moveTo(cx - rx * 1.05, brimY);
                c.bezierCurveTo(cx - rx * 1.12, -1.06 * ry, cx + rx * 1.14, -1.06 * ry, cx + rx * 1.06, brimY);
                c.quadraticCurveTo(cx, brimY + 0.10 * ry, cx - rx * 1.05, brimY);
                c.closePath();
            };
            _paint(ctx, rig, crown, pal);
            ctx.fillStyle = acc.base;
            ctx.beginPath(); ctx.arc(cx, -0.96 * ry, 0.10 * rx, 0, Math.PI * 2); ctx.fill();
        }

        // 3. Osmanlı Fesi (Koni Gövde + Siyah/Altın Püskül)
        static _fez(ctx, rig, h, pal, acc) {
            const rx = h.rx * 0.74, ry = h.ry, cx = h.cx, v = h.view;
            const baseY = -0.44 * ry, topY = -1.36 * ry;
            const body = c => {
                c.moveTo(cx - rx, baseY);
                c.lineTo(cx - rx * 0.78, topY);
                c.quadraticCurveTo(cx, topY - 0.12 * ry, cx + rx * 0.78, topY);
                c.lineTo(cx + rx, baseY);
                c.quadraticCurveTo(cx, baseY + 0.16 * ry, cx - rx, baseY);
                c.closePath();
            };
            _paint(ctx, rig, body, pal);
            // Püskül
            const sideDir = (v === 'side' || v === 'frontDiag') ? -1 : 1;
            const tx = cx + sideDir * rx * 0.88;
            ctx.strokeStyle = acc.base; ctx.lineWidth = 1.15;
            ctx.beginPath();
            ctx.moveTo(cx, topY - 0.04 * ry);
            ctx.quadraticCurveTo(tx + sideDir * 0.12 * rx, topY + 0.1 * ry, tx, baseY + 0.12 * ry);
            ctx.stroke();
            ctx.fillStyle = acc.base;
            ctx.beginPath(); ctx.ellipse(tx, baseY + 0.18 * ry, 0.12 * rx, 0.22 * ry, 0, 0, Math.PI * 2); ctx.fill();
        }

        // 4. Kovboy Şapkası (Geniş Kavisli Kenar + Çukur Tepe + Şerit)
        static _cowboy(ctx, rig, h, pal, acc) {
            const rx = h.rx, ry = h.ry, cx = h.cx;
            const brimY = -0.48 * ry;
            const brim = c => {
                c.moveTo(cx - rx * 1.56, brimY - 0.14 * ry);
                c.quadraticCurveTo(cx - rx * 0.75, brimY + 0.26 * ry, cx, brimY + 0.16 * ry);
                c.quadraticCurveTo(cx + rx * 0.75, brimY + 0.26 * ry, cx + rx * 1.56, brimY - 0.14 * ry);
                c.quadraticCurveTo(cx + rx * 0.85, brimY - 0.04 * ry, cx, brimY - 0.12 * ry);
                c.quadraticCurveTo(cx - rx * 0.85, brimY - 0.04 * ry, cx - rx * 1.56, brimY - 0.14 * ry);
                c.closePath();
            };
            _paint(ctx, rig, brim, pal, 0.65);
            const crown = c => {
                c.moveTo(cx - rx * 0.86, brimY);
                c.quadraticCurveTo(cx - rx * 0.82, -1.26 * ry, cx - rx * 0.30, -1.26 * ry);
                c.quadraticCurveTo(cx, -1.08 * ry, cx + rx * 0.30, -1.26 * ry);
                c.quadraticCurveTo(cx + rx * 0.82, -1.26 * ry, cx + rx * 0.86, brimY);
                c.quadraticCurveTo(cx, brimY + 0.12 * ry, cx - rx * 0.86, brimY);
                c.closePath();
            };
            _paint(ctx, rig, crown, pal);
            ctx.strokeStyle = acc.base; ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(cx - rx * 0.80, brimY - 0.08 * ry);
            ctx.quadraticCurveTo(cx, brimY + 0.06 * ry, cx + rx * 0.80, brimY - 0.08 * ry);
            ctx.stroke();
        }

        // 5. Korsan Kaptanı Şapkası (Üç Köşeli + Altın Şerit + Kuru Kafa)
        static _pirate(ctx, rig, h, pal, acc) {
            const rx = h.rx, ry = h.ry, cx = h.cx, v = h.view;
            const brimY = -0.44 * ry;
            const body = c => {
                c.moveTo(cx - rx * 1.48, brimY + 0.02 * ry);
                c.quadraticCurveTo(cx - rx * 0.92, -1.32 * ry, cx, -1.42 * ry);
                c.quadraticCurveTo(cx + rx * 0.92, -1.32 * ry, cx + rx * 1.48, brimY + 0.02 * ry);
                c.quadraticCurveTo(cx, brimY + 0.22 * ry, cx - rx * 1.48, brimY + 0.02 * ry);
                c.closePath();
            };
            _paint(ctx, rig, body, pal);
            ctx.strokeStyle = acc.base; ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(cx - rx * 1.32, brimY);
            ctx.quadraticCurveTo(cx - rx * 0.82, -1.16 * ry, cx, -1.28 * ry);
            ctx.quadraticCurveTo(cx + rx * 0.82, -1.16 * ry, cx + rx * 1.32, brimY);
            ctx.stroke();
            if (v === 'front' || v === 'frontDiag') {
                const sx = v === 'frontDiag' ? cx + rx * 0.22 : cx;
                ctx.fillStyle = '#f8fafc';
                ctx.beginPath(); ctx.arc(sx, -0.84 * ry, 0.17 * rx, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(sx - 0.08 * rx, -0.87 * ry, 0.05 * rx, 0.06 * ry);
                ctx.fillRect(sx + 0.03 * rx, -0.87 * ry, 0.05 * rx, 0.06 * ry);
            }
        }

        // 6. Sihirbaz Silindiri (Top Hat)
        static _tophat(ctx, rig, h, pal, acc) {
            const rx = h.rx, ry = h.ry, cx = h.cx;
            const brimY = -0.48 * ry;
            const brim = c => c.ellipse(cx, brimY, rx * 1.34, 0.22 * ry, 0, 0, Math.PI * 2);
            _paint(ctx, rig, brim, pal, 0.65);
            const cyl = c => {
                c.moveTo(cx - rx * 0.82, brimY);
                c.lineTo(cx - rx * 0.90, -1.56 * ry);
                c.quadraticCurveTo(cx, -1.68 * ry, cx + rx * 0.90, -1.56 * ry);
                c.lineTo(cx + rx * 0.82, brimY);
                c.quadraticCurveTo(cx, brimY + 0.12 * ry, cx - rx * 0.82, brimY);
                c.closePath();
            };
            _paint(ctx, rig, cyl, pal);
            ctx.fillStyle = acc.base;
            ctx.fillRect(cx - rx * 0.82, brimY - 0.24 * ry, rx * 1.64, 0.22 * ry);
        }

        // 7. DJ Kulaklığı (Kafa Üstü Yay + Neon Kulak Kapakları)
        static _headset(ctx, rig, h, pal, acc) {
            const rx = h.rx, ry = h.ry, cx = h.cx, v = h.view;
            // Kafa üstü bant
            ctx.strokeStyle = acc.base; ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.ellipse(cx, -0.05 * ry, rx * 1.07, ry * 1.06, 0, Math.PI * 1.06, Math.PI * 1.94);
            ctx.stroke();
            ctx.strokeStyle = pal.base; ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.ellipse(cx, -0.08 * ry, rx * 1.05, ry * 1.04, 0, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();

            const drawCup = (ex, ey, sx, sy) => {
                const cup = c => c.ellipse(ex, ey, sx, sy, 0, 0, Math.PI * 2);
                _paint(ctx, rig, cup, acc, 0.55);
                ctx.fillStyle = pal.base;
                ctx.beginPath(); ctx.ellipse(ex, ey, sx * 0.58, sy * 0.58, 0, 0, Math.PI * 2); ctx.fill();
            };
            if (v === 'side') {
                drawCup(cx - rx * 0.12, 0.14 * ry, rx * 0.28, ry * 0.36);
            } else {
                drawCup(cx - rx * 1.04, 0.12 * ry, rx * 0.20, ry * 0.34);
                drawCup(cx + rx * 1.04, 0.12 * ry, rx * 0.20, ry * 0.34);
            }
        }

        // 8. Sokak Kova Şapka (Bucket Hat)
        static _bucket(ctx, rig, h, pal, acc) {
            const rx = h.rx, ry = h.ry, cx = h.cx;
            const brimY = -0.40 * ry;
            const brim = c => {
                c.moveTo(cx - rx * 1.38, brimY + 0.18 * ry);
                c.quadraticCurveTo(cx - rx * 1.18, brimY - 0.14 * ry, cx - rx * 0.94, brimY - 0.10 * ry);
                c.lineTo(cx + rx * 0.94, brimY - 0.10 * ry);
                c.quadraticCurveTo(cx + rx * 1.18, brimY - 0.14 * ry, cx + rx * 1.38, brimY + 0.18 * ry);
                c.quadraticCurveTo(cx, brimY + 0.32 * ry, cx - rx * 1.38, brimY + 0.18 * ry);
                c.closePath();
            };
            _paint(ctx, rig, brim, pal, 0.65);
            const crown = c => {
                c.moveTo(cx - rx * 0.96, brimY - 0.04 * ry);
                c.lineTo(cx - rx * 0.84, -1.16 * ry);
                c.quadraticCurveTo(cx, -1.28 * ry, cx + rx * 0.84, -1.16 * ry);
                c.lineTo(cx + rx * 0.96, brimY - 0.04 * ry);
                c.closePath();
            };
            _paint(ctx, rig, crown, pal);
            ctx.strokeStyle = acc.base; ctx.lineWidth = 1.15;
            ctx.beginPath();
            ctx.moveTo(cx - rx * 0.94, brimY - 0.10 * ry);
            ctx.quadraticCurveTo(cx, brimY + 0.02 * ry, cx + rx * 0.94, brimY - 0.10 * ry);
            ctx.stroke();
        }

        // 9. Fransız Bere (Yana Yatık)
        static _beret(ctx, rig, h, pal, acc) {
            const rx = h.rx, ry = h.ry, cx = h.cx;
            const beret = c => {
                c.ellipse(cx - 0.14 * rx, -0.78 * ry, rx * 1.18, 0.44 * ry, -0.18, 0, Math.PI * 2);
            };
            _paint(ctx, rig, beret, pal);
            ctx.strokeStyle = acc.base; ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(cx - 0.24 * rx, -1.18 * ry);
            ctx.lineTo(cx - 0.32 * rx, -1.36 * ry);
            ctx.stroke();
        }

        // 10. Prenses / Kral Tacı (5 Dişli Altın & Mücevherli)
        static _crown(ctx, rig, h, pal, acc) {
            const rx = h.rx * 0.78, ry = h.ry, cx = h.cx;
            const baseY = -0.68 * ry, topY = -1.36 * ry;
            const body = c => {
                c.moveTo(cx - rx, baseY);
                c.lineTo(cx - rx * 1.06, topY + 0.16 * ry);
                c.lineTo(cx - rx * 0.52, -0.96 * ry);
                c.lineTo(cx, topY);
                c.lineTo(cx + rx * 0.52, -0.96 * ry);
                c.lineTo(cx + rx * 1.06, topY + 0.16 * ry);
                c.lineTo(cx + rx, baseY);
                c.quadraticCurveTo(cx, baseY + 0.14 * ry, cx - rx, baseY);
                c.closePath();
            };
            _paint(ctx, rig, body, pal, 0.65);
            // Mücevherler
            ctx.fillStyle = acc.base;
            ctx.beginPath(); ctx.arc(cx, baseY - 0.14 * ry, 0.13 * rx, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath(); ctx.arc(cx - rx * 0.55, baseY - 0.12 * ry, 0.09 * rx, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(cx + rx * 0.55, baseY - 0.12 * ry, 0.09 * rx, 0, Math.PI * 2); ctx.fill();
        }

        // 11. EN 397 İSG Güvenlik Bareti — K2 (K2Head.drawConstructionHardhat) ile birebir aynı
        // 8 yönlü 3D kask kubbesi, tepe darbe kaburgası, 360° siperlik/ense koruma ve İSG yeşil haç amblemi
        static _hardhat(ctx, rig, h, item, pal, acc) {
            const v = h.view;
            const id = String((item && item.id) || 'baret_sari');
            const isProfile = (v === 'side');
            const isDiagonal = (v === 'frontDiag' || v === 'backDiag');
            const isBack = (v === 'back' || v === 'backDiag');

            // K2 ile birebir aynı 6 baret renk paleti
            let baretCol = '#facc15', baretHigh = '#fef08a', baretShadow = '#ca8a04', visorColor = '#eab308';
            if (id.includes('beyaz')) {
                baretCol = '#f8fafc'; baretHigh = '#ffffff'; baretShadow = '#94a3b8'; visorColor = '#cbd5e1';
            } else if (id.includes('turuncu')) {
                baretCol = '#f97316'; baretHigh = '#fed7aa'; baretShadow = '#c2410c'; visorColor = '#ea580c';
            } else if (id.includes('mavi')) {
                baretCol = '#0284c7'; baretHigh = '#7dd3fc'; baretShadow = '#0369a1'; visorColor = '#0284c7';
            } else if (id.includes('kirmizi')) {
                baretCol = '#dc2626'; baretHigh = '#fca5a5'; baretShadow = '#991b1b'; visorColor = '#b91c1c';
            } else if (id.includes('yesil')) {
                baretCol = '#16a34a'; baretHigh = '#86efac'; baretShadow = '#15803d'; visorColor = '#15803d';
            }

            if (item && item.isCustomColor) {
                baretCol = item.color;
                baretHigh = rig.style.shade(item.color, 44);
                baretShadow = rig.style.shade(item.color, -52);
                visorColor = rig.style.shade(item.color, -14);
            }

            // K2 kafa merkezine (-2.5, r=9.8) göre oranlı ölçek + K4C alın/göz hizası (gözleri asla kapatmaz)
            const sx = (h.rx || 9.7) / 9.8;
            const sy = (h.ry || 9.5) / 9.5;
            const dy = (isProfile ? 2.2 : (isBack && !isDiagonal ? 1.8 : 1.7)) * sy;

            ctx.save();
            ctx.translate(0, dy);
            ctx.scale(sx, sy);

            if (isProfile) {
                // 1. Yan Profil Açısı: Kafayı alından enseye saran K2 anatomik baret formu
                const domeGrad = ctx.createLinearGradient(-10, -18, 8, -4);
                domeGrad.addColorStop(0, baretHigh);
                domeGrad.addColorStop(0.35, baretCol);
                domeGrad.addColorStop(1, baretShadow);

                const drawDomePath = () => {
                    ctx.beginPath();
                    ctx.moveTo(8.0, -5.2);
                    ctx.bezierCurveTo(6.0, -12.5, 2.0, -16.8, -2.0, -16.8);
                    ctx.bezierCurveTo(-7.5, -16.8, -11.8, -11.5, -11.8, -2.5);
                    ctx.lineTo(-11.8, -1.8);
                    ctx.quadraticCurveTo(-2.5, -5.8, 8.0, -5.2);
                    ctx.closePath();
                };

                ctx.fillStyle = domeGrad;
                ctx.strokeStyle = baretShadow;
                ctx.lineWidth = 0.8;
                drawDomePath();
                ctx.fill();
                ctx.stroke();

                // Kubbe alt hacim gölgesi
                const underGrad = ctx.createLinearGradient(0, -16, 0, -2);
                underGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
                underGrad.addColorStop(0.7, 'rgba(0,0,0,0)');
                underGrad.addColorStop(1, rig.style.shade(baretShadow, 0, 0.36));
                ctx.fillStyle = underGrad;
                drawDomePath();
                ctx.fill();

                // 360° Koruyucu Kenar & Ön Vizör / Peak
                const visorGrad = ctx.createLinearGradient(-11, -2, 12, -4);
                visorGrad.addColorStop(0, baretShadow);
                visorGrad.addColorStop(0.5, baretCol);
                visorGrad.addColorStop(1, baretHigh);
                ctx.fillStyle = visorGrad;
                ctx.strokeStyle = baretShadow;
                ctx.lineWidth = 0.75;
                ctx.beginPath();
                ctx.moveTo(-12.4, -1.6);
                ctx.quadraticCurveTo(-2.5, -5.8, 7.8, -5.2);
                ctx.quadraticCurveTo(10.5, -5.0, 12.2, -4.5);
                ctx.quadraticCurveTo(12.6, -3.8, 11.8, -3.4);
                ctx.quadraticCurveTo(9.5, -3.8, 7.2, -4.2);
                ctx.quadraticCurveTo(-2.5, -4.8, -12.4, -0.6);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // Tepe Darbe Kaburgası (Crown Rib)
                ctx.fillStyle = baretHigh;
                ctx.strokeStyle = baretShadow;
                ctx.lineWidth = 0.6;
                ctx.beginPath();
                ctx.moveTo(4.5, -12.2);
                ctx.bezierCurveTo(1.5, -17.8, -2.5, -17.8, -5.8, -15.5);
                ctx.lineTo(-5.4, -14.6);
                ctx.bezierCurveTo(-2.5, -16.8, 1.2, -16.8, 4.0, -11.6);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // İSG Yeşil Haç Amblemi
                ctx.save();
                ctx.translate(6.6, -9.2);
                ctx.rotate(0.24);
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(-2.2, -1.5, 4.4, 2.8);
                ctx.fillStyle = '#16a34a';
                ctx.fillRect(-0.6, -1.2, 1.2, 2.2);
                ctx.fillRect(-1.6, -0.7, 3.2, 1.2);
                ctx.restore();

            } else if (isDiagonal) {
                // 2. Çapraz Açı (3/4 Görünüm — sol yönler renderer'ın scale(-1,1) aynalamasıyla otomatik simetrik)
                ctx.fillStyle = visorColor;
                ctx.strokeStyle = baretShadow;
                ctx.lineWidth = 0.75;
                ctx.beginPath();
                ctx.ellipse(1.0, -6.5, 13.8, 2.85, 0.06, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                const domeGrad = ctx.createLinearGradient(-8, -17, 8, -6);
                domeGrad.addColorStop(0, baretHigh);
                domeGrad.addColorStop(0.4, baretCol);
                domeGrad.addColorStop(1, baretShadow);
                ctx.fillStyle = domeGrad;
                ctx.beginPath();
                ctx.ellipse(-0.4, -7.5, 11.4, 9.4, 0, Math.PI, 0, false);
                ctx.lineTo(11.0, -6.2);
                ctx.lineTo(-11.8, -5.8);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = baretHigh;
                ctx.beginPath();
                ctx.roundRect(0.6 - 1.5, -17.2, 3.0, 9.2, 1.2);
                ctx.fill();
                ctx.stroke();

                if (!isBack) {
                    const embX = 4.2;
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(embX - 2.2, -11.2, 4.4, 2.6);
                    ctx.fillStyle = '#16a34a';
                    ctx.fillRect(embX - 0.6, -10.8, 1.2, 1.8);
                    ctx.fillRect(embX - 1.5, -10.3, 3.0, 0.8);
                }

            } else if (isBack) {
                // 3. Tam Sırt Görünümü
                ctx.fillStyle = visorColor;
                ctx.strokeStyle = baretShadow;
                ctx.lineWidth = 0.75;
                ctx.beginPath();
                ctx.ellipse(0, -6.2, 13.5, 3.0, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                const domeGrad = ctx.createLinearGradient(0, -17, 0, -5);
                domeGrad.addColorStop(0, baretHigh);
                domeGrad.addColorStop(0.45, baretCol);
                domeGrad.addColorStop(1, baretShadow);
                ctx.fillStyle = domeGrad;
                ctx.beginPath();
                ctx.ellipse(0, -7.2, 10.6, 9.4, 0, Math.PI, 0, false);
                ctx.lineTo(10.6, -5.8);
                ctx.lineTo(-10.6, -5.8);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = baretHigh;
                ctx.beginPath();
                ctx.roundRect(-1.5, -17.0, 3.0, 9.5, 1.2);
                ctx.fill();
                ctx.stroke();

            } else {
                // 4. Tam Ön Görünüm
                ctx.fillStyle = visorColor;
                ctx.strokeStyle = baretShadow;
                ctx.lineWidth = 0.75;
                ctx.beginPath();
                ctx.ellipse(0, -6.5, 13.5, 2.75, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                const domeGrad = ctx.createLinearGradient(0, -17, 0, -5);
                domeGrad.addColorStop(0, baretHigh);
                domeGrad.addColorStop(0.45, baretCol);
                domeGrad.addColorStop(1, baretShadow);
                ctx.fillStyle = domeGrad;
                ctx.beginPath();
                ctx.ellipse(0, -7.5, 10.4, 9.4, 0, Math.PI, 0, false);
                ctx.lineTo(10.4, -6.0);
                ctx.lineTo(-10.4, -6.0);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = baretHigh;
                ctx.beginPath();
                ctx.roundRect(-1.5, -17.2, 3.0, 9.4, 1.2);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = '#ffffff';
                ctx.fillRect(-2.2, -11.2, 4.4, 2.6);
                ctx.fillStyle = '#16a34a';
                ctx.fillRect(-0.6, -10.8, 1.2, 1.8);
                ctx.fillRect(-1.5, -10.3, 3.0, 0.8);
            }

            ctx.restore();
        }
    }

    global.HatEngine = HatEngine;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = HatEngine;
    }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
