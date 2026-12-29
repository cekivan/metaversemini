// public/js/renderers/wardrobe/socketAttachmentEngine.js
// Evrensel Soket / Çapa Eklenti Motoru (Universal Rig Contract v2)
// Herhangi bir karakter (K4C, gelecekteki K5/K6 vb.) yalnızca standart sockets/anchors
// noktalarını (handNear, wristNear, backPack, footNear) verdiğinde; oyundaki 30+ el eşyasını,
// sırt çantasını, sokak kaykayını ve tüm kol saatlerini tek satırda otomatik takar.
(function (global) {
    'use strict';

    function _normalizeFacing(facing) {
        if (typeof global.normalize8WayFacing === 'function') return global.normalize8WayFacing(facing);
        return facing || 'down';
    }

    function _isBackFacing(f) {
        return f === 'up' || f === 'up-right' || f === 'up-left';
    }

    function _isLeftFacing(f) {
        return f === 'left' || f === 'down-left' || f === 'up-left';
    }

    function _shouldDrawPropUnder(heldItem, f) {
        if (!heldItem || heldItem === 'none' || heldItem === 'k2_skateboard') return false;
        if (heldItem === 'sirtcantasi') return !_isBackFacing(f);
        return _isBackFacing(f);
    }

    function _callHeldItem(ctx, pX, pY, p, sockets, facing, isPreview, model) {
        const heldItem = p && p.heldItem;
        if (!heldItem || heldItem === 'none') return;
        const drawFn = global.drawHeldItem || (typeof drawHeldItem === 'function' ? drawHeldItem : null);
        if (typeof drawFn !== 'function') return;

        const prevSockets = p._activeSockets;
        p._activeSockets = sockets || null;
        try {
            drawFn(ctx, pX, pY, heldItem, !!isPreview, facing, false, model || 'k4c', p);
        } catch (err) {
            // Render döngüsünü kırmadan güvenli yutma
        } finally {
            p._activeSockets = prevSockets;
        }
    }

    function _drawWatchAt(ctx, wx, wy, watchId) {
        if (!watchId || watchId === 'none') return;
        if (typeof global.drawClassic2Watch === 'function') {
            global.drawClassic2Watch(ctx, wx, wy, watchId);
            return;
        }
        // Minimal güvenli yedek (avatarRenderer.js yüklenmemişse)
        ctx.save();
        ctx.fillStyle = watchId === 'watch_gold_rolex' ? '#facc15' : '#334155';
        ctx.beginPath();
        ctx.arc(wx, wy, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    class SocketAttachmentEngine {
        /**
         * Gövdeden ÖNCE (arkada) çizilen eklentiler:
         * - Sokak kaykayı (ayakta/hareket halindeyken ayak altında)
         * - Arkası dönükken el eşyaları veya önden bakarken sırt çantası
         */
        static drawUnder(ctx, pX, pY, p, sockets, facing, isPreview, isMoving, isSitting, model) {
            if (!ctx || !p) return;
            const f = _normalizeFacing(facing);
            const heldItem = p.heldItem;
            const isMounted = !!(p.hasHorse);
            const isRidingSwan = !!(p.hasSwanBoat);

            // 1. Ayak altı Sokak Kaykayı
            if (!isPreview && !isSitting && !isMounted && !isRidingSwan && heldItem === 'k2_skateboard'
                && global.Karakter2Renderer && typeof global.Karakter2Renderer.drawSkateboard === 'function') {
                ctx.save();
                ctx.translate(pX, pY + 3.0);
                global.Karakter2Renderer.drawSkateboard(ctx, f, !!isMoving, Date.now(), !!p.isSprinting, _isLeftFacing(f));
                ctx.restore();
            }

            // 2. Arkada kalması gereken el eşyası / sırt çantası
            if (_shouldDrawPropUnder(heldItem, f)) {
                _callHeldItem(ctx, pX, pY, p, sockets, f, isPreview, model);
            }
        }

        /**
         * Gövdeden SONRA (önde) çizilen eklentiler:
         * - Kol saati (sockets.wristNear)
         * - Ön/yan el eşyaları veya arkadan bakarken sırt çantası (sockets.handNear / sockets.backPack)
         */
        static drawOver(ctx, pX, pY, p, sockets, facing, isPreview, model) {
            if (!ctx || !p) return;
            const f = _normalizeFacing(facing);
            const heldItem = p.heldItem;

            // 1. Kol saati (yakın bilek çapasında; arkadan bakarken bilek önde değilse yine görünür kalsın)
            if (p.watch && p.watch !== 'none' && sockets && sockets.wristNear && f !== 'up') {
                _drawWatchAt(ctx, sockets.wristNear.x, sockets.wristNear.y, p.watch);
            }

            // 2. Önde kalması gereken el eşyası / sırt çantası
            if (heldItem && heldItem !== 'none' && !_shouldDrawPropUnder(heldItem, f)) {
                _callHeldItem(ctx, pX, pY, p, sockets, f, isPreview, model);
            } else if (heldItem === 'sigara' && _shouldDrawPropUnder(heldItem, f)) {
                const smokeFn = global.getAvatarSmokingState;
                const exhaleFn = global.drawExhaleSmoke;
                if (typeof smokeFn === 'function' && typeof exhaleFn === 'function') {
                    const st = smokeFn(p, !!isPreview);
                    if (st && st.isExhaling) exhaleFn(ctx, pX, pY, f, model || 'k4c', st.exhaleProgress);
                }
            }
        }
    }

    global.SocketAttachmentEngine = SocketAttachmentEngine;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = SocketAttachmentEngine;
    }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
