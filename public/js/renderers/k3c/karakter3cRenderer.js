// public/js/renderers/karakter3Renderer.js
// Karakter 3 — Yeni Nesil Temel Manken & Modüler Kıyafet Slot Orkestratörü (Faz 1 + Faz 2)
// Mevcut Karakter 1 & Karakter 2'den tamamen bağımsız çalışır.
(function (global) {
    'use strict';

    class Karakter3CRenderer {
        static _getModules() {
            const Skel = global.K3CSkeleton || (typeof require === 'function' ? require('./k3cSkeleton') : null);
            const Body = global.K3CBaseBody || (typeof require === 'function' ? require('./k3cBaseBody') : null);
            const Head = global.K3CHeadAdapter || (typeof require === 'function' ? (() => { try { return require('./k3cHeadAdapter'); } catch (_) { return null; } })() : null);
            const Head3C = global.K3CHead || (typeof require === 'function' ? (() => { try { return require('./k3cHead'); } catch (_) { return null; } })() : null);
            return { Skel, Body, Head, Head3C };
        }

        /**
         * Karakter 3 Çizim Giriş Noktası
         * @param {CanvasRenderingContext2D} ctx
         * @param {number} pX - Dünya / ekran X
         * @param {number} pY - Dünya / ekran Y
         * @param {object} p - Oyuncu objesi ({ id, gender, skinColor, action, isSprinting, ... })
         * @param {string} facing - 8 yön ('down', 'down-right', 'right', 'up-right', 'up', 'up-left', 'left', 'down-left')
         * @param {boolean} isSitting
         * @param {number} legSwing - Geriye dönük uyumluluk parametresi
         * @param {number} walkCycle - Radyan yürüyüş döngüsü
         * @param {boolean} isMoving
         * @param {boolean} isPreview
         * @param {object} options - { showBasewear: true, showRigOverlay: false, garments: null, now: Date.now() }
         */
        static draw(ctx, pX, pY, p = {}, facing = 'down', isSitting = false, legSwing = 0, walkCycle = 0, isMoving = false, isPreview = false, options = {}) {
            const { Skel, Body, Head, Head3C } = this._getModules();
            if (!Skel || !Body) return null;

            const now = (options && options.now !== undefined) ? options.now : Date.now();
            const pose = Skel.computePose(p, facing, isSitting, walkCycle, isMoving, isPreview, now);
            const skinColor = (p && p.skinColor) || '#ffd1a4';
            const garments = (options && options.garments) || null; // Faz 4 modüler kıyafet slot kancası
            // K3C: 'k3c' (varsayılan — kendi kel kafası, saç ayrı eşya) | 'k2' (eski K2 kafa+saç, kıyas için) | 'mannequin'
            const headMode = (options && options.headMode) || 'k3c';

            ctx.save();
            ctx.translate(pX, pY);

            // Zemin seviyesi (GROUND_Y = 21.5) etrafında haritaya tam uyumlu ölçek + yumuşak dönüş
            const tr = pose.transform;
            ctx.translate(0, tr.groundY);
            ctx.scale((pose.isLeft ? -tr.scale : tr.scale) * tr.turnScaleX, tr.scale * tr.turnScaleY);
            if (tr.turnTilt) ctx.rotate(tr.turnTilt);
            ctx.translate(0, -tr.groundY);

            // Katman Sırasına Göre Çizim (Her katman önce temel manken parçasını, ardından varsa o slottaki kıyafeti çizer)
            for (let i = 0; i < pose.layerOrder.length; i++) {
                const layer = pose.layerOrder[i];
                if (layer === 'shadow') {
                    Body.drawGroundShadow(ctx, pose);
                } else if (layer === 'hairBack') {
                    // K3C: uzun saçın gövde arkasında kalan kısmı
                    if (headMode === 'k2' && Head && typeof Head.drawHairBack === 'function') Head.drawHairBack(ctx, pose, p, options);
                } else if (layer === 'farArm') {
                    Body.drawArm(ctx, pose.bones.farArm, pose, skinColor);
                } else if (layer === 'nearArm') {
                    Body.drawArm(ctx, pose.bones.nearArm, pose, skinColor);
                } else if (layer === 'farLeg') {
                    Body.drawLeg(ctx, pose.bones.farLeg, pose, skinColor, options);
                } else if (layer === 'nearLeg') {
                    Body.drawLeg(ctx, pose.bones.nearLeg, pose, skinColor, options);
                } else if (layer === 'pelvis') {
                    Body.drawPelvis(ctx, pose, skinColor, options);
                } else if (layer === 'torso') {
                    Body.drawTorso(ctx, pose, skinColor, options);
                } else if (layer === 'head') {
                    let drew = false;
                    if (headMode === 'k3c' && Head3C) drew = Head3C.draw(ctx, pose, p, options);
                    else if (headMode === 'k2' && Head) drew = Head.draw(ctx, pose, p, options);
                    if (!drew) {
                        Body.drawHead(ctx, pose, skinColor, options);
                    }
                }

                // Faz 4 Kıyafet Slot Kancası (Garment Hook)
                if (garments && typeof garments.drawSlot === 'function') {
                    garments.drawSlot(ctx, layer, pose, p, options);
                }
            }

            // İsteğe bağlı X-Ray İskelet & Eklem Doğrulama Katmanı
            if (options && options.showRigOverlay) {
                Body.drawRigOverlay(ctx, pose);
            }

            ctx.restore();
            return pose;
        }
    }

    global.Karakter3CRenderer = Karakter3CRenderer;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = Karakter3CRenderer;
    }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
