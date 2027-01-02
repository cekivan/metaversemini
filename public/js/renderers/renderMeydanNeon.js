// public/js/renderers/renderMeydanNeon.js
// Yeni Meydan 1 (1000x625) — Klasik Güneşli Türk Mahallesi & Yeşil Park 2:1 İzometrik Meydanı
// Tam ekran taş parke + yemyeşil çim & çit peyzajı, zemin üstünde 5 klasik mahalle binası,
// Tepe Merkez Canlı Reklam Panosu, Beyaz Mermer Fıskiye, 6 Ahşap Bank, Nostaljik Park Lambaları,
// Sol-Alt (Sahil) & Sağ-Alt (Cadde) Yaya Bulvarları, Gündüz/Gece uyumlu 60 FPS bgCache & Y-Sorting

(function () {
    'use strict';

    const CANV_W = 1000;
    const CANV_H = 625;

    // Tam Ekran 2:1 Dimetrik İzometrik Projeksiyon (eğim = ±0.50)
    const ORIGIN_X = 500;
    const ORIGIN_Y = -10;
    const HALF_W = 620;
    const HALF_H = 310;

    function iso(u, v) {
        return {
            x: ORIGIN_X + (u - v) * HALF_W,
            y: ORIGIN_Y + (u + v) * HALF_H
        };
    }

    function isoPt(u, v, h) {
        const p = iso(u, v);
        return { x: p.x, y: p.y - (h || 0) };
    }

    function shadeHex(hex, k) {
        if (window.IsoPrimitives) return window.IsoPrimitives.shadeHex(hex, k);
        const n = parseInt(String(hex).replace('#', ''), 16);
        const f = c => Math.max(0, Math.min(255, Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k))));
        return `rgb(${f((n >> 16) & 255)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
    }

    function fillQuad(ctx, a, b, c, d, fill, stroke) {
        if (window.IsoPrimitives) return window.IsoPrimitives.fillQuad(ctx, a, b, c, d, fill, stroke, 0.8);
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
        ctx.closePath();
        ctx.fill();
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 0.8;
            ctx.stroke();
        }
    }

    /**
     * 3D İzometrik Katı Kutu (renderAvmMall.js / MEKAN_TASARLAMA_REHBERI.md standardı)
     */
    function drawIsoBox(ctx, b, color, showU, showV, strokeCol) {
        const { u0, u1, v0, v1, h0, h1 } = b;
        if (showV !== false) fillQuad(ctx, isoPt(u0, v1, h0), isoPt(u1, v1, h0), isoPt(u1, v1, h1), isoPt(u0, v1, h1), shadeHex(color, -0.28), strokeCol);
        if (showU !== false) fillQuad(ctx, isoPt(u1, v0, h0), isoPt(u1, v1, h0), isoPt(u1, v1, h1), isoPt(u1, v0, h1), shadeHex(color, -0.06), strokeCol);
        fillQuad(ctx, isoPt(u0, v0, h1), isoPt(u0, v1, h1), isoPt(u1, v1, h1), isoPt(u1, v0, h1), shadeHex(color, 0.16), strokeCol);
    }

    /**
     * Çift Katmanlı 3D Yere Mıhlama Kontak Gölgesi (MEKAN_TASARLAMA_REHBERI.md §6)
     */
    function drawContactShadowEllipse(ctx, cx, cy, rx, ry) {
        if (window.IsoPrimitives) return window.IsoPrimitives.drawContactShadow(ctx, cx, cy, rx, ry, 0.36, 0.78);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx + 4, ry + 2, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.max(2, rx - 2), Math.max(1, ry - 1.5), 0, 0, Math.PI * 2);
        ctx.fill();
    }

    function screenToIso(sx, sy) {
        const dx = (sx - ORIGIN_X) / HALF_W;
        const dy = (sy - ORIGIN_Y) / HALF_H;
        return {
            u: (dx + dy) * 0.5,
            v: (dy - dx) * 0.5
        };
    }

    // Canlı Reklam Panosu (Tam Kuzey Tepe Merkezi — 244x116 native, 0.84x ölçekli)
    const BILLBOARD_SCALE = 0.84;
    const BILLBOARD_NATIVE_W = 244;
    const BILLBOARD_NATIVE_H = 116;
    const BILLBOARD_RECT = {
        x: Math.round(500 - (BILLBOARD_NATIVE_W * BILLBOARD_SCALE) / 2),
        y: 8,
        w: Math.round(BILLBOARD_NATIVE_W * BILLBOARD_SCALE),
        h: Math.round(BILLBOARD_NATIVE_H * BILLBOARD_SCALE)
    };

    // 5 Klasik Mahalle Binası — Doğrudan Taş Kaldırım Üzerine Oturur
    const VENUES = [
        {
            id: 'kafe',
            label: 'KAFE & OYUN SALONU',
            side: 'nw',
            u1: 0.04, u2: 0.22,
            v1: 0.40, v2: 0.58,
            height: 78,
            signBg: '#b91c1c',
            signBorder: '#fef3c7',
            wallFront: '#f6e6c8',
            wallSide: '#dfc79e',
            roof: '#e7d4b3',
            roofStyle: 'flat_ac',
            targetRoom: 'kafe',
            doorUV: { u: 0.26, v: 0.49 },
            shortName: '☕ Kafe & Oyun Salonu',
            enterHint: '☕ Kafe & Oyun Salonuna Gir'
        },
        {
            id: 'emlakci',
            label: 'PRESTİJ EMLAK',
            side: 'nw',
            u1: 0.03, u2: 0.22,
            v1: 0.61, v2: 0.79,
            height: 92,
            signBg: '#0284c7',
            signBorder: '#e0f2fe',
            wallFront: '#f1f5f9',
            wallSide: '#cbd5e1',
            roof: '#e2e8f0',
            roofStyle: 'modern_flat',
            targetRoom: 'emlakci',
            doorUV: { u: 0.26, v: 0.70 },
            shortName: '🏢 Prestij Emlak',
            enterHint: '🏢 Prestij Emlak Ofisine Gir'
        },
        {
            id: 'konutlar',
            label: 'KONUTLAR & SİTE',
            side: 'nw',
            u1: 0.04, u2: 0.22,
            v1: 0.82, v2: 0.99,
            height: 82,
            signBg: '#854d0e',
            signBorder: '#fef08a',
            wallFront: '#f5e6c8',
            wallSide: '#dcc59e',
            roof: '#c95f36',
            roofStyle: 'pitched_tile',
            targetRoom: 'housing_portal',
            doorUV: { u: 0.26, v: 0.905 },
            shortName: '🏘️ Konutlar & Site',
            enterHint: '🏘️ Konutlar & Site Portalını Aç'
        },
        {
            id: 'nargile',
            label: 'NARGİLE & 101',
            side: 'ne',
            u1: 0.40, u2: 0.66,
            v1: 0.03, v2: 0.22,
            height: 84,
            signBg: '#6b21a8',
            signBorder: '#f3e8ff',
            wallFront: '#863462',
            wallSide: '#642347',
            roof: '#7a2c57',
            roofStyle: 'flat_terrace',
            targetRoom: 'nargile_cafe',
            doorUV: { u: 0.53, v: 0.26 },
            shortName: '💨 Nargile & 101',
            enterHint: '💨 Nargile & 101 Lounge\'a Gir'
        },
        {
            id: 'market',
            label: 'EV & MOBİLYA',
            side: 'ne',
            u1: 0.70, u2: 0.97,
            v1: 0.03, v2: 0.22,
            height: 84,
            signBg: '#78350f',
            signBorder: '#fde68a',
            wallFront: '#c67347',
            wallSide: '#a55630',
            roof: '#9a5b2c',
            roofStyle: 'pitched_wood',
            targetRoom: 'market',
            doorUV: { u: 0.835, v: 0.26 },
            shortName: '🛒 Ev & Mobilya',
            enterHint: '🛒 Ev & Mobilya Marketine Gir'
        }
    ];

    // =========================================================================
    // 3D KATI DEKOR & MİNKOWSKİ ÇARPIŞMA TANIMLARI (renderAvmMall.js standardı)
    // =========================================================================
    const DECOR_PAD = 0.011; // Minkowski ayak payı (iso birimi ≈ 7.6 px)
    const FOOT_PAD_X = 7;    // Karakter ayak yarıçapı X (14px / 2)
    const FOOT_PAD_Y = 3.5;  // Karakter ayak yarıçapı Y (7px / 2 — 2:1 izometrik)

    // 6 Oturulabilir 3D Katı Ahşap & Dökme Demir Park Bankı (her bankta 2 koltuk, seatRegistry ile otomatik senkron)
    const BENCHES = [
        { id: 'nw',      axis: 'v', faceDir:  1, u0: 0.408, u1: 0.432, v0: 0.528, v1: 0.592, facing: 'down-right', label: 'Meydan Park Bankı' },
        { id: 'ne',      axis: 'u', faceDir:  1, u0: 0.528, u1: 0.592, v0: 0.408, v1: 0.432, facing: 'down-left',  label: 'Meydan Park Bankı' },
        { id: 'sw',      axis: 'u', faceDir: -1, u0: 0.648, u1: 0.712, v0: 0.808, v1: 0.832, facing: 'up-right',   label: 'Meydan Park Bankı' },
        { id: 'se',      axis: 'v', faceDir: -1, u0: 0.808, u1: 0.832, v0: 0.648, v1: 0.712, facing: 'up-left',    label: 'Meydan Park Bankı' },
        { id: 'south_w', axis: 'u', faceDir: -1, u0: 0.788, u1: 0.852, v0: 0.908, v1: 0.932, facing: 'up-right',   label: 'Güney Park Bankı' },
        { id: 'south_e', axis: 'v', faceDir: -1, u0: 0.908, u1: 0.932, v0: 0.788, v1: 0.852, facing: 'up-left',    label: 'Güney Park Bankı' }
    ];

    // 4 Nostaljik Dökme Demir Park Lambası (Silindirik Katı Kaide — doğuş noktası ve yürüme koridorlarıyla temiz mesafeli)
    const LAMPS = [
        { u: 0.415, v: 0.415, rx: 6.5, ry: 3.2 },
        { u: 0.80,  v: 0.44,  rx: 6.5, ry: 3.2 },
        { u: 0.44,  v: 0.80,  rx: 6.5, ry: 3.2 },
        { u: 0.825, v: 0.825, rx: 6.5, ry: 3.2 }
    ];

    // 2 Klasik Park Çöp Kovası (Y-Sorted Silindirik Katı Engel — bank yanlarında)
    const TRASH_BINS = [
        { u: 0.382, v: 0.614, rx: 5, ry: 2.5 },
        { u: 0.614, v: 0.382, rx: 5, ry: 2.5 }
    ];

    // Dolgun Yeşil Park Ağaçları (Köşe çimenlikler + Güney park gölgeliği)
    const TREES = [
        { x: 38, y: 406, r: 28, sortY: 430 },
        { x: 962, y: 406, r: 28, sortY: 430 },
        { x: 384, y: 548, r: 25, sortY: 572 },
        { x: 616, y: 548, r: 25, sortY: 572 },
        { x: 158, y: 604, r: 24, sortY: 622 },
        { x: 842, y: 604, r: 24, sortY: 622 }
    ];

    // Sol-Alt (Sahil) ve Sağ-Alt (Cadde) Yaya Bulvarları
    const BRIDGE_WEST = { uMin: 0.46, uMax: 0.66, vStart: 1.00, vEnd: 1.48, target: 'sahil' };
    const BRIDGE_EAST = { vMin: 0.46, vMax: 0.66, uStart: 1.00, uMax: 1.48, target: 'cadde' };

    // Merkez Sekizgen Mermer Havuz / Fıskiye (Minkowski Taban Elipsi: rx=62+7, ry=31+3.5)
    const FOUNTAIN_UV = { u: 0.62, v: 0.62, rx: 62, ry: 31, baseOffY: 8 };

    // Kafe Önü 2 Şemsiyeli Açık Hava Masası (Silindirik Katı Model + Y-Sorted)
    const CAFE_UMBRELLA_TABLES = [
        { u: 0.268, v: 0.412, rx: 16, ry: 8, stripe: '#dc2626' },
        { u: 0.268, v: 0.568, rx: 16, ry: 8, stripe: '#dc2626' }
    ];

    // Bina Giriş Saksı Çiçek Paletleri
    const VENUE_FLOWER_PALETTE = {
        kafe: ['#ef4444', '#fde047'],
        emlakci: ['#38bdf8', '#ffffff'],
        konutlar: ['#f59e0b', '#fef08a'],
        nargile: ['#c084fc', '#f472b6'],
        market: ['#fb923c', '#fde047']
    };

    // Yaşayan Meydan: Ürküp Uçan 3 Güvercin, 5 Kır Kelebeği ve 12 Gece Ateşböceği
    const PIGEON_SPOTS = [
        { u: 0.43, v: 0.67 },
        { u: 0.67, v: 0.43 },
        { u: 0.74, v: 0.54 },
        { u: 0.54, v: 0.74 },
        { u: 0.37, v: 0.52 },
        { u: 0.52, v: 0.37 },
        { u: 0.73, v: 0.74 },
        { u: 0.59, v: 0.84 }
    ];
    const PIGEONS = [0, 1, 2].map((idx) => {
        const pt = iso(PIGEON_SPOTS[idx].u, PIGEON_SPOTS[idx].v);
        return {
            x: pt.x,
            y: pt.y,
            z: 0,
            state: 'ground', // 'ground' | 'flying'
            fromX: pt.x,
            fromY: pt.y,
            toX: pt.x,
            toY: pt.y,
            flightStart: 0,
            flightDur: 1000,
            nextHopAt: 0,
            facing: idx % 2 === 0 ? 1 : -1,
            peckOffset: idx * 1.9,
            bodyTint: idx === 1 ? '#94a3b8' : (idx === 2 ? '#cbd5e1' : '#a8b3c2')
        };
    });

    const BUTTERFLIES = [
        { cx: 92, cy: 486, rx: 34, ry: 20, sx: 0.0014, sy: 0.0021, phase: 0.2, color: '#fde047' },
        { cx: 908, cy: 484, rx: 36, ry: 18, sx: 0.0012, sy: 0.0019, phase: 1.7, color: '#38bdf8' },
        { cx: 500, cy: 572, rx: 46, ry: 18, sx: 0.0011, sy: 0.0022, phase: 3.1, color: '#fb7185' },
        { cx: 266, cy: 586, rx: 38, ry: 15, sx: 0.0015, sy: 0.0020, phase: 4.5, color: '#fb923c' },
        { cx: 742, cy: 584, rx: 40, ry: 16, sx: 0.0013, sy: 0.0018, phase: 5.4, color: '#fef08a' }
    ];

    const FIREFLIES = [
        { cx: 76, cy: 460, rx: 28, ry: 18, sp: 0.0009, phase: 0.3 },
        { cx: 148, cy: 562, rx: 36, ry: 20, sp: 0.0008, phase: 1.2 },
        { cx: 274, cy: 590, rx: 32, ry: 16, sp: 0.0010, phase: 2.1 },
        { cx: 406, cy: 556, rx: 26, ry: 16, sp: 0.0007, phase: 2.9 },
        { cx: 500, cy: 584, rx: 38, ry: 15, sp: 0.0009, phase: 3.6 },
        { cx: 598, cy: 556, rx: 28, ry: 16, sp: 0.0008, phase: 4.4 },
        { cx: 726, cy: 590, rx: 34, ry: 16, sp: 0.0011, phase: 5.0 },
        { cx: 856, cy: 564, rx: 34, ry: 20, sp: 0.0008, phase: 5.8 },
        { cx: 928, cy: 462, rx: 26, ry: 18, sp: 0.0010, phase: 0.9 },
        { cx: 454, cy: 132, rx: 22, ry: 12, sp: 0.0009, phase: 1.8 },
        { cx: 552, cy: 132, rx: 22, ry: 12, sp: 0.0008, phase: 3.3 },
        { cx: 942, cy: 366, rx: 20, ry: 16, sp: 0.0009, phase: 4.7 }
    ];

    function polyPath(ctx, pts) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.closePath();
    }

    function drawIsoQuad(ctx, u1, v1, u2, v2, fillStyle, strokeStyle, lineWidth) {
        const p1 = iso(u1, v1);
        const p2 = iso(u2, v1);
        const p3 = iso(u2, v2);
        const p4 = iso(u1, v2);
        polyPath(ctx, [p1, p2, p3, p4]);
        if (fillStyle) {
            ctx.fillStyle = fillStyle;
            ctx.fill();
        }
        if (strokeStyle) {
            ctx.strokeStyle = strokeStyle;
            ctx.lineWidth = lineWidth || 1;
            ctx.stroke();
        }
    }

    /**
     * 3D Budanmış Yeşil Park Çiti (Klasik Sanalika/Mahalle peyzaj kenarı)
     */
    function drawIsoHedge(ctx, u1, v1, u2, v2, isNight) {
        const p1 = iso(u1, v1);
        const p2 = iso(u2, v1);
        const p3 = iso(u2, v2);
        const p4 = iso(u1, v2);
        const h = 11;

        const t1 = { x: p1.x, y: p1.y - h };
        const t2 = { x: p2.x, y: p2.y - h };
        const t3 = { x: p3.x, y: p3.y - h };
        const t4 = { x: p4.x, y: p4.y - h };

        // Ön-sol yüz
        polyPath(ctx, [p4, p3, t3, t4]);
        ctx.fillStyle = isNight ? '#143822' : '#266d32';
        ctx.fill();
        ctx.strokeStyle = isNight ? '#0c2315' : '#1b4d24';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Ön-sağ yüz
        polyPath(ctx, [p2, p3, t3, t2]);
        ctx.fillStyle = isNight ? '#1b4a2d' : '#2f823c';
        ctx.fill();
        ctx.stroke();

        // Üst yaprak yüzeyi
        polyPath(ctx, [t1, t2, t3, t4]);
        ctx.fillStyle = isNight ? '#225d38' : '#45a84e';
        ctx.fill();
        ctx.stroke();
    }

    /**
     * 3D İzometrik Klasik Mahalle Binası (Kiremit/Tuğla/Krem/Cam Cepheler + Vitrinler)
     */
    function drawVenueBuilding(ctx, b, isNight, isHover, skipGroundShadow) {
        const pTL = iso(b.u1, b.v1);
        const pTR = iso(b.u2, b.v1);
        const pBR = iso(b.u2, b.v2);
        const pBL = iso(b.u1, b.v2);
        const h = b.height;

        const rTL = { x: pTL.x, y: pTL.y - h };
        const rTR = { x: pTR.x, y: pTR.y - h };
        const rBR = { x: pBR.x, y: pBR.y - h };
        const rBL = { x: pBL.x, y: pBL.y - h };

        // Yumuşak doğal zemin gölgesi (hover üst çiziminde çift kararmaması için skipGroundShadow destekli)
        if (!skipGroundShadow) {
            ctx.save();
            if (b.side === 'nw') {
                drawIsoQuad(ctx, b.u2, b.v1, b.u2 + 0.055, b.v2,
                    isNight ? 'rgba(253, 224, 71, 0.14)' : 'rgba(15, 23, 42, 0.14)', null);
            } else {
                drawIsoQuad(ctx, b.u1, b.v2, b.u2, b.v2 + 0.055,
                    isNight ? 'rgba(253, 224, 71, 0.14)' : 'rgba(15, 23, 42, 0.14)', null);
            }
            ctx.restore();
        }

        // Bina tabanı taş subasman
        drawIsoQuad(ctx, b.u1 - 0.008, b.v1 - 0.008, b.u2 + 0.01, b.v2 + 0.01,
            isNight ? '#334155' : '#94a3b8', isHover ? '#facc15' : 'rgba(51, 65, 85, 0.5)', isHover ? 2 : 1);

        // Sol Ön Yüz (SW — NE binalarının ana cephesi)
        polyPath(ctx, [pBL, pBR, rBR, rBL]);
        ctx.fillStyle = shadeForTime(b.side === 'ne' ? b.wallFront : b.wallSide, isNight);
        ctx.fill();
        ctx.strokeStyle = isNight ? '#1e293b' : '#475569';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Sağ Ön Yüz (SE — NW binalarının ana cephesi)
        polyPath(ctx, [pTR, pBR, rBR, rTR]);
        ctx.fillStyle = shadeForTime(b.side === 'nw' ? b.wallFront : b.wallSide, isNight);
        ctx.fill();
        ctx.strokeStyle = isNight ? '#1e293b' : '#475569';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Ev & Mobilya tuğla cephe dokusu
        if (b.id === 'market') {
            ctx.save();
            polyPath(ctx, [pBL, pBR, rBR, rBL]);
            ctx.clip();
            ctx.strokeStyle = isNight ? 'rgba(67, 20, 7, 0.35)' : 'rgba(124, 45, 18, 0.25)';
            ctx.lineWidth = 1;
            for (let z = 8; z < h; z += 9) {
                ctx.beginPath();
                ctx.moveTo(pBL.x, pBL.y - z);
                ctx.lineTo(pBR.x, pBR.y - z);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Çatı Tasarımı (Kiremit / Ahşap Üçgen Çatı / Modern Düz Çatı)
        drawBuildingRoof(ctx, b, rTL, rTR, rBR, rBL, isNight, isHover);

        // Ön Cephe (Pencereler, Vitrin İçi Sahneler, Kapı & Klasik Tabela)
        const fA = (b.side === 'nw') ? pTR : pBL;
        const fB = pBR;
        const facePt = (t, z) => ({
            x: fA.x + (fB.x - fA.x) * t,
            y: fA.y + (fB.y - fA.y) * t - z
        });

        // Hover durumunda sıcak altın çerçeve vurgusu
        if (isHover) {
            ctx.save();
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 2.4;
            ctx.shadowColor = 'rgba(250, 204, 21, 0.75)';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            const tl = facePt(0.01, h - 1), tr = facePt(0.99, h - 1);
            ctx.moveTo(tl.x, tl.y); ctx.lineTo(tr.x, tr.y);
            ctx.stroke();
            ctx.restore();
        }

        const winGlow = isNight ? 'rgba(254, 240, 138, 0.85)' : 'rgba(186, 230, 253, 0.72)';
        const winWarm = isNight ? 'rgba(253, 224, 71, 0.82)' : 'rgba(254, 243, 199, 0.85)';

        if (b.id === 'kafe') {
            // İkonik Kırmızı-Beyaz Çizgili Kafe Tentesi
            const stripes = 8;
            for (let i = 0; i < stripes; i++) {
                const t0 = 0.04 + (i / stripes) * 0.92;
                const t1 = 0.04 + ((i + 1) / stripes) * 0.92;
                const q1 = facePt(t0, h - 22);
                const q2 = facePt(t1, h - 22);
                const q3 = { x: q2.x + 9, y: q2.y + 12 };
                const q4 = { x: q1.x + 9, y: q1.y + 12 };
                polyPath(ctx, [q1, q2, q3, q4]);
                ctx.fillStyle = (i % 2 === 0) ? '#dc2626' : '#ffffff';
                ctx.fill();
                ctx.strokeStyle = 'rgba(0,0,0,0.18)';
                ctx.lineWidth = 0.7;
                ctx.stroke();
                if (isNight) {
                    ctx.fillStyle = '#fef08a';
                    ctx.beginPath();
                    ctx.arc((q3.x + q4.x) * 0.5, (q3.y + q4.y) * 0.5 + 1.5, 1.6, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            drawFacadeWindow(ctx, facePt, 0.07, 0.35, 11, 42, winWarm, '#92400e', (c, fp) => {
                const m1 = fp(0.15, 17), m2 = fp(0.27, 17);
                c.fillStyle = 'rgba(120, 53, 15, 0.55)';
                c.beginPath(); c.arc(m1.x, m1.y - 9, 3, 0, Math.PI * 2); c.fill();
                c.beginPath(); c.arc(m2.x, m2.y - 9, 3, 0, Math.PI * 2); c.fill();
                c.fillRect(m1.x - 2.5, m1.y - 5, 5, 8);
                c.fillRect(m2.x - 2.5, m2.y - 5, 5, 8);
            });
            drawFacadeWindow(ctx, facePt, 0.65, 0.93, 11, 42, winWarm, '#92400e', (c, fp) => {
                const m1 = fp(0.73, 17), m2 = fp(0.85, 17);
                c.fillStyle = 'rgba(120, 53, 15, 0.55)';
                c.beginPath(); c.arc(m1.x, m1.y - 9, 3, 0, Math.PI * 2); c.fill();
                c.beginPath(); c.arc(m2.x, m2.y - 9, 3, 0, Math.PI * 2); c.fill();
                c.fillRect(m1.x - 2.5, m1.y - 5, 5, 8);
                c.fillRect(m2.x - 2.5, m2.y - 5, 5, 8);
            });
            drawWoodenDoor(ctx, facePt, 0.40, 0.60, 44, '#92400e', '#fef08a', isHover);
        } else if (b.id === 'emlakci') {
            // Aydınlık Mavi-Beyaz Modern Emlak Camları + 3D Bina Maketleri
            drawFacadeWindow(ctx, facePt, 0.06, 0.94, 52, 74, isNight ? 'rgba(56, 189, 248, 0.55)' : 'rgba(125, 211, 252, 0.68)', '#0369a1', (c, fp) => {
                c.strokeStyle = 'rgba(255, 255, 255, 0.45)';
                c.lineWidth = 1;
                [0.28, 0.50, 0.72].forEach(mt => {
                    const a = fp(mt, 52), d = fp(mt, 74);
                    c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(d.x, d.y); c.stroke();
                });
                const s1 = fp(0.14, 72), s2 = fp(0.24, 72), s3 = fp(0.18, 53), s4 = fp(0.08, 53);
                polyPath(c, [s1, s2, s3, s4]);
                c.fillStyle = 'rgba(255, 255, 255, 0.32)';
                c.fill();
            });
            drawFacadeWindow(ctx, facePt, 0.06, 0.36, 10, 46, isNight ? 'rgba(186, 230, 253, 0.65)' : 'rgba(224, 242, 254, 0.88)', '#0284c7', (c, fp) => {
                const p1 = fp(0.12, 13), p2 = fp(0.21, 13), p3 = fp(0.29, 13);
                c.fillStyle = '#94a3b8'; c.fillRect(p1.x - 3, p1.y - 16, 6, 16);
                c.fillStyle = '#64748b'; c.fillRect(p2.x - 3.5, p2.y - 22, 7, 22);
                c.fillStyle = '#94a3b8'; c.fillRect(p3.x - 3, p3.y - 13, 6, 13);
            });
            drawFacadeWindow(ctx, facePt, 0.64, 0.94, 10, 46, isNight ? 'rgba(186, 230, 253, 0.65)' : 'rgba(224, 242, 254, 0.88)', '#0284c7', (c, fp) => {
                const vc = fp(0.79, 14);
                c.fillStyle = '#f8fafc'; c.fillRect(vc.x - 8, vc.y - 11, 16, 11);
                c.fillStyle = '#0284c7';
                c.beginPath(); c.moveTo(vc.x - 10, vc.y - 11); c.lineTo(vc.x, vc.y - 19); c.lineTo(vc.x + 10, vc.y - 11); c.closePath(); c.fill();
            });
            drawGlassDoor(ctx, facePt, 0.40, 0.60, 46, '#38bdf8', isHover);
        } else if (b.id === 'konutlar') {
            // Apartman Pencereleri + Çiçek Saksıları + Ferforje Bahçe Çiti
            [0.09, 0.38, 0.67].forEach((t0, idx) => {
                drawFacadeWindow(ctx, facePt, t0, t0 + 0.21, 45, 64, (isNight && idx === 1) ? '#fde047' : winGlow, '#78350f', (c, fp) => {
                    const midT = t0 + 0.105;
                    const a = fp(midT, 45), d = fp(midT, 64);
                    c.strokeStyle = '#78350f'; c.lineWidth = 1;
                    c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(d.x, d.y); c.stroke();
                    // Pencere önü çiçeklik
                    const fL = fp(t0 + 0.02, 46), fR = fp(t0 + 0.19, 46);
                    c.strokeStyle = '#16a34a'; c.lineWidth = 3;
                    c.beginPath(); c.moveTo(fL.x, fL.y); c.lineTo(fR.x, fR.y); c.stroke();
                    c.fillStyle = '#f43f5e';
                    c.beginPath(); c.arc((fL.x + fR.x) * 0.5, fL.y - 1, 2, 0, Math.PI * 2); c.fill();
                });
            });
            drawFacadeWindow(ctx, facePt, 0.09, 0.32, 13, 35, winGlow, '#78350f');
            drawFacadeWindow(ctx, facePt, 0.68, 0.91, 13, 35, isNight ? '#fde047' : winGlow, '#78350f');
            drawWoodenDoor(ctx, facePt, 0.40, 0.60, 40, '#78350f', '#fde047', isHover);
            // Siyah ferforje apartman bahçe çiti
            ctx.save();
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1.4;
            [0.05, 0.13, 0.21, 0.29, 0.71, 0.79, 0.87, 0.95].forEach(ft => {
                const f1 = facePt(ft, 0), f2 = facePt(ft, 12);
                ctx.beginPath(); ctx.moveTo(f1.x + 4, f1.y + 2); ctx.lineTo(f2.x + 4, f2.y + 2); ctx.stroke();
            });
            const barL1 = facePt(0.05, 11), barL2 = facePt(0.31, 11);
            const barR1 = facePt(0.69, 11), barR2 = facePt(0.95, 11);
            ctx.beginPath();
            ctx.moveTo(barL1.x + 4, barL1.y + 2); ctx.lineTo(barL2.x + 4, barL2.y + 2);
            ctx.moveTo(barR1.x + 4, barR1.y + 2); ctx.lineTo(barR2.x + 4, barR2.y + 2);
            ctx.stroke();
            ctx.restore();
        } else if (b.id === 'nargile') {
            // Mor-Lila Çizgili Şark Tentesi
            const stripes = 6;
            for (let i = 0; i < stripes; i++) {
                const t0 = 0.05 + (i / stripes) * 0.32;
                const t1 = 0.05 + ((i + 1) / stripes) * 0.32;
                const q1 = facePt(t0, h - 22);
                const q2 = facePt(t1, h - 22);
                const q3 = { x: q2.x - 8, y: q2.y + 11 };
                const q4 = { x: q1.x - 8, y: q1.y + 11 };
                polyPath(ctx, [q1, q2, q3, q4]);
                ctx.fillStyle = (i % 2 === 0) ? '#9333ea' : '#e9d5ff';
                ctx.fill();
            }
            // Sol vitrin: 101 OKEY & ŞARK ahşap çerçeveli cam
            drawFacadeWindow(ctx, facePt, 0.06, 0.35, 12, 48, isNight ? 'rgba(192, 132, 252, 0.55)' : 'rgba(88, 28, 135, 0.78)', '#d8b4fe', (c, fp) => {
                const lc = fp(0.205, 30);
                const p1 = fp(0.06, 30), p2 = fp(0.35, 30);
                const sl = (p2.y - p1.y) / (p2.x - p1.x);
                c.save();
                c.translate(lc.x, lc.y);
                c.transform(1, sl, 0, 1, 0, 0);
                c.fillStyle = '#fef08a';
                c.font = '800 8.5px "Plus Jakarta Sans", sans-serif';
                c.textAlign = 'center';
                c.fillText('101 OKEY', 0, -2);
                c.fillStyle = '#f3e8ff';
                c.font = '700 6.5px "Plus Jakarta Sans", sans-serif';
                c.fillText('& ŞARK', 0, 8);
                c.restore();
            });
            // Sağ vitrin: Nargile silüeti
            drawFacadeWindow(ctx, facePt, 0.66, 0.94, 12, 48, isNight ? 'rgba(253, 224, 71, 0.58)' : 'rgba(107, 33, 168, 0.65)', '#d8b4fe', (c, fp) => {
                const hc = fp(0.80, 15);
                c.fillStyle = '#facc15';
                c.beginPath(); c.moveTo(hc.x - 5, hc.y); c.lineTo(hc.x + 5, hc.y); c.lineTo(hc.x + 2, hc.y - 10); c.lineTo(hc.x - 2, hc.y - 10); c.closePath(); c.fill();
                c.strokeStyle = '#fef08a'; c.lineWidth = 1.6;
                c.beginPath(); c.moveTo(hc.x, hc.y - 10); c.lineTo(hc.x, hc.y - 23); c.stroke();
            });
            // Kemerli Ahşap Lounge Kapısı
            drawArchedWoodDoor(ctx, facePt, 0.40, 0.60, 50, isHover);
        } else if (b.id === 'market') {
            // Büyük Aydınlık Showroom Camları: Şömine + Kırmızı Koltuk + Lambader!
            drawFacadeWindow(ctx, facePt, 0.05, 0.37, 10, 50, isNight ? 'rgba(254, 240, 138, 0.78)' : 'rgba(254, 243, 199, 0.88)', '#78350f', (c, fp) => {
                const fpPos = fp(0.13, 13);
                c.fillStyle = '#7c2d12'; c.fillRect(fpPos.x - 6, fpPos.y - 16, 12, 16);
                c.fillStyle = '#f97316'; c.beginPath(); c.arc(fpPos.x, fpPos.y - 5, 4, 0, Math.PI * 2); c.fill();
                c.fillStyle = '#fde047'; c.beginPath(); c.arc(fpPos.x, fpPos.y - 4, 2, 0, Math.PI * 2); c.fill();
                const sf = fp(0.28, 14);
                c.fillStyle = '#dc2626'; c.fillRect(sf.x - 9, sf.y - 8, 18, 8);
                c.fillStyle = '#b91c1c'; c.fillRect(sf.x - 9, sf.y - 13, 18, 5);
            });
            drawFacadeWindow(ctx, facePt, 0.63, 0.95, 10, 50, isNight ? 'rgba(254, 240, 138, 0.78)' : 'rgba(254, 243, 199, 0.88)', '#78350f', (c, fp) => {
                const lmp = fp(0.73, 13);
                c.strokeStyle = '#78350f'; c.lineWidth = 1.6;
                c.beginPath(); c.moveTo(lmp.x, lmp.y); c.lineTo(lmp.x, lmp.y - 22); c.stroke();
                c.fillStyle = '#facc15';
                c.beginPath(); c.moveTo(lmp.x - 5, lmp.y - 20); c.lineTo(lmp.x + 5, lmp.y - 20); c.lineTo(lmp.x + 3, lmp.y - 26); c.lineTo(lmp.x - 3, lmp.y - 26); c.closePath(); c.fill();
                const ch = fp(0.85, 14);
                c.fillStyle = '#b91c1c'; c.fillRect(ch.x - 7, ch.y - 11, 14, 11);
                c.fillStyle = '#dc2626'; c.fillRect(ch.x - 6, ch.y - 7, 12, 6);
            });
            drawWoodenDoor(ctx, facePt, 0.41, 0.59, 48, '#78350f', '#fef08a', isHover);
        }

        drawIsoFacadeSign(ctx, facePt, h, b.label, b.signBg, b.signBorder, isHover);

        // Bina girişini çerçeveleyen küçük saksı çiçekleri (katman sırasına birebir uyumlu)
        drawEntranceFlowerPots(ctx, facePt, b, isNight);
    }

    /**
     * Bina Kapı Önü Saksı Çiçekleri (Her binanın kendi karakterine uygun renkler)
     */
    function drawEntranceFlowerPots(ctx, facePt, b, isNight) {
        const colors = VENUE_FLOWER_PALETTE[b.id] || ['#ef4444', '#fde047'];
        const outwardX = (b.side === 'nw') ? 5 : -5;
        const outwardY = 3;
        const tSlots = [0.33, 0.67];

        for (let i = 0; i < tSlots.length; i++) {
            const base = facePt(tSlots[i], 0);
            const px = base.x + outwardX;
            const py = base.y + outwardY;

            ctx.save();
            // Küçük saksı gölgesi
            ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
            ctx.beginPath();
            ctx.ellipse(px, py + 1.5, 6.2, 2.8, 0, 0, Math.PI * 2);
            ctx.fill();

            // Terakota toprak saksı
            ctx.fillStyle = isNight ? '#7c2d12' : '#c2410c';
            ctx.strokeStyle = isNight ? '#431407' : '#7c2d12';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(px - 4.2, py + 1);
            ctx.lineTo(px + 4.2, py + 1);
            ctx.lineTo(px + 5.2, py - 5.5);
            ctx.lineTo(px - 5.2, py - 5.5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Saksı ağız şeridi
            ctx.fillStyle = isNight ? '#9a3412' : '#ea580c';
            ctx.fillRect(px - 5.6, py - 6.8, 11.2, 2.1);

            // Yeşil yaprak öbeği
            ctx.fillStyle = isNight ? '#166534' : '#2e9c44';
            ctx.beginPath(); ctx.arc(px, py - 9.5, 5.4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = isNight ? '#15803d' : '#4cc35c';
            ctx.beginPath(); ctx.arc(px - 2.2, py - 11.2, 3.4, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(px + 2.4, py - 10.6, 3.2, 0, Math.PI * 2); ctx.fill();

            // Renkli çiçek noktaları
            ctx.fillStyle = colors[0];
            ctx.beginPath(); ctx.arc(px - 2.4, py - 11.4, 1.7, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(px + 2.5, py - 9.8, 1.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = colors[1];
            ctx.beginPath(); ctx.arc(px + 0.3, py - 12.6, 1.6, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }
    }

    function shadeForTime(hex, isNight) {
        if (!isNight) return hex;
        // Gece modunda sıcak duvar tonlarını yumuşakça koyulaştır
        const map = {
            '#f6e6c8': '#6b5e4c', '#dfc79e': '#524738',
            '#f1f5f9': '#475569', '#cbd5e1': '#334155',
            '#f5e6c8': '#685b48', '#dcc59e': '#4f4435',
            '#863462': '#4a1d37', '#642347': '#361327',
            '#c67347': '#693921', '#a55630': '#512a18'
        };
        return map[hex] || '#334155';
    }

    /**
     * Bina Çatı Çizimi (Kiremit Piramit / Ahşap Üçgen Çatı / Modern Düz Çatı)
     */
    function drawBuildingRoof(ctx, b, rTL, rTR, rBR, rBL, isNight, isHover) {
        const strokeCol = isHover ? '#facc15' : (isNight ? '#1e293b' : '#475569');
        const cx = (rTL.x + rTR.x + rBR.x + rBL.x) * 0.25;
        const cy = (rTL.y + rTR.y + rBR.y + rBL.y) * 0.25;

        if (b.roofStyle === 'pitched_tile' || b.roofStyle === 'pitched_wood') {
            // 3B Eğimli Kiremit veya Ahşap Çatı!
            const peak = { x: cx, y: cy - 30 };
            const colLight = isNight ? (b.roofStyle === 'pitched_tile' ? '#7c321c' : '#57331a') : (b.roofStyle === 'pitched_tile' ? '#d96b3d' : '#a96b38');
            const colMid = isNight ? (b.roofStyle === 'pitched_tile' ? '#632715' : '#462814') : (b.roofStyle === 'pitched_tile' ? '#bf562c' : '#8d5528');
            const colDark = isNight ? '#471b0e' : '#73441f';

            polyPath(ctx, [rTL, rTR, peak]);
            ctx.fillStyle = colDark; ctx.fill(); ctx.strokeStyle = strokeCol; ctx.lineWidth = 1.2; ctx.stroke();
            polyPath(ctx, [rTL, rBL, peak]);
            ctx.fillStyle = colDark; ctx.fill(); ctx.stroke();
            polyPath(ctx, [rBL, rBR, peak]);
            ctx.fillStyle = colMid; ctx.fill(); ctx.stroke();
            polyPath(ctx, [rTR, rBR, peak]);
            ctx.fillStyle = colLight; ctx.fill(); ctx.stroke();

            // Kiremit oluk çizgileri
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
            ctx.lineWidth = 0.9;
            for (let i = 1; i <= 4; i++) {
                const t = i / 5;
                ctx.beginPath();
                ctx.moveTo(rTR.x + (rBR.x - rTR.x) * t, rTR.y + (rBR.y - rTR.y) * t);
                ctx.lineTo(peak.x, peak.y);
                ctx.moveTo(rBL.x + (rBR.x - rBL.x) * t, rBL.y + (rBR.y - rBL.y) * t);
                ctx.lineTo(peak.x, peak.y);
                ctx.stroke();
            }
            return;
        }

        // Düz teras çatı + iç pervaz
        polyPath(ctx, [rTL, rTR, rBR, rBL]);
        ctx.fillStyle = isNight ? '#334155' : b.roof;
        ctx.fill();
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = isHover ? 2.2 : 1.4;
        ctx.stroke();

        const inset = 0.14;
        const c1 = { x: rTL.x + (rBR.x - rTL.x) * inset, y: rTL.y + (rBR.y - rTL.y) * inset };
        const c2 = { x: rTR.x + (rBL.x - rTR.x) * inset, y: rTR.y + (rBL.y - rTR.y) * inset };
        const c3 = { x: rBR.x + (rTL.x - rBR.x) * inset, y: rBR.y + (rTL.y - rBR.y) * inset };
        const c4 = { x: rBL.x + (rTR.x - rBL.x) * inset, y: rBL.y + (rTR.y - rBL.y) * inset };
        polyPath(ctx, [c1, c2, c3, c4]);
        ctx.fillStyle = isNight ? 'rgba(15, 23, 42, 0.45)' : 'rgba(15, 23, 42, 0.12)';
        ctx.fill();

        if (b.roofStyle === 'flat_ac') {
            ctx.fillStyle = isNight ? '#475569' : '#cbd5e1';
            ctx.strokeStyle = '#475569';
            ctx.lineWidth = 1;
            ctx.fillRect(cx - 10, cy - 6, 20, 11);
            ctx.strokeRect(cx - 10, cy - 6, 20, 11);
            ctx.beginPath(); ctx.arc(cx - 3, cy - 0.5, 3.2, 0, Math.PI * 2); ctx.stroke();
        }
    }

    function drawFacadeWindow(ctx, facePt, t0, t1, z0, z1, fill, stroke, drawInterior) {
        const w1 = facePt(t0, z1);
        const w2 = facePt(t1, z1);
        const w3 = facePt(t1, z0);
        const w4 = facePt(t0, z0);
        ctx.save();
        polyPath(ctx, [w1, w2, w3, w4]);
        ctx.fillStyle = fill;
        ctx.fill();
        if (typeof drawInterior === 'function') {
            ctx.save();
            ctx.clip();
            drawInterior(ctx, facePt);
            ctx.restore();
        }
        polyPath(ctx, [w1, w2, w3, w4]);
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
    }

    function drawWoodenDoor(ctx, facePt, t0, t1, doorH, woodCol, handleCol, isHover) {
        const d1 = facePt(t0, doorH);
        const d2 = facePt(t1, doorH);
        const d3 = facePt(t1, 0);
        const d4 = facePt(t0, 0);
        polyPath(ctx, [d1, d2, d3, d4]);
        ctx.fillStyle = isHover ? '#b45309' : woodCol;
        ctx.fill();
        ctx.strokeStyle = isHover ? '#facc15' : '#451a03';
        ctx.lineWidth = isHover ? 2.2 : 1.5;
        ctx.stroke();

        const midTop = facePt((t0 + t1) * 0.5, doorH);
        const midBot = facePt((t0 + t1) * 0.5, 0);
        ctx.beginPath(); ctx.moveTo(midTop.x, midTop.y); ctx.lineTo(midBot.x, midBot.y);
        ctx.strokeStyle = 'rgba(69, 26, 3, 0.6)'; ctx.lineWidth = 1; ctx.stroke();

        const knob = facePt((t0 + t1) * 0.5 + 0.03, doorH * 0.45);
        ctx.fillStyle = handleCol;
        ctx.beginPath(); ctx.arc(knob.x, knob.y, 1.8, 0, Math.PI * 2); ctx.fill();
    }

    function drawGlassDoor(ctx, facePt, t0, t1, doorH, borderCol, isHover) {
        const d1 = facePt(t0, doorH);
        const d2 = facePt(t1, doorH);
        const d3 = facePt(t1, 0);
        const d4 = facePt(t0, 0);
        polyPath(ctx, [d1, d2, d3, d4]);
        ctx.fillStyle = isHover ? '#bae6fd' : 'rgba(125, 211, 252, 0.72)';
        ctx.fill();
        ctx.strokeStyle = isHover ? '#facc15' : '#0369a1';
        ctx.lineWidth = isHover ? 2.2 : 1.6;
        ctx.stroke();

        const midTop = facePt((t0 + t1) * 0.5, doorH);
        const midBot = facePt((t0 + t1) * 0.5, 0);
        ctx.beginPath(); ctx.moveTo(midTop.x, midTop.y); ctx.lineTo(midBot.x, midBot.y);
        ctx.strokeStyle = '#0369a1'; ctx.lineWidth = 1.2; ctx.stroke();
    }

    function drawArchedWoodDoor(ctx, facePt, t0, t1, doorH, isHover) {
        const bL = facePt(t0, 0);
        const bR = facePt(t1, 0);
        const sL = facePt(t0, doorH * 0.68);
        const sR = facePt(t1, doorH * 0.68);
        const topC = facePt((t0 + t1) * 0.5, doorH + 5);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(bL.x, bL.y);
        ctx.lineTo(sL.x, sL.y);
        ctx.quadraticCurveTo(topC.x, topC.y, sR.x, sR.y);
        ctx.lineTo(bR.x, bR.y);
        ctx.closePath();

        ctx.fillStyle = isHover ? '#b45309' : '#78350f';
        ctx.fill();
        ctx.strokeStyle = isHover ? '#facc15' : '#451a03';
        ctx.lineWidth = isHover ? 2.4 : 1.7;
        ctx.stroke();
        ctx.restore();
    }

    function drawIsoFacadeSign(ctx, facePt, h, text, bgCol, borderCol, isHover) {
        const pL = facePt(0.06, h - 6);
        const pR = facePt(0.94, h - 6);
        const midX = (pL.x + pR.x) * 0.5;
        const midY = (pL.y + pR.y) * 0.5 - 6;

        const slope = (pR.y - pL.y) / (pR.x - pL.x);
        const spanW = Math.abs(pR.x - pL.x);

        ctx.save();
        ctx.translate(midX, midY);
        ctx.transform(1, slope, 0, 1, 0, 0);

        const boxW = Math.min(spanW * 0.98, 138);
        const boxH = 19;

        ctx.fillStyle = bgCol;
        ctx.beginPath();
        ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 4);
        ctx.fill();

        ctx.strokeStyle = isHover ? '#facc15' : borderCol;
        ctx.lineWidth = isHover ? 2.2 : 1.4;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 0, 0.5);
        ctx.restore();
    }

    /**
     * Klasik Mavi Karayolu Tipi Yön Tabelaları (← SAHİL ve CADDE →)
     */
    function drawBridgeSign(ctx, x, y, text, isHover) {
        ctx.save();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, y + 6); ctx.lineTo(x, y + 28);
        ctx.stroke();

        ctx.fillStyle = isHover ? '#0369a1' : '#0284c7';
        ctx.beginPath();
        ctx.roundRect(x - 42, y - 13, 84, 22, 5);
        ctx.fill();
        ctx.strokeStyle = isHover ? '#facc15' : '#ffffff';
        ctx.lineWidth = isHover ? 2.4 : 1.8;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x, y - 2);
        ctx.restore();
    }

    /**
     * 1. STATİK KLASİK MAHALLE & YEŞİL PARK ARKA PLANI (bgCache — 60 FPS)
     */
    function renderStaticMeydanNeonTo(bctx, width, height) {
        const isNight = (typeof isNightMode !== 'undefined') ? isNightMode : false;
        bctx.clearRect(0, 0, width, height);

        // A) ZEMİN: YEMYEŞİL GÜNEŞLİ PARK ÇİMİ (Tüm ekranı doldurur — sıfır siyah boşluk!)
        const grassGrad = bctx.createLinearGradient(0, 0, width, height);
        if (isNight) {
            grassGrad.addColorStop(0, '#143322');
            grassGrad.addColorStop(0.5, '#193e29');
            grassGrad.addColorStop(1, '#10291b');
        } else {
            grassGrad.addColorStop(0, '#52be5e');
            grassGrad.addColorStop(0.5, '#46ad52');
            grassGrad.addColorStop(1, '#399645');
        }
        bctx.fillStyle = grassGrad;
        bctx.fillRect(0, 0, width, height);

        // Çim dokusu & renkli kır çiçekleri (deterministik — 60 FPS önbellekli)
        for (let i = 0; i < 220; i++) {
            const fx = (i * 137 + 23) % width;
            const fy = (i * 89 + 19) % height;
            bctx.fillStyle = (i % 3 === 0)
                ? (isNight ? 'rgba(250, 204, 21, 0.35)' : '#fef08a')
                : (i % 3 === 1 ? (isNight ? 'rgba(255, 255, 255, 0.25)' : '#ffffff') : (isNight ? 'rgba(244, 114, 182, 0.35)' : '#fda4af'));
            bctx.beginPath();
            bctx.arc(fx, fy, (i % 4 === 0) ? 2.4 : 1.7, 0, Math.PI * 2);
            bctx.fill();
        }

        // B) ANA TAŞ PARKE MEYDAN + BİNA KALDIRIMI + 2 YAYA BULVARI
        const stoneBase = isNight ? '#343946' : '#e6d6ba';
        const stoneCurb = isNight ? '#475569' : '#cbb692';
        const sidewalkTone = isNight ? '#2c313d' : '#dbc7a4';

        // Binaların oturduğu çevre kaldırım terası (u: 0.00..1.00, v: 0.00..1.00)
        drawIsoQuad(bctx, 0.01, 0.01, 1.00, 1.00, sidewalkTone, stoneCurb, 2);

        // Sol-Alt (← SAHİL) ve Sağ-Alt (CADDE →) Geniş Taş Yaya Bulvarları
        drawIsoQuad(bctx, BRIDGE_WEST.uMin, BRIDGE_WEST.vStart, BRIDGE_WEST.uMax, BRIDGE_WEST.vEnd, stoneBase, stoneCurb, 2);
        drawIsoQuad(bctx, BRIDGE_EAST.uStart, BRIDGE_EAST.vMin, BRIDGE_EAST.uMax, BRIDGE_EAST.vMax, stoneBase, stoneCurb, 2);

        // Ana Geniş Taş Parke Meydanı (u: 0.22..1.00, v: 0.22..1.00)
        const cN = iso(0.22, 0.22), cE = iso(1.00, 0.22), cS = iso(1.00, 1.00), cW = iso(0.22, 1.00);
        polyPath(bctx, [cN, cE, cS, cW]);
        const plazaGrad = bctx.createRadialGradient(500, 374, 30, 500, 374, 440);
        if (isNight) {
            plazaGrad.addColorStop(0, '#414756');
            plazaGrad.addColorStop(0.65, '#323744');
            plazaGrad.addColorStop(1, '#272c38');
        } else {
            plazaGrad.addColorStop(0, '#efe2ca');
            plazaGrad.addColorStop(0.65, '#e3d1b2');
            plazaGrad.addColorStop(1, '#d4be9a');
        }
        bctx.fillStyle = plazaGrad;
        bctx.fill();
        bctx.strokeStyle = stoneCurb;
        bctx.lineWidth = 2.4;
        bctx.stroke();

        // Doğal Arnavut Kaldırımı / İzometrik Taş Parke Derzleri + Hafif Yıpranmış Taş Dokuları
        bctx.save();
        // Deterministik taş tonu farkları (el yapımı sıcak parke dokusu, 0 FPS maliyet — bgCache içinde)
        const step = 0.045;
        let tileIdx = 0;
        for (let tu = 0.22; tu < 0.96; tu += step) {
            for (let tv = 0.22; tv < 0.96; tv += step) {
                tileIdx++;
                const hash = (tileIdx * 37 + Math.round(tu * 100) * 13 + Math.round(tv * 100) * 29) % 19;
                if (hash === 0 || hash === 4) {
                    drawIsoQuad(bctx, tu, tv, tu + step, tv + step,
                        isNight ? 'rgba(148, 163, 184, 0.07)' : 'rgba(255, 250, 238, 0.22)', null);
                } else if (hash === 7 || hash === 12) {
                    drawIsoQuad(bctx, tu, tv, tu + step, tv + step,
                        isNight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(139, 102, 58, 0.095)', null);
                } else if (hash === 15) {
                    // Hafif yıpranmış taş damarı / mikro çatlak
                    const pMid = iso(tu + step * 0.5, tv + step * 0.5);
                    bctx.strokeStyle = isNight ? 'rgba(15, 23, 42, 0.28)' : 'rgba(120, 88, 52, 0.22)';
                    bctx.lineWidth = 0.9;
                    bctx.beginPath();
                    bctx.moveTo(pMid.x - 5, pMid.y - 1);
                    bctx.lineTo(pMid.x + 1, pMid.y + 1.5);
                    bctx.lineTo(pMid.x + 5, pMid.y - 0.5);
                    bctx.stroke();
                }
            }
        }
        // Çakıl & aşınmış kenar noktaları
        for (let p = 0; p < 55; p++) {
            const pu = 0.24 + ((p * 73 + 11) % 72) / 100;
            const pv = 0.24 + ((p * 47 + 19) % 72) / 100;
            const pt = iso(pu, pv);
            bctx.fillStyle = (p % 2 === 0)
                ? (isNight ? 'rgba(15, 23, 42, 0.24)' : 'rgba(138, 105, 65, 0.20)')
                : (isNight ? 'rgba(226, 232, 240, 0.10)' : 'rgba(255, 252, 242, 0.34)');
            bctx.beginPath();
            bctx.ellipse(pt.x, pt.y, (p % 3) + 1.2, 1.0, 0, 0, Math.PI * 2);
            bctx.fill();
        }

        bctx.strokeStyle = isNight ? 'rgba(15, 23, 42, 0.35)' : 'rgba(139, 108, 70, 0.22)';
        bctx.lineWidth = 1;
        // Ana meydan + kaldırım taş ızgarası
        for (let t = 0.04; t <= 1.00; t += 0.045) {
            const a1 = iso(t, 0.02), a2 = iso(t, 1.00);
            bctx.beginPath(); bctx.moveTo(a1.x, a1.y); bctx.lineTo(a2.x, a2.y); bctx.stroke();
            const b1 = iso(0.02, t), b2 = iso(1.00, t);
            bctx.beginPath(); bctx.moveTo(b1.x, b1.y); bctx.lineTo(b2.x, b2.y); bctx.stroke();
        }
        // Sol & Sağ Bulvar taş derzleri
        for (let t = 1.04; t <= 1.48; t += 0.06) {
            const w1 = iso(BRIDGE_WEST.uMin, t), w2 = iso(BRIDGE_WEST.uMax, t);
            bctx.beginPath(); bctx.moveTo(w1.x, w1.y); bctx.lineTo(w2.x, w2.y); bctx.stroke();
            const e1 = iso(t, BRIDGE_EAST.vMin), e2 = iso(t, BRIDGE_EAST.vMax);
            bctx.beginPath(); bctx.moveTo(e1.x, e1.y); bctx.lineTo(e2.x, e2.y); bctx.stroke();
        }
        bctx.restore();

        // İç Meydan Dekoratif Doğal Taş Çerçevesi (u/v: 0.31..0.93)
        drawIsoQuad(bctx, 0.31, 0.31, 0.93, 0.93, null, isNight ? 'rgba(148, 163, 184, 0.25)' : 'rgba(161, 130, 88, 0.45)', 2.2);

        // Güney Köşe Yeşil Çim Park Üçgeni (u: 0.91..1.00, v: 0.91..1.00 — 2 ahşap bankın arkası)
        drawIsoQuad(bctx, 0.91, 0.91, 1.01, 1.01, isNight ? '#193e29' : '#46ad52', isNight ? '#143322' : '#2f823c', 1.8);

        // C) 3D BUDANMIŞ YEŞİL PARK ÇİTLERİ (Meydanın ön kenarlarını ve bulvar ağızlarını şıkça çerçeveler!)
        drawIsoHedge(bctx, 0.22, 1.00, BRIDGE_WEST.uMin - 0.01, 1.04, isNight);
        drawIsoHedge(bctx, BRIDGE_WEST.uMax + 0.01, 1.00, 0.99, 1.04, isNight);
        drawIsoHedge(bctx, 1.00, 0.22, 1.04, BRIDGE_EAST.vMin - 0.01, isNight);
        drawIsoHedge(bctx, 1.00, BRIDGE_EAST.vMax + 0.01, 1.04, 0.99, isNight);

        // D) KUZEY TEPE REKLAM PANOSU ZEMİNİ (Çim ada + 4 toprak saksı çalı)
        drawIsoQuad(bctx, 0.01, 0.01, 0.34, 0.34, isNight ? '#193e29' : '#4cb85c', stoneCurb, 1.8);
        const potPts = [
            { x: 432, y: 122 }, { x: 462, y: 128 }, { x: 538, y: 128 }, { x: 568, y: 122 }
        ];
        potPts.forEach(pt => {
            bctx.fillStyle = '#9a3412';
            bctx.beginPath(); bctx.roundRect(pt.x - 7, pt.y - 4, 14, 9, 2); bctx.fill();
            bctx.fillStyle = isNight ? '#1f6e3a' : '#2ea043';
            bctx.beginPath(); bctx.arc(pt.x, pt.y - 7, 7, 0, Math.PI * 2); bctx.fill();
            bctx.fillStyle = '#fde047';
            bctx.beginPath(); bctx.arc(pt.x - 2, pt.y - 8, 1.6, 0, Math.PI * 2); bctx.fill();
            bctx.fillStyle = '#f43f5e';
            bctx.beginPath(); bctx.arc(pt.x + 2.5, pt.y - 6, 1.5, 0, Math.PI * 2); bctx.fill();
        });

        // E) 5 KLASİK MAHALLE BİNASI (Doğrudan Taş Kaldırım Üstünde!)
        for (let i = 0; i < VENUES.length; i++) {
            drawVenueBuilding(bctx, VENUES[i], isNight, false);
        }

        // F) Gece Modunda Sıcak Sarı Park Lambası Zemin Işıkları
        if (isNight) {
            for (let i = 0; i < LAMPS.length; i++) {
                const lp = iso(LAMPS[i].u, LAMPS[i].v);
                const lg = bctx.createRadialGradient(lp.x, lp.y, 6, lp.x, lp.y, 76);
                lg.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
                lg.addColorStop(0.55, 'rgba(245, 158, 11, 0.12)');
                lg.addColorStop(1, 'rgba(0, 0, 0, 0)');
                bctx.fillStyle = lg;
                bctx.beginPath();
                bctx.ellipse(lp.x, lp.y, 76, 38, 0, 0, Math.PI * 2);
                bctx.fill();
            }
        }

        // G) Bank Yanı Klasik Park Çöp Kovaları artık 3D Katı Model olarak Y-Sorted ön planda çizilir!
    }

    /**
     * Beyaz Mermer Sekizgen Meydan Fıskiyesi (Berrak Turkuaz Su & Canlı Su Damlaları)
     */
    function drawOctagonalFountain(ctx, now) {
        const isNight = (typeof isNightMode !== 'undefined') ? isNightMode : false;
        const c = iso(FOUNTAIN_UV.u, FOUNTAIN_UV.v); // (500, 374)
        const rx = 62, ry = 31;

        const oct = (scale, dy) => {
            const pts = [];
            for (let i = 0; i < 8; i++) {
                const ang = (Math.PI / 8) + (i * Math.PI / 4);
                pts.push({
                    x: c.x + Math.cos(ang) * rx * scale,
                    y: c.y + dy + Math.sin(ang) * ry * scale
                });
            }
            return pts;
        };

        ctx.save();
        // Çift Katmanlı 3D Yere Mıhlama Kontak Gölgesi (MEKAN_TASARLAMA_REHBERI.md §6)
        drawContactShadowEllipse(ctx, c.x, c.y + 10, rx, ry);

        // Mermer dış duvar (alt kalınlık)
        polyPath(ctx, oct(1.0, 10));
        ctx.fillStyle = isNight ? '#64748b' : '#c9c1b2';
        ctx.fill();
        ctx.strokeStyle = isNight ? '#334155' : '#8c8375';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Mermer üst parapet
        polyPath(ctx, oct(1.0, -4));
        ctx.fillStyle = isNight ? '#94a3b8' : '#f2ece1';
        ctx.fill();
        ctx.stroke();

        // Berrak Turkuaz Su Havuzu
        polyPath(ctx, oct(0.84, -4));
        const waterGrad = ctx.createRadialGradient(c.x, c.y - 6, 4, c.x, c.y - 4, 52);
        waterGrad.addColorStop(0, isNight ? '#7dd3fc' : '#e0f2fe');
        waterGrad.addColorStop(0.45, isNight ? '#0284c7' : '#38bdf8');
        waterGrad.addColorStop(1, isNight ? '#0369a1' : '#0284c7');
        ctx.fillStyle = waterGrad;
        ctx.fill();

        // 3 Katmanlı Hareketli Su Halkaları & Işık Dalgalanması
        for (let r = 0; r < 3; r++) {
            const phase = ((now / 1650) + r * 0.333) % 1;
            const alpha = Math.sin(phase * Math.PI) * 0.82;
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1.9 - phase * 0.9;
            ctx.beginPath();
            ctx.ellipse(c.x, c.y - 4.5, 10 + phase * 38, 5 + phase * 18.5, 0, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Su yüzeyi parıltı kıvılcımları (Gündüz güneş ışığı, gece sıcak lamba yansıması)
        for (let s = 0; s < 6; s++) {
            const ang = (s * Math.PI / 3) + Math.sin(now / 1300 + s) * 0.25;
            const dist = 20 + (s % 2) * 14;
            const sx = c.x + Math.cos(ang) * dist;
            const sy = (c.y - 4.5) + Math.sin(ang) * (dist * 0.45);
            const twinkle = Math.max(0, Math.sin(now / 260 + s * 1.7));
            if (twinkle > 0.25) {
                const rad = 1.4 + twinkle * 2.2;
                ctx.fillStyle = isNight
                    ? `rgba(254, 240, 138, ${(twinkle * 0.85).toFixed(2)})`
                    : `rgba(255, 255, 255, ${(twinkle * 0.95).toFixed(2)})`;
                ctx.beginPath();
                ctx.moveTo(sx, sy - rad);
                ctx.lineTo(sx + rad * 0.45, sy - rad * 0.35);
                ctx.lineTo(sx + rad, sy);
                ctx.lineTo(sx + rad * 0.45, sy + rad * 0.35);
                ctx.lineTo(sx, sy + rad);
                ctx.lineTo(sx - rad * 0.45, sy + rad * 0.35);
                ctx.lineTo(sx - rad, sy);
                ctx.lineTo(sx - rad * 0.45, sy - rad * 0.35);
                ctx.closePath();
                ctx.fill();
            }
        }

        // Orta 2 Katlı Oyma Mermer Çanak
        ctx.fillStyle = isNight ? '#cbd5e1' : '#e7dfd0';
        ctx.strokeStyle = isNight ? '#475569' : '#9c9282';
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.ellipse(c.x, c.y - 19, 23, 11.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath(); ctx.ellipse(c.x, c.y - 20, 17, 8, 0, 0, Math.PI * 2); ctx.fill();

        // Alt çanaktan havuza düşen köpük halkaları
        const splashP = (now / 420) % 1;
        ctx.strokeStyle = `rgba(240, 249, 255, ${(0.85 - splashP * 0.65).toFixed(2)})`;
        ctx.lineWidth = 1.2;
        const dropPts = [
            { x: c.x - 17, y: c.y - 11 },
            { x: c.x + 17, y: c.y - 11 },
            { x: c.x - 8, y: c.y - 6 },
            { x: c.x + 8, y: c.y - 6 }
        ];
        for (let i = 0; i < dropPts.length; i++) {
            const dp = dropPts[i];
            const ph = (splashP + i * 0.25) % 1;
            ctx.beginPath();
            ctx.ellipse(dp.x, dp.y, 2.5 + ph * 6.5, 1.2 + ph * 3.2, 0, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.fillStyle = isNight ? '#e2e8f0' : '#f5f0e6';
        ctx.beginPath(); ctx.ellipse(c.x, c.y - 33, 13, 6.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // 4 Zarif Su Fıskiyesi Kemeri + Tepe Su Damlaları
        const jetH = 13 + Math.sin(now / 180) * 2.8;
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.94)';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y - 34);
        ctx.quadraticCurveTo(c.x - 11, c.y - 42 - jetH, c.x - 17, c.y - 20);
        ctx.moveTo(c.x, c.y - 34);
        ctx.quadraticCurveTo(c.x + 11, c.y - 42 - jetH, c.x + 17, c.y - 20);
        ctx.moveTo(c.x, c.y - 34);
        ctx.quadraticCurveTo(c.x - 6, c.y - 39 - jetH * 0.85, c.x - 9, c.y - 17);
        ctx.moveTo(c.x, c.y - 34);
        ctx.quadraticCurveTo(c.x + 6, c.y - 39 - jetH * 0.85, c.x + 9, c.y - 17);
        ctx.stroke();

        // Tepe su sıçrama damlacıkları
        for (let d = 0; d < 5; d++) {
            const dp = ((now / 520) + d * 0.2) % 1;
            const dx = Math.sin(d * 2.1) * (4 + dp * 11);
            const dy = -36 - Math.sin(dp * Math.PI) * 16 + dp * 8;
            ctx.fillStyle = `rgba(240, 249, 255, ${(1 - dp * 0.8).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(c.x + dx, c.y + dy, 1.5, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    /**
     * 3D Katı İzometrik Ahşap & Dökme Demir Park Bankı (renderAvmMall.js drawIsoBox standardı)
     * part: 'all' (kuzey bankları), 'base' (güney bankları ayak+oturak), 'backrest' (güney bankları ön sırtlık)
     */
    function benchLocalBox(b, a0, a1, c0, c1, h0, h1) {
        return b.axis === 'u'
            ? { u0: a0, u1: a1, v0: c0, v1: c1, h0, h1 }
            : { u0: c0, u1: c1, v0: a0, v1: a1, h0, h1 };
    }

    function getBenchAxisRange(b) {
        return b.axis === 'u'
            ? { a0: b.u0, a1: b.u1, c0: b.v0, c1: b.v1 }
            : { a0: b.v0, a1: b.v1, c0: b.u0, c1: b.u1 };
    }

    function drawIsoBench(ctx, bench, part, sliceIdx) {
        const isNight = (typeof isNightMode !== 'undefined') ? isNightMode : false;
        const { a0, a1, c0, c1 } = getBenchAxisRange(bench);
        const aMid = (a0 + a1) * 0.5;
        const sa0 = (sliceIdx === 1) ? (aMid - 0.0015) : a0;
        const sa1 = (sliceIdx === 0) ? aMid : a1;
        const hasLeftLeg = (sliceIdx === undefined || sliceIdx === 0);
        const hasRightLeg = (sliceIdx === undefined || sliceIdx === 1);
        const showAxisEnd = (sliceIdx === undefined || sliceIdx === 1);

        const legCol = '#334155';
        const seatCol = isNight ? '#7c4a21' : '#b87135';
        const backCol = isNight ? '#633818' : '#9a5824';
        const strokeCol = isNight ? 'rgba(15, 23, 42, 0.55)' : 'rgba(69, 26, 3, 0.32)';
        const drawBase = (!part || part === 'all' || part === 'base');
        const drawBack = (!part || part === 'all' || part === 'backrest');

        const showU = (bench.axis === 'u') ? showAxisEnd : true;
        const showV = (bench.axis === 'v') ? showAxisEnd : true;

        ctx.save();
        if (drawBase) {
            // Çift Katmanlı 3D Yere Mıhlama Kontak Gölgesi (dilim tabanı)
            const sb = benchLocalBox(bench, sa0, sa1, c0, c1, 0, 0);
            drawIsoQuad(ctx, sb.u0 - 0.004, sb.v0 - 0.004, sb.u1 + 0.005, sb.v1 + 0.005, 'rgba(0, 0, 0, 0.34)', null);
            drawIsoQuad(ctx, sb.u0 + 0.001, sb.v0 + 0.001, sb.u1 - 0.001, sb.v1 - 0.001, 'rgba(0, 0, 0, 0.72)', null);

            // 2 Dökme Demir Ayak (3D katı kutu — sol dilim sol ayağı, sağ dilim sağ ayağı çizer)
            if (hasLeftLeg) {
                drawIsoBox(ctx, benchLocalBox(bench, a0 + 0.006, a0 + 0.014, c0 + 0.003, c1 - 0.003, 0, 8), legCol, true, true, strokeCol);
            }
            if (hasRightLeg) {
                drawIsoBox(ctx, benchLocalBox(bench, a1 - 0.014, a1 - 0.006, c0 + 0.003, c1 - 0.003, 0, 8), legCol, true, true, strokeCol);
            }

            // Sıcak Meşe Ahşap Oturak Tablası (3D katı kütle)
            const seatC0 = (bench.faceDir > 0) ? (c0 + 0.003) : c0;
            const seatC1 = (bench.faceDir > 0) ? c1 : (c1 - 0.003);
            drawIsoBox(ctx, benchLocalBox(bench, sa0, sa1, seatC0, seatC1, 8, 13), seatCol, showU, showV, strokeCol);
        }

        if (drawBack) {
            // Ahşap Sırtlık (faceDir > 0 ise c0 arka tarafta, faceDir < 0 ise c1 ön-dış tarafta)
            const backC0 = (bench.faceDir > 0) ? c0 : (c1 - 0.007);
            const backC1 = (bench.faceDir > 0) ? (c0 + 0.007) : c1;
            drawIsoBox(ctx, benchLocalBox(bench, sa0, sa1, backC0, backC1, 13, 25), backCol, showU, showV, strokeCol);
        }
        ctx.restore();
    }

    /**
     * Bankların 2'şerli oturma koltuklarını (renderAvmMall.js buildDecorSeats standardı — t=0.25, 0.75) üretir
     * ve seatRegistry.js'deki STATIC_ROOM_SEATS.meydan_neon listesini otomatik eşitler.
     */
    function buildMeydanNeonSeats() {
        const seats = [];
        for (let i = 0; i < BENCHES.length; i++) {
            const b = BENCHES[i];
            const { a0, a1, c0, c1 } = getBenchAxisRange(b);
            const seatC = (b.faceDir > 0) ? (c1 + 0.004) : (c0 + 0.006);
            [0.25, 0.75].forEach(t => {
                const a = a0 + (a1 - a0) * t;
                const feet = (b.axis === 'u') ? iso(a, seatC) : iso(seatC, a);
                seats.push({
                    x: Math.round(feet.x),
                    y: Math.round(feet.y - 21),
                    facing: b.facing,
                    label: b.label
                });
            });
        }
        return seats;
    }

    if (typeof window !== 'undefined' && window.STATIC_ROOM_SEATS) {
        const arr = window.STATIC_ROOM_SEATS.meydan_neon || (window.STATIC_ROOM_SEATS.meydan_neon = []);
        arr.length = 0;
        buildMeydanNeonSeats().forEach(s => arr.push(s));
    }

    /**
     * Y-Sorted Klasik Park Çöp Kovası (Çift Katmanlı Kontak Gölgeli 3D Silindir)
     */
    function drawTrashBin(ctx, bin, isNight) {
        const bp = iso(bin.u, bin.v);
        ctx.save();
        drawContactShadowEllipse(ctx, bp.x, bp.y + 1, bin.rx, bin.ry);
        ctx.fillStyle = isNight ? '#1e293b' : '#334155';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bp.x - 5, bp.y - 12, 10, 13, 2.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(bp.x - 3.8, bp.y - 9.5, 7.6, 2.2);
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.ellipse(bp.x, bp.y - 12, 5, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    /**
     * Nostaljik Siyah Dökme Demir Park Lambası (Gece sıcak sarı ışık!)
     */
    function drawParkLamp(ctx, u, v, now) {
        const isNight = (typeof isNightMode !== 'undefined') ? isNightMode : false;
        const p = iso(u, v);

        ctx.save();
        // Çift Katmanlı 3D Yere Mıhlama Kontak Gölgesi
        drawContactShadowEllipse(ctx, p.x, p.y + 1, 7, 3.5);

        // Dökme demir kaide & direk
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 6.5, 3.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 52); ctx.stroke();

        // Fener başlığı
        if (isNight) {
            const glow = 0.85 + 0.15 * Math.sin(now / 700 + u * 5);
            const lg = ctx.createRadialGradient(p.x, p.y - 57, 2, p.x, p.y - 57, 26);
            lg.addColorStop(0, `rgba(254, 240, 138, ${0.95 * glow})`);
            lg.addColorStop(0.5, `rgba(245, 158, 11, ${0.42 * glow})`);
            lg.addColorStop(1, 'rgba(245, 158, 11, 0)');
            ctx.fillStyle = lg;
            ctx.beginPath(); ctx.arc(p.x, p.y - 57, 26, 0, Math.PI * 2); ctx.fill();
        }

        // Fener camı
        ctx.fillStyle = isNight ? '#fef08a' : '#e0f2fe';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(p.x - 5, p.y - 52);
        ctx.lineTo(p.x + 5, p.y - 52);
        ctx.lineTo(p.x + 6.5, p.y - 62);
        ctx.lineTo(p.x - 6.5, p.y - 62);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Fener şapkası
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(p.x - 8, p.y - 62);
        ctx.lineTo(p.x, p.y - 68);
        ctx.lineTo(p.x + 8, p.y - 62);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    /**
     * Dolgun Güneşli Yeşil Park Ağacı (Y-Sorted)
     */
    function drawParkTree(ctx, t) {
        const isNight = (typeof isNightMode !== 'undefined') ? isNightMode : false;
        ctx.save();
        // Yumuşak zemin gölgesi
        ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
        ctx.beginPath();
        ctx.ellipse(t.x + 4, t.y + 15, t.r * 0.85, t.r * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();

        // Kahverengi ağaç gövdesi
        ctx.fillStyle = isNight ? '#451a03' : '#78350f';
        ctx.fillRect(t.x - 4.5, t.y - 8, 9, 24);
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1;
        ctx.strokeRect(t.x - 4.5, t.y - 8, 9, 24);

        // Çok katmanlı gür yeşil yaprak tacı
        ctx.fillStyle = isNight ? '#14532d' : '#267d34';
        ctx.beginPath(); ctx.arc(t.x, t.y - 16, t.r, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = isNight ? '#166534' : '#3ea34d';
        ctx.beginPath(); ctx.arc(t.x - t.r * 0.28, t.y - 22, t.r * 0.72, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(t.x + t.r * 0.30, t.y - 18, t.r * 0.64, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = isNight ? '#15803d' : '#65c466';
        ctx.beginPath(); ctx.arc(t.x - t.r * 0.16, t.y - 28, t.r * 0.44, 0, Math.PI * 2); ctx.fill();

        ctx.strokeStyle = isNight ? '#052e16' : '#1b5e27';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(t.x, t.y - 16, t.r, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
    }

    /**
     * Kafe Önü Şemsiyeli Açık Hava Masası (2 Ahşap Sandalye + Kahve Fincanları + Çizgili Şemsiye)
     */
    function drawCafeUmbrellaTable(ctx, tbl, isNight) {
        const p = iso(tbl.u, tbl.v);

        ctx.save();
        // Çift Katmanlı 3D Yere Mıhlama Kontak Gölgesi (Masa + Sandalyeler)
        drawContactShadowEllipse(ctx, p.x, p.y + 2, tbl.rx || 16, tbl.ry || 8);

        // 2 küçük ahşap kafe sandalyesi (masanın iki yanında)
        const chairOff = [{ dx: -12, dy: 2 }, { dx: 12, dy: -2 }];
        for (let i = 0; i < chairOff.length; i++) {
            const cx = p.x + chairOff[i].dx;
            const cy = p.y + chairOff[i].dy;
            // Sandalye bacakları
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(cx - 3, cy + 2); ctx.lineTo(cx - 3, cy - 4);
            ctx.moveTo(cx + 3, cy + 2); ctx.lineTo(cx + 3, cy - 4);
            ctx.stroke();
            // Oturak + sırtlık
            ctx.fillStyle = isNight ? '#78350f' : '#b45309';
            ctx.beginPath(); ctx.ellipse(cx, cy - 4.5, 4.4, 2.3, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = isNight ? '#451a03' : '#92400e';
            ctx.lineWidth = 2;
            const backDx = i === 0 ? -3.2 : 3.2;
            ctx.beginPath();
            ctx.moveTo(cx + backDx, cy - 4.5);
            ctx.lineTo(cx + backDx, cy - 11.5);
            ctx.stroke();
        }

        // Masa ayağı & krem mermer üst tabla
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y + 2);
        ctx.lineTo(p.x, p.y - 11);
        ctx.stroke();

        ctx.fillStyle = isNight ? '#cbd5e1' : '#fefce8';
        ctx.strokeStyle = isNight ? '#475569' : '#a8a29e';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 11, 10.5, 5.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Masa üstünde 2 minik kahve fincanı
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(p.x - 5.2, p.y - 13.5, 3, 2.4);
        ctx.fillRect(p.x + 2.4, p.y - 12.2, 3, 2.4);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(p.x - 4.7, p.y - 13.4, 2, 1);
        ctx.fillRect(p.x + 2.9, p.y - 12.1, 2, 1);

        // Ahşap şemsiye direği
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 11);
        ctx.lineTo(p.x, p.y - 35);
        ctx.stroke();

        // Kırmızı-Krem Çizgili Kafe Şemsiyesi (8 dilimli izometrik kubbe)
        const ux = p.x, uy = p.y - 36;
        const rx = 20, ry = 10.5;
        const apex = { x: ux, y: uy - 7 };
        for (let s = 0; s < 8; s++) {
            const a0 = (s * Math.PI) / 4;
            const a1 = ((s + 1) * Math.PI) / 4;
            const q1 = { x: ux + Math.cos(a0) * rx, y: uy + Math.sin(a0) * ry };
            const q2 = { x: ux + Math.cos(a1) * rx, y: uy + Math.sin(a1) * ry };
            ctx.beginPath();
            ctx.moveTo(apex.x, apex.y);
            ctx.lineTo(q1.x, q1.y);
            ctx.lineTo(q2.x, q2.y);
            ctx.closePath();
            const isRed = (s % 2 === 0);
            ctx.fillStyle = isNight
                ? (isRed ? '#991b1b' : '#cbd5e1')
                : (isRed ? (tbl.stripe || '#dc2626') : '#fffbeb');
            ctx.fill();
            ctx.strokeStyle = isNight ? 'rgba(15, 23, 42, 0.45)' : 'rgba(120, 53, 15, 0.25)';
            ctx.lineWidth = 0.75;
            ctx.stroke();
        }
        // Pirinç şemsiye tepesi
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(apex.x, apex.y - 1, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    /**
     * Ürküp Uçan Meydan Güvercinleri (Gündüz yemlenir, oyuncu yaklaşınca kanat çırpıp uzaklaşır)
     */
    function updatePigeons(now, playerPool) {
        for (let i = 0; i < PIGEONS.length; i++) {
            const pg = PIGEONS[i];
            if (!pg.nextHopAt) {
                pg.nextHopAt = now + 2600 + i * 1650;
            }
            if (pg.state === 'flying') {
                const t = Math.min(1, (now - pg.flightStart) / pg.flightDur);
                // Yumuşak süzülme eğrisi
                const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
                pg.x = pg.fromX + (pg.toX - pg.fromX) * ease;
                pg.y = pg.fromY + (pg.toY - pg.fromY) * ease;
                pg.z = Math.sin(t * Math.PI) * 58;
                if (t >= 1) {
                    pg.state = 'ground';
                    pg.z = 0;
                    pg.nextHopAt = now + 4200 + ((i * 1370 + now) % 3800);
                }
                continue;
            }

            // Yerdeyken yaklaşan görünür oyuncu var mı kontrol et (< 62px → ürküp uç!)
            let scaredBy = null;
            if (Array.isArray(playerPool)) {
                for (let p = 0; p < playerPool.length; p++) {
                    const entry = playerPool[p];
                    if (!entry || !entry.p || entry.p.isInvisible) continue;
                    const px = entry.p.x || 0;
                    const py = (entry.y || entry.p.y || 0) + 18;
                    if (Math.hypot(pg.x - px, pg.y - py) < 62) {
                        scaredBy = { x: px, y: py };
                        break;
                    }
                }
            }

            if (scaredBy) {
                // Oyuncudan en uzak açık taş parke noktasını seç
                let bestPt = null;
                let bestScore = -1;
                for (let s = 0; s < PIGEON_SPOTS.length; s++) {
                    const sp = iso(PIGEON_SPOTS[s].u, PIGEON_SPOTS[s].v);
                    const distFromPlayer = Math.hypot(sp.x - scaredBy.x, sp.y - scaredBy.y);
                    const distFromSelf = Math.hypot(sp.x - pg.x, sp.y - pg.y);
                    if (distFromSelf < 65) continue;
                    const score = distFromPlayer + ((s * 29 + Math.floor(now / 100)) % 45);
                    if (score > bestScore) {
                        bestScore = score;
                        bestPt = sp;
                    }
                }
                if (bestPt) {
                    let candX = bestPt.x + ((i - 1) * 14);
                    let candY = bestPt.y + ((i % 2 === 0) ? -6 : 6);
                    if (checkMeydanNeonCollision(candX, candY - 21)) {
                        candX = bestPt.x;
                        candY = bestPt.y;
                    }
                    pg.state = 'flying';
                    pg.fromX = pg.x;
                    pg.fromY = pg.y;
                    pg.toX = candX;
                    pg.toY = candY;
                    pg.flightStart = now;
                    pg.flightDur = 920 + (i * 140);
                    pg.facing = (pg.toX >= pg.fromX) ? 1 : -1;
                }
            } else if (now >= pg.nextHopAt) {
                // Sakin yemlenme sırasında ufak bir adım/yön değişimi
                const angle = ((now / 1000) + i * 2.1) % (Math.PI * 2);
                const nx = pg.x + Math.cos(angle) * 16;
                const ny = pg.y + Math.sin(angle) * 8;
                const uv = screenToIso(nx, ny);
                const clearPlaza = uv.u > 0.30 && uv.u < 0.88 && uv.v > 0.30 && uv.v < 0.88 &&
                    Math.hypot(uv.u - FOUNTAIN_UV.u, uv.v - FOUNTAIN_UV.v) > 0.145;
                if (clearPlaza) {
                    pg.facing = (nx >= pg.x) ? 1 : -1;
                    pg.x = nx;
                    pg.y = ny;
                } else {
                    pg.facing = -pg.facing;
                }
                pg.nextHopAt = now + 4500 + ((i * 1733 + now) % 3500);
            }
        }
    }

    function drawPigeon(ctx, pg, now) {
        const px = pg.x;
        const py = pg.y - pg.z;
        const dir = pg.facing || 1;
        const isFlying = (pg.state === 'flying');
        const peck = isFlying ? 0 : Math.max(0, Math.sin(now / 260 + pg.peckOffset) - 0.55) * 4.2;

        ctx.save();
        // Zemin gölgesi (havadayken küçülüp silikleşir)
        const shadowScale = Math.max(0.45, 1 - pg.z / 95);
        ctx.fillStyle = `rgba(15, 23, 42, ${(0.24 * shadowScale).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(pg.x, pg.y + 1.5, 5.2 * shadowScale, 2.3 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(px, py);
        ctx.scale(dir, 1);

        if (isFlying) {
            const flap = Math.sin(now / 42 + pg.peckOffset) * 7.5;
            // Arka kanat
            ctx.fillStyle = '#64748b';
            ctx.beginPath();
            ctx.moveTo(-1, -2);
            ctx.lineTo(-7, -8 - flap * 0.8);
            ctx.lineTo(2, -4);
            ctx.closePath();
            ctx.fill();

            // Gövde
            ctx.fillStyle = pg.bodyTint;
            ctx.beginPath();
            ctx.ellipse(0, -2, 5.2, 3.0, -0.15, 0, Math.PI * 2);
            ctx.fill();

            // Kuyruk
            ctx.fillStyle = '#475569';
            ctx.beginPath();
            ctx.moveTo(-4, -1.5);
            ctx.lineTo(-9, -0.2);
            ctx.lineTo(-8, -3.4);
            ctx.closePath();
            ctx.fill();

            // Ön kanat (canlı çırpma)
            ctx.fillStyle = '#e2e8f0';
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(-1, -2);
            ctx.lineTo(-5, -10 + flap);
            ctx.lineTo(4, -5 + flap * 0.4);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Kafa & turuncu gaga
            ctx.fillStyle = '#475569';
            ctx.beginPath(); ctx.arc(4.8, -4.2, 2.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f97316';
            ctx.beginPath(); ctx.moveTo(6.8, -4.4); ctx.lineTo(9.0, -3.8); ctx.lineTo(6.8, -3.2); ctx.closePath(); ctx.fill();
        } else {
            // İnce ayaklar
            ctx.strokeStyle = '#ea580c';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(-1, 0); ctx.lineTo(-1, -2.5);
            ctx.moveTo(1.5, 0); ctx.lineTo(1.5, -2.5);
            ctx.stroke();

            // Kuyruk
            ctx.fillStyle = '#475569';
            ctx.beginPath();
            ctx.moveTo(-3.5, -3.5);
            ctx.lineTo(-8.5, -2.2);
            ctx.lineTo(-7.2, -5.0);
            ctx.closePath();
            ctx.fill();

            // Gövde & kanat şeridi
            ctx.fillStyle = pg.bodyTint;
            ctx.beginPath();
            ctx.ellipse(0, -4.2, 5.0, 3.2, -0.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#64748b';
            ctx.beginPath();
            ctx.ellipse(-0.6, -4.0, 3.2, 1.7, -0.1, 0, Math.PI * 2);
            ctx.fill();

            // Kafa (yemlenirken öne eğilir)
            const hx = 4.2 + peck * 0.55;
            const hy = -6.8 + peck * 0.85;
            ctx.fillStyle = '#475569';
            ctx.beginPath(); ctx.arc(hx, hy, 2.3, 0, Math.PI * 2); ctx.fill();
            // Boyun yeşilimsi parıltısı
            ctx.fillStyle = '#14b8a6';
            ctx.beginPath(); ctx.arc(hx - 1.1, hy + 1.3, 1.2, 0, Math.PI * 2); ctx.fill();
            // Gaga
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.moveTo(hx + 2.0, hy - 0.3);
            ctx.lineTo(hx + 4.0, hy + 0.5);
            ctx.lineTo(hx + 2.0, hy + 1.0);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    }

    /**
     * Kır Kelebekleri (Gündüz yeşil çimen ve kır çiçekleri üstünde süzülür)
     */
    function drawButterflies(ctx, now) {
        ctx.save();
        for (let i = 0; i < BUTTERFLIES.length; i++) {
            const bf = BUTTERFLIES[i];
            const t = now * bf.sx + bf.phase;
            const x = bf.cx + Math.sin(t) * bf.rx;
            const y = bf.cy + Math.sin(now * bf.sy + bf.phase * 1.3) * bf.ry;
            const flap = 0.25 + Math.abs(Math.sin(now / 70 + bf.phase)) * 0.85;

            ctx.fillStyle = bf.color;
            // Sol & sağ minik kanatlar
            ctx.beginPath();
            ctx.ellipse(x - 2.3 * flap, y - 0.6, 2.6 * flap, 1.9, -0.35, 0, Math.PI * 2);
            ctx.ellipse(x + 2.3 * flap, y - 0.6, 2.6 * flap, 1.9, 0.35, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#1e293b';
            ctx.fillRect(x - 0.5, y - 1.8, 1.0, 3.2);
        }
        ctx.restore();
    }

    /**
     * Ateşböcekleri (Gece Modunda çimen, çit ve ağaç etrafında yumuşak altın-yeşil parıltı)
     */
    function drawFireflies(ctx, now) {
        ctx.save();
        for (let i = 0; i < FIREFLIES.length; i++) {
            const ff = FIREFLIES[i];
            const x = ff.cx + Math.sin(now * ff.sp + ff.phase) * ff.rx;
            const y = ff.cy + Math.cos(now * ff.sp * 1.35 + ff.phase) * ff.ry;
            const pulse = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(now / 420 + ff.phase * 2.1));

            // Yumuşak dış hale
            ctx.fillStyle = `rgba(190, 242, 100, ${(0.24 * pulse).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(x, y, 5.5 + pulse * 3.5, 0, Math.PI * 2);
            ctx.fill();

            // Parlak sıcak çekirdek
            ctx.fillStyle = `rgba(254, 240, 138, ${(0.92 * pulse).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(x, y, 1.7, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    function pointInPoly(px, py, pts) {
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
            const xi = pts[i].x, yi = pts[i].y;
            const xj = pts[j].x, yj = pts[j].y;
            const intersect = ((yi > py) !== (yj > py)) &&
                (px < (xj - xi) * (py - yi) / ((yj - yi) || 1e-9) + xi);
            if (intersect) inside = !inside;
        }
        return inside;
    }

    function isPointInVenueIso(mx, my, b) {
        const pTL = iso(b.u1, b.v1);
        const pTR = iso(b.u2, b.v1);
        const pBR = iso(b.u2, b.v2);
        const pBL = iso(b.u1, b.v2);
        const h = b.height + (b.roofStyle === 'pitched_tile' || b.roofStyle === 'pitched_wood' ? 18 : 0);
        const rTL = { x: pTL.x, y: pTL.y - h };
        const rTR = { x: pTR.x, y: pTR.y - h };
        const rBL = { x: pBL.x, y: pBL.y - h };
        const hull = [rTL, rTR, pTR, pBR, pBL, rBL];
        return pointInPoly(mx, my, hull);
    }

    function formatHoverWithCount(baseLabel, roomKey) {
        const counts = (typeof window !== 'undefined') ? window.roomPlayerCounts : null;
        if (counts && typeof counts === 'object') {
            const n = Number(counts[roomKey] || 0);
            return { label: `${baseLabel} · ${n} kişi`, liveCount: n };
        }
        return { label: baseLabel, liveCount: null };
    }

    function detectHoverTarget(mx, my) {
        if (mx >= BILLBOARD_RECT.x && mx <= BILLBOARD_RECT.x + BILLBOARD_RECT.w &&
            my >= BILLBOARD_RECT.y && my <= BILLBOARD_RECT.y + BILLBOARD_RECT.h + 18) {
            return { type: 'billboard', id: 'billboard_meydan_neon', label: '📢 Reklam Panosu (Tıkla & Yaz)', liveCount: null };
        }

        for (let i = VENUES.length - 1; i >= 0; i--) {
            const b = VENUES[i];
            if (isPointInVenueIso(mx, my, b)) {
                const info = formatHoverWithCount(b.shortName || b.enterHint, b.targetRoom);
                return { type: 'venue', venue: b, id: 'meydan_neon_' + b.id, label: info.label, liveCount: info.liveCount };
            }
        }

        const uv = screenToIso(mx, my);
        if ((uv.u >= BRIDGE_WEST.uMin - 0.03 && uv.u <= BRIDGE_WEST.uMax + 0.03 && uv.v >= 0.96 && uv.v <= 1.50) ||
            (mx >= 115 && mx <= 215 && my >= 445 && my <= 495)) {
            const info = formatHoverWithCount('🏖️ Sahil', 'sahil');
            return { type: 'bridge', target: 'sahil', id: 'meydan_neon_sahil', label: info.label, liveCount: info.liveCount };
        }
        if ((uv.v >= BRIDGE_EAST.vMin - 0.03 && uv.v <= BRIDGE_EAST.vMax + 0.03 && uv.u >= 0.96 && uv.u <= 1.50) ||
            (mx >= 785 && mx <= 885 && my >= 445 && my <= 495)) {
            const info = formatHoverWithCount('🛣️ Cadde', 'cadde');
            return { type: 'bridge', target: 'cadde', id: 'meydan_neon_cadde', label: info.label, liveCount: info.liveCount };
        }

        return null;
    }

    let _frameHover = null;
    let _wasHoveringMeydanTarget = false;

    /**
     * 2. DİNAMİK KATMAN
     */
    function drawMeydanNeonEnvironment() {
        const bg = (typeof bgCache !== 'undefined') ? bgCache.getCanvas('meydan_neon', canvas.width, canvas.height) : null;
        if (bg) {
            ctx.drawImage(bg, 0, 0);
        } else {
            renderStaticMeydanNeonTo(ctx, canvas.width, canvas.height);
        }

        const mx = (typeof canvasMouseX !== 'undefined') ? canvasMouseX : -999;
        const my = (typeof canvasMouseY !== 'undefined') ? canvasMouseY : -999;
        const hover = detectHoverTarget(mx, my);
        _frameHover = hover;
        const isNight = (typeof isNightMode !== 'undefined') ? isNightMode : false;

        if (hover && hover.type === 'venue') {
            // Aynı sıradaki derinlik katmanını (layer) koru: parıltılı bina öne zıplamasın,
            // önündeki komşu binalar kendi sırasıyla üstünde kalmaya devam etsin.
            const hoverIdx = VENUES.indexOf(hover.venue);
            if (hoverIdx !== -1) {
                drawVenueBuilding(ctx, hover.venue, isNight, true, true);
                for (let j = hoverIdx + 1; j < VENUES.length; j++) {
                    if (VENUES[j].side === hover.venue.side) {
                        drawVenueBuilding(ctx, VENUES[j], isNight, false, true);
                    }
                }
            }
        }

        const isBillboardHover = !!(hover && hover.type === 'billboard');
        if (typeof drawOutdoorBillboard === 'function') {
            ctx.save();
            ctx.translate(500, BILLBOARD_RECT.y);
            ctx.scale(BILLBOARD_SCALE, BILLBOARD_SCALE);
            drawOutdoorBillboard(ctx, -BILLBOARD_NATIVE_W / 2, 0, BILLBOARD_NATIVE_W, BILLBOARD_NATIVE_H, isBillboardHover);
            ctx.restore();
        }

        // Nostaljik Klasik Dökme Demir Ayaklı Meydan Saat Direği (Yeşil adada — Kafe tabelasını kapatmaz!)
        drawClassicClockPost(ctx, 424, 162, isNight);

        // Mavi Karayolu Tipi Yön Tabelaları
        drawBridgeSign(ctx, 165, 470, '← SAHİL', !!(hover && hover.target === 'sahil'));
        drawBridgeSign(ctx, 835, 470, 'CADDE →', !!(hover && hover.target === 'cadde'));

        if (hover) {
            _wasHoveringMeydanTarget = true;
            if (typeof hoveredTableId !== 'undefined') hoveredTableId = hover.id;
            if (typeof setGameCursor === 'function') setGameCursor('pointer');
        } else if (_wasHoveringMeydanTarget) {
            _wasHoveringMeydanTarget = false;
            if (typeof hoveredTableId !== 'undefined' && typeof hoveredTableId === 'string' &&
                (hoveredTableId.startsWith('meydan_neon_') || hoveredTableId === 'billboard_meydan_neon')) {
                hoveredTableId = null;
            }
            if (typeof setGameCursor === 'function') setGameCursor('default');
        }
    }

    function drawClassicClockPost(ctx, x, y, isNight) {
        const d = new Date();
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        const colon = (d.getSeconds() % 2 === 0) ? ':' : ' ';

        ctx.save();
        // Zemin gölgesi
        ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
        ctx.beginPath();
        ctx.ellipse(x + 2, y + 1.5, 11, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Taş & dökme demir sekizgen kaide
        ctx.fillStyle = isNight ? '#334155' : '#94a3b8';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(x - 8, y - 6, 16, 7, 2);
        ctx.fill();
        ctx.stroke();

        // Siyah dökme demir sütun + pirinç halkalar
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x, y - 5);
        ctx.lineTo(x, y - 34);
        ctx.stroke();

        ctx.fillStyle = '#ca8a04';
        ctx.fillRect(x - 3.5, y - 10, 7, 2.2);
        ctx.fillRect(x - 3.5, y - 31, 7, 2.2);

        // Gece saat kasası sıcak arka ışığı
        if (isNight) {
            const glow = ctx.createRadialGradient(x, y - 41, 4, x, y - 41, 24);
            glow.addColorStop(0, 'rgba(254, 240, 138, 0.36)');
            glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(x, y - 41, 24, 0, Math.PI * 2);
            ctx.fill();
        }

        // Altın çerçeveli klasik meydan saati başlığı
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(x - 19, y - 53, 38, 22, 5);
        ctx.fill();
        ctx.stroke();

        // Üst süsleme kubbesi + pirinç alem
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(x - 13, y - 53);
        ctx.quadraticCurveTo(x, y - 60, x + 13, y - 53);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(x, y - 58, 1.8, 0, Math.PI * 2); ctx.fill();

        // Saat ekranı (Gerçek yerel saat)
        ctx.fillStyle = isNight ? '#0f172a' : '#fefce8';
        ctx.beginPath();
        ctx.roundRect(x - 15.5, y - 49.5, 31, 15, 2.5);
        ctx.fill();
        ctx.fillStyle = isNight ? '#fde047' : '#1e293b';
        ctx.font = '800 9.5px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${hh}${colon}${mm}`, x, y - 41.8);
        ctx.restore();
    }

    /**
     * 3. Y-SORTING ÖN PLAN & OYUNCULAR
     */
    function drawMeydanNeonForegroundAndPlayers(targetCtx, now, playerPool) {
        const renderList = [];

        if (Array.isArray(playerPool)) {
            for (let i = 0; i < playerPool.length; i++) {
                const entry = playerPool[i];
                if (entry && entry.p) {
                    const isSitting = (entry.p.action === 'sitting' || entry.p.action === 'sit_floor');
                    // MEKAN_TASARLAMA_REHBERI.md §5: Ayak seviyesi (y + 21), oturan karakterde -6 px derinlik dengesi
                    renderList.push({ type: 'player', y: (entry.y || 0) + 21 - (isSitting ? 6 : 0), p: entry.p, id: entry.id });
                }
            }
        }

        if (window.activeCompanionPets) {
            for (const petId in window.activeCompanionPets) {
                const pet = window.activeCompanionPets[petId];
                if (!pet) continue;
                if (pet.room && pet.room !== 'meydan_neon') continue;
                const petY = (typeof pet.curY === 'number') ? pet.curY : (pet.y || 0);
                renderList.push({ type: 'pet', y: petY, pet });
            }
        }
        window._companionPetsDrawnInDepthPool = true;

        const isNight = (typeof isNightMode !== 'undefined') ? isNightMode : false;

        // Kafe önü 2 şemsiyeli açık hava masası (Zemin Ekvatoru Y-Sorted)
        for (let i = 0; i < CAFE_UMBRELLA_TABLES.length; i++) {
            const tp = iso(CAFE_UMBRELLA_TABLES[i].u, CAFE_UMBRELLA_TABLES[i].v);
            renderList.push({ type: 'cafe_table', y: tp.y + 1, table: CAFE_UMBRELLA_TABLES[i] });
        }

        // Gündüz meydanda yemlenen & yaklaşınca ürküp uçan güvercinler (Y-Sorted)
        if (!isNight) {
            updatePigeons(now, playerPool);
            for (let i = 0; i < PIGEONS.length; i++) {
                const pg = PIGEONS[i];
                renderList.push({ type: 'pigeon', y: pg.y + (pg.state === 'flying' ? 32 : 0), pigeon: pg });
            }
        }

        // Merkez Sekizgen Mermer Havuz (Zemin Ekvatoru: yBase = fCenter.y + 8)
        const fCenter = iso(FOUNTAIN_UV.u, FOUNTAIN_UV.v);
        renderList.push({ type: 'fountain', y: fCenter.y + FOUNTAIN_UV.baseOffY });

        // 6 3D Katı Park Bankı — renderAvmMall.js sliceLongDecor standardı (her bank 2 dilim, t=0.25 & t=0.75)
        for (let i = 0; i < BENCHES.length; i++) {
            const b = BENCHES[i];
            const { a0, a1, c0, c1 } = getBenchAxisRange(b);
            const cMid = (c0 + c1) * 0.5;
            for (let sl = 0; sl < 2; sl++) {
                const aCenter = a0 + (a1 - a0) * (sl === 0 ? 0.25 : 0.75);
                const slMid = (b.axis === 'u') ? iso(aCenter, cMid) : iso(cMid, aCenter);
                if (b.faceDir > 0) {
                    renderList.push({ type: 'bench', y: slMid.y - 3, bench: b, part: 'all', sliceIdx: sl });
                } else {
                    const slBack = (b.axis === 'u') ? iso(aCenter, c1) : iso(c1, aCenter);
                    renderList.push({ type: 'bench', y: slMid.y - 10, bench: b, part: 'base', sliceIdx: sl });
                    renderList.push({ type: 'bench', y: slBack.y + 1, bench: b, part: 'backrest', sliceIdx: sl });
                }
            }
        }

        for (let i = 0; i < LAMPS.length; i++) {
            const lp = iso(LAMPS[i].u, LAMPS[i].v);
            renderList.push({ type: 'lamp', y: lp.y, lamp: LAMPS[i] });
        }

        for (let i = 0; i < TRASH_BINS.length; i++) {
            const bp = iso(TRASH_BINS[i].u, TRASH_BINS[i].v);
            renderList.push({ type: 'trash_bin', y: bp.y, bin: TRASH_BINS[i] });
        }

        for (let i = 0; i < TREES.length; i++) {
            renderList.push({ type: 'tree', y: TREES[i].sortY, tree: TREES[i] });
        }

        renderList.sort((a, b) => a.y - b.y);

        for (let i = 0; i < renderList.length; i++) {
            const item = renderList[i];
            if (item.type === 'player') {
                if (typeof drawAnimatedPlayer === 'function') {
                    const hasRecoil = item.p.recoilUntil && item.p.recoilUntil > now;
                    if (hasRecoil) {
                        targetCtx.save();
                        const rem = (item.p.recoilUntil - now) / 500;
                        const rHop = Math.sin(rem * Math.PI);
                        targetCtx.translate((item.p.recoilX || 0) * rHop, (item.p.recoilY || 0) * rHop);
                    }
                    drawAnimatedPlayer(item.p, item.id);
                    if (hasRecoil) targetCtx.restore();
                }
            } else if (item.type === 'pet') {
                if (typeof drawSingleCompanionPet === 'function') {
                    const px = (typeof item.pet.curX === 'number') ? item.pet.curX : (item.pet.x || 0);
                    const py = (typeof item.pet.curY === 'number') ? item.pet.curY : (item.pet.y || 0);
                    drawSingleCompanionPet(targetCtx, item.pet, px, py, now);
                }
            } else if (item.type === 'cafe_table') {
                drawCafeUmbrellaTable(targetCtx, item.table, isNight);
            } else if (item.type === 'pigeon') {
                drawPigeon(targetCtx, item.pigeon, now);
            } else if (item.type === 'fountain') {
                drawOctagonalFountain(targetCtx, now);
            } else if (item.type === 'bench') {
                drawIsoBench(targetCtx, item.bench, item.part, item.sliceIdx);
            } else if (item.type === 'lamp') {
                drawParkLamp(targetCtx, item.lamp.u, item.lamp.v, now);
            } else if (item.type === 'trash_bin') {
                drawTrashBin(targetCtx, item.bin, isNight);
            } else if (item.type === 'tree') {
                drawParkTree(targetCtx, item.tree);
            }
        }

        // Gündüz kır kelebekleri, gece ateşböcekleri (en üst doğa katmanı)
        if (isNight) {
            drawFireflies(targetCtx, now);
        } else {
            drawButterflies(targetCtx, now);
        }

        const mx = (typeof canvasMouseX !== 'undefined') ? canvasMouseX : -999;
        const my = (typeof canvasMouseY !== 'undefined') ? canvasMouseY : -999;
        const hover = _frameHover;
        if (hover && hover.label) {
            targetCtx.save();
            targetCtx.font = '700 11.5px "Plus Jakarta Sans", sans-serif';
            const hasLiveDot = (typeof hover.liveCount === 'number' && hover.liveCount > 0);
            const dotExtra = hasLiveDot ? 13 : 0;
            const tw = targetCtx.measureText(hover.label).width;
            const pillW = tw + 20 + dotExtra;
            const bx = Math.max(12, Math.min(CANV_W - pillW - 8, mx - pillW / 2));
            const by = Math.max(12, my - 34);
            targetCtx.fillStyle = 'rgba(15, 23, 42, 0.92)';
            targetCtx.beginPath();
            targetCtx.roundRect(bx, by, pillW, 24, 8);
            targetCtx.fill();
            targetCtx.strokeStyle = hasLiveDot ? 'rgba(74, 222, 128, 0.78)' : 'rgba(250, 204, 21, 0.65)';
            targetCtx.lineWidth = 1.2;
            targetCtx.stroke();
            if (hasLiveDot) {
                targetCtx.fillStyle = '#22c55e';
                targetCtx.beginPath();
                targetCtx.arc(bx + 12, by + 12, 3.6, 0, Math.PI * 2);
                targetCtx.fill();
            }
            targetCtx.fillStyle = '#f8fafc';
            targetCtx.textAlign = 'left';
            targetCtx.textBaseline = 'middle';
            targetCtx.fillText(hover.label, bx + 10 + dotExtra, by + 12.5);
            targetCtx.restore();
        }
    }

    /**
     * 4. 3D KATI MODEL ÇARPIŞMA KONTROLÜ (MEKAN_TASARLAMA_REHBERI.md & renderAvmMall.js standardı)
     * Ayak temas noktası: fx = x, fy = y + 21
     */
    function checkMeydanNeonDecorCollision(fx, fy, u, v) {
        // 1. Merkez Mermer Sekizgen Havuz / Fıskiye (Minkowski Taban Elipsi: rx=62+7, ry=31+3.5)
        const fc = iso(FOUNTAIN_UV.u, FOUNTAIN_UV.v);
        const fCy = fc.y + FOUNTAIN_UV.baseOffY;
        const fRx = FOUNTAIN_UV.rx + FOOT_PAD_X;
        const fRy = FOUNTAIN_UV.ry + FOOT_PAD_Y;
        if (((fx - fc.x) * (fx - fc.x)) / (fRx * fRx) + ((fy - fCy) * (fy - fCy)) / (fRy * fRy) <= 1.0) {
            return true;
        }

        // 2. 6 Katı 3D Ahşap & Dökme Demir Park Bankı (İzometrik Kutu + DECOR_PAD)
        for (let i = 0; i < BENCHES.length; i++) {
            const b = BENCHES[i];
            if (u > b.u0 - DECOR_PAD && u < b.u1 + DECOR_PAD && v > b.v0 - DECOR_PAD && v < b.v1 + DECOR_PAD) {
                return true;
            }
        }

        // 3. 4 Dökme Demir Park Lambası (Minkowski Silindirik Taban Elipsi)
        for (let i = 0; i < LAMPS.length; i++) {
            const lp = iso(LAMPS[i].u, LAMPS[i].v);
            const rx = LAMPS[i].rx + FOOT_PAD_X;
            const ry = LAMPS[i].ry + FOOT_PAD_Y;
            if (((fx - lp.x) * (fx - lp.x)) / (rx * rx) + ((fy - lp.y) * (fy - lp.y)) / (ry * ry) <= 1.0) {
                return true;
            }
        }

        // 4. Kafe Önü 2 Şemsiyeli Açık Hava Masası (Minkowski Taban Elipsi)
        for (let i = 0; i < CAFE_UMBRELLA_TABLES.length; i++) {
            const tp = iso(CAFE_UMBRELLA_TABLES[i].u, CAFE_UMBRELLA_TABLES[i].v);
            const tCy = tp.y + 1;
            const rx = CAFE_UMBRELLA_TABLES[i].rx + FOOT_PAD_X;
            const ry = CAFE_UMBRELLA_TABLES[i].ry + FOOT_PAD_Y;
            if (((fx - tp.x) * (fx - tp.x)) / (rx * rx) + ((fy - tCy) * (fy - tCy)) / (ry * ry) <= 1.0) {
                return true;
            }
        }

        // 5. 2 Park Çöp Kovası (Minkowski Silindirik Taban Elipsi)
        for (let i = 0; i < TRASH_BINS.length; i++) {
            const bp = iso(TRASH_BINS[i].u, TRASH_BINS[i].v);
            const rx = TRASH_BINS[i].rx + FOOT_PAD_X;
            const ry = TRASH_BINS[i].ry + FOOT_PAD_Y;
            if (((fx - bp.x) * (fx - bp.x)) / (rx * rx) + ((fy - bp.y) * (fy - bp.y)) / (ry * ry) <= 1.0) {
                return true;
            }
        }

        return false;
    }

    function checkMeydanNeonCollision(x, y) {
        const fx = x;
        const fy = y + 21;
        if (fx < 8 || fx > CANV_W - 8 || fy < 128 || fy > CANV_H - 4) return true;

        const { u, v } = screenToIso(fx, fy);

        const inPlaza = (u >= 0.23 && u <= 0.99 && v >= 0.23 && v <= 0.99);
        const inWestBridge = (u >= BRIDGE_WEST.uMin + 0.015 && u <= BRIDGE_WEST.uMax - 0.015 && v >= 0.97 && v <= BRIDGE_WEST.vEnd);
        const inEastBridge = (v >= BRIDGE_EAST.vMin + 0.015 && v <= BRIDGE_EAST.vMax - 0.015 && u >= 0.97 && u <= BRIDGE_EAST.uMax);

        if (!inPlaza && !inWestBridge && !inEastBridge) {
            return true;
        }

        if (u > 0.91 && v > 0.91) {
            return true;
        }

        if (checkMeydanNeonDecorCollision(fx, fy, u, v)) {
            return true;
        }

        return false;
    }

    /**
     * Fıskiye & çit engellerine takılmadan akıllı 2 adımlı yürüyüş yönlendiricisi
     */
    function isSegmentClearInMeydanNeon(ax, ay, bx, by) {
        const steps = Math.max(10, Math.ceil(Math.hypot(bx - ax, by - ay) / 6));
        for (let i = 1; i < steps; i++) {
            const t = i / steps;
            const sx = ax + (bx - ax) * t;
            const sy = ay + (by - ay) * t;
            if (checkMeydanNeonCollision(sx, sy)) return false;
        }
        return true;
    }

    function smartNavigateInMeydanNeon(p, destX, destY, targetRoom, onReachCb) {
        if (typeof navigatePlayerToDoor !== 'function') {
            if (onReachCb) onReachCb();
            else if (targetRoom && typeof changeRoom === 'function') changeRoom(targetRoom);
            return;
        }
        if (!p || isSegmentClearInMeydanNeon(p.x, p.y, destX, destY)) {
            navigatePlayerToDoor(destX, destY, targetRoom, onReachCb);
            return;
        }

        // Tüm katı modellerin (havuz, 6 bank, 4 lamba, 2 masa, çitler) etrafından en kısa engelsiz rota (Dijkstra)
        const hubUVs = [
            { u: 0.32, v: 0.49 }, { u: 0.32, v: 0.70 }, { u: 0.32, v: 0.89 },
            { u: 0.49, v: 0.32 }, { u: 0.70, v: 0.32 }, { u: 0.89, v: 0.32 },
            { u: 0.50, v: 0.50 }, { u: 0.74, v: 0.50 }, { u: 0.50, v: 0.74 }, { u: 0.74, v: 0.74 },
            { u: 0.56, v: 0.94 }, { u: 0.94, v: 0.56 },
            { u: 0.34, v: 0.62 }, { u: 0.62, v: 0.34 }, { u: 0.88, v: 0.62 }, { u: 0.62, v: 0.88 }
        ];
        const nodes = [{ x: p.x, y: p.y }];
        for (let i = 0; i < hubUVs.length; i++) {
            const pt = iso(hubUVs[i].u, hubUVs[i].v);
            const wx = pt.x, wy = pt.y - 21;
            if (!checkMeydanNeonCollision(wx, wy)) nodes.push({ x: wx, y: wy });
        }
        const goalIdx = nodes.length;
        nodes.push({ x: destX, y: destY });

        const n = nodes.length;
        const dist = new Array(n).fill(Infinity);
        const prev = new Array(n).fill(-1);
        const vis = new Array(n).fill(false);
        dist[0] = 0;

        for (let step = 0; step < n; step++) {
            let u = -1, best = Infinity;
            for (let i = 0; i < n; i++) {
                if (!vis[i] && dist[i] < best) { best = dist[i]; u = i; }
            }
            if (u === -1 || u === goalIdx) break;
            vis[u] = true;
            for (let v = 0; v < n; v++) {
                if (vis[v]) continue;
                const d = Math.hypot(nodes[v].x - nodes[u].x, nodes[v].y - nodes[u].y);
                if (dist[u] + d < dist[v] && isSegmentClearInMeydanNeon(nodes[u].x, nodes[u].y, nodes[v].x, nodes[v].y)) {
                    dist[v] = dist[u] + d;
                    prev[v] = u;
                }
            }
        }

        if (prev[goalIdx] !== -1) {
            const chain = [];
            for (let cur = goalIdx; cur > 0; cur = prev[cur]) chain.push(nodes[cur]);
            chain.reverse();
            const walkNext = (idx) => {
                const pt = chain[idx];
                const isLast = (idx === chain.length - 1);
                if (isLast) {
                    navigatePlayerToDoor(pt.x, pt.y, targetRoom, onReachCb);
                } else {
                    navigatePlayerToDoor(pt.x, pt.y, null, () => walkNext(idx + 1));
                }
            };
            walkNext(0);
        } else {
            navigatePlayerToDoor(destX, destY, targetRoom, onReachCb);
        }
    }

    /**
     * 5. TIKLAMA ETKİLEŞİMİ
     */
    function handleMeydanNeonClick(clickX, clickY, p) {
        const hover = detectHoverTarget(clickX, clickY);
        if (!hover) return false;

        if (hover.type === 'billboard') {
            if (typeof openBillboardAdModal === 'function') {
                openBillboardAdModal();
                return true;
            }
            return false;
        }

        if (hover.type === 'venue') {
            const b = hover.venue;
            const doorPos = iso(b.doorUV.u, b.doorUV.v);
            const walkY = doorPos.y - 16;
            if (b.targetRoom === 'housing_portal') {
                smartNavigateInMeydanNeon(p, doorPos.x, walkY, null, () => {
                    if (typeof openHousingPortalModal === 'function') openHousingPortalModal();
                });
                return true;
            }
            smartNavigateInMeydanNeon(p, doorPos.x, walkY, b.targetRoom, null);
            return true;
        }

        if (hover.type === 'bridge') {
            // Köprü ağzından dümdüz bulvara çık (çit köşesine takılmadan Sahil/Cadde geçişi)
            const exitPt = (hover.target === 'sahil') ? iso(0.56, 1.08) : iso(1.08, 0.56);
            const clampedX = Math.max(24, Math.min(CANV_W - 24, exitPt.x));
            const clampedY = Math.max(160, Math.min(CANV_H - 28, exitPt.y - 21));
            smartNavigateInMeydanNeon(p, clampedX, clampedY, hover.target, null);
            return true;
        }

        return false;
    }

    /**
     * 6. MOBİL & 'E' TUŞU YAKIN ETKİLEŞİMİ
     */
    function handleMeydanNeonMobileInteract(p) {
        if (!p) return false;
        const distBillboard = Math.hypot(p.x - 500, p.y - 145);
        if (distBillboard <= 65) {
            if (typeof openBillboardAdModal === 'function') {
                openBillboardAdModal();
                return true;
            }
        }
        for (let i = 0; i < VENUES.length; i++) {
            const b = VENUES[i];
            const doorPos = iso(b.doorUV.u, b.doorUV.v);
            if (Math.hypot(p.x - doorPos.x, (p.y + 21) - doorPos.y) <= 58) {
                if (b.targetRoom === 'housing_portal') {
                    if (typeof openHousingPortalModal === 'function') {
                        openHousingPortalModal();
                        return true;
                    }
                } else if (typeof changeRoom === 'function') {
                    changeRoom(b.targetRoom);
                    return true;
                }
            }
        }
        return false;
    }

    window.renderStaticMeydanNeonTo = renderStaticMeydanNeonTo;
    window.drawMeydanNeonEnvironment = drawMeydanNeonEnvironment;
    window.drawMeydanNeonForegroundAndPlayers = drawMeydanNeonForegroundAndPlayers;
    window.checkMeydanNeonCollision = checkMeydanNeonCollision;
    window.handleMeydanNeonClick = handleMeydanNeonClick;
    window.handleMeydanNeonMobileInteract = handleMeydanNeonMobileInteract;
    window.MEYDAN_NEON_ISO = iso;
})();
