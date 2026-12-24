// public/js/renderers/k3c/k3cHeadAdapter.js
// Karakter 3C (Claude deneme kopyası) — Kafa, Boyun, Saç, Yüz İfadesi & Bakış Adaptörü
// K2Head modülünü DEĞİŞTİRMEDEN kullanır. Farklar (K3'e göre):
//  1. Saç iki katmanda: uzun saçın omza/sırta inen kısmı gövdenin ARKASINDA (hairBack),
//     kafa üstü/kâkül/yan tutamlar gövdenin önünde. (Hime Cut'ın gövde önündeki gri kutusu biter.)
//  2. Boyun 1 birim uzun (yaka/kolye için görünür boyun).
//  3. Yüz ifadeleri: p.expression = 'mutlu' | 'saskin' | 'kizgin' | 'uzgun' | 'utangac' | 'goz_kirp'
//  4. Bakış: options.lookAt = { x, y } (avatar yerel birimi) → göz bebekleri + baş o yöne hafif döner.
(function (global) {
    'use strict';

    const NECK_EXTRA = 1.0;
    const EXPRESSIONS = ['mutlu', 'saskin', 'kizgin', 'uzgun', 'utangac', 'goz_kirp'];

    class K3CHeadAdapter {
        static _resolveK2Head() {
            if (global.K2Head && typeof global.K2Head.drawSkeletalHead === 'function') return global.K2Head;
            if (global.Karakter2Renderer && typeof global.Karakter2Renderer.drawSkeletalHead === 'function') return global.Karakter2Renderer;
            if (typeof require === 'function') {
                try {
                    const mod = require('../k2/k2Head');
                    if (mod && typeof mod.drawSkeletalHead === 'function') return mod;
                } catch (_) {}
            }
            return null;
        }

        static get EXPRESSIONS() { return EXPRESSIONS.slice(); }

        /** Bakış hedefinden göz/baş kayması (ayna yönünde X ters çevrilir) */
        static _gaze(pose, options) {
            let lx = pose.lookShiftX || 0;
            let ly = (options && options.lookShiftY) || 0;
            let turn = 0;
            const la = options && options.lookAt;
            if (la && typeof la.x === 'number' && typeof la.y === 'number') {
                const head = pose.bones.head;
                const dx = (pose.isLeft ? -la.x : la.x) - head.x;
                const dy = la.y - head.y;
                const clamp = (v, a) => Math.max(-a, Math.min(a, v));
                lx = clamp(dx / 22, -1.3, 1.3);
                ly = clamp(dy / 30, -0.9, 0.9);
                turn = lx;
            }
            return { lx, ly, turn };
        }

        /** Kafa yerel koordinat sistemine geçer (K2 kafası: merkez (0,-2.5) r 9.8, çene y≈7, boyun 6..9.8) */
        static _enterHeadFrame(ctx, pose, options, gaze) {
            const neck = pose.bones.neckBase;
            const headScale = (options && options.headScale) ? options.headScale : 1.0;
            const pivot = 9.4 + NECK_EXTRA;
            const headTilt = pose.bodyLean * 0.55 + (!pose.isMoving ? (pose.lookShiftX || 0) * 0.016 : 0) + gaze.turn * 0.035;
            ctx.translate(neck.x + gaze.turn * 0.35, neck.y - pivot);
            if (headTilt !== 0) {
                ctx.translate(0, pivot);
                ctx.rotate(headTilt);
                ctx.translate(0, -pivot);
            }
            if (headScale !== 1.0) {
                ctx.translate(0, pivot);
                ctx.scale(headScale, headScale);
                ctx.translate(0, -pivot);
            }
        }

        static _splitsHair(pose) {
            // Arkadan bakışta saç sırtın ÖNÜNDE, profilde ense/sırt üstünde kalmalı → bölme yok
            return !pose.isBack && !pose.isProfile;
        }

        /**
         * Gövdenin arkasında kalan saç katmanı (yalnızca önden / ön çapraz bakışta)
         */
        static drawHairBack(ctx, pose, p = {}, options = {}) {
            if (!this._splitsHair(pose)) return false;
            const K2H = this._resolveK2Head();
            if (!K2H || typeof K2H.drawSkeletalHair !== 'function') return false;
            const gaze = this._gaze(pose, options);
            ctx.save();
            this._enterHeadFrame(ctx, pose, options, gaze);
            const hairType = (p && (p.hair || (p.avatar && p.avatar.hair))) || '';
            if (hairType === 'hair_k2_hime_cut' || hairType === 'hats_hair_k2_hime_cut') {
                // K2 Hime Cut arka saçı önden yarı saydam bir kutu olarak çiziyor (gri görünüyordu).
                // K3C: omuzlara inen küt kesim arka saç paneli saç renginde, opak çizilir.
                this._drawSolidBackHair(ctx, p, pose);
            }
            K2H.drawSkeletalHair(ctx, p, pose.effFacing, pose.isBack, pose.isProfile, pose.metrics.isFemale);
            ctx.restore();
            return true;
        }

        static _hairColor(p) {
            const c = p && (p.hairColor || p.hatColor);
            return (c && c !== 'original' && c[0] === '#') ? c : '#26150b';
        }

        static _shade(hex, amt) {
            const n = parseInt(hex.slice(1), 16);
            if (Number.isNaN(n) || hex.length !== 7) return hex;
            const f = v => Math.max(0, Math.min(255, v + amt));
            return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
        }

        static _drawSolidBackHair(ctx, p, pose) {
            const col = this._hairColor(p);
            const shift = pose.isDiagonal ? 0.8 : 0;
            const g = ctx.createLinearGradient(0, -4, 0, 13);
            g.addColorStop(0, this._shade(col, -10));
            g.addColorStop(1, this._shade(col, -28));
            ctx.save();
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(-9.9 + shift, -4);
            ctx.lineTo(9.9 + shift, -4);
            ctx.lineTo(10.2 + shift, 12.0);
            ctx.quadraticCurveTo(10.2 + shift, 12.9, 9.3 + shift, 12.9);
            ctx.lineTo(-9.3 + shift, 12.9);
            ctx.quadraticCurveTo(-10.2 + shift, 12.9, -10.2 + shift, 12.0);
            ctx.closePath();
            ctx.fill();
            // Düz saç telleri
            ctx.strokeStyle = 'rgba(255,255,255,0.10)';
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            [-8.2, 8.2].forEach(x => { ctx.moveTo(x + shift, 1); ctx.lineTo(x + shift, 11.8); });
            ctx.stroke();
            ctx.restore();
        }

        /**
         * Ön katman: boyun + kafa + (kırpılmış) saç + yüz/ifade
         */
        static draw(ctx, pose, p = {}, options = {}) {
            const K2H = this._resolveK2Head();
            if (!K2H) return false;

            const m = pose.metrics;
            const skinColor = (p && p.skinColor) || '#ffd1a4';
            const isFemale = m.isFemale;
            const isTalking = !!(p && p.isTalking);
            const blinkProgress = pose.blinkProgress || 0;
            const smokeState = (options && options.smokeState) || null;
            const gaze = this._gaze(pose, options);

            ctx.save();
            this._enterHeadFrame(ctx, pose, options, gaze);

            // 1. Uzatılmış boyun: K2 boynu bir kez NECK_EXTRA aşağıda, bir kez yerinde çizilir (aynı stil, dikişsiz)
            ctx.save();
            ctx.translate(0, NECK_EXTRA);
            K2H.drawSkeletalNeck(ctx, p, pose.effFacing, pose.isBack, pose.isProfile, skinColor, isFemale);
            ctx.restore();
            K2H.drawSkeletalNeck(ctx, p, pose.effFacing, pose.isBack, pose.isProfile, skinColor, isFemale);
            if (typeof K2H.drawChinNeckOcclusionShadow === 'function') {
                K2H.drawChinNeckOcclusionShadow(ctx, p, pose.effFacing, pose.isBack, pose.isProfile, isFemale);
            }

            // 2. Kafa tabanı & kulaklar
            K2H.drawSkeletalHead(ctx, p, pose.effFacing, pose.isBack, pose.isProfile, skinColor);

            // 3. Saç (bölünmüş modda yalnızca kafa üstü + kafa silüeti içi önde kalır)
            if (typeof K2H.drawSkeletalHair === 'function') {
                ctx.save();
                if (this._splitsHair(pose)) {
                    const ht = (p && (p.hair || (p.avatar && p.avatar.hair))) || '';
                    const isHime = (ht === 'hair_k2_hime_cut' || ht === 'hats_hair_k2_hime_cut');
                    ctx.beginPath();
                    ctx.rect(-40, -60, 80, 59);                       // kulak hizasının üstü (y < -1)
                    if (isHime) {
                        // Hime: yüzün ortasını karartan yarı saydam kutuyu dışarıda bırak, yalnız yan bukleler önde
                        const sh = pose.isDiagonal ? 0.6 : 0;
                        ctx.rect(-12 + sh, -1.5, 4.6, 14);
                        ctx.rect(7.4 + sh, -1.5, 4.6, 14);
                    } else {
                        ctx.ellipse(0, -2.2, 10.3, 9.6, 0, 0, Math.PI * 2); // kafa silüeti (yan tutamlar, kâkül)
                    }
                    ctx.clip();
                } else if (pose.isProfile) {
                    const ht = (p && (p.hair || (p.avatar && p.avatar.hair))) || '';
                    if (ht === 'hair_k2_hime_cut' || ht === 'hats_hair_k2_hime_cut') {
                        // Profilde sırta dökülen düz saç: K2'nin yarı saydam kutusu yerine opak saç
                        const col = this._hairColor(p);
                        ctx.fillStyle = this._shade(col, -18);
                        ctx.beginPath();
                        ctx.moveTo(-2.2, 3.0);
                        ctx.lineTo(-2.2, 13.0);
                        ctx.quadraticCurveTo(-2.2, 13.6, -2.8, 13.6);
                        ctx.lineTo(-9.4, 13.6);
                        ctx.quadraticCurveTo(-10.0, 13.6, -10.0, 13.0);
                        ctx.lineTo(-10.6, 3.0);
                        ctx.closePath();
                        ctx.fill();
                    }
                }
                K2H.drawSkeletalHair(ctx, p, pose.effFacing, pose.isBack, pose.isProfile, isFemale);
                ctx.restore();
            }

            // 4. Yüz: ifade seçiliyse K3C ifade yüzü, değilse K2 canlı yüzü
            if (!pose.isBack) {
                const expr = p && p.expression;
                if (expr && EXPRESSIONS.includes(expr)) {
                    this.drawExpressionFace(ctx, pose, expr, blinkProgress, gaze.lx, gaze.ly, isTalking, isFemale);
                } else if (typeof K2H.drawSkeletalFace === 'function') {
                    K2H.drawSkeletalFace(ctx, p, pose.effFacing, pose.isProfile, blinkProgress, gaze.lx, gaze.ly, isTalking, smokeState, isFemale);
                }
            }

            ctx.restore();
            return true;
        }

        // İfade yüzü artık K3C'nin kendi kafa modülünde (k3cHead.js); bu adaptör yalnızca K2 saçlı karşılaştırma modu içindir.
        static drawExpressionFace(ctx, pose, expr, blink, lx, ly, isTalking, isFemale) {
            const H = global.K3CHead;
            if (!H) return;
            const v = H.view(pose);
            const pal = { base: '#ffd1a4', light: '#ffe0b8', mid: '#f0bd8f', shadow: '#dca476', deep: '#c88f62', outline: '#b07a50' };
            H.drawFace(ctx, v, pal, expr, blink, lx, ly, isTalking, isFemale, false);
        }
    }

    global.K3CHeadAdapter = K3CHeadAdapter;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = K3CHeadAdapter;
    }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
