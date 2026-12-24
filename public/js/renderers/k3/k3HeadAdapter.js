// public/js/renderers/k3/k3HeadAdapter.js
// Karakter 3 — Faz 3 Kafa, Boyun, Saç, Şapka & Canlı Yüz Slotu Adaptörü
// Mevcut K2Head modülünün tüm saç/şapka/yüz/göz kırpma motorunu kıyafet yakasından arındırarak
// Karakter 3'ün neckBase -> head kemik zincirine %100 kilitler.
(function (global) {
    'use strict';

    class K3HeadAdapter {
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

        /**
         * K3 iskeletinin boyun/kafa eklemine K2 kafasını + saçını + canlı yüzünü bağlar.
         * Mock-neck tişört yakası burada çizilmez — yaka Faz 4 kıyafet katmanına aittir!
         */
        static draw(ctx, pose, p = {}, options = {}) {
            const K2H = this._resolveK2Head();
            if (!K2H) return false;

            const m = pose.metrics;
            const neck = pose.bones.neckBase;
            const skinColor = (p && p.skinColor) || '#ffd1a4';
            const isFemale = m.isFemale;
            const isTalking = !!(p && p.isTalking);
            const lookShiftX = pose.lookShiftX || 0;
            const lookShiftY = (options && options.lookShiftY) || 0;
            const blinkProgress = pose.blinkProgress || 0;
            const smokeState = (options && options.smokeState) || null;
            const headScale = (options && options.headScale) ? options.headScale : 1.0;

            // K2 boynu kafa merkezine göre y: +6.0 .. +9.8 arasındadır.
            // Kafa merkezini neckBase.y - 9.4 konumuna yerleştirerek boyun tabanını
            // gövde trapez/köprücük hattının içine (0.4px) sıfır boşlukla kenetleriz!
            const headOriginX = neck.x;
            const headOriginY = neck.y - 9.4;

            // Baş eğimi (gövde eğimi + hafif etrafa bakınma mikro dönüşü)
            const headTilt = pose.bodyLean * 0.55 + (!pose.isMoving ? (lookShiftX * 0.016) : 0);

            ctx.save();
            ctx.translate(headOriginX, headOriginY);
            if (headTilt !== 0) {
                // Boyun kökünden doğal baş eğimi
                ctx.translate(0, 9.4);
                ctx.rotate(headTilt);
                ctx.translate(0, -9.4);
            }
            if (headScale !== 1.0) {
                ctx.translate(0, 9.4);
                ctx.scale(headScale, headScale);
                ctx.translate(0, -9.4);
            }

            // 1. Anatomik Boyun (Kıyafet yakasız saf ten!)
            K2H.drawSkeletalNeck(ctx, p, pose.effFacing, pose.isBack, pose.isProfile, skinColor, isFemale);

            // 1.5 Çene Altı Derinlik Gölgesi (Ambient Occlusion)
            if (typeof K2H.drawChinNeckOcclusionShadow === 'function') {
                K2H.drawChinNeckOcclusionShadow(ctx, p, pose.effFacing, pose.isBack, pose.isProfile, isFemale);
            }

            // 2. Kafa Tabanı & Kulaklar
            K2H.drawSkeletalHead(ctx, p, pose.effFacing, pose.isBack, pose.isProfile, skinColor);

            // 3. Saç / Şapka / Sakal (Tüm K2 saç kataloğu doğrudan uyumlu!)
            if (typeof K2H.drawSkeletalHair === 'function') {
                K2H.drawSkeletalHair(ctx, p, pose.effFacing, pose.isBack, pose.isProfile, isFemale);
            }

            // 4. Canlı Yüz, Göz Kırpma, Kirpik & Konuşma Ağzı
            if (!pose.isBack && typeof K2H.drawSkeletalFace === 'function') {
                K2H.drawSkeletalFace(ctx, p, pose.effFacing, pose.isProfile, blinkProgress, lookShiftX, lookShiftY, isTalking, smokeState, isFemale);
            }

            ctx.restore();
            return true;
        }
    }

    global.K3HeadAdapter = K3HeadAdapter;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = K3HeadAdapter;
    }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
