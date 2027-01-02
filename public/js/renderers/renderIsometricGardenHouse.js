// public/js/renderers/renderIsometricGardenHouse.js
// 2.5D İzometrik Kış Bahçeli Modern Loft (1000×625)
// Optika kesit duvar & Yeni Meydan 1 2:1 dimetrik projeksiyon standardında:
// - Üst-Sol: Sıcak Meşe Parkeli Ana Loft Salon & Akustik Çıta Duvar + Büyük Çelik Çerçeveli Pencereler
// - Üst-Sağ: Traverten Mutfak/Yemek Kanadı & Doğal Taş Canlı Şömine
// - Orta-Sağ Çıkıntı: Bahçeye Taşan Panoramik Cam Kış Bahçesi (Conservatory)
// - Ön-Alt: Geniş Taş Bahçe Terası, 3×3 Yükseltilmiş Botanik Tarlası, Bahçe Çıkış Kapısı & Gündüz/Gece Atmosferi

(function (window) {
    'use strict';

    // ==============================================================
    // 1. 2:1 DİMETRİK İZOMETRİK PROJEKSİYON & MİMARİ KONFİGÜRASYON
    // ==============================================================
    const CANV_W = 1000;
    const CANV_H = 625;

    const PROJ = {
        ox: 500,
        oy: 12,
        hw: 550,
        hh: 275
    };

    function iso(u, v) {
        return {
            x: PROJ.ox + (u - v) * PROJ.hw,
            y: PROJ.oy + (u + v) * PROJ.hh
        };
    }

    function pt(u, v, z) {
        return {
            x: PROJ.ox + (u - v) * PROJ.hw,
            y: PROJ.oy + (u + v) * PROJ.hh - (z || 0)
        };
    }

    function screenToIso(sx, sy) {
        const dx = (sx - PROJ.ox) / PROJ.hw;
        const dy = (sy - PROJ.oy) / PROJ.hh;
        return {
            u: (dx + dy) * 0.5,
            v: (dy - dx) * 0.5
        };
    }

    // Mimari Bölgeler (Görsel, Yükseklik ve Çarpışma %100 aynı koordinatları paylaşır!)
    const LAYOUT = {
        loft: { u0: 0.08, u1: 0.52, v0: 0.08, v1: 0.96, z: 12, wallH: 98, wallThick: 0.024 },
        salonSplitV: 0.46, // v >= 0.46 Meşe Salon, v < 0.46 Traverten Mutfak/Yemek
        winterGarden: { u0: 0.52, u1: 0.70, v0: 0.14, v1: 0.44, z: 10, wallH: 52 },
        stairs: { u0: 0.52, u1: 0.58, v0: 0.50, v1: 0.67 },
        patio: { u0: 0.63, u1: 0.96, v0: 0.68, v1: 1.02 },
        farm: { u0: 0.78, v0: 0.22, cell: 0.074, z: 0, frameH: 10 },
        hedgeNE: { u0: 0.52, u1: 1.18, v0: 0.05, v1: 0.085, h: 18 },
        trees: [
            { u: 0.62, v: 0.02, scale: 1.12, kind: 'cypress', rx: 12, ry: 6 },
            { u: 0.86, v: 0.03, scale: 1.05, kind: 'blossom', rx: 13, ry: 6.5 },
            { u: 1.05, v: 0.55, scale: 0.96, kind: 'green', rx: 13, ry: 6.5 },
            { u: 0.99, v: 0.93, scale: 0.92, kind: 'green', rx: 12, ry: 6 }
        ],
        // Giriş & Çıkış Kapısı (Loft Kuzey-Batı Ön Kapısı: u=0.08, v=0.36..0.48)
        entryDoor: {
            u: 0.08, v0: 0.36, v1: 0.48,
            walkTargetX: 340, walkTargetY: 146,
            triggerBox: { x1: 295, x2: 382, y1: 112, y2: 162 },
            clickBox: { x1: 274, x2: 374, y1: 62, y2: 174 }
        }
    };

    // 9 Parsellik Tarla Durumu
    const farmPlotsState = Array.from({ length: 9 }, (_, i) => ({
        id: i, row: Math.floor(i / 3), col: i % 3, state: 'EMPTY', crop: null, stage: 0
    }));

    let hoveredPlotIndex = -1;
    let selectedPlotIndex = -1;
    let _staticGardenCanvas = null;
    let _staticGardenKey = '';

    function isGardenNight() {
        return (typeof isNightMode !== 'undefined') ? !!isNightMode : !!window.isNightMode;
    }

    // ==============================================================
    // 2. İZOMETRİK ÇİZİM & MATEMATİK YARDIMCILARI (IsoPrimitives ortak modülü)
    // ==============================================================
    function shadeHex(hex, k) {
        if (window.IsoPrimitives) return window.IsoPrimitives.shadeHex(hex, k);
        const n = parseInt(String(hex).replace('#', ''), 16);
        const f = c => Math.max(0, Math.min(255, Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k))));
        return `rgb(${f((n >> 16) & 255)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
    }

    function fillPoly(ctx, pts, fill, stroke, lw) {
        if (window.IsoPrimitives) return window.IsoPrimitives.fillPoly(ctx, pts, fill, stroke, lw);
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
    }

    function drawIsoBox(ctx, u0, u1, v0, v1, z0, z1, hex, stroke) {
        const sCol = stroke || 'rgba(15, 23, 42, 0.28)';
        fillPoly(ctx, [pt(u0, v1, z0), pt(u1, v1, z0), pt(u1, v1, z1), pt(u0, v1, z1)], shadeHex(hex, -0.24), sCol, 0.9);
        fillPoly(ctx, [pt(u1, v0, z0), pt(u1, v1, z0), pt(u1, v1, z1), pt(u1, v0, z1)], shadeHex(hex, -0.08), sCol, 0.9);
        fillPoly(ctx, [pt(u0, v0, z1), pt(u0, v1, z1), pt(u1, v1, z1), pt(u1, v0, z1)], shadeHex(hex, 0.14), sCol, 0.9);
    }

    function drawContactShadow(ctx, cx, cy, rx, ry) {
        if (window.IsoPrimitives) return window.IsoPrimitives.drawContactShadow(ctx, cx, cy, rx, ry, 0.34, 0.74);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
        ctx.beginPath(); ctx.ellipse(cx, cy, rx + 4, ry + 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.74)';
        ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(2, rx - 2), Math.max(1.5, ry - 1.5), 0, 0, Math.PI * 2); ctx.fill();
    }

    function getFarmPlotBounds(row, col) {
        const f = LAYOUT.farm;
        const u0 = f.u0 + row * f.cell;
        const u1 = u0 + f.cell;
        const v0 = f.v0 + col * f.cell;
        const v1 = v0 + f.cell;
        const center = pt((u0 + u1) * 0.5, (v0 + v1) * 0.5, f.z + f.frameH);
        return { u0, u1, v0, v1, cx: center.x, cy: center.y };
    }

    function getFarmPlotIndexAtCanvasCoords(mx, my) {
        // Yükseltilmiş tarla yüzeyi (z + frameH) düzleminde ters izdüşüm
        const f = LAYOUT.farm;
        const uv = screenToIso(mx, my + f.z + f.frameH);
        const r = Math.floor((uv.u - f.u0) / f.cell);
        const c = Math.floor((uv.v - f.v0) / f.cell);
        if (r >= 0 && r < 3 && c >= 0 && c < 3) {
            return r * 3 + c;
        }
        return -1;
    }

    // ==============================================================
    // 3. YÜKSEKLİK (ELEVATION) & 3D KATI ÇARPIŞMA (fx = x, fy = y + 21)
    // ==============================================================
    function getGardenHouseElevationOffset(px, py) {
        // Karakter ayak noktası (y + 21) üzerinden kesintisiz kot hesabı
        const uv = screenToIso(px, py + 21);
        const L = LAYOUT.loft;
        const WG = LAYOUT.winterGarden;
        const ST = LAYOUT.stairs;

        // Ana Loft İç Mekan
        if (uv.u >= L.u0 && uv.u <= L.u1 && uv.v >= L.v0 && uv.v <= L.v1) {
            return L.z;
        }
        // Cam Kış Bahçesi Çıkıntısı
        if (uv.u >= WG.u0 && uv.u <= WG.u1 && uv.v >= WG.v0 && uv.v <= WG.v1) {
            return WG.z;
        }
        // Bahçe Merdiveni (12px -> 0px yumuşak geçiş)
        if (uv.u > ST.u0 && uv.u <= ST.u1 && uv.v >= ST.v0 - 0.02 && uv.v <= ST.v1 + 0.02) {
            const t = Math.max(0, Math.min(1, (uv.u - ST.u0) / (ST.u1 - ST.u0)));
            return Math.round(L.z * (1 - t));
        }
        return 0;
    }
    window.getGardenHouseElevationOffset = getGardenHouseElevationOffset;

    function clampGardenHouseFurniturePos(x, y, itemOrId) {
        const L = LAYOUT.loft;
        const id = (typeof itemOrId === 'string') ? itemOrId : (itemOrId && itemOrId.id);
        let cx = Math.round(Math.max(52, Math.min(CANV_W - 52, x)));
        let cy = Math.round(Math.max(56, Math.min(CANV_H - 36, y)));

        // Mobilya ayak/gölge merkezi (y + 19) üzerinden 2:1 izometrik arka duvar sınırı:
        // X konumunu fareyle hizalı tutarak NW (u >= minU) ve NE (v >= minV) duvar hatlarının
        // tam önünde durdurur; üst traverten V-köşesine kadar serbest ama duvardan yukarı geçiş sıfır!
        const pad = (id === 'hali') ? 0.036 : 0.044;
        const minU = L.u0 + pad;
        const minV = L.v0 + pad;
        const dxNorm = (cx - PROJ.ox) / PROJ.hw;
        const minYFromNW = PROJ.oy - 19 + PROJ.hh * (2 * minU - dxNorm);
        const minYFromNE = PROJ.oy - 19 + PROJ.hh * (2 * minV + dxNorm);
        const minY = Math.ceil(Math.max(56, minYFromNW, minYFromNE));
        if (cy < minY) cy = minY;
        cy = Math.min(CANV_H - 36, cy);
        return { x: cx, y: cy };
    }
    window.clampGardenHouseFurniturePos = clampGardenHouseFurniturePos;

    function isGardenHouseCollision(x, y) {
        const fx = x;
        const fy = y + 21; // Karakter ayak zemin temas izdüşümü (MEKAN_TASARLAMA_REHBERI.md §2)

        // 1. Canvas dış sınırları
        if (fx < 28 || fx > CANV_W - 28 || fy < 96 || fy > CANV_H - 12) return true;

        const uv = screenToIso(fx, fy);
        const L = LAYOUT.loft;
        const WG = LAYOUT.winterGarden;
        const ST = LAYOUT.stairs;
        const ED = LAYOUT.entryDoor;

        // 2. Arka Kesit Duvarları (Giriş/Çıkış Kapısı eşiğinde u=0.082'ye kadar yürüme açıklığı!)
        const inEntryDoorNotch = (uv.v >= ED.v0 - 0.01 && uv.v <= ED.v1 + 0.01);
        if (inEntryDoorNotch) {
            if (window.isHouseEditMode && uv.u < L.u0 + 0.032) return true;
            if (uv.u < L.u0 - 0.005) return true;
        } else {
            if (uv.u < L.u0 + 0.028) return true;
        }
        if (uv.v < L.v0 + 0.026) return true;

        // 4. Ana Ev Ön Cam Cephesi (u = 0.52):
        //    - Kış Bahçesi geçidi (v ∈ [0.15..0.43]) AÇIK!
        //    - Geniş Taş Merdiven geçidi (v ∈ [0.49..0.68]) AÇIK!
        //    - Kalan kısımlar (cam korkuluk & duvar u = 0.52 bandı) KATI!
        const nearMainFacade = (uv.u >= L.u1 - 0.022 && uv.u <= L.u1 + 0.024);
        if (nearMainFacade) {
            const inWinterOpening = (uv.v >= WG.v0 + 0.015 && uv.v <= WG.v1 - 0.015);
            const inStairOpening = (uv.v >= ST.v0 - 0.008 && uv.v <= ST.v1 + 0.008);
            if (!inWinterOpening && !inStairOpening && uv.v <= L.v1 + 0.03) {
                return true;
            }
        }

        // 5. Sol Yan Ev Kenarı (v = 0.96, u ∈ [0.08..0.52]) — evin yan duvar kesitinden dışarı taşma
        if (uv.u >= L.u0 && uv.u <= L.u1 + 0.02 && uv.v > L.v1 - 0.01 && uv.v < L.v1 + 0.05) {
            return true;
        }

        // 6. Kış Bahçesi Dış Cam Duvarları (v = 0.44 yan cam, u = 0.70 ön cam, v = 0.14 arka cam)
        if (uv.u >= WG.u0 - 0.01 && uv.u <= WG.u1 + 0.025) {
            // Ön cam duvar (u = 0.70)
            if (uv.u >= WG.u1 - 0.022 && uv.u <= WG.u1 + 0.022 && uv.v >= WG.v0 - 0.015 && uv.v <= WG.v1 + 0.018) {
                return true;
            }
            // Sol-ön yan cam duvar (v = 0.44)
            if (uv.v >= WG.v1 - 0.02 && uv.v <= WG.v1 + 0.022 && uv.u >= WG.u0 && uv.u <= WG.u1 + 0.02) {
                return true;
            }
            // Sağ-arka yan cam duvar (v = 0.14)
            if (uv.v >= WG.v0 - 0.025 && uv.v <= WG.v0 + 0.02 && uv.u >= WG.u0 && uv.u <= WG.u1 + 0.02) {
                return true;
            }
        }

        // 7. Sağ-Arka Budanmış Bahçe Çiti
        const H = LAYOUT.hedgeNE;
        if (uv.u >= H.u0 && uv.u <= H.u1 && uv.v >= H.v0 - 0.01 && uv.v <= H.v1 + 0.025) {
            return true;
        }

        // 8. Bahçe Ağaç Gövdeleri (3D Silindirik Minkowski Taban Elipsi)
        for (let i = 0; i < LAYOUT.trees.length; i++) {
            const tr = LAYOUT.trees[i];
            const base = pt(tr.u, tr.v, 0);
            const rx = tr.rx + 7;
            const ry = tr.ry + 3.5;
            const dx = (fx - base.x) / rx;
            const dy = (fy - base.y) / ry;
            if (dx * dx + dy * dy <= 1.0) return true;
        }

        // 9. Yerleştirilmiş Ev Mobilyaları (3D Katı Model Minkowski Taban — Halı hariç!)
        const house = (typeof window.getCurrentViewingHouse === 'function') ? window.getCurrentViewingHouse() : null;
        if (house && house.furniture && house.furniture.length > 0 && !window.isHouseEditMode) {
            const catTable = window.FURNITURE_CATALOG || {};
            for (let i = 0; i < house.furniture.length; i++) {
                const item = house.furniture[i];
                if (!item || item.id === 'hali') continue;
                const size = (typeof window.getFurnitureFootprint === 'function')
                    ? window.getFurnitureFootprint(item)
                    : (catTable[item.id] || { w: 60, h: 50 });
                const baseY = item.y + (size.h * 0.28);
                const rx = Math.max(14, size.w * 0.36) + 6;
                const ry = Math.max(8, size.h * 0.22) + 3;
                const dx = (fx - item.x) / rx;
                const dy = (fy - baseY) / ry;
                if (dx * dx + dy * dy <= 1.0) return true;
            }
        }

        return false;
    }
    window.isGardenHouseCollision = isGardenHouseCollision;

    // ==============================================================
    // 4. STATİK MİMARİ KABUK & BAHÇE ZEMİNİ (GÜNDÜZ/GECE ÖNBELLEKLİ)
    // ==============================================================
    function drawWoodFloor(ctx, u0, u1, v0, v1, z, baseHex, lineHex, stepU, stepV) {
        const quad = [pt(u0, v0, z), pt(u1, v0, z), pt(u1, v1, z), pt(u0, v1, z)];
        ctx.save();
        fillPoly(ctx, quad, baseHex);
        ctx.clip();

        const pA = pt(u0, v0, z), pB = pt(u1, v1, z);
        const g = ctx.createLinearGradient(pA.x, pA.y, pB.x, pB.y);
        g.addColorStop(0, 'rgba(255, 255, 255, 0.11)');
        g.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, CANV_W, CANV_H);

        ctx.strokeStyle = lineHex;
        ctx.lineWidth = 1;
        let row = 0;
        for (let u = u0; u <= u1 + 0.001; u += stepU) {
            const a = pt(u, v0, z), b = pt(u, v1, z);
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            const off = (row % 2) * (stepV * 0.5);
            for (let v = v0 + off; v < v1; v += stepV) {
                const c = pt(u, v, z), d = pt(Math.min(u1, u + stepU), v, z);
                ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
            }
            row++;
        }
        ctx.restore();
    }

    function drawStoneTiles(ctx, u0, u1, v0, v1, z, lightHex, darkHex, step) {
        const quad = [pt(u0, v0, z), pt(u1, v0, z), pt(u1, v1, z), pt(u0, v1, z)];
        ctx.save();
        fillPoly(ctx, quad, lightHex);
        ctx.clip();
        let r = 0;
        for (let u = u0; u < u1; u += step) {
            let c = 0;
            for (let v = v0; v < v1; v += step) {
                const uN = Math.min(u1, u + step);
                const vN = Math.min(v1, v + step);
                fillPoly(ctx,
                    [pt(u, v, z), pt(uN, v, z), pt(uN, vN, z), pt(u, vN, z)],
                    ((r + c) % 2 === 0) ? lightHex : darkHex,
                    'rgba(95, 82, 62, 0.22)', 0.9
                );
                c++;
            }
            r++;
        }
        ctx.restore();
    }

    function drawSteppingStones(ctx, stones, night) {
        for (let i = 0; i < stones.length; i++) {
            const [u, v, rx, ry] = stones[i];
            const c = pt(u, v, 0);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
            ctx.beginPath(); ctx.ellipse(c.x + 2, c.y + 3, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = night ? (i % 2 ? '#475569' : '#3d4c61') : (i % 2 ? '#eae1cc' : '#ddd2b7');
            ctx.beginPath(); ctx.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = night ? '#334155' : '#b8aa8c';
            ctx.lineWidth = 1.1;
            ctx.stroke();
        }
    }

    function drawCutawayWallNW(ctx, u, v0, v1, zBase, wallH, thick, wallHex, capHex, trimHex, slatZone, night) {
        const b0 = pt(u, v0, zBase), b1 = pt(u, v1, zBase);
        const t0 = pt(u, v0, zBase + wallH), t1 = pt(u, v1, zBase + wallH);
        const grad = ctx.createLinearGradient(t0.x, t0.y, b1.x, b1.y);
        grad.addColorStop(0, shadeHex(wallHex, 0.08));
        grad.addColorStop(1, shadeHex(wallHex, -0.06));
        fillPoly(ctx, [b0, b1, t1, t0], grad, 'rgba(30, 41, 59, 0.25)', 1);

        // Akustik dikey ceviz ahşap çıta duvar paneli
        if (slatZone) {
            const [sv0, sv1] = slatZone;
            fillPoly(ctx,
                [pt(u, sv0, zBase + 10), pt(u, sv1, zBase + 10), pt(u, sv1, zBase + wallH - 5), pt(u, sv0, zBase + wallH - 5)],
                night ? '#281810' : '#6c3b1c'
            );
            ctx.strokeStyle = night ? '#5c341b' : '#b46936';
            ctx.lineWidth = 2.2;
            for (let v = sv0 + 0.013; v < sv1; v += 0.021) {
                const a = pt(u, v, zBase + 10), b = pt(u, v, zBase + wallH - 5);
                ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            }
        }

        // Süpürgelik & gece gizli sıcak LED şerit
        fillPoly(ctx, [pt(u, v0, zBase), pt(u, v1, zBase), pt(u, v1, zBase + 10), pt(u, v0, zBase + 10)], trimHex);
        if (night) {
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
            ctx.lineWidth = 1.6;
            const l0 = pt(u, v0, zBase + 10), l1 = pt(u, v1, zBase + 10);
            ctx.beginPath(); ctx.moveTo(l0.x, l0.y); ctx.lineTo(l1.x, l1.y); ctx.stroke();
        }

        // Üst duvar kesit kalınlığı şapkası
        fillPoly(ctx, [
            pt(u - thick, v0 - thick, zBase + wallH), pt(u - thick, v1, zBase + wallH),
            pt(u, v1, zBase + wallH), pt(u, v0 - thick, zBase + wallH)
        ], capHex, 'rgba(15, 23, 42, 0.45)', 1);

        // Sol uç dikey duvar kesiti
        fillPoly(ctx, [
            pt(u - thick, v1, zBase), pt(u, v1, zBase),
            pt(u, v1, zBase + wallH), pt(u - thick, v1, zBase + wallH)
        ], shadeHex(capHex, -0.22), 'rgba(15, 23, 42, 0.45)', 1);
    }

    function drawCutawayWallNE(ctx, v, u0, u1, zBase, wallH, thick, wallHex, capHex, trimHex, stoneZone, night) {
        const b0 = pt(u0, v, zBase), b1 = pt(u1, v, zBase);
        const t0 = pt(u0, v, zBase + wallH), t1 = pt(u1, v, zBase + wallH);
        const grad = ctx.createLinearGradient(t0.x, t0.y, b1.x, b1.y);
        grad.addColorStop(0, shadeHex(wallHex, -0.05));
        grad.addColorStop(1, shadeHex(wallHex, -0.17));
        fillPoly(ctx, [b0, b1, t1, t0], grad, 'rgba(30, 41, 59, 0.28)', 1);

        // Doğal taş şömine duvarı + şömine ocağı
        if (stoneZone) {
            const [su0, su1] = stoneZone;
            fillPoly(ctx,
                [pt(su0, v, zBase + 10), pt(su1, v, zBase + 10), pt(su1, v, zBase + wallH - 2), pt(su0, v, zBase + wallH - 2)],
                night ? '#334155' : '#94a3b8', 'rgba(15, 23, 42, 0.35)', 1
            );
            // Yatay taş derz çizgileri
            ctx.strokeStyle = night ? 'rgba(15, 23, 42, 0.45)' : 'rgba(71, 85, 105, 0.32)';
            ctx.lineWidth = 1;
            for (let h = 24; h < wallH - 6; h += 14) {
                const a = pt(su0, v, zBase + h), b = pt(su1, v, zBase + h);
                ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            }
            // Şömine rafı (ahşap şömine başlığı)
            const midU = (su0 + su1) * 0.5;
            fillPoly(ctx,
                [pt(midU - 0.052, v, zBase + 38), pt(midU + 0.052, v, zBase + 38), pt(midU + 0.052, v, zBase + 44), pt(midU - 0.052, v, zBase + 44)],
                '#78350f', '#451a03', 1
            );
            // Şömine ocak boşluğu (ateş animasyonu canlı katmanda!)
            fillPoly(ctx,
                [pt(midU - 0.042, v, zBase + 10), pt(midU + 0.042, v, zBase + 10), pt(midU + 0.042, v, zBase + 36), pt(midU - 0.042, v, zBase + 36)],
                '#18120e', '#475569', 1.2
            );
        }

        fillPoly(ctx, [pt(u0, v, zBase), pt(u1, v, zBase), pt(u1, v, zBase + 10), pt(u0, v, zBase + 10)], shadeHex(trimHex, -0.14));
        if (night) {
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
            ctx.lineWidth = 1.6;
            const l0 = pt(u0, v, zBase + 10), l1 = pt(u1, v, zBase + 10);
            ctx.beginPath(); ctx.moveTo(l0.x, l0.y); ctx.lineTo(l1.x, l1.y); ctx.stroke();
        }

        fillPoly(ctx, [
            pt(u0 - thick, v - thick, zBase + wallH), pt(u1, v - thick, zBase + wallH),
            pt(u1, v, zBase + wallH), pt(u0 - thick, v, zBase + wallH)
        ], shadeHex(capHex, -0.08), 'rgba(15, 23, 42, 0.45)', 1);

        fillPoly(ctx, [
            pt(u1, v - thick, zBase), pt(u1, v, zBase),
            pt(u1, v, zBase + wallH), pt(u1, v - thick, zBase + wallH)
        ], shadeHex(capHex, -0.32), 'rgba(15, 23, 42, 0.45)', 1);
    }

    function drawLoftWindowNW(ctx, u, v0, v1, z0, z1, night) {
        fillPoly(ctx, [pt(u, v0, z0), pt(u, v1, z0), pt(u, v1, z1), pt(u, v0, z1)], '#1e293b', '#0f172a', 1.4);
        const pv = 0.011, pz = 4;
        const gTop = pt(u, v0, z1), gBot = pt(u, v1, z0);
        const g = ctx.createLinearGradient(gTop.x, gTop.y, gBot.x, gBot.y);
        if (night) { g.addColorStop(0, '#0b1528'); g.addColorStop(1, '#1e3a5f'); }
        else { g.addColorStop(0, '#bae6fd'); g.addColorStop(0.55, '#e0f2fe'); g.addColorStop(1, '#7dd3fc'); }
        fillPoly(ctx, [pt(u, v0 + pv, z0 + pz), pt(u, v1 - pv, z0 + pz), pt(u, v1 - pv, z1 - pz), pt(u, v0 + pv, z1 - pz)], g);

        // Endüstriyel siyah loft pencere kayıtları (2×2 bölme)
        const vm = (v0 + v1) * 0.5, zm = z0 + (z1 - z0) * 0.52;
        ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2.4;
        let a = pt(u, vm, z0 + pz), b = pt(u, vm, z1 - pz);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        a = pt(u, v0 + pv, zm); b = pt(u, v1 - pv, zm);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();

        // Gündüz zemine vuran yumuşak güneş huzmesi
        if (!night) {
            fillPoly(ctx, [
                pt(u, v0, LAYOUT.loft.z), pt(u, v1, LAYOUT.loft.z),
                pt(u + 0.16, v1 - 0.02, LAYOUT.loft.z), pt(u + 0.16, v0 - 0.02, LAYOUT.loft.z)
            ], 'rgba(254, 249, 195, 0.15)');
        }
    }

    function drawLoftWindowNE(ctx, v, u0, u1, z0, z1, night) {
        fillPoly(ctx, [pt(u0, v, z0), pt(u1, v, z0), pt(u1, v, z1), pt(u0, v, z1)], '#1e293b', '#0f172a', 1.4);
        const pu = 0.011, pz = 4;
        const gTop = pt(u0, v, z1), gBot = pt(u1, v, z0);
        const g = ctx.createLinearGradient(gTop.x, gTop.y, gBot.x, gBot.y);
        if (night) { g.addColorStop(0, '#0b1528'); g.addColorStop(1, '#1e293b'); }
        else { g.addColorStop(0, '#93c5fd'); g.addColorStop(0.5, '#dbeafe'); g.addColorStop(1, '#60a5fa'); }
        fillPoly(ctx, [pt(u0 + pu, v, z0 + pz), pt(u1 - pu, v, z0 + pz), pt(u1 - pu, v, z1 - pz), pt(u0 + pu, v, z1 - pz)], g);
        const um = (u0 + u1) * 0.5;
        ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2.4;
        const a = pt(um, v, z0 + pz), b = pt(um, v, z1 - pz);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }

    function drawLoftEntryDoorNW(ctx, u, v0, v1, zBase, doorH, night) {
        // Koyu antrasit kasa + sıcak ceviz kapı kanadı + giriş/çıkış paspası & tabela
        fillPoly(ctx, [pt(u, v0, zBase), pt(u, v1, zBase), pt(u, v1, zBase + doorH), pt(u, v0, zBase + doorH)], '#1e293b', '#0f172a', 1.6);
        fillPoly(ctx, [pt(u, v0 + 0.01, zBase), pt(u, v1 - 0.01, zBase), pt(u, v1 - 0.01, zBase + doorH - 4), pt(u, v0 + 0.01, zBase + doorH - 4)], '#7c2d12', '#451a03', 1.2);
        // Kapı cam şeridi
        fillPoly(ctx, [pt(u, v0 + 0.032, zBase + 16), pt(u, v0 + 0.052, zBase + 16), pt(u, v0 + 0.052, zBase + doorH - 12), pt(u, v0 + 0.032, zBase + doorH - 12)],
            night ? 'rgba(254, 240, 138, 0.45)' : 'rgba(186, 230, 253, 0.65)');
        // Pirinç kapı kolu
        const k = pt(u, v1 - 0.025, zBase + doorH * 0.46);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(k.x, k.y, 2.8, 0, Math.PI * 2); ctx.fill();
        // Kapı üstü sıcak aplik ışığı
        const lamp = pt(u, (v0 + v1) * 0.5, zBase + doorH + 7);
        const lg = ctx.createRadialGradient(lamp.x, lamp.y, 1, lamp.x, lamp.y, night ? 24 : 11);
        lg.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
        lg.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.arc(lamp.x, lamp.y, night ? 24 : 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(lamp.x, lamp.y, 2.5, 0, Math.PI * 2); ctx.fill();

        // İç giriş/çıkış paspası (altın bordürlü)
        fillPoly(ctx, [pt(u + 0.012, v0 - 0.005, zBase + 0.6), pt(u + 0.075, v0 - 0.005, zBase + 0.6), pt(u + 0.075, v1 + 0.005, zBase + 0.6), pt(u + 0.012, v1 + 0.005, zBase + 0.6)], '#1e293b', '#facc15', 1.4);

        // Minimal zarif ÇIKIŞ rozeti (kapı üst kenarında)
        const tag = pt(u, (v0 + v1) * 0.5, zBase + doorH + 20);
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.beginPath(); ctx.roundRect(tag.x - 32, tag.y - 9, 64, 17, 5); ctx.fill();
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 9.5px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🚪 ÇIKIŞ', tag.x, tag.y + 3);
        ctx.restore();
    }

    function drawStepsAlongU(ctx, uStart, uEnd, v0, v1, zTop, zBot, count, hex) {
        for (let i = 0; i < count; i++) {
            const ua = uStart + (uEnd - uStart) * (i / count);
            const ub = uStart + (uEnd - uStart) * ((i + 1) / count);
            const zPrev = zTop - (zTop - zBot) * (i / count);
            const z = zTop - (zTop - zBot) * ((i + 1) / count);
            fillPoly(ctx, [pt(ua, v0, zPrev), pt(ub, v0, zPrev), pt(ub, v1, zPrev), pt(ua, v1, zPrev)],
                shadeHex(hex, 0.08 - i * 0.03), 'rgba(30, 41, 59, 0.28)', 0.9);
            fillPoly(ctx, [pt(ub, v0, zPrev), pt(ub, v1, zPrev), pt(ub, v1, z), pt(ub, v0, z)],
                shadeHex(hex, -0.22), 'rgba(30, 41, 59, 0.32)', 0.9);
        }
    }

    function drawFarmBaseStatic(ctx, night) {
        const f = LAYOUT.farm;
        const u0 = f.u0, u1 = f.u0 + f.cell * 3;
        const v0 = f.v0, v1 = f.v0 + f.cell * 3;
        const pad = 0.015;

        // Tarla dış yumuşak gölge
        fillPoly(ctx, [
            pt(u0 - pad, v0 - pad, -4), pt(u1 + pad + 0.01, v0 - pad, -4),
            pt(u1 + pad + 0.01, v1 + pad + 0.01, -4), pt(u0 - pad, v1 + pad + 0.01, -4)
        ], 'rgba(10, 28, 16, 0.34)');

        // Yükseltilmiş masif ahşap çerçeve
        drawIsoBox(ctx, u0 - pad, u1 + pad, v0 - pad, v1 + pad, f.z, f.z + f.frameH, night ? '#582c0e' : '#8c4a1c', '#451a03');

        // 9 sürülmüş toprak parseli
        for (let i = 0; i < 9; i++) {
            const b = getFarmPlotBounds(Math.floor(i / 3), i % 3);
            const m = 0.004;
            const quad = [pt(b.u0 + m, b.v0 + m, f.z + f.frameH), pt(b.u1 - m, b.v0 + m, f.z + f.frameH), pt(b.u1 - m, b.v1 - m, f.z + f.frameH), pt(b.u0 + m, b.v1 - m, f.z + f.frameH)];
            ctx.save();
            fillPoly(ctx, quad, night ? (i % 2 === 0 ? '#361908' : '#2c1406') : (i % 2 === 0 ? '#653112' : '#55280e'), 'rgba(255, 215, 150, 0.22)', 0.9);
            ctx.clip();
            // Çapa olukları
            ctx.strokeStyle = night ? 'rgba(20, 8, 2, 0.55)' : 'rgba(42, 16, 4, 0.42)';
            ctx.lineWidth = 1.3;
            for (let t = 0.22; t <= 0.82; t += 0.2) {
                const a = pt(b.u0 + m, b.v0 + (b.v1 - b.v0) * t, f.z + f.frameH);
                const d = pt(b.u1 - m, b.v0 + (b.v1 - b.v0) * t, f.z + f.frameH);
                ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(d.x, d.y); ctx.stroke();
            }
            ctx.restore();
        }

        // Dekoratif bakır sulama kovası (tarla köşesinde)
        const wc = pt(u0 - 0.032, v1 + 0.025, 0);
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
        ctx.beginPath(); ctx.ellipse(wc.x, wc.y + 3, 10, 4.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#c2410c';
        ctx.beginPath(); ctx.roundRect(wc.x - 6, wc.y - 11, 12, 12, 2.5); ctx.fill();
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(wc.x + 6, wc.y - 5); ctx.lineTo(wc.x + 14, wc.y - 12); ctx.stroke();
        ctx.beginPath(); ctx.arc(wc.x - 6, wc.y - 6, 4, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
        ctx.restore();
    }

    function renderStaticGardenHouse(ctx, width, height, isNight) {
        const w = width || CANV_W;
        const h = height || CANV_H;
        const night = (typeof isNight === 'boolean') ? isNight : isGardenNight();
        const L = LAYOUT.loft;
        const WG = LAYOUT.winterGarden;
        const PT = LAYOUT.patio;
        const ST = LAYOUT.stairs;

        // 1. Güneşli / Gece Bahçe Çimi Tabanı
        const grass = ctx.createRadialGradient(w * 0.45, h * 0.65, 50, w * 0.5, h * 0.5, 680);
        if (night) {
            grass.addColorStop(0, '#13422c');
            grass.addColorStop(0.6, '#0d3121');
            grass.addColorStop(1, '#081f15');
        } else {
            grass.addColorStop(0, '#6bc34d');
            grass.addColorStop(0.55, '#55ad3f');
            grass.addColorStop(1, '#3f8f34');
        }
        ctx.fillStyle = grass;
        ctx.fillRect(0, 0, w, h);

        // Doğal çim dokusu & kır çiçekleri
        for (let i = 0; i < 36; i++) {
            const gx = ((i * 127 + 91) % (w - 40)) + 20;
            const gy = ((i * 79 + 73) % (h - 40)) + 20;
            ctx.fillStyle = night ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.075)';
            ctx.beginPath(); ctx.ellipse(gx, gy, 28, 12, 0, 0, Math.PI * 2); ctx.fill();
            if (i % 4 === 0 && gy > 260) {
                ctx.fillStyle = (i % 8 === 0) ? '#fef08a' : '#f9a8d4';
                ctx.beginPath(); ctx.arc(gx + 5, gy - 2, 2.2, 0, Math.PI * 2); ctx.fill();
            }
        }

        // 2. Ön Bahçe Taş Terası & Adım Taşları (Merdiven -> Teras -> 3x3 Tarla -> Bahçe Çıkışı)
        drawStoneTiles(ctx, PT.u0, PT.u1, PT.v0, PT.v1, 0,
            night ? '#445166' : '#ece4d0', night ? '#394558' : '#dfd5bc', 0.06);

        drawSteppingStones(ctx, [
            [0.59, 0.57, 14, 7], [0.66, 0.59, 14, 7], [0.72, 0.62, 13, 6.5],
            [0.75, 0.52, 13, 6.5], [0.80, 0.44, 14, 7], [0.66, 0.72, 13, 6.5]
        ], night);

        // 3. Ana Loft Temel Kaidesi & İç Zeminleri (z = 12)
        fillPoly(ctx, [pt(L.u1, L.v0, 0), pt(L.u1, L.v1, 0), pt(L.u1, L.v1, L.z), pt(L.u1, L.v0, L.z)],
            night ? '#334155' : '#64748b', 'rgba(15, 23, 42, 0.4)', 1);
        fillPoly(ctx, [pt(L.u0, L.v1, 0), pt(L.u1, L.v1, 0), pt(L.u1, L.v1, L.z), pt(L.u0, L.v1, L.z)],
            night ? '#1e293b' : '#475569', 'rgba(15, 23, 42, 0.4)', 1);

        // Sol-Üst: Sıcak İskandinav Meşe Parkeli Ana Salon
        drawWoodFloor(ctx, L.u0, L.u1, LAYOUT.salonSplitV, L.v1, L.z,
            night ? '#3f3228' : '#ddb282', night ? 'rgba(0,0,0,0.28)' : 'rgba(115, 72, 34, 0.18)', 0.048, 0.14);

        // Sağ-Üst: Açık Traverten Mutfak & Yemek Kanadı
        drawStoneTiles(ctx, L.u0, L.u1, L.v0, LAYOUT.salonSplitV, L.z,
            night ? '#2d3748' : '#f1ece1', night ? '#252f3f' : '#e5ded0', 0.06);

        // Salon <-> Mutfak arası ince pirinç geçiş çıtası
        fillPoly(ctx, [
            pt(L.u0, LAYOUT.salonSplitV - 0.004, L.z + 0.5), pt(L.u1, LAYOUT.salonSplitV - 0.004, L.z + 0.5),
            pt(L.u1, LAYOUT.salonSplitV + 0.004, L.z + 0.5), pt(L.u0, LAYOUT.salonSplitV + 0.004, L.z + 0.5)
        ], '#d97706');

        // 4. CAM KIŞ BAHÇESİ ÇIKINTISI (z = 10 — bahçeye uzanan imza alan!)
        fillPoly(ctx, [pt(WG.u1, WG.v0, 0), pt(WG.u1, WG.v1, 0), pt(WG.u1, WG.v1, WG.z), pt(WG.u1, WG.v0, WG.z)], '#334155', '#0f172a', 1);
        fillPoly(ctx, [pt(WG.u0, WG.v1, 0), pt(WG.u1, WG.v1, 0), pt(WG.u1, WG.v1, WG.z), pt(WG.u0, WG.v1, WG.z)], '#1e293b', '#0f172a', 1);
        drawStoneTiles(ctx, WG.u0, WG.u1, WG.v0, WG.v1, WG.z,
            night ? '#283645' : '#e8f0ec', night ? '#22303e' : '#d8e6df', 0.055);
        // Kış bahçesi sağ-arka cam duvarı (v = WG.v0 — arkada kaldığı için statik katmanda)
        drawGlassRailAlongU(ctx, WG.v0, WG.u0, WG.u1, WG.z, WG.wallH, '#1e293b', night);

        // 5. MODERN LOFT KESİT DUVARLARI (Antrasit kesit şapkası + akustik çıta + taş şömine!)
        const wallHex = night ? '#38465b' : '#f1ece3';
        const capHex = night ? '#475569' : '#1e293b';
        const trimHex = night ? '#1e293b' : '#334155';
        drawCutawayWallNW(ctx, L.u0, L.v0, L.v1, L.z, L.wallH, L.wallThick, wallHex, capHex, trimHex, [0.54, 0.70], night);
        drawCutawayWallNE(ctx, L.v0, L.u0, L.u1, L.z, L.wallH, L.wallThick, wallHex, capHex, trimHex, [0.22, 0.36], night);

        // Loft giriş/çıkış kapısı & siyah çelik çerçeveli büyük pencereler
        drawLoftEntryDoorNW(ctx, L.u0, 0.36, 0.48, L.z, 70, night);
        drawLoftWindowNW(ctx, L.u0, 0.74, 0.92, 34, 96, night);
        drawLoftWindowNW(ctx, L.u0, 0.14, 0.30, 34, 96, night);
        drawLoftWindowNE(ctx, L.v0, 0.38, 0.49, 34, 96, night);

        // 6. Ev -> Bahçe Geniş Granit Merdiveni
        drawStepsAlongU(ctx, ST.u0, ST.u1, ST.v0, ST.v1, L.z, 0, 3, night ? '#475569' : '#e2e8f0');

        // 7. 3×3 Yükseltilmiş Botanik Tarlası Tabanı
        drawFarmBaseStatic(ctx, night);

        // 8. Sağ-Arka Budanmış Bahçe Çiti
        const H = LAYOUT.hedgeNE;
        drawIsoBox(ctx, H.u0, H.u1, H.v0, H.v1, 0, H.h, night ? '#1a4d2e' : '#2e8b3e', night ? '#0c2716' : '#1b5927');
    }
    window.renderStaticGardenHouse = renderStaticGardenHouse;

    // ==============================================================
    // 5. DERİNLİK (Y-SORT) ÖN PLAN ELEMANLARI (CAM CEPHE, KIŞ BAHÇESİ, AĞAÇLAR)
    // ==============================================================
    function drawGlassRailAlongU(ctx, v, u0, u1, zBase, h, frameCol, night, panelCount) {
        fillPoly(ctx, [pt(u0, v, zBase), pt(u1, v, zBase), pt(u1, v, zBase + 5), pt(u0, v, zBase + 5)], frameCol);
        fillPoly(ctx, [pt(u0, v, zBase + 5), pt(u1, v, zBase + 5), pt(u1, v, zBase + h), pt(u0, v, zBase + h)],
            night ? 'rgba(148, 210, 255, 0.16)' : 'rgba(186, 230, 253, 0.30)', 'rgba(255, 255, 255, 0.52)', 1.1);
        fillPoly(ctx, [pt(u0, v, zBase + h), pt(u1, v, zBase + h), pt(u1, v, zBase + h + 4), pt(u0, v, zBase + h + 4)], shadeHex(frameCol, 0.25));
        const n = (typeof panelCount === 'number' && panelCount > 0) ? panelCount : Math.max(1, Math.round((u1 - u0) / 0.09));
        ctx.strokeStyle = frameCol; ctx.lineWidth = 2.4;
        for (let i = 0; i <= n; i++) {
            const uu = u0 + (u1 - u0) * (i / n);
            const a = pt(uu, v, zBase), b = pt(uu, v, zBase + h + 4);
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
    }

    function drawGlassRailAlongV(ctx, u, v0, v1, zBase, h, frameCol, night, panelCount) {
        fillPoly(ctx, [pt(u, v0, zBase), pt(u, v1, zBase), pt(u, v1, zBase + 5), pt(u, v0, zBase + 5)], frameCol);
        fillPoly(ctx, [pt(u, v0, zBase + 5), pt(u, v1, zBase + 5), pt(u, v1, zBase + h), pt(u, v0, zBase + h)],
            night ? 'rgba(148, 210, 255, 0.16)' : 'rgba(186, 230, 253, 0.32)', 'rgba(255, 255, 255, 0.55)', 1.1);
        fillPoly(ctx, [pt(u, v0, zBase + h), pt(u, v1, zBase + h), pt(u, v1, zBase + h + 4), pt(u, v0, zBase + h + 4)], shadeHex(frameCol, 0.25));
        const n = (typeof panelCount === 'number' && panelCount > 0) ? panelCount : Math.max(1, Math.round((v1 - v0) / 0.10));
        ctx.strokeStyle = frameCol; ctx.lineWidth = 2.4;
        for (let i = 0; i <= n; i++) {
            const vv = v0 + (v1 - v0) * (i / n);
            const a = pt(u, vv, zBase), b = pt(u, vv, zBase + h + 4);
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
    }

    function drawWinterGardenRoofMullions(ctx, night) {
        // Kış bahçesi üstünden hafif saydam cam tavan kayıtları (içeriyi asla kapatmaz!)
        const WG = LAYOUT.winterGarden;
        const zTop = WG.z + WG.wallH + 3;
        ctx.save();
        fillPoly(ctx, [pt(WG.u0, WG.v0, zTop), pt(WG.u1, WG.v0, zTop), pt(WG.u1, WG.v1, zTop), pt(WG.u0, WG.v1, zTop)],
            night ? 'rgba(186, 230, 253, 0.06)' : 'rgba(224, 242, 254, 0.14)', 'rgba(30, 41, 59, 0.45)', 1.4);
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.42)';
        ctx.lineWidth = 1.6;
        for (let v = WG.v0 + 0.10; v < WG.v1; v += 0.10) {
            const a = pt(WG.u0, v, zTop), b = pt(WG.u1, v, zTop);
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        // Gece Kış Bahçesi sıcak asma peri ışıkları
        if (night) {
            for (let i = 0; i < 4; i++) {
                const lv = WG.v0 + 0.04 + i * 0.075;
                const lp = pt(WG.u1 - 0.02, lv, zTop - 2);
                const glow = ctx.createRadialGradient(lp.x, lp.y, 1, lp.x, lp.y, 18);
                glow.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
                glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
                ctx.fillStyle = glow;
                ctx.beginPath(); ctx.arc(lp.x, lp.y, 18, 0, Math.PI * 2); ctx.fill();
            }
        }
        ctx.restore();
    }

    function drawGardenTree(ctx, tree, night) {
        const base = pt(tree.u, tree.v, 0);
        ctx.save();
        ctx.translate(base.x, base.y);
        ctx.scale(tree.scale, tree.scale);
        drawContactShadow(ctx, 0, 2, 18, 8);

        ctx.fillStyle = '#6d3917'; ctx.fillRect(-4, -28, 8, 28);
        ctx.fillStyle = '#92400e'; ctx.fillRect(-2, -26, 3, 24);

        if (tree.kind === 'cypress') {
            ctx.fillStyle = night ? '#113a24' : '#166534';
            ctx.beginPath(); ctx.ellipse(0, -48, 12, 30, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = night ? '#1a5333' : '#22863a';
            ctx.beginPath(); ctx.ellipse(-3, -52, 7, 22, 0, 0, Math.PI * 2); ctx.fill();
        } else {
            const balls = [[-12, -35, 16], [11, -36, 15], [0, -48, 17], [0, -28, 14]];
            for (let i = 0; i < balls.length; i++) {
                const [bx, by, r] = balls[i];
                const g = ctx.createRadialGradient(bx - 4, by - 5, 2, bx, by, r);
                if (tree.kind === 'blossom') {
                    g.addColorStop(0, night ? '#be185d' : '#fbcfe8');
                    g.addColorStop(1, night ? '#701a45' : '#db2777');
                } else {
                    g.addColorStop(0, night ? '#22653c' : (i % 2 ? '#86efac' : '#4ade80'));
                    g.addColorStop(1, night ? '#123a22' : '#15803d');
                }
                ctx.fillStyle = g;
                ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();
            }
        }
        ctx.restore();
    }

    // ==============================================================
    // 6. CANLI TARLA HOVER / SEÇİM, BİTKİLER & CANLI AMBİYANS
    // ==============================================================
    function getActiveHoverIndex() {
        if (hoveredPlotIndex >= 0) return hoveredPlotIndex;
        if (window.draggedFarmingItem && typeof window.hoveredPlotIndex === 'number' && window.hoveredPlotIndex >= 0) {
            return window.hoveredPlotIndex;
        }
        return -1;
    }

    function drawDynamicFarmHighlights(ctx) {
        const activeHover = getActiveHoverIndex();
        if (activeHover < 0 && selectedPlotIndex < 0) return;
        const f = LAYOUT.farm;
        const drawGlow = (idx, isSel) => {
            if (idx < 0 || idx >= 9) return;
            const b = getFarmPlotBounds(Math.floor(idx / 3), idx % 3);
            const m = 0.004;
            const quad = [pt(b.u0 + m, b.v0 + m, f.z + f.frameH), pt(b.u1 - m, b.v0 + m, f.z + f.frameH), pt(b.u1 - m, b.v1 - m, f.z + f.frameH), pt(b.u0 + m, b.v1 - m, f.z + f.frameH)];
            ctx.save();
            fillPoly(ctx, quad, isSel ? 'rgba(250, 204, 21, 0.24)' : 'rgba(254, 240, 138, 0.18)', isSel ? '#facc15' : '#fef08a', isSel ? 2.4 : 1.9);
            ctx.restore();
        };
        if (selectedPlotIndex >= 0 && selectedPlotIndex !== activeHover) drawGlow(selectedPlotIndex, true);
        if (activeHover >= 0) drawGlow(activeHover, false);
    }

    function drawIsometricCrop(ctx, plot, b) {
        if (!plot || plot.state === 'EMPTY') return;
        const cx = b.cx, cy = b.cy;
        const now = Date.now();
        const sway = Math.sin(now / 650 + plot.id * 1.1) * 2.2;

        ctx.save();
        if (plot.state === 'SEED') {
            ctx.fillStyle = '#3b1804';
            ctx.beginPath(); ctx.ellipse(cx, cy, 11, 5.5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.arc(cx - 3, cy - 1, 2.2, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(cx + 3, cy + 1, 2.2, 0, Math.PI * 2); ctx.fill();
            const pulse = Math.sin(now / 300) * 1.5;
            ctx.fillStyle = '#4ade80';
            ctx.beginPath(); ctx.ellipse(cx, cy - 6 - pulse, 3.2, 4.8, 0, 0, Math.PI * 2); ctx.fill();
        } else if (plot.state === 'SAPLING_READY') {
            ctx.strokeStyle = '#15803d'; ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + sway * 0.5, cy - 9, cx + sway, cy - 17); ctx.stroke();
            ctx.fillStyle = '#22c55e';
            ctx.beginPath(); ctx.ellipse(cx - 5 + sway, cy - 12, 6, 3, -0.45, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#4ade80';
            ctx.beginPath(); ctx.ellipse(cx + 5 + sway, cy - 14, 6, 3, 0.45, 0, Math.PI * 2); ctx.fill();
            const bounce = Math.abs(Math.sin(now / 260)) * 5;
            ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('💧', cx, cy - 26 - bounce);
        } else if (plot.state === 'FLOWER_GROWING') {
            ctx.strokeStyle = '#166534'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + sway * 0.6, cy - 13, cx + sway, cy - 23); ctx.stroke();
            ctx.fillStyle = '#16a34a';
            ctx.beginPath(); ctx.ellipse(cx - 7 + sway * 0.5, cy - 11, 7, 3.5, -0.4, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(cx + 7 + sway * 0.5, cy - 15, 7, 3.5, 0.4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f472b6';
            ctx.beginPath(); ctx.arc(cx + sway, cy - 24, 5, 0, Math.PI * 2); ctx.fill();
        } else if (plot.state === 'FLOWER_READY') {
            const st = plot.seedType || 'papatya';
            ctx.strokeStyle = '#15803d'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + sway * 0.6, cy - 14, cx + sway, cy - 26); ctx.stroke();
            ctx.fillStyle = '#16a34a';
            ctx.beginPath(); ctx.ellipse(cx - 7 + sway * 0.5, cy - 11, 7, 3.5, -0.4, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(cx + 7 + sway * 0.5, cy - 15, 7, 3.5, 0.4, 0, Math.PI * 2); ctx.fill();

            const fx = cx + sway, fy = cy - 28;
            const palette = {
                papatya: ['#ffffff', '#facc15'],
                lale: ['#ef4444', '#fca5a5'],
                gul: ['#e11d48', '#fecdd3'],
                sakayik: ['#f472b6', '#fbcfe8'],
                lavanta: ['#9333ea', '#d8b4fe'],
                orkide: ['#a855f7', '#fef08a'],
                aycicegi: ['#facc15', '#78350f']
            };
            const [outerCol, innerCol] = palette[st] || palette.papatya;
            ctx.fillStyle = outerCol;
            for (let a = 0; a < 6; a++) {
                const ang = a * (Math.PI / 3);
                ctx.beginPath(); ctx.arc(fx + Math.cos(ang) * 5.2, fy + Math.sin(ang) * 5.2, 3.8, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = innerCol;
            ctx.beginPath(); ctx.arc(fx, fy, 4, 0, Math.PI * 2); ctx.fill();

            const remSec = Math.max(0, Math.floor(((plot.expiresAt || now) - now) / 1000));
            if (remSec < 180 && (Math.floor(now / 400) % 2 === 0)) {
                ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('⏱️', fx, fy - 14);
            }
        } else if (plot.state === 'WITHERED') {
            ctx.strokeStyle = '#44403c'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + 8, cy - 8, cx + 12, cy - 14); ctx.stroke();
            ctx.font = '14px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🥀', cx, cy - 22);
        } else if (plot.state === 'CLEANING') {
            const started = plot.cleaningEndsAt ? (plot.cleaningEndsAt - 30000) : (plot.stageChangedAt || now);
            const pct = Math.min(1, Math.max(0, (now - started) / 30000));
            ctx.font = '14px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🧹', cx, cy - 16);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.beginPath(); ctx.roundRect(cx - 16, cy - 26, 32, 5, 2.5); ctx.fill();
            ctx.fillStyle = '#eab308';
            ctx.beginPath(); ctx.roundRect(cx - 16, cy - 26, 32 * pct, 5, 2.5); ctx.fill();
        }
        ctx.restore();
    }

    function drawLivingAmbience(ctx, night) {
        const now = Date.now();
        const t = now * 0.001;
        ctx.save();

        // 1. Şömine canlı alev parıltısı (NE duvarında u=0.29, v=0.08)
        const fc = pt(0.29, LAYOUT.loft.v0, LAYOUT.loft.z + 20);
        const flicker = 1 + Math.sin(now / 120) * 0.14 + Math.cos(now / 75) * 0.08;
        const fr = (night ? 32 : 20) * flicker;
        const fg = ctx.createRadialGradient(fc.x, fc.y, 2, fc.x, fc.y, fr);
        fg.addColorStop(0, '#fef08a');
        fg.addColorStop(0.45, 'rgba(249, 115, 22, 0.82)');
        fg.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(fc.x, fc.y, fr, 0, Math.PI * 2); ctx.fill();

        // 2. Gündüz bahçe kelebekleri / Gece ateş böcekleri
        if (!night) {
            const bflies = [
                { x: 640, y: 420, rx: 55, ry: 22, s: 1.1, col: '#fef08a' },
                { x: 830, y: 310, rx: 42, ry: 20, s: 1.4, col: '#f9a8d4' },
                { x: 430, y: 510, rx: 48, ry: 18, s: 0.9, col: '#7dd3fc' }
            ];
            for (let i = 0; i < bflies.length; i++) {
                const b = bflies[i];
                const bx = b.x + Math.sin(t * b.s + i * 2) * b.rx;
                const by = b.y + Math.cos(t * b.s * 1.4 + i) * b.ry;
                const wing = Math.abs(Math.sin(t * 11 + i)) * 3.5 + 1.5;
                ctx.fillStyle = b.col;
                ctx.beginPath();
                ctx.ellipse(bx - 2.5, by, wing, 2.2, -0.35, 0, Math.PI * 2);
                ctx.ellipse(bx + 2.5, by, wing, 2.2, 0.35, 0, Math.PI * 2);
                ctx.fill();
            }
        } else {
            for (let i = 0; i < 8; i++) {
                const fx = 280 + ((i * 97) % 660) + Math.sin(t * 0.9 + i * 1.7) * 26;
                const fy = 330 + ((i * 53) % 240) + Math.cos(t * 1.2 + i) * 16;
                const alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3 + i * 2.1));
                ctx.fillStyle = `rgba(254, 240, 138, ${alpha.toFixed(2)})`;
                ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, Math.PI * 2); ctx.fill();
            }
        }
        ctx.restore();
    }

    function syncIsometricFarmState(plots) {
        if (!Array.isArray(plots)) return;
        plots.forEach((p, idx) => {
            if (farmPlotsState[idx]) {
                farmPlotsState[idx].state = p.state || 'EMPTY';
                farmPlotsState[idx].seedType = p.seedType || null;
                farmPlotsState[idx].plantedAt = p.plantedAt;
                farmPlotsState[idx].stageChangedAt = p.stageChangedAt;
                farmPlotsState[idx].expiresAt = p.expiresAt;
                farmPlotsState[idx].cleaningEndsAt = p.cleaningEndsAt;
                farmPlotsState[idx].hasWater = p.hasWater;
                farmPlotsState[idx].hasFertilizer = p.hasFertilizer;
            }
        });
    }
    window.syncIsometricFarmState = syncIsometricFarmState;

    // ==============================================================
    // 7. ÇOK KATMANLI Y-SORT RENDER DÖNGÜSÜ (Zero-GC Havuzlama)
    // ==============================================================
    const _sortQueue = [];
    const _cropSlots = [];
    const _playerSlots = [];
    const _furnSlots = [];
    let _staticEntities = null;

    function _getStaticEntities() {
        if (_staticEntities) return _staticEntities;
        const L = LAYOUT.loft;
        const WG = LAYOUT.winterGarden;
        const ST = LAYOUT.stairs;
        _staticEntities = [];

        // Kış Bahçesi sol-ön yan cam duvarı (v = WG.v1)
        _staticEntities.push({
            type: 'wg_side_glass',
            sortY: pt((WG.u0 + WG.u1) * 0.5, WG.v1, 0).y,
            render: (ctx, night) => drawGlassRailAlongU(ctx, WG.v1, WG.u0, WG.u1, WG.z, WG.wallH, '#1e293b', night)
        });
        // Kış Bahçesi ön cam duvarı (u = WG.u1)
        _staticEntities.push({
            type: 'wg_front_glass',
            sortY: pt(WG.u1, (WG.v0 + WG.v1) * 0.5, 0).y,
            render: (ctx, night) => drawGlassRailAlongV(ctx, WG.u1, WG.v0, WG.v1, WG.z, WG.wallH, '#1e293b', night)
        });
        // Kış Bahçesi üst saydam cam tavan kayıtları (en üst görsel çerçeve)
        _staticEntities.push({
            type: 'wg_roof',
            sortY: pt(WG.u1, WG.v1, 0).y + 2,
            render: (ctx, night) => drawWinterGardenRoofMullions(ctx, night)
        });
        // Ana Loft sol-ön yan cam korkuluğu (arka duvar köşesinden ön köşeye: u = L.u0..L.u1, v = L.v1)
        const leftRailSegs = 4;
        for (let i = 0; i < leftRailSegs; i++) {
            const ua = L.u0 + (L.u1 - L.u0) * (i / leftRailSegs);
            const ub = L.u0 + (L.u1 - L.u0) * ((i + 1) / leftRailSegs);
            _staticEntities.push({
                type: 'main_left_rail',
                sortY: pt((ua + ub) * 0.5, L.v1, 0).y + 4,
                render: (ctx, night) => drawGlassRailAlongU(ctx, L.v1, ua, ub, L.z, 36, '#1e293b', night, 1)
            });
        }
        // Ana Loft ön-sağ cam korkuluğu (merdiven sağından ön köşeye: v = ST.v1..L.v1, u = L.u1)
        const frontRailSegs = 3;
        const frV0 = ST.v1 + 0.01;
        for (let i = 0; i < frontRailSegs; i++) {
            const va = frV0 + (L.v1 - frV0) * (i / frontRailSegs);
            const vb = frV0 + (L.v1 - frV0) * ((i + 1) / frontRailSegs);
            _staticEntities.push({
                type: 'main_front_rail',
                sortY: pt(L.u1, (va + vb) * 0.5, 0).y + 4,
                render: (ctx, night) => drawGlassRailAlongV(ctx, L.u1, va, vb, L.z, 36, '#1e293b', night, 1)
            });
        }
        // Bahçe ağaçları
        for (let i = 0; i < LAYOUT.trees.length; i++) {
            const tr = LAYOUT.trees[i];
            _staticEntities.push({
                type: 'tree',
                sortY: pt(tr.u, tr.v, 0).y,
                render: (ctx, night) => drawGardenTree(ctx, tr, night)
            });
        }
        return _staticEntities;
    }

    function getCachedBg(width, height, night) {
        const key = `${width}x${height}:${night ? 'n' : 'd'}`;
        if (_staticGardenCanvas && _staticGardenKey === key) return _staticGardenCanvas;
        if (!_staticGardenCanvas) _staticGardenCanvas = document.createElement('canvas');
        _staticGardenCanvas.width = width;
        _staticGardenCanvas.height = height;
        const bctx = _staticGardenCanvas.getContext('2d');
        renderStaticGardenHouse(bctx, width, height, night);
        _staticGardenKey = key;
        return _staticGardenCanvas;
    }

    function drawIsometricGardenHouseEnvironment(ctx) {
        const width = ctx.canvas.width;
        const height = ctx.canvas.height;
        const night = isGardenNight();

        // 1. Önbellekli Statik Mimari Kabuk + Bahçe
        ctx.drawImage(getCachedBg(width, height, night), 0, 0);

        // 1.5 Canlı Tarla Hover/Seçim Işığı
        drawDynamicFarmHighlights(ctx);

        // 2. Y-Sort Derinlik Kuyruğu (Center-Equator standardı: karakterler y + 21)
        _sortQueue.length = 0;
        const statics = _getStaticEntities();
        for (let i = 0; i < statics.length; i++) _sortQueue.push(statics[i]);

        // 9 Tarla Parseli Bitkileri
        for (let i = 0; i < 9; i++) {
            const plot = farmPlotsState[i];
            let slot = _cropSlots[i];
            if (!slot) {
                slot = {
                    type: 'crop', sortY: 0, plot: null, bounds: null,
                    render: function (targetCtx) { drawIsometricCrop(targetCtx, this.plot, this.bounds); }
                };
                _cropSlots[i] = slot;
            }
            const b = getFarmPlotBounds(plot.row, plot.col);
            slot.sortY = b.cy + 2;
            slot.plot = plot;
            slot.bounds = b;
            _sortQueue.push(slot);
        }

        // Oyuncular
        if (typeof window.players !== 'undefined') {
            let pIdx = 0;
            for (const id in window.players) {
                const p = window.players[id];
                if (!p) continue;
                let slot = _playerSlots[pIdx];
                if (!slot) {
                    slot = {
                        type: 'player', id: null, p: null, sortY: 0,
                        render: function () {
                            if (typeof window.drawAnimatedPlayer === 'function' && this.p) {
                                window.drawAnimatedPlayer(this.p, this.id);
                            }
                        }
                    };
                    _playerSlots[pIdx] = slot;
                }
                slot.id = id;
                slot.p = p;
                slot.sortY = p.y + 21; // Ayak zemin temas ekvatoru
                _sortQueue.push(slot);
                pIdx++;
            }
        }

        // Yerleştirilmiş Mobilyalar (bulunduğu katın yüksekliğiyle hizalı!)
        if (typeof window.getCurrentViewingHouse === 'function') {
            let h = window.getCurrentViewingHouse();
            const cR = (typeof currentRoom !== 'undefined' ? currentRoom : (window.currentRoom || '')).toLowerCase();
            if (!h && cR.startsWith('house_ornek_')) {
                const tourT = cR.substring(12) || 'garden';
                h = {
                    owner: 'Örnek Daire',
                    type: tourT,
                    furniture: (typeof window.DEMO_HOUSES !== 'undefined' && window.DEMO_HOUSES[tourT])
                        ? JSON.parse(JSON.stringify(window.DEMO_HOUSES[tourT]))
                        : [],
                    isDemo: true
                };
                window.currentViewingHouse = h;
            }
            if (h && h.furniture && h.furniture.length > 0) {
                const catTable = window.FURNITURE_CATALOG || {};
                for (let fIdx = 0; fIdx < h.furniture.length; fIdx++) {
                    const fItem = h.furniture[fIdx];
                    let slot = _furnSlots[fIdx];
                    if (!slot) {
                        slot = {
                            type: 'furniture', fItem: null, fIdx: 0, sortY: 0, elev: 0,
                            render: function (targetCtx) {
                                if (typeof window.drawCustomIsometricFurniture === 'function' && this.fItem) {
                                    const isH = window.isHouseEditMode && (this.fIdx === window.hoveredFurnitureIndex);
                                    const isD = window.isHouseEditMode && (this.fIdx === window.draggedFurnitureIndex);
                                    const isS = window.isHouseEditMode && (this.fIdx === window.selectedFurnitureIndex);
                                    targetCtx.save();
                                    if (this.elev > 0) targetCtx.translate(0, -this.elev);
                                    window.drawCustomIsometricFurniture(targetCtx, this.fItem, isH, isD, isS);
                                    targetCtx.restore();
                                }
                            }
                        };
                        _furnSlots[fIdx] = slot;
                    }
                    const sz = (typeof window.getFurnitureFootprint === 'function')
                        ? window.getFurnitureFootprint(fItem)
                        : (catTable[fItem.id] || { w: 60, h: 50 });
                    slot.fItem = fItem;
                    slot.fIdx = fIdx;
                    slot.elev = getGardenHouseElevationOffset(fItem.x, fItem.y - 2);
                    // Halı daima zemin seviyesinde, tüm katı eşyalar taban ekvatorunda sıralanır
                    slot.sortY = (fItem.id === 'hali') ? -1000 : (fItem.y + sz.h * 0.28);
                    _sortQueue.push(slot);
                }
            }
        }

        _sortQueue.sort((a, b) => a.sortY - b.sortY);
        for (let i = 0; i < _sortQueue.length; i++) {
            _sortQueue[i].render(ctx, night);
        }

        // 3. Canlı Ambiyans (Şömine alevi, kelebekler / gece ateş böcekleri)
        drawLivingAmbience(ctx, night);

        // 4. Tarla Hover Tooltip
        drawFarmPlotHoverTooltip(ctx);
    }
    window.drawIsometricGardenHouseEnvironment = drawIsometricGardenHouseEnvironment;

    // ==============================================================
    // 8. TARLA HOVER TOOLTİP & FARE ETKİLEŞİMİ
    // ==============================================================
    function drawFarmPlotHoverTooltip(ctx) {
        const idx = getActiveHoverIndex();
        if (idx < 0) return;
        const plot = farmPlotsState[idx];
        if (!plot) return;

        const b = getFarmPlotBounds(plot.row, plot.col);
        ctx.save();

        const durMap = {
            papatya: { seedMin: 20, flowerMin: 40, name: 'Papatya' },
            lale: { seedMin: 30, flowerMin: 60, name: 'Lale' },
            gul: { seedMin: 45, flowerMin: 90, name: 'Gül' },
            sakayik: { seedMin: 30, flowerMin: 120, name: 'Şakayık' },
            lavanta: { seedMin: 60, flowerMin: 120, name: 'Lavanta' },
            orkide: { seedMin: 90, flowerMin: 180, name: 'Orkide' },
            aycicegi: { seedMin: 120, flowerMin: 240, name: 'Ayçiçeği' }
        };
        const sInfo = durMap[plot.seedType || 'papatya'] || durMap.papatya;
        const isDragging = !!(window.draggedFarmingItem);
        const dragItemKey = isDragging ? window.draggedFarmingItem.itemKey : '';

        let tipText = `🌱 Parsel #${plot.id + 1}: Boş Toprak (Tıkla veya Tohum Sürükle)`;
        if (isDragging) {
            if (dragItemKey.startsWith('props_tohum_')) {
                tipText = (plot.state === 'EMPTY') ? '🌱 Buraya Bırak: Tohum Ek!' : '❌ Bu parsel boş değil!';
            } else if (dragItemKey === 'props_bitki_suyu' || dragItemKey === 'props_organik_gubre') {
                tipText = (plot.state === 'SAPLING_READY') ? '💧 Buraya Bırak: Can Suyu & Gübre Ver!' : '❌ Yalnızca hazır fideye verilebilir!';
            }
        } else if (plot.state === 'SEED') {
            const remMin = Math.max(1, Math.ceil((sInfo.seedMin * 60000 - (Date.now() - (plot.stageChangedAt || plot.plantedAt || Date.now()))) / 60000));
            tipText = `🌱 Parsel #${plot.id + 1}: ${sInfo.name} Tohumu Büyüyor (~${remMin} dk)`;
        } else if (plot.state === 'SAPLING_READY') {
            const remSec = Math.max(0, Math.floor(((plot.expiresAt || Date.now()) - Date.now()) / 1000));
            const mm = Math.floor(remSec / 60), ss = String(remSec % 60).padStart(2, '0');
            tipText = `🌿 Parsel #${plot.id + 1}: ${sInfo.name} Fidesi Hazır! (⚠️ ${mm}:${ss})`;
        } else if (plot.state === 'FLOWER_GROWING') {
            const remMin = Math.max(1, Math.ceil((sInfo.flowerMin * 60000 - (Date.now() - (plot.stageChangedAt || Date.now()))) / 60000));
            tipText = `💧 Parsel #${plot.id + 1}: ${sInfo.name} Çiçek Açıyor (~${remMin} dk)`;
        } else if (plot.state === 'FLOWER_READY') {
            const remSec = Math.max(0, Math.floor(((plot.expiresAt || Date.now()) - Date.now()) / 1000));
            const mm = Math.floor(remSec / 60), ss = String(remSec % 60).padStart(2, '0');
            tipText = `💐 Parsel #${plot.id + 1}: ${sInfo.name} Açtı! (⏱️ ${mm}:${ss} - Hasat Et)`;
        } else if (plot.state === 'WITHERED') {
            tipText = `🥀 Parsel #${plot.id + 1}: Tarla Yandı! (🧹 50 TL ile Temizle)`;
        } else if (plot.state === 'CLEANING') {
            const remSec = Math.max(0, Math.floor(((plot.cleaningEndsAt || Date.now()) - Date.now()) / 1000));
            tipText = `🧹 Parsel #${plot.id + 1}: Temizleniyor (${remSec} sn)`;
        }

        ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
        const tw = ctx.measureText(tipText).width + 20;
        const tx = Math.max(tw / 2 + 8, Math.min(ctx.canvas.width - tw / 2 - 8, b.cx));

        ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
        ctx.beginPath(); ctx.roundRect(tx - tw / 2, b.cy - 46, tw, 24, 7); ctx.fill();
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#fef08a'; ctx.textAlign = 'center';
        ctx.fillText(tipText, tx, b.cy - 30);
        ctx.restore();
    }

    let _cachedRect = null;
    let _cachedRectAt = 0;
    const _resetRect = () => { _cachedRect = null; };
    window.addEventListener('resize', _resetRect, { passive: true });
    window.addEventListener('bazaar:layout', _resetRect);

    function getGardenCoords(e, canvas) {
        const now = performance.now();
        if (!_cachedRect || (now - _cachedRectAt) > 400 || !_cachedRect.width) {
            _cachedRect = canvas.getBoundingClientRect();
            _cachedRectAt = now;
        }
        return {
            mx: (e.clientX - _cachedRect.left) * (canvas.width / (_cachedRect.width || 1)),
            my: (e.clientY - _cachedRect.top) * (canvas.height / (_cachedRect.height || 1))
        };
    }

    function handleGardenMouseMove(e) {
        if (!isCurrentlyInGardenHouse()) {
            hoveredPlotIndex = -1;
            return;
        }
        const canvas = document.getElementById('gameCanvas');
        if (!canvas) return;
        const { mx, my } = getGardenCoords(e, canvas);
        const found = getFarmPlotIndexAtCanvasCoords(mx, my);
        hoveredPlotIndex = found;
        if (!window.isHouseEditMode) {
            const cb = LAYOUT.entryDoor.clickBox;
            const onDoor = (mx >= cb.x1 && mx <= cb.x2 && my >= cb.y1 && my <= cb.y2);
            canvas.style.cursor = (found !== -1 || onDoor) ? 'pointer' : 'default';
        }
    }

    function handleGardenCanvasClick(e) {
        if (!isCurrentlyInGardenHouse() || window.isHouseEditMode) return;
        const canvas = document.getElementById('gameCanvas');
        if (!canvas) return;
        const { mx, my } = getGardenCoords(e, canvas);
        const found = getFarmPlotIndexAtCanvasCoords(mx, my);
        if (found !== -1) {
            selectedPlotIndex = found;
            if (typeof window.handleFarmPlotDirectClick === 'function') {
                window.handleFarmPlotDirectClick(found);
            } else if (typeof window.openFarmPlotActionModal === 'function') {
                window.openFarmPlotActionModal(found);
            }
        }
    }

    function isCurrentlyInGardenHouse() {
        const cr = (typeof window.currentRoom !== 'undefined' && window.currentRoom)
            ? window.currentRoom
            : ((typeof currentRoom !== 'undefined') ? currentRoom : '');
        if (!cr || !cr.startsWith('house_')) return false;
        const house = (typeof window.getCurrentViewingHouse === 'function') ? window.getCurrentViewingHouse() : null;
        return (house && house.type === 'garden') || cr.endsWith('_garden') || cr.includes('_garden');
    }

    function attachGardenCanvasListeners() {
        const cv = document.getElementById('gameCanvas');
        if (cv && !cv.__gardenListenersAttached) {
            cv.__gardenListenersAttached = true;
            cv.addEventListener('mousemove', handleGardenMouseMove, { passive: true });
            cv.addEventListener('click', handleGardenCanvasClick);
        }
    }
    if (document.readyState === 'loading') {
        window.addEventListener('DOMContentLoaded', attachGardenCanvasListeners);
    } else {
        attachGardenCanvasListeners();
    }

    window.isCurrentlyInGardenHouse = isCurrentlyInGardenHouse;
    window.getFarmPlotIndexAtCanvasCoords = getFarmPlotIndexAtCanvasCoords;
    window.farmPlotsState = farmPlotsState;
    window.GARDEN_LOFT_LAYOUT = LAYOUT;
    window.GARDEN_LOFT_EXIT_DOOR = LAYOUT.entryDoor;
})(window);
