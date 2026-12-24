// public/js/renderers/k4c/k4cItems.js
// K4C eşya kaydı: saç ve şapka. Karakter4CRenderer bunları kafa çerçevesinde çağırır.
//
// Koordinatlar kafa yereldir: kafatası elipsi merkez (0,0), yarıçap ~10 x 9.5.
// Çapraz ve yan görünümlerde yüz +x yönüne bakar; sola bakışları renderer aynalar.
// Görünümler (P.view): front | frontDiag | side | backDiag | back
// Saç katmanları (draw(ctx, part, P, col, U)):
//   'back'  : her şeyin arkasında (ör. önden/yandan görünen at kuyruğu)
//   'under' : kafatasının hemen arkasında
//   'over'  : yüzün üstünde, kaşların altında (saç kütlesi, perçem)
// Şapka (draw(ctx, P, col, U)): saçtan ve kaşlardan sonra çizilir.
// col: renderer'ın verdiği palet { base, shadow, deep, light, line, groove, sheen }
// U:   { celN, shade, clamp, addEll } — K4C'nin iki tonlu gölge yardımcısı
//
// Tarz: kalıplanmış vinil saç — tek parça kütle, net cel gölge, birkaç oluk çizgisi, parlak bant.
(function (global) {
    'use strict';

    const Q = (x, y) => ({ x, y });           // yumuşak geçiş noktası
    const S = (x, y) => ({ x, y, s: true });  // keskin köşe (perçem ucu)

    // Noktalardan geçen yumuşak eğri (orta noktalardan geçer, S noktalarında köşe yapar)
    function smooth(c, pts) {
        c.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length - 1; i++) {
            const a = pts[i], b = pts[i + 1];
            if (a.s) { c.lineTo(a.x, a.y); continue; }
            const mx = b.s ? b.x : (a.x + b.x) / 2, my = b.s ? b.y : (a.y + b.y) / 2;
            c.quadraticCurveTo(a.x, a.y, mx, my);
        }
        const l = pts[pts.length - 1];
        c.lineTo(l.x, l.y);
    }
    // Saç çizgisinin ÜSTÜNDE kalan bölge (ilk ve son nokta kafanın dışında olmalı)
    function region(pts, top = -24) {
        return c => {
            smooth(c, pts);
            const l = pts[pts.length - 1], f = pts[0];
            c.lineTo(l.x, top);
            c.lineTo(f.x, top);
            c.closePath();
        };
    }
    const ALL = c => c.rect(-40, -40, 80, 80);
    const ell = (cx, cy, rx, ry) => c => c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    // Küt kesim dış hattı: üst yarım elips + yeni çene hattını saran hafif içe toparlanan yanlar
    function bobOuter(cx, cy, rx, ry, bot) {
        return c => {
            c.ellipse(cx, cy, rx, ry, 0, Math.PI, Math.PI * 2);
            c.quadraticCurveTo(cx + rx + 0.1, (cy + bot) * 0.5, cx + rx - 0.55, bot - 1.6);
            c.quadraticCurveTo(cx + rx - 0.7, bot, cx + rx - 2.6, bot);
            c.lineTo(cx - rx + 2.6, bot);
            c.quadraticCurveTo(cx - rx + 0.7, bot, cx - rx + 0.55, bot - 1.6);
            c.quadraticCurveTo(cx - rx - 0.1, (cy + bot) * 0.5, cx - rx, cy);
            c.closePath();
        };
    }
    function clipAll(ctx, fns) {
        for (const f of fns) { ctx.beginPath(); f(ctx); ctx.clip(); }
    }

    // Kalıp saç kütlesi = dış şekil ∩ saç çizgisinin üstü
    function mass(ctx, U, col, outer, reg, deco) {
        U.celN(ctx, [outer, reg], col.base, col.shadow, 1.5, 1.2);
        if (deco) {
            ctx.save();
            clipAll(ctx, [outer, reg]);
            deco(ctx);
            ctx.restore();
        }
        ctx.save();
        clipAll(ctx, [reg]);
        ctx.beginPath(); outer(ctx);
        ctx.strokeStyle = col.line;
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.restore();
        ctx.save();
        clipAll(ctx, [outer]);
        ctx.beginPath(); reg(ctx);
        ctx.strokeStyle = col.line;
        ctx.lineWidth = 0.75;
        ctx.stroke();
        ctx.restore();
    }
    // Parlak bant (sol-üstte yay) + küçük parıltı
    function sheen(ctx, col, cx, cy, rx, ry) {
        ctx.strokeStyle = col.sheen;
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.ellipse(cx - 0.8, cy - 0.6, rx * 0.74, ry * 0.74, 0, Math.PI * 1.1, Math.PI * 1.5);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.beginPath();
        ctx.ellipse(cx - rx * 0.22, cy - ry * 0.78, 0.9, 0.5, -0.35, 0, Math.PI * 2);
        ctx.fill();
    }
    // Oluk çizgileri: [x0, y0, kx, ky, x1, y1] (ikinci dereceden eğri)
    function grooves(ctx, col, list) {
        if (!list) return;
        ctx.strokeStyle = col.groove;
        ctx.lineWidth = 0.42;
        ctx.lineCap = 'round';
        for (const g of list) {
            ctx.beginPath();
            ctx.moveTo(g[0], g[1]);
            ctx.quadraticCurveTo(g[2], g[3], g[4], g[5]);
            ctx.stroke();
        }
    }

    // Elips kepli saç stillerinin ortak çizimi
    function capOver(ctx, U, col, P, def) {
        const v = P.view;
        const e = def.ell[v];
        const outer = def.outer ? def.outer[v] : ell(e[0], e[1], e[2], e[3]);
        const reg = def.line[v] === 'all' ? ALL : region(def.line[v]);
        mass(ctx, U, col, outer, reg, c => {
            grooves(c, col, def.grooves[v]);
            sheen(c, col, e[0], e[1], e[2], e[3]);
        });
    }

    // ------------------------------------------------------------------------
    // 1) KISA DALGA — kısa, yana yatık perçem
    // ------------------------------------------------------------------------
    const SWOOP = {
        ell: {
            front: [0, -0.9, 10.35, 10.0], frontDiag: [-0.25, -0.9, 10.2, 10.0], side: [-0.75, -0.9, 10.0, 10.0],
            backDiag: [0.25, -0.9, 10.2, 10.0], back: [0, -0.9, 10.35, 10.0]
        },
        line: {
            front: [Q(-13, 1.0), Q(-10.4, 0.9), Q(-9.2, -2.4), Q(-6.0, -4.4), Q(-2.0, -5.0), Q(1.8, -4.4), Q(4.6, -2.6), S(6.2, -1.0), Q(6.9, -3.4), Q(8.8, -2.6), Q(10.4, 0.6), Q(13, 0.8)],
            frontDiag: [Q(-13, -1.6), Q(-10.8, -1.8), Q(-8.4, -2.2), Q(-6.4, -3.4), Q(-3.2, -4.8), Q(0.6, -5.0), Q(3.8, -3.6), S(6.0, -1.8), Q(6.8, -3.8), Q(8.8, -2.8), Q(10.4, -0.2), Q(13, 0)],
            side: [Q(-13, 5.6), Q(-10.2, 5.4), Q(-7.4, 6.6), Q(-4.6, 3.6), Q(-3.8, -1.0), Q(-2.6, -2.6), Q(0.4, -2.4), Q(1.0, 1.8), Q(2.2, 2.0), Q(2.6, -1.8), Q(4.8, -3.4), S(6.8, -1.9), Q(7.4, -3.8), Q(9.4, -3.4), Q(13, -3.6)],
            backDiag: [Q(-13, 4.6), Q(-9.6, 4.8), Q(-6.4, 7.2), Q(-2.0, 8.0), Q(2.6, 7.6), Q(5.8, 5.8), Q(7.0, 2.4), Q(7.2, -1.6), Q(9.4, -2.4), Q(11.2, -1.8), Q(13, -1.6)],
            back: [Q(-13, 0), Q(-10.6, 0.2), Q(-9.6, 3.6), Q(-6.6, 6.6), Q(-3.2, 7.4), Q(0, 7.0), Q(3.2, 7.4), Q(6.6, 6.6), Q(9.6, 3.6), Q(10.6, 0.2), Q(13, 0)]
        },
        grooves: {
            front: [[-5, -8.6, 0.5, -8.2, 4.4, -4.0], [-1.5, -9.8, 3.8, -8.6, 7.2, -4.2]],
            frontDiag: [[-4.5, -8.6, 0.8, -8.4, 4.0, -4.0], [-1.0, -9.8, 4.2, -8.6, 7.4, -4.4]],
            side: [[-7.5, -5.5, -1.5, -10.0, 5.0, -4.2], [-8.5, -1.5, -4.0, -7.5, 1.5, -6.6]],
            backDiag: [[1.0, -9.0, -2.5, -2.0, -3.4, 5.6], [3.0, -9.0, 3.6, -1.6, 4.4, 4.8]],
            back: [[0, -9.4, -4.0, -3.0, -4.6, 5.4], [0, -9.4, 4.0, -3.0, 4.6, 5.4], [0, -9.6, 0.2, -2.0, 0, 5.8]]
        }
    };

    // ------------------------------------------------------------------------
    // 2) KÜT KESİM — çene hizasında, sivri uçlu düz perçem
    // ------------------------------------------------------------------------
    const BOB_O = {
        front: [0, -0.8, 10.55, 10.1, 8.3], frontDiag: [-0.35, -0.8, 10.45, 10.1, 8.3], side: [-0.9, -0.8, 10.15, 10.1, 8.3],
        backDiag: [0.35, -0.8, 10.45, 10.1, 8.3], back: [0, -0.8, 10.55, 10.1, 8.3]
    };
    const BOB = {
        ell: BOB_O,
        outer: {},
        line: {
            front: [Q(-13, 9.4), Q(-9.3, 9.0), Q(-7.7, 6.8), Q(-7.5, 1.0), S(-7.2, -1.4), Q(-6.2, -2.6), S(-5.0, -1.5), Q(-3.8, -2.7), S(-2.5, -1.4), Q(-1.3, -2.7), S(0, -1.5), Q(1.3, -2.7), S(2.5, -1.4), Q(3.8, -2.7), S(5.0, -1.5), Q(6.2, -2.6), S(7.2, -1.4), Q(7.5, 1.0), Q(7.7, 6.8), Q(9.3, 9.0), Q(13, 9.4)],
            frontDiag: [Q(-13, 9.4), Q(-8.4, 9.0), Q(-6.3, 7.2), Q(-6.0, 1.0), S(-5.6, -1.4), Q(-4.6, -2.6), S(-3.5, -1.5), Q(-2.3, -2.7), S(-1.0, -1.4), Q(0.3, -2.7), S(1.6, -1.5), Q(2.9, -2.7), S(4.1, -1.6), Q(5.3, -2.8), S(6.4, -1.8), Q(7.3, -2.5), S(7.9, -1.2), Q(8.2, 1.2), Q(8.4, 6.5), Q(9.4, 8.6), Q(13, 9.0)],
            side: [Q(-13, 9.8), Q(0.8, 9.4), Q(2.4, 8.2), Q(3.0, 1.2), S(3.3, -1.4), Q(4.3, -2.7), S(5.4, -1.8), Q(6.5, -2.8), S(7.6, -1.8), Q(8.6, -2.7), S(9.4, -1.7), Q(11, -2.6), Q(13, -2.8)],
            backDiag: 'all',
            back: 'all'
        },
        grooves: {
            front: [[-9.6, -2, -10.2, 3, -9.4, 7.6], [9.6, -2, 10.2, 3, 9.4, 7.6], [-3, -9.2, -5.5, -6, -6.8, -3], [3, -9.2, 5.5, -6, 6.8, -3]],
            frontDiag: [[-9.8, -2, -10.6, 3, -9.6, 7.8], [-2.6, -9.4, -4.8, -6, -5.6, -3], [3.2, -9.4, 5.6, -6, 7.0, -3.2]],
            side: [[-4, -9.6, -9.5, -3, -9.0, 7.6], [-0.5, -10, -5, -2, -4.6, 7.8], [3.5, -9.6, 1.0, -3, 1.6, 7.4]],
            backDiag: [[-5.2, -8.4, -9.0, 0, -8.2, 8], [-1.0, -9.8, -2.8, 0, -2.4, 8.2], [3.4, -9.6, 4.4, 0, 4.0, 8.2], [7.4, -7.4, 10.0, 0, 9.0, 8]],
            back: [[-6, -8, -9.4, 0, -8.6, 8], [-2, -9.8, -3.6, 0, -3.2, 8.2], [2, -9.8, 3.6, 0, 3.2, 8.2], [6, -8, 9.4, 0, 8.6, 8]]
        }
    };
    for (const k of Object.keys(BOB_O)) { const o = BOB_O[k]; BOB.outer[k] = bobOuter(o[0], o[1], o[2], o[3], o[4]); }

    // ------------------------------------------------------------------------
    // 3) AT KUYRUĞU — ortadan ayrık kısa perçem, arkada sallanan kuyruk + renkli toka
    // ------------------------------------------------------------------------
    const PONY = {
        ell: {
            front: [0, -0.9, 10.2, 9.95], frontDiag: [-0.25, -0.9, 10.1, 9.95], side: [-0.65, -0.9, 9.95, 9.95],
            backDiag: [0.25, -0.9, 10.1, 9.95], back: [0, -0.9, 10.2, 9.95]
        },
        line: {
            front: [Q(-13, 1.0), Q(-10.4, 1.0), Q(-9.4, -2.2), Q(-6.6, -3.6), Q(-3.4, -3.4), Q(-1.0, -4.0), S(0, -5.2), Q(1.0, -4.0), Q(3.4, -3.4), Q(6.6, -3.6), Q(9.4, -2.2), Q(10.4, 1.0), Q(13, 1.0)],
            frontDiag: [Q(-13, -1.6), Q(-10.6, -1.8), Q(-8.4, -2.3), Q(-5.8, -3.6), Q(-2.6, -3.4), Q(-0.2, -4.0), S(1.2, -5.0), Q(2.6, -3.8), Q(5.6, -3.4), Q(8.6, -2.4), Q(10.4, -0.4), Q(13, 0)],
            side: [Q(-13, 5.4), Q(-10.2, 5.2), Q(-7.4, 6.0), Q(-4.6, 3.4), Q(-3.8, -1.0), Q(-2.6, -2.6), Q(0.4, -2.4), Q(1.0, 1.6), Q(2.2, 1.8), Q(2.6, -2.0), Q(5.2, -3.6), Q(8.0, -3.2), Q(9.6, -3.0), Q(13, -3.2)],
            backDiag: [Q(-13, 4.2), Q(-9.6, 4.4), Q(-6.4, 6.2), Q(-2.0, 6.9), Q(2.6, 6.6), Q(5.6, 5.2), Q(7.0, 2.4), Q(7.2, -1.6), Q(9.4, -2.4), Q(11.2, -1.8), Q(13, -1.6)],
            back: [Q(-13, 0), Q(-10.4, 0.2), Q(-9.2, 3.2), Q(-6.0, 5.8), Q(0, 6.6), Q(6.0, 5.8), Q(9.2, 3.2), Q(10.4, 0.2), Q(13, 0)]
        },
        grooves: {
            front: [[0, -5.2, -3, -8.8, -7.4, -5.0], [0, -5.2, 3, -8.8, 7.4, -5.0]],
            frontDiag: [[1.2, -5, -2, -8.6, -6.4, -5.4], [1.2, -5, 4.6, -8.4, 8.2, -4.6]],
            side: [[7.6, -3.6, 0, -10.4, -9.4, -2.8], [3.0, -2.6, -2, -6.4, -9.4, -2.8], [-1, -9.8, -6, -7.5, -9.4, -2.8]],
            backDiag: [[-2.4, -3.2, -7, -4, -9.6, 0.5], [-2.4, -3.2, 3, -5.6, 8.8, -1.8], [-2.4, -3.2, 0, 1, 3, 6.4], [-2.4, -3.2, -5, 1, -6.2, 5.6], [-2.4, -3.2, -1, -7, 1, -9.8]],
            back: [[0, -3.4, -5, -5, -9, 0.5], [0, -3.4, 5, -5, 9, 0.5], [0, -3.4, -3, 1, -5.5, 5.6], [0, -3.4, 3, 1, 5.5, 5.6], [0, -3.4, 0, -7, 0, -9.8]]
        },
        // [katman, bağlantı x, y, taban açısı, salınım çarpanı]
        tail: {
            front: ['back', 3.0, -2.6, -0.5, -0.6],
            frontDiag: ['back', -8.8, -2.6, 0.5, 0.8],
            side: ['back', -9.4, -2.8, 0.42, 1.0],
            backDiag: ['over', -2.4, -3.2, 0.12, 0.8],
            back: ['over', 0, -3.4, 0, 0.8]
        },
        tieColor: '#e8916f'
    };

    function tailPath(c) {
        c.moveTo(-1.5, 0.2);
        c.bezierCurveTo(-4.3, 3.0, -3.8, 8.8, -0.5, 12.4);
        c.quadraticCurveTo(0.7, 11.0, 1.3, 9.0);
        c.bezierCurveTo(2.9, 5.8, 2.7, 2.2, 1.5, 0.2);
        c.closePath();
    }
    function drawTail(ctx, U, col, x, y, ang) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.beginPath(); tailPath(ctx);
        ctx.strokeStyle = col.line;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        U.celN(ctx, [tailPath], col.base, col.shadow, 1.2, 0.6);
        ctx.save();
        ctx.beginPath(); tailPath(ctx); ctx.clip();
        grooves(ctx, col, [[-0.3, 1.5, -2.2, 6, -0.4, 11], [0.8, 1.6, 1.4, 5.5, 0.6, 9]]);
        ctx.strokeStyle = col.sheen;
        ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(-1.6, 2.2); ctx.quadraticCurveTo(-2.9, 5.0, -1.8, 8.0); ctx.stroke();
        ctx.restore();
        ctx.restore();
    }
    function drawTie(ctx, U, x, y, ang, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        const f = c => c.ellipse(0, 0.3, 1.9, 1.05, 0, 0, Math.PI * 2);
        U.celN(ctx, [f], color, U.shade(color, -40), 0.5, 0.4);
        ctx.beginPath(); f(ctx);
        ctx.strokeStyle = U.shade(color, -90);
        ctx.lineWidth = 0.5;
        ctx.stroke();
        ctx.restore();
    }

    const HAIR = {
        k4c_hair_swoop: {
            name: 'Kısa Dalga', color: '#4a2e1f',
            draw(ctx, part, P, col, U) { if (part === 'over') capOver(ctx, U, col, P, SWOOP); }
        },
        k4c_hair_bob: {
            name: 'Küt Kesim', color: '#2b211c',
            draw(ctx, part, P, col, U) { if (part === 'over') capOver(ctx, U, col, P, BOB); }
        },
        k4c_hair_pony: {
            name: 'At Kuyruğu', color: '#b8462e',
            draw(ctx, part, P, col, U) {
                const v = P.view;
                const t = PONY.tail[v];
                const ang = t[3] + P.sway * t[4];
                if (part === 'back' && t[0] === 'back') drawTail(ctx, U, col, t[1], t[2], ang);
                if (part !== 'over') return;
                capOver(ctx, U, col, P, PONY);
                if (t[0] === 'over') drawTail(ctx, U, col, t[1], t[2], ang);
                if (v !== 'front') drawTie(ctx, U, t[1], t[2], ang, PONY.tieColor);
            }
        }
    };

    // ------------------------------------------------------------------------
    // BERE — kıvrık manşetli örgü bere + ponpon
    // ------------------------------------------------------------------------
    const BEANIE_GEO = {
        front: { d: [0, -3.0, 10.6, 10.4], l0: [-10.8, -4.4], c: [0, -1.6], l1: [10.8, -4.4] },
        back: { d: [0, -3.0, 10.6, 10.4], l0: [-10.8, -4.4], c: [0, -1.6], l1: [10.8, -4.4] },
        frontDiag: { d: [-0.2, -3.0, 10.5, 10.4], l0: [-10.9, -3.4], c: [-0.5, -1.4], l1: [10.5, -5.2] },
        backDiag: { d: [-0.2, -3.0, 10.5, 10.4], l0: [-10.9, -3.4], c: [-0.5, -1.4], l1: [10.5, -5.2] },
        side: { d: [-0.8, -3.0, 10.3, 10.4], l0: [-11.0, -2.0], c: [-1.0, -1.8], l1: [9.5, -5.6] }
    };
    const qPt = (g, t, up = 0) => {
        const a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
        return { x: a * g.l0[0] + b * g.c[0] + c * g.l1[0], y: a * g.l0[1] + b * g.c[1] + c * g.l1[1] - up };
    };
    const HATS = {
        k4c_hat_beanie: {
            name: 'Bere', color: '#5d8a72',
            draw(ctx, P, col, U) {
                const g = BEANIE_GEO[P.view];
                const H = 3.0;
                const dome = ell(g.d[0], g.d[1], g.d[2], g.d[3]);
                const above = c => {
                    c.moveTo(g.l0[0], g.l0[1]);
                    c.quadraticCurveTo(g.c[0], g.c[1], g.l1[0], g.l1[1]);
                    c.lineTo(g.l1[0], -30);
                    c.lineTo(g.l0[0], -30);
                    c.closePath();
                };
                // Kubbe + örgü dikişleri
                mass(ctx, U, col, dome, above, c => {
                    c.strokeStyle = col.groove;
                    c.lineWidth = 0.38;
                    for (let k = -2; k <= 2; k++) {
                        const b = qPt(g, 0.5 + k * 0.17, 0);
                        c.beginPath();
                        c.moveTo(b.x, b.y);
                        c.quadraticCurveTo(g.d[0] + k * 4.4, g.d[1] - g.d[3] * 0.55, g.d[0] + k * 0.6, g.d[1] - g.d[3]);
                        c.stroke();
                    }
                    sheen(c, col, g.d[0], g.d[1], g.d[2], g.d[3]);
                });
                // Kıvrık manşet (ribanalı bant)
                const band = c => {
                    c.moveTo(g.l0[0], g.l0[1]);
                    c.quadraticCurveTo(g.c[0], g.c[1], g.l1[0], g.l1[1]);
                    c.lineTo(g.l1[0], g.l1[1] - H);
                    c.quadraticCurveTo(g.c[0], g.c[1] - H, g.l0[0], g.l0[1] - H);
                    c.closePath();
                };
                ctx.beginPath(); band(ctx);
                ctx.strokeStyle = col.line;
                ctx.lineWidth = 1.5;
                ctx.stroke();
                U.celN(ctx, [band], U.shade(col.hex, 12), col.shadow, 0.9, 0.7);
                ctx.save();
                ctx.beginPath(); band(ctx); ctx.clip();
                ctx.strokeStyle = col.groove;
                ctx.lineWidth = 0.35;
                for (let t = 0.05; t < 0.97; t += 0.065) {
                    const b = qPt(g, t, 0.2), u = qPt(g, t, H - 0.2);
                    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(u.x, u.y); ctx.stroke();
                }
                ctx.restore();
                // Ponpon (yürürken/dansta gecikmeli sallanır)
                const px = g.d[0] - P.sway * 2.4, py = g.d[1] - g.d[3] + 0.3;
                const pom = c => {
                    c.moveTo(px + 2.6, py);
                    c.arc(px, py, 2.6, 0, Math.PI * 2);
                    for (let i = 0; i < 7; i++) {
                        const a = i / 7 * Math.PI * 2;
                        const bx = px + Math.cos(a) * 2.3, by = py + Math.sin(a) * 2.3;
                        c.moveTo(bx + 0.9, by);
                        c.arc(bx, by, 0.9, 0, Math.PI * 2);
                    }
                };
                ctx.beginPath(); pom(ctx);
                ctx.strokeStyle = '#8a7a63';
                ctx.lineWidth = 1.2;
                ctx.stroke();
                U.celN(ctx, [pom], '#f2e3cf', '#cdb89a', 0.8, 0.8);
            }
        }
    };

    global.K4CItems = { hair: HAIR, hats: HATS };
    if (typeof module !== 'undefined' && module.exports) module.exports = global.K4CItems;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
