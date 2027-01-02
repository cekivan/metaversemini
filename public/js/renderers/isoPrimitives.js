// public/js/renderers/isoPrimitives.js - Ortak 2:1 İzometrik Çizim & Matematik Yardımcıları
// renderIsometricGardenHouse.js, renderMeydanNeon.js, renderAvmMall.js ve yeni izometrik mekânlar
// tarafından paylaşılan renk tonlama (önbellekli), çokgen/dörtgen çizimi, temas gölgesi ve projeksiyon yardımcıları.
(function (global) {
    'use strict';

    const _shadeHexCache = new Map();

    function shadeHex(hex, k) {
        const key = `${hex}|${k}`;
        const hit = _shadeHexCache.get(key);
        if (hit !== undefined) return hit;
        const n = parseInt(String(hex).replace('#', ''), 16);
        const f = c => Math.max(0, Math.min(255, Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k))));
        const res = `rgb(${f((n >> 16) & 255)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
        if (_shadeHexCache.size >= 512) _shadeHexCache.clear();
        _shadeHexCache.set(key, res);
        return res;
    }

    function fillPoly(ctx, pts, fill, stroke, lw) {
        if (!pts || pts.length < 2) return;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
    }

    function fillQuad(ctx, a, b, c, d, fill, stroke, lw) {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(c.x, c.y);
        ctx.lineTo(d.x, d.y);
        ctx.closePath();
        ctx.fill();
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = lw || 0.8;
            ctx.stroke();
        }
    }

    function drawContactShadow(ctx, cx, cy, rx, ry, outerAlpha = 0.34, innerAlpha = 0.74) {
        ctx.fillStyle = `rgba(0, 0, 0, ${outerAlpha})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx + 4, ry + 2, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(0, 0, 0, ${innerAlpha})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.max(2, rx - 2), Math.max(1.5, ry - 1.5), 0, 0, Math.PI * 2);
        ctx.fill();
    }

    function createProjector(ox, oy, hw, hh) {
        return {
            iso(u, v) {
                return { x: ox + (u - v) * hw, y: oy + (u + v) * hh };
            },
            pt(u, v, z) {
                return { x: ox + (u - v) * hw, y: oy + (u + v) * hh - (z || 0) };
            },
            screenToIso(sx, sy) {
                const dx = (sx - ox) / hw;
                const dy = (sy - oy) / hh;
                return { u: (dx + dy) * 0.5, v: (dy - dx) * 0.5 };
            }
        };
    }

    global.IsoPrimitives = {
        shadeHex,
        fillPoly,
        fillQuad,
        drawContactShadow,
        createProjector
    };
})(typeof window !== 'undefined' ? window : globalThis);
