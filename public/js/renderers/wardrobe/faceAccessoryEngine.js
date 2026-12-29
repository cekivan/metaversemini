// public/js/renderers/wardrobe/faceAccessoryEngine.js
// Evrensel Yüz Aksesuarları, Gözlük (Optika) & Sakal/Makyaj Motoru (Universal Head Contract v2)
// Tüm konumlar rig.head (rx, ry, botY, cx, view, face: { eyes, mouth, nose, blush }) oranlarından hesaplanır.
// K4C ve gelecekteki tüm karakterler yüz aksesuarlarını tek satırda otomatik giyer.
(function (global) {
    'use strict';

    const FACE_CATALOG = {
        // Optika & Gardırop Gözlükleri (9)
        sunglasses:          { kind: 'wayfarer', layer: 'over', color: '#0f172a', frame: '#18181b' },
        sunglasses_retro:    { kind: 'wayfarer', layer: 'over', color: '#0f172a', frame: '#1e293b' },
        sunglasses_aviator:  { kind: 'aviator',  layer: 'over', color: '#0284c7', frame: '#eab308' },
        sunglasses_cateye:   { kind: 'cateye',   layer: 'over', color: '#18181b', frame: '#b91c1c' },
        sunglasses_cyber:    { kind: 'cyber',    layer: 'over', color: '#00f3ff', frame: '#0f172a' },
        sunglasses_lennon:   { kind: 'lennon',   layer: 'over', color: '#facc15', frame: '#ca8a04' },
        sunglasses_polar:    { kind: 'polar',    layer: 'over', color: '#38bdf8', frame: '#e2e8f0' },
        sunglasses_star:     { kind: 'star',     layer: 'over', color: '#ec4899', frame: '#fbcfe8' },
        sunglasses_pixel:    { kind: 'pixel',    layer: 'over', color: '#0f172a', frame: '#020617' },
        // Sakal, Bıyık & Peçe (4)
        mustache:            { kind: 'mustache', layer: 'skin', color: '#1e1e1e' },
        beard:               { kind: 'beard',    layer: 'skin', color: '#26150b' },
        viking_beard:        { kind: 'viking',   layer: 'chin', color: '#26150b', accent: '#eab308' },
        goth_face_veil:      { kind: 'veil',     layer: 'over', color: '#18181b' },
        // K2 Yüz Efektleri (3)
        shadow_stubble_scar: { kind: 'stubble_scar', layer: 'skin', color: '#26150b' },
        cute_blush_freckles: { kind: 'blush_freck',  layer: 'skin', color: '#f472b6' },
        goth_eyeliner_heart: { kind: 'goth_liner',   layer: 'skin', color: '#18181b' }
    };

    function _hexOrDefault(val, def) {
        if (val && val !== 'original' && val !== 'none' && typeof val === 'string' && val.startsWith('#')) return val;
        return def;
    }

    function _starPath(ctx, cx, cy, rOuter, rInner) {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
            const ang = -Math.PI * 0.5 + i * (Math.PI / 5);
            const r = (i % 2 === 0) ? rOuter : rInner;
            const px = cx + Math.cos(ang) * r;
            const py = cy + Math.sin(ang) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
    }

    class FaceAccessoryEngine {
        static resolve(id, colorOverride) {
            if (!id || id === 'none') return null;
            let key = String(id);
            if (key.startsWith('faces_')) key = key.slice(6);
            const spec = FACE_CATALOG[key];
            if (!spec) return null;
            return {
                id: key,
                kind: spec.kind,
                layer: spec.layer,
                color: _hexOrDefault(colorOverride, spec.color),
                frame: spec.frame || '#18181b',
                accent: spec.accent || '#facc15'
            };
        }

        /**
         * layer = 'skin' (kafa içi kırpılmış — sakal/bıyık/allık/eyeliner)
         *       | 'chin' (çene altına sarkan — viking sakalı)
         *       | 'over' (perçem/kaş üstü — tüm gözlükler & gotik peçe)
         */
        static draw(ctx, rig, item, layer) {
            if (!ctx || !rig || !rig.head || !item || item.layer !== layer) return;
            const h = rig.head;
            const v = h.view;
            if (v === 'back' || v === 'backDiag') return;
            const F = h.face;
            if (!F || !F.eyes || F.eyes.length === 0) return;

            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            switch (item.kind) {
                case 'wayfarer':
                case 'aviator':
                case 'cateye':
                case 'cyber':
                case 'lennon':
                case 'polar':
                case 'star':
                case 'pixel':
                    this._eyewear(ctx, h, F, item);
                    break;
                case 'veil':
                    this._veil(ctx, h, F, item);
                    break;
                case 'mustache':
                    this._mustache(ctx, h, F, item);
                    break;
                case 'beard':
                    this._beard(ctx, h, F, item);
                    break;
                case 'viking':
                    this._viking(ctx, h, F, item);
                    break;
                case 'stubble_scar':
                    this._stubbleScar(ctx, h, F, item);
                    break;
                case 'blush_freck':
                    this._blushFreckles(ctx, h, F, item);
                    break;
                case 'goth_liner':
                    this._gothLiner(ctx, h, F, item);
                    break;
            }
            ctx.restore();
        }

        // --- 1. TÜM OPTİKA & GARDIROP GÖZLÜKLERİ (9 Model) ---
        static _eyewear(ctx, h, F, item) {
            const v = h.view;
            const eyes = F.eyes;
            const eyeY = eyes[0].y;
            const earX = v === 'side' ? (h.cx - 0.14 * h.rx) : (h.cx - 0.94 * h.rx);

            // Siber tek parça neon vizör
            if (item.kind === 'cyber') {
                const x0 = v === 'side' ? eyes[0].x - 2.4 : eyes[0].x - 3.6;
                const x1 = v === 'side' ? eyes[0].x + 2.8 : eyes[eyes.length - 1].x + 3.4;
                // Yan sap
                if (v === 'side' || v === 'frontDiag') {
                    ctx.strokeStyle = item.frame; ctx.lineWidth = 1.5;
                    ctx.beginPath(); ctx.moveTo(x0, eyeY - 0.3); ctx.lineTo(earX, eyeY + 0.5); ctx.stroke();
                }
                ctx.fillStyle = item.frame;
                ctx.beginPath(); ctx.roundRect(x0 - 0.6, eyeY - 2.5, (x1 - x0) + 1.2, 4.9, 1.4); ctx.fill();
                ctx.fillStyle = item.color;
                ctx.globalAlpha = 0.85;
                ctx.beginPath(); ctx.roundRect(x0, eyeY - 1.9, x1 - x0, 3.7, 1.0); ctx.fill();
                ctx.globalAlpha = 1;
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.7;
                ctx.beginPath(); ctx.moveTo(x0 + 1.2, eyeY - 0.9); ctx.lineTo(x1 - 1.4, eyeY - 0.9); ctx.stroke();
                return;
            }

            // Yan gözlük sapı (çapraz & yan açıda kulağa uzanır)
            if (v === 'side' || v === 'frontDiag') {
                const anchorEye = eyes[0];
                ctx.strokeStyle = item.frame;
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.moveTo(anchorEye.x - 2.4 * anchorEye.s, eyeY - 0.6);
                ctx.lineTo(earX, eyeY + 0.6);
                ctx.stroke();
            }

            // Burun köprüsü (2 göz varken)
            if (eyes.length >= 2) {
                const eL = eyes[0], eR = eyes[1];
                ctx.strokeStyle = item.frame;
                ctx.lineWidth = item.kind === 'pixel' ? 1.5 : 1.05;
                ctx.beginPath();
                ctx.moveTo(eL.x + 2.4 * eL.s, eyeY - 0.6);
                ctx.lineTo(eR.x - 2.4 * eR.s, eyeY - 0.6);
                ctx.stroke();
                if (item.kind === 'aviator') {
                    ctx.lineWidth = 0.7;
                    ctx.beginPath();
                    ctx.moveTo(eL.x + 2.0 * eL.s, eyeY - 1.9);
                    ctx.lineTo(eR.x - 2.0 * eR.s, eyeY - 1.9);
                    ctx.stroke();
                }
            }

            // Her göz için cam + çerçeve
            for (let i = 0; i < eyes.length; i++) {
                const e = eyes[i];
                const sx = Math.max(0.58, e.s);
                ctx.save();
                ctx.translate(e.x, e.y);
                ctx.scale(sx, 1);

                if (item.kind === 'lennon') {
                    ctx.fillStyle = item.color; ctx.globalAlpha = 0.72;
                    ctx.beginPath(); ctx.arc(0, 0, 2.75, 0, Math.PI * 2); ctx.fill();
                    ctx.globalAlpha = 1;
                    ctx.strokeStyle = item.frame; ctx.lineWidth = 0.85; ctx.stroke();
                    ctx.fillStyle = 'rgba(255,255,255,0.45)';
                    ctx.beginPath(); ctx.arc(-0.9, -0.9, 0.75, 0, Math.PI * 2); ctx.fill();
                } else if (item.kind === 'aviator') {
                    ctx.fillStyle = item.color; ctx.globalAlpha = 0.82;
                    ctx.beginPath();
                    ctx.moveTo(-2.9, -1.7);
                    ctx.lineTo(2.9, -1.7);
                    ctx.quadraticCurveTo(3.2, 2.5, 0.6, 2.8);
                    ctx.quadraticCurveTo(-2.7, 2.6, -2.9, -1.7);
                    ctx.closePath();
                    ctx.fill();
                    ctx.globalAlpha = 1;
                    ctx.strokeStyle = item.frame; ctx.lineWidth = 0.85; ctx.stroke();
                    ctx.strokeStyle = 'rgba(255,255,255,0.48)'; ctx.lineWidth = 0.65;
                    ctx.beginPath(); ctx.moveTo(-1.6, -0.8); ctx.lineTo(-0.4, 0.9); ctx.stroke();
                } else if (item.kind === 'cateye') {
                    const out = (e.side >= 0) ? 1 : -1;
                    ctx.fillStyle = item.color;
                    ctx.beginPath();
                    ctx.moveTo(-2.8 * out, -1.3);
                    ctx.lineTo(3.5 * out, -2.5);
                    ctx.quadraticCurveTo(2.7 * out, 2.2, 0, 2.1);
                    ctx.quadraticCurveTo(-2.6 * out, 1.9, -2.8 * out, -1.3);
                    ctx.closePath();
                    ctx.fill();
                    ctx.strokeStyle = item.frame; ctx.lineWidth = 1.15; ctx.stroke();
                } else if (item.kind === 'star') {
                    _starPath(ctx, 0, 0, 3.4, 1.55);
                    ctx.fillStyle = item.color; ctx.globalAlpha = 0.85; ctx.fill();
                    ctx.globalAlpha = 1;
                    ctx.strokeStyle = item.frame; ctx.lineWidth = 0.85; ctx.stroke();
                } else if (item.kind === 'pixel') {
                    ctx.fillStyle = item.color;
                    ctx.fillRect(-3.1, -1.8, 6.2, 1.4);
                    ctx.fillRect(-2.6, -0.4, 5.2, 1.4);
                    ctx.fillRect(-1.8, 1.0, 3.6, 1.0);
                    // İkonik beyaz piksel parıltıları
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(-2.1, -1.2, 0.9, 0.8);
                    ctx.fillRect(-0.9, -0.4, 0.9, 0.8);
                } else if (item.kind === 'polar') {
                    ctx.fillStyle = item.color; ctx.globalAlpha = 0.84;
                    ctx.beginPath(); ctx.roundRect(-3.1, -2.2, 6.2, 4.4, 1.4); ctx.fill();
                    ctx.globalAlpha = 1;
                    ctx.strokeStyle = item.frame; ctx.lineWidth = 1.15; ctx.stroke();
                    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.8;
                    ctx.beginPath(); ctx.moveTo(-1.8, -1.1); ctx.lineTo(0.8, 1.2); ctx.stroke();
                } else {
                    // Classic Wayfarer / Retro
                    ctx.fillStyle = item.color;
                    ctx.beginPath(); ctx.roundRect(-3.0, -2.0, 6.0, 4.1, [0.9, 0.9, 1.8, 1.8]); ctx.fill();
                    ctx.strokeStyle = item.frame; ctx.lineWidth = 0.95; ctx.stroke();
                    ctx.strokeStyle = 'rgba(255,255,255,0.42)'; ctx.lineWidth = 0.7;
                    ctx.beginPath(); ctx.moveTo(-1.7, -1.0); ctx.lineTo(-0.3, 0.9); ctx.stroke();
                }
                ctx.restore();
            }
        }

        // --- 2. GOTİK DANTEL PEÇE ---
        static _veil(ctx, h, F, item) {
            const v = h.view;
            const y0 = F.eyes[0].y - 3.0;
            const y1 = F.mouth.y + 0.8;
            const xL = v === 'side' ? (h.cx + 1.5) : (h.cx - h.rx * 0.92);
            const xR = v === 'side' ? (h.cx + h.rx * 1.02) : (h.cx + h.rx * 0.92);
            ctx.fillStyle = item.color;
            ctx.globalAlpha = 0.36;
            ctx.beginPath();
            ctx.moveTo(xL, y0);
            ctx.lineTo(xR, y0);
            ctx.quadraticCurveTo(xR - 0.5, y1, (xL + xR) * 0.5, y1 + 1.1);
            ctx.quadraticCurveTo(xL + 0.5, y1, xL, y0);
            ctx.closePath();
            ctx.fill();
            ctx.globalAlpha = 0.55;
            ctx.strokeStyle = item.color; ctx.lineWidth = 0.45;
            for (let gx = xL + 1.8; gx < xR - 1; gx += 2.4) {
                ctx.beginPath(); ctx.moveTo(gx, y0); ctx.lineTo(gx - 1.5, y1); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(gx - 1.5, y0); ctx.lineTo(gx, y1); ctx.stroke();
            }
        }

        // --- 3. BIYIK ---
        static _mustache(ctx, h, F, item) {
            const m = F.mouth;
            const mx = m.x, my = m.y - 1.35, s = Math.max(0.6, m.s);
            ctx.fillStyle = item.color;
            ctx.beginPath();
            ctx.moveTo(mx, my - 0.4);
            ctx.quadraticCurveTo(mx - 2.1 * s, my - 1.2, mx - 3.8 * s, my + 0.6);
            ctx.quadraticCurveTo(mx - 2.2 * s, my + 1.3, mx, my + 0.5);
            ctx.quadraticCurveTo(mx + 2.2 * s, my + 1.3, mx + 3.8 * s, my + 0.6);
            ctx.quadraticCurveTo(mx + 2.1 * s, my - 1.2, mx, my - 0.4);
            ctx.closePath();
            ctx.fill();
        }

        // --- 4. TAM SAKAL ---
        static _beard(ctx, h, F, item) {
            const v = h.view, m = F.mouth;
            const rx = h.rx, bot = h.botY;
            ctx.fillStyle = item.color;
            ctx.beginPath();
            if (v === 'side') {
                ctx.moveTo(h.cx + 0.6, 2.2);
                ctx.quadraticCurveTo(m.x + 1.6, m.y + 0.5, m.x + 0.8, bot + 0.6);
                ctx.quadraticCurveTo(h.cx + 1.8, bot + 0.8, h.cx - 0.4, bot - 1.2);
                ctx.closePath();
            } else {
                const xL = h.cx - rx * 0.88, xR = h.cx + rx * 0.88;
                ctx.moveTo(xL, 2.0);
                ctx.quadraticCurveTo(xL + 1.2, bot + 1.0, m.x, bot + 1.2);
                ctx.quadraticCurveTo(xR - 1.2, bot + 1.0, xR, 2.0);
                ctx.quadraticCurveTo(m.x + 3.2, m.y + 0.2, m.x, m.y + 1.4);
                ctx.quadraticCurveTo(m.x - 3.2, m.y + 0.2, xL, 2.0);
                ctx.closePath();
            }
            ctx.fill();
            this._mustache(ctx, h, F, item);
        }

        // --- 5. ÖRGÜLÜ VİKİNG SAKALI (Çene Altına Sarkan) ---
        static _viking(ctx, h, F, item) {
            const v = h.view, m = F.mouth, bot = h.botY;
            this._beard(ctx, h, F, item);
            const bx = v === 'side' ? m.x - 0.6 : m.x;
            ctx.fillStyle = item.color;
            ctx.beginPath();
            ctx.moveTo(bx - 3.2 * m.s, bot - 1.5);
            ctx.quadraticCurveTo(bx - 2.6 * m.s, bot + 4.2, bx, bot + 6.4);
            ctx.quadraticCurveTo(bx + 2.6 * m.s, bot + 4.2, bx + 3.2 * m.s, bot - 1.5);
            ctx.closePath();
            ctx.fill();
            // Altın örgü halkası
            ctx.fillStyle = item.accent;
            ctx.fillRect(bx - 1.6 * m.s, bot + 2.6, 3.2 * m.s, 1.3);
        }

        // --- 6. YARA İZİ & KİRLİ SAKAL ---
        static _stubbleScar(ctx, h, F, item) {
            const m = F.mouth, bot = h.botY;
            ctx.fillStyle = item.color;
            ctx.globalAlpha = 0.26;
            ctx.beginPath();
            ctx.ellipse(m.x, bot - 2.2, 6.2 * m.s, 3.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
            const e = F.eyes[0];
            ctx.strokeStyle = '#991b1b'; ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(e.x - 1.2, e.y - 2.5);
            ctx.lineTo(e.x + 1.4, e.y + 3.2);
            ctx.stroke();
        }

        // --- 7. ANİME ALLIK & ÇİLLER ---
        static _blushFreckles(ctx, h, F, item) {
            F.blush.forEach(b => {
                ctx.fillStyle = item.color;
                ctx.globalAlpha = 0.34;
                ctx.beginPath(); ctx.ellipse(b.x, b.y, 2.4 * b.s, 1.35, 0, 0, Math.PI * 2); ctx.fill();
                ctx.globalAlpha = 0.72;
                ctx.fillStyle = '#92400e';
                [[-0.9, -0.2], [0.1, 0.3], [1.0, -0.1]].forEach(([dx, dy]) => {
                    ctx.beginPath(); ctx.arc(b.x + dx * b.s, b.y + dy, 0.34, 0, Math.PI * 2); ctx.fill();
                });
            });
        }

        // --- 8. GOTİK EYELİNER & KALP ---
        static _gothLiner(ctx, h, F, item) {
            ctx.strokeStyle = item.color; ctx.lineWidth = 0.9;
            F.eyes.forEach(e => {
                const dir = e.side >= 0 ? 1 : -1;
                ctx.beginPath();
                ctx.moveTo(e.x + dir * 1.4 * e.s, e.y - 1.0);
                ctx.lineTo(e.x + dir * 3.1 * e.s, e.y - 1.9);
                ctx.stroke();
            });
            const b = F.blush[0];
            if (b) {
                ctx.fillStyle = item.color;
                ctx.beginPath();
                ctx.arc(b.x - 0.45, b.y - 0.2, 0.52, 0, Math.PI * 2);
                ctx.arc(b.x + 0.45, b.y - 0.2, 0.52, 0, Math.PI * 2);
                ctx.lineTo(b.x, b.y + 0.85);
                ctx.closePath();
                ctx.fill();
            }
        }
    }

    global.FaceAccessoryEngine = FaceAccessoryEngine;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = FaceAccessoryEngine;
    }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
