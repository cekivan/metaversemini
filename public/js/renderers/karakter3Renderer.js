// public/js/renderers/karakter3Renderer.js
// Karakter 3 — Yeni Nesil Temel Manken & Modüler Kıyafet Slot Orkestratörü (Faz 1 + Faz 2)
// Mevcut Karakter 1 & Karakter 2'den tamamen bağımsız çalışır.
(function (global) {
    'use strict';

    class Karakter3Renderer {
        static _getModules() {
            const Skel = global.K3Skeleton || (typeof require === 'function' ? require('./k3/k3Skeleton') : null);
            const Body = global.K3BaseBody || (typeof require === 'function' ? require('./k3/k3BaseBody') : null);
            const Head = global.K3HeadAdapter || (typeof require === 'function' ? (() => { try { return require('./k3/k3HeadAdapter'); } catch (_) { return null; } })() : null);
            return { Skel, Body, Head };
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
            const { Skel, Body, Head } = this._getModules();
            if (!Skel || !Body) return null;

            const now = (options && options.now !== undefined) ? options.now : Date.now();
            const pose = Skel.computePose(p, facing, isSitting, walkCycle, isMoving, isPreview, now);
            const skinColor = (p && p.skinColor) || '#ffd1a4';
            const garments = (options && options.garments) || null; // Faz 4 modüler kıyafet slot kancası
            const headMode = (options && options.headMode) || 'k2'; // 'k2' (Faz 3 canlı kafa/saç) | 'mannequin' (sade manken)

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
                    const drewK2Head = (headMode !== 'mannequin' && Head && Head.draw(ctx, pose, p, options));
                    if (!drewK2Head) {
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

    global.Karakter3Renderer = Karakter3Renderer;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = Karakter3Renderer;
    }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
