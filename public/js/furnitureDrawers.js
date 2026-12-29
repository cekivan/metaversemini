/**
 * Mini Metaverse - Özgün 4 Yönlü 2:1 İzometrik Mobilya Çizim Motoru
 * Yeni Meydan 1 & Optika standardında gerçek 2:1 dimetrik projeksiyon (dx=±2, dy=±1),
 * 3 yüzlü katı kütle gölgelendirme, 4 özgün 90° döndürme ve zemin kontak gölgesi.
 */

const _isoFurn = (function () {
    function shadeHex(hex, k) {
        const n = parseInt(String(hex).replace('#', ''), 16);
        const f = c => Math.max(0, Math.min(255, Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k))));
        return 'rgb(' + f((n >> 16) & 255) + ', ' + f((n >> 8) & 255) + ', ' + f(n & 255) + ')';
    }

    function create(ctx, cx, cy, rot) {
        const r = (((rot || 0) % 4) + 4) % 4;
        // Yerel eksen: lx = genişlik (sol/sağ), ly = derinlik (arka - / ön +), lz = yükseklik (+yukarı)
        // rot 0: Ön-Sağ (SE, +u) | rot 1: Ön-Sol (SW, +v) | rot 2: Arka-Sol (NW, -u) | rot 3: Arka-Sağ (NE, -v)
        function toUV(lx, ly) {
            if (r === 0) return [ly, -lx];
            if (r === 1) return [lx, ly];
            if (r === 2) return [-ly, lx];
            return [-lx, -ly];
        }
        function pt(lx, ly, lz) {
            const uv = toUV(lx, ly);
            return { x: cx + (uv[0] - uv[1]), y: cy + (uv[0] + uv[1]) * 0.5 - (lz || 0) };
        }
        function poly(pts, fill, stroke, lw) {
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
            ctx.closePath();
            if (fill) { ctx.fillStyle = fill; ctx.fill(); }
            if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 0.9; ctx.stroke(); }
        }
        function uvBounds(x0, x1, y0, y1) {
            const c0 = toUV(x0, y0), c1 = toUV(x1, y0), c2 = toUV(x1, y1), c3 = toUV(x0, y1);
            return {
                u0: Math.min(c0[0], c1[0], c2[0], c3[0]),
                u1: Math.max(c0[0], c1[0], c2[0], c3[0]),
                v0: Math.min(c0[1], c1[1], c2[1], c3[1]),
                v1: Math.max(c0[1], c1[1], c2[1], c3[1])
            };
        }
        function uvPt(u, v, z) {
            return { x: cx + (u - v), y: cy + (u + v) * 0.5 - (z || 0) };
        }
        function box(x0, x1, y0, y1, z0, z1, hex, stroke) {
            const b = uvBounds(x0, x1, y0, y1);
            const sc = stroke === false ? null : (stroke || 'rgba(15, 23, 42, 0.34)');
            poly([uvPt(b.u0, b.v1, z0), uvPt(b.u1, b.v1, z0), uvPt(b.u1, b.v1, z1), uvPt(b.u0, b.v1, z1)], shadeHex(hex, -0.25), sc, 0.85);
            poly([uvPt(b.u1, b.v0, z0), uvPt(b.u1, b.v1, z0), uvPt(b.u1, b.v1, z1), uvPt(b.u1, b.v0, z1)], shadeHex(hex, -0.07), sc, 0.85);
            poly([uvPt(b.u0, b.v0, z1), uvPt(b.u0, b.v1, z1), uvPt(b.u1, b.v1, z1), uvPt(b.u1, b.v0, z1)], shadeHex(hex, 0.15), sc, 0.85);
        }
        function isFrontVisible() { return r === 0 || r === 1; }
        function depth(lx, ly, lz) {
            const uv = toUV(lx, ly);
            return uv[0] + uv[1] + (lz || 0) * 0.01;
        }
        function drawSorted(parts) {
            parts.sort((a, b) => a.d - b.d);
            for (let i = 0; i < parts.length; i++) parts[i].fn();
        }
        function frontQuad(x0, x1, yPos, z0, z1, fill, stroke, lw) {
            poly([pt(x0, yPos, z0), pt(x1, yPos, z0), pt(x1, yPos, z1), pt(x0, yPos, z1)], fill, stroke, lw);
        }
        function topQuad(x0, x1, y0, y1, zPos, fill, stroke, lw) {
            poly([pt(x0, y0, zPos), pt(x1, y0, zPos), pt(x1, y1, zPos), pt(x0, y1, zPos)], fill, stroke, lw);
        }
        return { r, pt, poly, box, depth, drawSorted, isFrontVisible, frontQuad, topQuad, shadeHex };
    }

    return { create, shadeHex };
})();

window.FURNITURE_DRAWERS = {
        // 1. OTANTİK ŞARK SEDİRİ (2.5D İZOMETRİK - 4 ÖZGÜN AÇI)
    'sedir': function(ctx, x, y, rot, now) {
        ctx.save();
        now = now || Date.now();

        if (rot === 0) {
            // ==============================================================
            // ROT 0: 👉 ÖN-SAĞ (Facing Down-Right / South-East, 30° Eğim)
            // Sedir Kuzey-Batı duvarına dayalı, oturma yönü Güneydoğu
            // ==============================================================

            // 1. Zemin Ahşap Kaide Ayakları (Tornalanmış Masif Ayaklar)
            ctx.fillStyle = "#290e03";
            ctx.fillRect(x - 44, y + 5, 5, 8);
            ctx.fillRect(x + 18, y + 36, 5, 8);
            ctx.fillRect(x - 22, y - 6, 5, 6);
            ctx.fillRect(x + 40, y + 23, 5, 6);

            // 2. Masif Ceviz Ahşap Kaide (2.5D İzometrik Baza)
            ctx.fillStyle = "#3e1704";
            ctx.beginPath();
            ctx.moveTo(x - 46, y + 6);
            ctx.lineTo(x + 20, y + 39);
            ctx.lineTo(x + 20, y + 43);
            ctx.lineTo(x - 46, y + 10);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#1c0902";
            ctx.lineWidth = 1;
            ctx.stroke();

            // Sağ Yan Yüzey
            ctx.fillStyle = "#270e02";
            ctx.beginPath();
            ctx.moveTo(x + 20, y + 39);
            ctx.lineTo(x + 44, y + 27);
            ctx.lineTo(x + 44, y + 31);
            ctx.lineTo(x + 20, y + 43);
            ctx.closePath();
            ctx.fill();

            // Kaide Üst Yüzeyi
            let baseGrad = ctx.createLinearGradient(x - 30, y, x + 30, y + 20);
            baseGrad.addColorStop(0, '#5c2409');
            baseGrad.addColorStop(0.5, '#78350f');
            baseGrad.addColorStop(1, '#451a03');
            ctx.fillStyle = baseGrad;
            ctx.beginPath();
            ctx.moveTo(x - 22, y - 6);
            ctx.lineTo(x + 44, y + 27);
            ctx.lineTo(x + 20, y + 39);
            ctx.lineTo(x - 46, y + 6);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#92400e";
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Altın Pirinç Kabara Çivileri (Baza süslemesi)
            ctx.fillStyle = "#facc15";
            for (let i = 0; i <= 6; i++) {
                let t = i / 6;
                let kx = (x - 42) * (1 - t) + (x + 16) * t;
                let ky = (y + 8) * (1 - t) + (y + 41) * t;
                ctx.beginPath();
                ctx.arc(kx, ky, 1.6, 0, Math.PI * 2);
                ctx.fill();
            }

            // 3. Kalın Kadife Oturma Şiltesi
            // Ön Düşey Yüzey: Altın Püsküllü Bordo Kadife Etek
            let skirtGrad = ctx.createLinearGradient(x - 46, y, x + 20, y + 20);
            skirtGrad.addColorStop(0, '#700a25');
            skirtGrad.addColorStop(0.5, '#881337');
            skirtGrad.addColorStop(1, '#4c0519');
            ctx.fillStyle = skirtGrad;
            ctx.beginPath();
            ctx.moveTo(x - 46, y - 5);
            ctx.lineTo(x + 20, y + 28);
            ctx.lineTo(x + 20, y + 38);
            ctx.lineTo(x - 46, y + 5);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "rgba(250, 204, 21, 0.85)";
            ctx.lineWidth = 1;
            ctx.stroke();

            // Sağ Yan Düşey Yüzey (Gölgede)
            ctx.fillStyle = "#4c0519";
            ctx.beginPath();
            ctx.moveTo(x + 20, y + 28);
            ctx.lineTo(x + 44, y + 16);
            ctx.lineTo(x + 44, y + 26);
            ctx.lineTo(x + 20, y + 38);
            ctx.closePath();
            ctx.fill();

            // Altın İpek Püsküller (Gold Tassels / Fringes)
            ctx.strokeStyle = "#facc15";
            ctx.lineWidth = 1.3;
            ctx.fillStyle = "#facc15";
            for (let i = 0; i <= 8; i++) {
                let t = i / 8;
                let px = (x - 44) * (1 - t) + (x + 18) * t;
                let py = (y + 5) * (1 - t) + (y + 37) * t;
                ctx.beginPath();
                ctx.moveTo(px, py);
                ctx.lineTo(px, py + 4);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(px, py + 4.5, 1.2, 0, Math.PI * 2);
                ctx.fill();
            }

            // Şilte Üst Oturma Yüzeyi (2:1 İzometrik Elmas Düzlem)
            let cushionGrad = ctx.createLinearGradient(x - 22, y - 18, x + 44, y + 15);
            cushionGrad.addColorStop(0, '#9f1239');
            cushionGrad.addColorStop(0.5, '#be123c');
            cushionGrad.addColorStop(1, '#881337');
            ctx.fillStyle = cushionGrad;
            ctx.beginPath();
            ctx.moveTo(x - 22, y - 18);
            ctx.lineTo(x + 44, y + 15);
            ctx.lineTo(x + 20, y + 27);
            ctx.lineTo(x - 46, y - 6);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "rgba(250, 204, 21, 0.9)";
            ctx.lineWidth = 1.6;
            ctx.stroke();

            // İnce dikiş olukları
            ctx.strokeStyle = "rgba(136, 19, 55, 0.6)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x - 24, y - 6); ctx.lineTo(x - 2, y + 5);
            ctx.moveTo(x - 2, y + 5); ctx.lineTo(x + 20, y + 16);
            ctx.stroke();

            // 4. Anadolu Kilim Desenli Kalın Sırt Minderi (Backrest)
            let backGrad = ctx.createLinearGradient(x - 22, y - 44, x + 44, y - 10);
            backGrad.addColorStop(0, '#881337');
            backGrad.addColorStop(0.5, '#9f1239');
            backGrad.addColorStop(1, '#700a25');
            ctx.fillStyle = backGrad;
            ctx.beginPath();
            ctx.moveTo(x - 22, y - 44);
            ctx.lineTo(x + 44, y - 11);
            ctx.lineTo(x + 44, y + 14);
            ctx.lineTo(x - 22, y - 19);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#4c0519";
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Sırt Üst Yüzeyi
            ctx.fillStyle = "#be123c";
            ctx.beginPath();
            ctx.moveTo(x - 22, y - 44);
            ctx.lineTo(x + 44, y - 11);
            ctx.lineTo(x + 38, y - 14);
            ctx.lineTo(x - 28, y - 47);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "rgba(250, 204, 21, 0.8)";
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Sırt Sol Yan Yüzeyi
            ctx.fillStyle = "#50071c";
            ctx.beginPath();
            ctx.moveTo(x - 28, y - 47);
            ctx.lineTo(x - 22, y - 44);
            ctx.lineTo(x - 22, y - 19);
            ctx.lineTo(x - 28, y - 22);
            ctx.closePath();
            ctx.fill();

            // Otantik Anadolu Kilim Nakışları
            const panels0 = [-8, 14, 34];
            panels0.forEach((pxOff) => {
                let pyOff = pxOff * 0.5 - 28;
                let cx0 = x + pxOff;
                let cy0 = y + pyOff;

                ctx.fillStyle = "#facc15";
                ctx.beginPath();
                ctx.moveTo(cx0, cy0 - 7);
                ctx.lineTo(cx0 + 7, cy0 - 3.5);
                ctx.lineTo(cx0, cy0);
                ctx.lineTo(cx0 - 7, cy0 - 3.5);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = "#0284c7";
                ctx.beginPath();
                ctx.moveTo(cx0, cy0 - 6);
                ctx.lineTo(cx0 + 5, cy0 - 3.5);
                ctx.lineTo(cx0, cy0 - 1);
                ctx.lineTo(cx0 - 5, cy0 - 3.5);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = "#fef08a";
                ctx.beginPath();
                ctx.arc(cx0, cy0 - 3.5, 1.5, 0, Math.PI * 2);
                ctx.fill();
            });

            // Dikey Dikiş Hatları
            ctx.strokeStyle = "rgba(250, 204, 21, 0.6)";
            ctx.lineWidth = 1.2;
            [3, 24].forEach(sxOff => {
                ctx.beginPath();
                ctx.moveTo(x + sxOff, y + sxOff * 0.5 - 31);
                ctx.lineTo(x + sxOff, y + sxOff * 0.5 - 5);
                ctx.stroke();
            });

            // 5. Sol-Üst Silindirik Rulo Baş Yastığı (Bolster)
            let b1X = x - 32, b1Y = y - 10;
            ctx.save();
            ctx.translate(b1X, b1Y);
            ctx.rotate(-0.46);
            let ruloGrad1 = ctx.createLinearGradient(0, -6, 0, 6);
            ruloGrad1.addColorStop(0, '#f59e0b');
            ruloGrad1.addColorStop(0.5, '#fbbf24');
            ruloGrad1.addColorStop(1, '#b45309');
            ctx.fillStyle = ruloGrad1;
            ctx.beginPath();
            ctx.roundRect(-10, -6, 20, 12, 4);
            ctx.fill();
            ctx.strokeStyle = "#facc15";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(-6, -6, 12, 12);
            ctx.fillStyle = "#78350f";
            ctx.beginPath(); ctx.ellipse(-10, 0, 2.5, 5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#facc15";
            ctx.beginPath(); ctx.arc(-10, 0, 1.8, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-14, 4); ctx.stroke();
            ctx.restore();

            // 6. Aksan Kilim Kırlentleri
            let p1X = x - 10, p1Y = y - 12;
            ctx.fillStyle = "#0284c7";
            ctx.beginPath();
            ctx.moveTo(p1X - 8, p1Y - 4);
            ctx.lineTo(p1X + 4, p1Y - 10);
            ctx.lineTo(p1X + 10, p1Y - 1);
            ctx.lineTo(p1X - 2, p1Y + 5);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fillStyle = "#facc15";
            ctx.beginPath(); ctx.arc(p1X + 1, p1Y - 2.5, 1.8, 0, Math.PI * 2); ctx.fill();

            let p2X = x + 10, p2Y = y - 2;
            ctx.fillStyle = "#d97706";
            ctx.beginPath();
            ctx.moveTo(p2X - 8, p2Y - 4);
            ctx.lineTo(p2X + 4, p2Y - 10);
            ctx.lineTo(p2X + 10, p2Y - 1);
            ctx.lineTo(p2X - 2, p2Y + 5);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#fbbf24";
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fillStyle = "#991b1b";
            ctx.beginPath(); ctx.arc(p2X + 1, p2Y - 2.5, 1.8, 0, Math.PI * 2); ctx.fill();

            // 7. Sağ-Alt Silindirik Rulo Baş Yastığı (Ön Uçta Tam Görünür)
            let b2X = x + 24, b2Y = y + 18;
            ctx.save();
            ctx.translate(b2X, b2Y);
            ctx.rotate(-0.46);
            ctx.fillStyle = ruloGrad1;
            ctx.beginPath();
            ctx.roundRect(-10, -6, 20, 12, 4);
            ctx.fill();
            ctx.strokeStyle = "#facc15";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(-6, -6, 12, 12);
            ctx.fillStyle = "#78350f";
            ctx.beginPath(); ctx.ellipse(10, 0, 2.5, 5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#facc15";
            ctx.beginPath(); ctx.arc(10, 0, 2, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(14, 5); ctx.stroke();
            ctx.beginPath(); ctx.arc(14.5, 5.5, 1.2, 0, Math.PI * 2); ctx.fill();
            ctx.restore();

        } else if (rot === 1) {
            // ==============================================================
            // ROT 1: 👇 ÖN-SOL (Facing Down-Left / South-West, -30° Eğim)
            // Sedir Kuzey-Doğu duvarına dayalı, oturma yönü Güneybatı
            // ==============================================================

            // 1. Zemin Ahşap Kaide Ayakları
            ctx.fillStyle = "#290e03";
            ctx.fillRect(x + 39, y + 5, 5, 8);
            ctx.fillRect(x - 23, y + 36, 5, 8);
            ctx.fillRect(x + 17, y - 6, 5, 6);
            ctx.fillRect(x - 45, y + 23, 5, 6);

            // 2. Masif Ahşap Kaide
            ctx.fillStyle = "#3e1704";
            ctx.beginPath();
            ctx.moveTo(x + 46, y + 6);
            ctx.lineTo(x - 20, y + 39);
            ctx.lineTo(x - 20, y + 43);
            ctx.lineTo(x + 46, y + 10);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#1c0902";
            ctx.lineWidth = 1;
            ctx.stroke();

            // Sol Yan Yüzey
            ctx.fillStyle = "#270e02";
            ctx.beginPath();
            ctx.moveTo(x - 20, y + 39);
            ctx.lineTo(x - 44, y + 27);
            ctx.lineTo(x - 44, y + 31);
            ctx.lineTo(x - 20, y + 43);
            ctx.closePath();
            ctx.fill();

            // Kaide Üst Yüzeyi
            let baseGrad = ctx.createLinearGradient(x + 30, y, x - 30, y + 20);
            baseGrad.addColorStop(0, '#5c2409');
            baseGrad.addColorStop(0.5, '#78350f');
            baseGrad.addColorStop(1, '#451a03');
            ctx.fillStyle = baseGrad;
            ctx.beginPath();
            ctx.moveTo(x + 22, y - 6);
            ctx.lineTo(x - 44, y + 27);
            ctx.lineTo(x - 20, y + 39);
            ctx.lineTo(x + 46, y + 6);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#92400e";
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Altın Pirinç Kabaralar
            ctx.fillStyle = "#facc15";
            for (let i = 0; i <= 6; i++) {
                let t = i / 6;
                let kx = (x + 42) * (1 - t) + (x - 16) * t;
                let ky = (y + 8) * (1 - t) + (y + 41) * t;
                ctx.beginPath();
                ctx.arc(kx, ky, 1.6, 0, Math.PI * 2);
                ctx.fill();
            }

            // 3. Kalın Kadife Oturma Şiltesi
            // Ön Düşey Yüzey (Güneybatıya Bakan Etek)
            let skirtGrad = ctx.createLinearGradient(x + 46, y, x - 20, y + 20);
            skirtGrad.addColorStop(0, '#700a25');
            skirtGrad.addColorStop(0.5, '#881337');
            skirtGrad.addColorStop(1, '#4c0519');
            ctx.fillStyle = skirtGrad;
            ctx.beginPath();
            ctx.moveTo(x + 46, y - 5);
            ctx.lineTo(x - 20, y + 28);
            ctx.lineTo(x - 20, y + 38);
            ctx.lineTo(x + 46, y + 5);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "rgba(250, 204, 21, 0.85)";
            ctx.lineWidth = 1;
            ctx.stroke();

            // Sol Yan Düşey Yüzey
            ctx.fillStyle = "#4c0519";
            ctx.beginPath();
            ctx.moveTo(x - 20, y + 28);
            ctx.lineTo(x - 44, y + 16);
            ctx.lineTo(x - 44, y + 26);
            ctx.lineTo(x - 20, y + 38);
            ctx.closePath();
            ctx.fill();

            // Altın İpek Püsküller
            ctx.strokeStyle = "#facc15";
            ctx.lineWidth = 1.3;
            ctx.fillStyle = "#facc15";
            for (let i = 0; i <= 8; i++) {
                let t = i / 8;
                let px = (x + 44) * (1 - t) + (x - 18) * t;
                let py = (y + 5) * (1 - t) + (y + 37) * t;
                ctx.beginPath();
                ctx.moveTo(px, py);
                ctx.lineTo(px, py + 4);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(px, py + 4.5, 1.2, 0, Math.PI * 2);
                ctx.fill();
            }

            // Şilte Üst Oturma Yüzeyi
            let cushionGrad = ctx.createLinearGradient(x + 22, y - 18, x - 44, y + 15);
            cushionGrad.addColorStop(0, '#9f1239');
            cushionGrad.addColorStop(0.5, '#be123c');
            cushionGrad.addColorStop(1, '#881337');
            ctx.fillStyle = cushionGrad;
            ctx.beginPath();
            ctx.moveTo(x + 22, y - 18);
            ctx.lineTo(x - 44, y + 15);
            ctx.lineTo(x - 20, y + 27);
            ctx.lineTo(x + 46, y - 6);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "rgba(250, 204, 21, 0.9)";
            ctx.lineWidth = 1.6;
            ctx.stroke();

            // 4. Anadolu Kilim Desenli Kalın Sırt Minderi
            let backGrad = ctx.createLinearGradient(x + 22, y - 44, x - 44, y - 10);
            backGrad.addColorStop(0, '#881337');
            backGrad.addColorStop(0.5, '#9f1239');
            backGrad.addColorStop(1, '#700a25');
            ctx.fillStyle = backGrad;
            ctx.beginPath();
            ctx.moveTo(x + 22, y - 44);
            ctx.lineTo(x - 44, y - 11);
            ctx.lineTo(x - 44, y + 14);
            ctx.lineTo(x + 22, y - 19);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#4c0519";
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Sırt Üst Yüzeyi
            ctx.fillStyle = "#be123c";
            ctx.beginPath();
            ctx.moveTo(x + 22, y - 44);
            ctx.lineTo(x - 44, y - 11);
            ctx.lineTo(x - 38, y - 14);
            ctx.lineTo(x + 28, y - 47);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "rgba(250, 204, 21, 0.8)";
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Sırt Sağ Yan Yüzeyi
            ctx.fillStyle = "#50071c";
            ctx.beginPath();
            ctx.moveTo(x + 28, y - 47);
            ctx.lineTo(x + 22, y - 44);
            ctx.lineTo(x + 22, y - 19);
            ctx.lineTo(x + 28, y - 22);
            ctx.closePath();
            ctx.fill();

            // Kilim Nakışları
            const panels1 = [8, -14, -34];
            panels1.forEach((pxOff) => {
                let pyOff = -pxOff * 0.5 - 28;
                let cx1 = x + pxOff;
                let cy1 = y + pyOff;

                ctx.fillStyle = "#facc15";
                ctx.beginPath();
                ctx.moveTo(cx1, cy1 - 7);
                ctx.lineTo(cx1 + 7, cy1 - 3.5);
                ctx.lineTo(cx1, cy1);
                ctx.lineTo(cx1 - 7, cy1 - 3.5);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = "#0284c7";
                ctx.beginPath();
                ctx.moveTo(cx1, cy1 - 6);
                ctx.lineTo(cx1 + 5, cy1 - 3.5);
                ctx.lineTo(cx1, cy1 - 1);
                ctx.lineTo(cx1 - 5, cy1 - 3.5);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = "#fef08a";
                ctx.beginPath();
                ctx.arc(cx1, cy1 - 3.5, 1.5, 0, Math.PI * 2);
                ctx.fill();
            });

            // Dikey Dikiş Hatları
            ctx.strokeStyle = "rgba(250, 204, 21, 0.6)";
            ctx.lineWidth = 1.2;
            [-3, -24].forEach(sxOff => {
                ctx.beginPath();
                ctx.moveTo(x + sxOff, y - sxOff * 0.5 - 31);
                ctx.lineTo(x + sxOff, y - sxOff * 0.5 - 5);
                ctx.stroke();
            });

            // 5. Sağ-Üst Rulo Yastık (Bolster)
            let b1X = x + 32, b1Y = y - 10;
            ctx.save();
            ctx.translate(b1X, b1Y);
            ctx.rotate(0.46);
            let ruloGrad1 = ctx.createLinearGradient(0, -6, 0, 6);
            ruloGrad1.addColorStop(0, '#f59e0b');
            ruloGrad1.addColorStop(0.5, '#fbbf24');
            ruloGrad1.addColorStop(1, '#b45309');
            ctx.fillStyle = ruloGrad1;
            ctx.beginPath();
            ctx.roundRect(-10, -6, 20, 12, 4);
            ctx.fill();
            ctx.strokeStyle = "#facc15";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(-6, -6, 12, 12);
            ctx.fillStyle = "#78350f";
            ctx.beginPath(); ctx.ellipse(10, 0, 2.5, 5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#facc15";
            ctx.beginPath(); ctx.arc(10, 0, 1.8, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(14, 4); ctx.stroke();
            ctx.restore();

            // 6. Aksan Kilim Kırlentleri
            let p1X = x + 10, p1Y = y - 12;
            ctx.fillStyle = "#0284c7";
            ctx.beginPath();
            ctx.moveTo(p1X + 8, p1Y - 4);
            ctx.lineTo(p1X - 4, p1Y - 10);
            ctx.lineTo(p1X - 10, p1Y - 1);
            ctx.lineTo(p1X + 2, p1Y + 5);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fillStyle = "#facc15";
            ctx.beginPath(); ctx.arc(p1X - 1, p1Y - 2.5, 1.8, 0, Math.PI * 2); ctx.fill();

            let p2X = x - 10, p2Y = y - 2;
            ctx.fillStyle = "#d97706";
            ctx.beginPath();
            ctx.moveTo(p2X + 8, p2Y - 4);
            ctx.lineTo(p2X - 4, p2Y - 10);
            ctx.lineTo(p2X - 10, p2Y - 1);
            ctx.lineTo(p2X + 2, p2Y + 5);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#fbbf24";
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fillStyle = "#991b1b";
            ctx.beginPath(); ctx.arc(p2X - 1, p2Y - 2.5, 1.8, 0, Math.PI * 2); ctx.fill();

            // 7. Sol-Alt Rulo Yastık (Ön Uçta Tam Görünür)
            let b2X = x - 24, b2Y = y + 18;
            ctx.save();
            ctx.translate(b2X, b2Y);
            ctx.rotate(0.46);
            ctx.fillStyle = ruloGrad1;
            ctx.beginPath();
            ctx.roundRect(-10, -6, 20, 12, 4);
            ctx.fill();
            ctx.strokeStyle = "#facc15";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(-6, -6, 12, 12);
            ctx.fillStyle = "#78350f";
            ctx.beginPath(); ctx.ellipse(-10, 0, 2.5, 5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#facc15";
            ctx.beginPath(); ctx.arc(-10, 0, 2, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-14, 5); ctx.stroke();
            ctx.beginPath(); ctx.arc(-14.5, 5.5, 1.2, 0, Math.PI * 2); ctx.fill();
            ctx.restore();

        } else if (rot === 2) {
            // ==============================================================
            // ROT 2: 👈 ARKA-SOL (Facing Up-Left / North-West)
            // Sedir odaya bakar, arkası Güneydoğuya (bize) dönük
            // ==============================================================

            // 1. Üstten Taşarak Görünen Yastık Kubbeleri (2.5D Derinlik)
            // Sırtlığın üst ahşap küpeştesi hizasında kabaran kadife minder
            ctx.fillStyle = "#9f1239";
            ctx.beginPath();
            ctx.ellipse(x - 13, y - 13, 26, 6, 0.46, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "rgba(250, 204, 21, 0.7)";
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Kırlent uçları
            ctx.fillStyle = "#0284c7";
            ctx.beginPath();
            ctx.moveTo(x - 22, y - 20); ctx.lineTo(x - 17, y - 28); ctx.lineTo(x - 12, y - 21);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = "#d97706";
            ctx.beginPath();
            ctx.moveTo(x - 5, y - 12); ctx.lineTo(x, y - 19); ctx.lineTo(x + 5, y - 13);
            ctx.closePath(); ctx.fill();

            // Rulo yastıkların kabarık uçları
            ctx.fillStyle = "#fbbf24";
            ctx.beginPath(); ctx.arc(x - 34, y - 22, 5, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(x + 8, y + 2, 5, 0, Math.PI * 2); ctx.fill();

            // 2. Tornalanmış Ahşap Ayaklar
            ctx.fillStyle = "#290e03";
            ctx.fillRect(x - 44, y + 10, 5, 8);
            ctx.fillRect(x + 18, y + 41, 5, 8);

            // 3. Masif Oymalı Ahşap Sırt Paneli
            // Baza Alt Çizgisi: (x-46, y+10) -> (x+20, y+43)
            // Üst Sırt Çizgisi: (x-46, y-26) -> (x+20, y+7)
            let oakBackGrad = ctx.createLinearGradient(x - 46, y - 26, x + 20, y + 43);
            oakBackGrad.addColorStop(0, '#5c2409');
            oakBackGrad.addColorStop(0.5, '#78350f');
            oakBackGrad.addColorStop(1, '#3e1704');
            ctx.fillStyle = oakBackGrad;
            ctx.beginPath();
            ctx.moveTo(x - 46, y - 26);
            ctx.lineTo(x + 20, y + 7);
            ctx.lineTo(x + 20, y + 43);
            ctx.lineTo(x - 46, y + 10);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#ca8a04";
            ctx.lineWidth = 1.6;
            ctx.stroke();

            // Üst Ahşap Küpeşte / Pervaz (Ahşap taç bordürü)
            ctx.fillStyle = "#92400e";
            ctx.beginPath();
            ctx.moveTo(x - 46, y - 26);
            ctx.lineTo(x + 20, y + 7);
            ctx.lineTo(x + 20, y + 3);
            ctx.lineTo(x - 46, y - 30);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#facc15";
            ctx.lineWidth = 1;
            ctx.stroke();

            // Dikey Ahşap Çıtalar ve Sedef Kakmalı Yıldızlar
            ctx.strokeStyle = "rgba(202, 138, 4, 0.45)";
            ctx.lineWidth = 1.2;
            for (let i = 1; i <= 4; i++) {
                let t = i / 5;
                let px = (x - 46) * (1 - t) + (x + 20) * t;
                let pyTop = (y - 26) * (1 - t) + (y + 7) * t;
                let pyBot = (y + 10) * (1 - t) + (y + 43) * t;
                ctx.beginPath();
                ctx.moveTo(px, pyTop);
                ctx.lineTo(px, pyBot);
                ctx.stroke();

                // Sedef kakma elmas
                ctx.fillStyle = "#fef08a";
                let my = (pyTop + pyBot) / 2;
                ctx.beginPath();
                ctx.moveTo(px, my - 3); ctx.lineTo(px + 2.5, my); ctx.lineTo(px, my + 3); ctx.lineTo(px - 2.5, my);
                ctx.closePath(); ctx.fill();
            }

            // Altın Kabara Perçinleri
            ctx.fillStyle = "#facc15";
            for (let i = 0; i <= 6; i++) {
                let t = i / 6;
                let kx = (x - 44) * (1 - t) + (x + 18) * t;
                let ky = (y + 7) * (1 - t) + (y + 40) * t;
                ctx.beginPath();
                ctx.arc(kx, ky, 1.5, 0, Math.PI * 2);
                ctx.fill();
            }

        } else if (rot === 3) {
            // ==============================================================
            // ROT 3: 👆 ARKA-SAĞ (Facing Up-Right / North-East)
            // Sedir odaya bakar, arkası Güneybatıya (bize) dönük
            // ==============================================================

            // 1. Üstten Taşarak Görünen Yastık Kubbeleri
            ctx.fillStyle = "#9f1239";
            ctx.beginPath();
            ctx.ellipse(x + 13, y - 13, 26, 6, -0.46, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "rgba(250, 204, 21, 0.7)";
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Kırlent uçları
            ctx.fillStyle = "#0284c7";
            ctx.beginPath();
            ctx.moveTo(x + 12, y - 21); ctx.lineTo(x + 17, y - 28); ctx.lineTo(x + 22, y - 20);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = "#d97706";
            ctx.beginPath();
            ctx.moveTo(x - 5, y - 13); ctx.lineTo(x, y - 19); ctx.lineTo(x + 5, y - 12);
            ctx.closePath(); ctx.fill();

            // Rulo yastık uçları
            ctx.fillStyle = "#fbbf24";
            ctx.beginPath(); ctx.arc(x + 34, y - 22, 5, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(x - 8, y + 2, 5, 0, Math.PI * 2); ctx.fill();

            // 2. Tornalanmış Ayaklar
            ctx.fillStyle = "#290e03";
            ctx.fillRect(x + 39, y + 10, 5, 8);
            ctx.fillRect(x - 23, y + 41, 5, 8);

            // 3. Masif Oymalı Ahşap Sırt Paneli
            let oakBackGrad = ctx.createLinearGradient(x + 46, y - 26, x - 20, y + 43);
            oakBackGrad.addColorStop(0, '#5c2409');
            oakBackGrad.addColorStop(0.5, '#78350f');
            oakBackGrad.addColorStop(1, '#3e1704');
            ctx.fillStyle = oakBackGrad;
            ctx.beginPath();
            ctx.moveTo(x + 46, y - 26);
            ctx.lineTo(x - 20, y + 7);
            ctx.lineTo(x - 20, y + 43);
            ctx.lineTo(x + 46, y + 10);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#ca8a04";
            ctx.lineWidth = 1.6;
            ctx.stroke();

            // Üst Küpeşte / Pervaz
            ctx.fillStyle = "#92400e";
            ctx.beginPath();
            ctx.moveTo(x + 46, y - 26);
            ctx.lineTo(x - 20, y + 7);
            ctx.lineTo(x - 20, y + 3);
            ctx.lineTo(x + 46, y - 30);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#facc15";
            ctx.lineWidth = 1;
            ctx.stroke();

            // Dikey Çıtalar ve Sedef Kakmalı Yıldızlar
            ctx.strokeStyle = "rgba(202, 138, 4, 0.45)";
            ctx.lineWidth = 1.2;
            for (let i = 1; i <= 4; i++) {
                let t = i / 5;
                let px = (x + 46) * (1 - t) + (x - 20) * t;
                let pyTop = (y - 26) * (1 - t) + (y + 7) * t;
                let pyBot = (y + 10) * (1 - t) + (y + 43) * t;
                ctx.beginPath();
                ctx.moveTo(px, pyTop);
                ctx.lineTo(px, pyBot);
                ctx.stroke();

                ctx.fillStyle = "#fef08a";
                let my = (pyTop + pyBot) / 2;
                ctx.beginPath();
                ctx.moveTo(px, my - 3); ctx.lineTo(px + 2.5, my); ctx.lineTo(px, my + 3); ctx.lineTo(px - 2.5, my);
                ctx.closePath(); ctx.fill();
            }

            // Altın Kabara Perçinleri
            ctx.fillStyle = "#facc15";
            for (let i = 0; i <= 6; i++) {
                let t = i / 6;
                let kx = (x + 44) * (1 - t) + (x - 18) * t;
                let ky = (y + 7) * (1 - t) + (y + 40) * t;
                ctx.beginPath();
                ctx.arc(kx, ky, 1.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        ctx.restore();
    },

    // 2. LÜKS KULAKLI DERİ BERJER (Wingback + Kapitone + Kırlent — 2:1 İzometrik 3D)
    'berjer': function(ctx, x, y, rot) {
        const I = _isoFurn.create(ctx, x, y + 16, rot);

        // KATMAN 1: 4 Tornalanmış Ceviz Ayak + Alt Baza Çerçevesi
        const legs = [[-11, -9], [11, -9], [-11, 9], [11, 9]].map(([lx, ly]) => ({
            d: I.depth(lx, ly, 0),
            fn: () => I.box(lx - 1.6, lx + 1.6, ly - 1.6, ly + 1.6, 0, 6.2, '#3b1606')
        }));
        I.drawSorted(legs);
        I.box(-14.5, 14.5, -12, 12, 6, 11.5, '#4a1d08', '#290e03');

        // KATMAN 2: Sırtlık, Kalın Minder + Kırlent, Yuvarlatılmış Kolçaklar (Aynı katman derinlik sıralı)
        const parts = [];
        parts.push({ d: I.depth(0, -10.5, 0), fn: () => {
            // Ana yüksek sırtlık + üst kulaklı (wingback) taç formu
            I.box(-14.5, 14.5, -13.2, -7.2, 11.5, 34, '#7c3210', '#3b1606');
            I.box(-12.5, 12.5, -13.0, -7.6, 34, 37.5, '#8c3b14', '#3b1606');
            // Yan kulak (wing) çıkıntıları
            I.box(-15.0, -11.5, -12.5, -4.5, 23, 35, '#6e2c0d', '#3b1606');
            I.box(11.5, 15.0, -12.5, -4.5, 23, 35, '#6e2c0d', '#3b1606');
            if (I.isFrontVisible()) {
                // Kapitone baklava dikişleri & pirinç düğmeler
                ctx.strokeStyle = 'rgba(42, 14, 3, 0.42)'; ctx.lineWidth = 0.8;
                const dPts = [[-7, 29], [0, 24], [7, 29], [-7, 20], [7, 20]];
                const ln = (a, b) => {
                    const p1 = I.pt(a[0], -7.0, a[1]), p2 = I.pt(b[0], -7.0, b[1]);
                    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
                };
                ln(dPts[0], dPts[1]); ln(dPts[2], dPts[1]); ln(dPts[3], dPts[1]); ln(dPts[4], dPts[1]);
                dPts.forEach(([bx, bz]) => {
                    const p = I.pt(bx, -6.9, bz);
                    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(p.x, p.y, 1.35, 0, Math.PI * 2); ctx.fill();
                });
            }
        }});

        parts.push({ d: I.depth(0, 2, 0), fn: () => {
            // Dolgun konyak deri oturma minderi
            I.box(-10.5, 10.5, -7.5, 12.5, 11.5, 17.8, '#a8521b', '#451a03');
            I.topQuad(-9.5, 9.5, -6.5, 11.5, 18.0, '#b85c20', 'rgba(255,230,195,0.28)', 0.8);
            // Dekoratif krem/hardal bel kırlenti (sırtlığa yaslı)
            I.box(-6.5, 6.5, -6.8, -1.5, 17.8, 25.5, '#f5deb3', '#92400e');
            if (I.isFrontVisible()) {
                const pc = I.pt(0, -1.3, 21.6);
                ctx.fillStyle = '#b45309'; ctx.beginPath(); ctx.arc(pc.x, pc.y, 1.2, 0, Math.PI * 2); ctx.fill();
            }
        }});

        const addArm = (x0, x1) => {
            parts.push({ d: I.depth((x0 + x1) * 0.5, 1, 0), fn: () => {
                I.box(x0, x1, -11.5, 12.2, 11.5, 22.5, '#6b2b0c', '#3b1606');
                // Yumuşak kıvrımlı üst kolçak yastığı
                I.box(x0 - 0.6, x1 + 0.6, -11.2, 12.8, 22.5, 25.2, '#853812', '#3b1606');
                if (I.isFrontVisible()) {
                    const t1 = I.pt((x0 + x1) * 0.5, 12.9, 23.6);
                    const t2 = I.pt((x0 + x1) * 0.5, 12.4, 17.5);
                    ctx.fillStyle = '#facc15';
                    ctx.beginPath(); ctx.arc(t1.x, t1.y, 1.1, 0, Math.PI * 2); ctx.fill();
                    ctx.beginPath(); ctx.arc(t2.x, t2.y, 1.0, 0, Math.PI * 2); ctx.fill();
                }
            }});
        };
        addArm(-15.2, -10.2);
        addArm(10.2, 15.2);

        I.drawSorted(parts);
    },

    // 3. ANADOLU DOKUMA HALISI (Gerçek 2:1 İzometrik Eşkenar Dörtgen)
    'hali': function(ctx, x, y, rot) {
        const I = _isoFurn.create(ctx, x, y, rot);
        const W = 30, D = 20;
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1.1;
        for (let ly = -D + 2; ly <= D - 2; ly += 3.5) {
            let a = I.pt(-W - 3, ly, 0), b = I.pt(-W, ly, 0);
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            a = I.pt(W, ly, 0); b = I.pt(W + 3, ly, 0);
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        I.topQuad(-W, W, -D, D, 0, '#991b1b', '#7f1d1d', 1.2);
        I.topQuad(-W + 3.5, W - 3.5, -D + 2.8, D - 2.8, 0.2, null, '#facc15', 1.8);
        I.topQuad(-W + 7, W - 7, -D + 5.5, D - 5.5, 0.3, '#881337', '#1e3a8a', 1.2);
        I.poly([I.pt(0, -10, 0.5), I.pt(14, 0, 0.5), I.pt(0, 10, 0.5), I.pt(-14, 0, 0.5)], '#1e3a8a', '#facc15', 1.2);
        I.poly([I.pt(0, -5, 0.6), I.pt(7, 0, 0.6), I.pt(0, 5, 0.6), I.pt(-7, 0, 0.6)], '#0284c7', '#fef08a', 1);
        const c = I.pt(0, 0, 0.7);
        ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(c.x, c.y, 2.4, 0, Math.PI * 2); ctx.fill();
    },

    // 4. MID-CENTURY MODERN MEDYA ÜNİTESİ & AMBILIGHT OLED TV (2:1 İzometrik 3D — Sıfır Kırpılma)
    'tv': function(ctx, x, y, rot, now) {
        now = now || Date.now();
        const I = _isoFurn.create(ctx, x, y + 18, rot);

        // KATMAN 1 (Z = 0..18.2): Mid-Century Ceviz Medya Konsolu — HER ZAMAN ÖNCE ÇİZİLİR!
        const legs = [[-22, -6.5], [22, -6.5], [-22, 6.5], [22, 6.5]].map(([lx, ly]) => ({
            d: I.depth(lx, ly, 0),
            fn: () => I.box(lx - 1.5, lx + 1.5, ly - 1.5, ly + 1.5, 0, 5.5, '#451a03')
        }));
        I.drawSorted(legs);

        I.box(-26, 26, -8.5, 8.5, 5.5, 16.5, '#9a5b2c', '#3b1606');
        I.box(-26.5, 26.5, -9, 9, 16.5, 18.2, '#b46b35', '#451a03');

        if (I.isFrontVisible()) {
            // Sol Bölme: Dikey Çıtalı Dolap Kapağı
            I.frontQuad(-24.2, -9.5, 8.65, 6.8, 15.4, '#7c431d', '#3b1606', 0.8);
            ctx.strokeStyle = 'rgba(42, 16, 4, 0.55)'; ctx.lineWidth = 0.9;
            for (let sx = -22.2; sx <= -11; sx += 2.6) {
                const a = I.pt(sx, 8.75, 7.2), b = I.pt(sx, 8.75, 15.0);
                ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            }
            const hL = I.pt(-11.2, 8.85, 11.2);
            ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(hL.x, hL.y, 1.1, 0, Math.PI * 2); ctx.fill();

            // Orta Açık Raf: Oyun Konsolu + Cyan LED + Renkli Oyun Kutuları
            I.frontQuad(-8.2, 8.8, 8.65, 6.8, 15.4, '#18181b', '#334155', 0.8);
            I.frontQuad(-6.8, 2.2, 8.8, 7.6, 10.6, '#334155', '#0f172a', 0.7);
            const cLed = I.pt(0.6, 8.9, 9.1);
            ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(cLed.x, cLed.y, 1.15, 0, Math.PI * 2); ctx.fill();
            I.frontQuad(3.6, 5.2, 8.8, 7.6, 13.8, '#e11d48', false);
            I.frontQuad(5.4, 6.8, 8.8, 7.6, 13.2, '#f59e0b', false);
            I.frontQuad(7.0, 8.2, 8.8, 7.6, 14.2, '#0ea5e9', false);

            // Sağ Bölme: Krem Lake Çekmece + Pirinç Kulp
            I.frontQuad(10.2, 24.2, 8.65, 6.8, 15.4, '#f1e7d3', '#78350f', 0.8);
            const hR = I.pt(17.2, 8.85, 11.2);
            ctx.fillStyle = '#d97706'; ctx.beginPath(); ctx.arc(hR.x, hR.y, 1.25, 0, Math.PI * 2); ctx.fill();
        }

        // KATMAN 2 (Z = 18.2..46): Konsol Üstü Nesneler (Yalnızca birbirleri arasında derinlik sıralı!)
        const topParts = [];
        topParts.push({ d: I.depth(-22, 1.5, 0), fn: () => {
            I.box(-24.5, -19.5, -1.5, 3.5, 18.2, 22.8, '#c25934', '#7c2d12');
            const pTop = I.pt(-22, 1, 23.5);
            ctx.fillStyle = '#15803d';
            ctx.beginPath(); ctx.ellipse(pTop.x - 3.2, pTop.y - 1.5, 4.2, 2.4, -0.4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#22c55e';
            ctx.beginPath(); ctx.ellipse(pTop.x + 2.8, pTop.y - 2.2, 4, 2.3, 0.35, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#4ade80';
            ctx.beginPath(); ctx.ellipse(pTop.x, pTop.y - 4.4, 3.4, 2.5, 0, 0, Math.PI * 2); ctx.fill();
        }});

        topParts.push({ d: I.depth(22, 1, 0), fn: () => {
            I.box(19.5, 24.5, -2.5, 4.5, 18.2, 27.5, '#27272a', '#09090b');
            if (I.isFrontVisible()) {
                const w1 = I.pt(22, 4.65, 21.5), w2 = I.pt(22, 4.65, 25.2);
                ctx.fillStyle = '#b45309'; ctx.beginPath(); ctx.arc(w1.x, w1.y, 2.0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#09090b'; ctx.beginPath(); ctx.arc(w1.x, w1.y, 0.9, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#71717a'; ctx.beginPath(); ctx.arc(w2.x, w2.y, 1.1, 0, Math.PI * 2); ctx.fill();
            }
        }});

        topParts.push({ d: I.depth(0, -1.5, 0), fn: () => {
            // Fırçalanmış Alüminyum TV Ayağı (Konsol üstüne tam basar)
            I.box(-6.5, 6.5, -5.0, 2.0, 18.2, 19.6, '#64748b', '#334155');
            I.box(-1.6, 1.6, -3.2, -0.4, 19.6, 23.5, '#475569', '#1e293b');

            // Yumuşak Ambilight Arka Ortam Işığı
            const ambC = I.pt(0, -3.2, 34);
            const pulse = 0.24 + Math.sin(now / 900) * 0.05;
            const ambG = ctx.createRadialGradient(ambC.x, ambC.y, 4, ambC.x, ambC.y, 28);
            ambG.addColorStop(0, 'rgba(56, 189, 248, ' + (pulse * 1.25).toFixed(2) + ')');
            ambG.addColorStop(0.55, 'rgba(251, 146, 60, ' + (pulse * 0.65).toFixed(2) + ')');
            ambG.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = ambG;
            ctx.beginPath(); ctx.arc(ambC.x, ambC.y, 28, 0, Math.PI * 2); ctx.fill();

            // İnce Mat Siyah OLED Panel Kasası
            I.box(-18.5, 18.5, -3.2, 0.2, 22.8, 45.8, '#0f172a', '#334155');

            if (I.isFrontVisible()) {
                const tl = I.pt(-17.2, 0.4, 44.5), br = I.pt(17.2, 0.4, 24.2);
                const scrG = ctx.createLinearGradient(tl.x, tl.y, br.x, br.y);
                scrG.addColorStop(0, '#1e3a5f');
                scrG.addColorStop(0.45, '#3b5998');
                scrG.addColorStop(0.78, '#f59e0b');
                scrG.addColorStop(1, '#fb7185');
                I.frontQuad(-17.4, 17.4, 0.35, 24.0, 44.6, scrG, '#1e293b', 0.7);

                const sun = I.pt(2 + Math.sin(now / 2600) * 1.5, 0.45, 32.5);
                ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
                ctx.beginPath(); ctx.arc(sun.x, sun.y, 3.2, 0, Math.PI * 2); ctx.fill();
                I.poly([
                    I.pt(-17.2, 0.48, 24.1), I.pt(-7, 0.48, 30.8), I.pt(1, 0.48, 26.8),
                    I.pt(10, 0.48, 31.6), I.pt(17.2, 0.48, 24.1)
                ], '#0f172a');

                I.poly([
                    I.pt(-17.2, 0.52, 44.4), I.pt(-5.5, 0.52, 44.4),
                    I.pt(-12.2, 0.52, 24.2), I.pt(-17.2, 0.52, 24.2)
                ], 'rgba(255, 255, 255, 0.16)');
                const stLed = I.pt(0, 0.55, 23.3);
                ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(stLed.x, stLed.y, 1.0, 0, Math.PI * 2); ctx.fill();
            } else {
                I.box(-8.5, 8.5, -4.6, -3.2, 28, 39, '#1e293b', '#334155');
                I.box(-1.2, 1.2, -4.2, -3.2, 18.2, 28, '#09090b', false);
            }
        }});

        I.drawSorted(topParts);
    },

    // 5. DOĞAL TAŞ ŞÖMİNE (Kademeli Taş Örgü, Tablo, Şamdan & Odun Sepeti — 2:1 İzometrik 3D)
    'somine': function(ctx, x, y, rot, now) {
        now = now || Date.now();
        const I = _isoFurn.create(ctx, x, y + 20, rot);

        // KATMAN 1: Çıkıntılı Taş Ocak Tabanı + Ana Kesme Taş Gövde + Ceviz Şömine Rafı
        I.box(-24.5, 24.5, -11, 13.5, 0, 3.6, '#94a3b8', '#475569');
        I.box(-22, 22, -10, 10, 3.6, 38.5, '#64748b', '#334155');
        I.box(-24.5, 24.5, -11.5, 12.0, 38.5, 43.2, '#7c3f18', '#451a03');

        if (I.isFrontVisible()) {
            // Şaşırtmalı kesme taş derzleri
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)'; ctx.lineWidth = 0.85;
            for (let rIdx = 0; rIdx < 4; rIdx++) {
                const z = 10 + rIdx * 7.5;
                const a = I.pt(-21.5, 10.1, z), b = I.pt(21.5, 10.1, z);
                ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                const off = (rIdx % 2) * 5;
                for (let sx = -16 + off; sx <= 16; sx += 11) {
                    const c = I.pt(sx, 10.1, z - 7.5), d = I.pt(sx, 10.1, z);
                    ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
                }
            }
            // Kemerli koyu ateş tuğlası ocak + yanan kütükler + canlı titrek alev & kıvılcım
            I.frontQuad(-13.5, 13.5, 10.18, 3.8, 27.5, '#1c120d', '#334155', 1.2);
            I.frontQuad(-11.5, 11.5, 10.22, 4.4, 25.5, '#29150c', false);
            const l1a = I.pt(-8.5, 10.35, 7), l1b = I.pt(8.5, 10.35, 11);
            const l2a = I.pt(-8.5, 10.35, 11), l2b = I.pt(8.5, 10.35, 7);
            ctx.strokeStyle = '#78350f'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(l1a.x, l1a.y); ctx.lineTo(l1b.x, l1b.y); ctx.moveTo(l2a.x, l2a.y); ctx.lineTo(l2b.x, l2b.y); ctx.stroke();

            const fc = I.pt(0, 10.45, 14.5 + Math.sin(now / 100) * 1.5);
            const fr = 12.5 + Math.sin(now / 85) * 2.2;
            const fg = ctx.createRadialGradient(fc.x, fc.y, 1.5, fc.x, fc.y, fr);
            fg.addColorStop(0, '#fef08a');
            fg.addColorStop(0.42, '#f97316');
            fg.addColorStop(0.78, 'rgba(220, 38, 38, 0.45)');
            fg.addColorStop(1, 'rgba(234, 88, 12, 0)');
            ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(fc.x, fc.y, fr, 0, Math.PI * 2); ctx.fill();

            // Yükselen minik kıvılcım
            const spZ = 14 + ((now / 55) % 10);
            const sp = I.pt(Math.sin(now / 180) * 4, 10.5, spZ);
            ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(sp.x, sp.y, 1.1, 0, Math.PI * 2); ctx.fill();

            // Sağ önde minik odun sepeti
            I.box(15.5, 23.0, 9.5, 14.5, 3.6, 10.5, '#92400e', '#451a03');
            I.topQuad(16.2, 22.2, 10.2, 13.8, 10.6, '#5c2409');
        }

        // KATMAN 2: Üst Baca + Raf Üstü Aksesuarlar (Çerçeveli Tablo, Pirinç Şamdan, Minik Sarmaşık)
        I.box(-13, 13, -8.5, 5.5, 43.2, 54.5, '#64748b', '#334155');
        if (I.isFrontVisible()) {
            // Altın çerçeveli manzara tablosu (baca üstüne yaslı)
            I.box(-8.5, 8.5, 5.2, 6.8, 43.4, 54.5, '#ca8a04', '#713f12');
            I.frontQuad(-7.2, 7.2, 6.9, 44.6, 53.3, '#0284c7');
            I.poly([I.pt(-7.2, 6.95, 44.6), I.pt(-1, 6.95, 49.5), I.pt(7.2, 6.95, 44.6)], '#15803d');
        }
        // Sol: Pirinç Şamdan & Mum
        I.box(-19.5, -16.5, 2, 5, 43.2, 46.5, '#facc15', '#a16207');
        I.box(-18.7, -17.3, 2.8, 4.2, 46.5, 51.8, '#f8fafc', false);
        const cf = I.pt(-18, 3.5, 53.2);
        ctx.fillStyle = '#fb923c'; ctx.beginPath(); ctx.arc(cf.x, cf.y, 2.0, 0, Math.PI * 2); ctx.fill();
        // Sağ: Minik saksılı yeşil sarmaşık
        I.box(16.0, 20.5, 2, 6.5, 43.2, 47.5, '#c25934', '#7c2d12');
        const iv = I.pt(18.2, 4.2, 48.2);
        ctx.fillStyle = '#16a34a'; ctx.beginPath(); ctx.arc(iv.x - 2, iv.y - 2, 3.2, 0, Math.PI * 2); ctx.arc(iv.x + 2.5, iv.y - 1, 2.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(iv.x + 1, iv.y + 3, 2.4, 0, Math.PI * 2); ctx.fill();
    },

    // 6. CANLI RESİF AKVARYUMU (Gerçek Şeffaf Cam Tank, Mercan, Yosun & İçerde Yüzen Balıklar — 2:1 İzometrik 3D)
    'akvaryum': function(ctx, x, y, rot, now) {
        now = now || Date.now();
        const I = _isoFurn.create(ctx, x, y + 18, rot);

        // KATMAN 1: Koyu Ceviz/Antrasit Dolap Kaidesi + Gümüş Kulplar
        I.box(-22, 22, -9.5, 9.5, 0, 16, '#1e293b', '#0f172a');
        if (I.isFrontVisible()) {
            I.frontQuad(-20, -1, 9.6, 2, 14, '#273549', '#0f172a', 0.8);
            I.frontQuad(1, 20, 9.6, 2, 14, '#273549', '#0f172a', 0.8);
            const k1 = I.pt(-3.5, 9.75, 10), k2 = I.pt(3.5, 9.75, 10);
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath(); ctx.arc(k1.x, k1.y, 1.1, 0, Math.PI * 2); ctx.arc(k2.x, k2.y, 1.1, 0, Math.PI * 2); ctx.fill();
        }

        // KATMAN 2: Akvaryum Arka Su Duvarı & Alt Mercan Kumu + Kaya + Yosun + Yüzen Balıklar
        // Arka derin okyanus cam duvarları (balıklar bunun ÖNÜNDE yüzer!)
        const w = 20.5, d = 8.5, z0 = 16.5, z1 = 38.5;
        const backGradTop = I.pt(0, -d, z1), backGradBot = I.pt(0, -d, z0);
        const bgW = ctx.createLinearGradient(backGradTop.x, backGradTop.y, backGradBot.x, backGradBot.y);
        bgW.addColorStop(0, '#0369a1');
        bgW.addColorStop(1, '#0c4a6e');
        I.poly([I.pt(-w, -d, z0), I.pt(w, -d, z0), I.pt(w, -d, z1), I.pt(-w, -d, z1)], bgW);
        I.poly([I.pt(-w, -d, z0), I.pt(-w, d, z0), I.pt(-w, d, z1), I.pt(-w, -d, z1)], '#075985');
        I.poly([I.pt(w, -d, z0), I.pt(w, d, z0), I.pt(w, d, z1), I.pt(w, -d, z1)], '#075985');

        // Alt altın mercan kumu
        I.box(-w, w, -d, d, z0, z0 + 3.2, '#eab308', false);

        // Mercan Kayası & Salınan Deniz Yosunları (suyun içinde)
        I.box(-15, -7, -4, 3, z0 + 3, z0 + 9.5, '#a855f7', '#581c87');
        I.box(8, 14, -5, 1, z0 + 3, z0 + 8.5, '#f43f5e', '#9f1239');
        const sway = Math.sin(now / 550) * 2.2;
        [[-16, -2], [-12, 3], [14, -2], [11, 3]].forEach(([kx, ky], idx) => {
            const kb = I.pt(kx, ky, z0 + 3.2), kt = I.pt(kx + (idx % 2 ? 1 : -1), ky, z0 + 15.5);
            ctx.strokeStyle = idx % 2 ? '#22c55e' : '#10b981'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(kb.x, kb.y); ctx.quadraticCurveTo(kb.x + sway, (kb.y + kt.y) * 0.5, kt.x + sway * 0.6, kt.y); ctx.stroke();
        });

        // 3 Canlı Tropikal Resif Balığı (Suyun tam ORTASINDA yüzer!)
        const s1 = Math.sin(now / 620) * 11;
        const s2 = Math.cos(now / 740) * 9;
        const s3 = Math.sin(now / 500 + 2) * 8;
        const drawFish = (lx, ly, lz, bodyCol, stripeCol, sz, dir) => {
            const fp = I.pt(lx, ly, lz);
            ctx.fillStyle = bodyCol;
            ctx.beginPath(); ctx.ellipse(fp.x, fp.y, sz, sz * 0.52, 0, 0, Math.PI * 2); ctx.fill();
            // Kuyruk
            ctx.beginPath();
            ctx.moveTo(fp.x - dir * sz * 0.85, fp.y);
            ctx.lineTo(fp.x - dir * (sz + 3), fp.y - 2.4);
            ctx.lineTo(fp.x - dir * (sz + 3), fp.y + 2.4);
            ctx.closePath(); ctx.fill();
            if (stripeCol) { ctx.fillStyle = stripeCol; ctx.fillRect(fp.x - 0.9, fp.y - sz * 0.45, 1.7, sz * 0.9); }
        };
        drawFish(s1, 1.5, 29.5 + Math.sin(now / 400) * 1.4, '#f97316', '#ffffff', 4.6, Math.cos(now / 620) >= 0 ? 1 : -1);
        drawFish(s2, -2.2, 25.0 + Math.cos(now / 450) * 1.2, '#38bdf8', '#0f172a', 4.0, -Math.sin(now / 740) >= 0 ? 1 : -1);
        drawFish(s3, 0.5, 33.5, '#fde047', null, 3.2, Math.cos(now / 500 + 2) >= 0 ? 1 : -1);

        // Yükselen Hava Baloncukları
        for (let b = 0; b < 3; b++) {
            const bz = z0 + 4 + (((now / 65) + b * 6.5) % 16);
            const bp = I.pt(-11 + b * 2.5, -1, bz);
            ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
            ctx.beginPath(); ctx.arc(bp.x, bp.y, 1.2, 0, Math.PI * 2); ctx.fill();
        }

        // KATMAN 3: Yarı Saydam Ön Cam Yüzeyleri + Beyaz Parıltı + Üst LED Kapak
        const frontGlass = 'rgba(56, 189, 248, 0.22)';
        const sideGlass  = 'rgba(14, 165, 233, 0.28)';
        const edgeCol    = 'rgba(224, 242, 254, 0.72)';
        // Kameraya bakan 2 ön cam duvarı (rot 0/1: +y ve ±x; rot 2/3: -y ve ±x)
        const visY = I.isFrontVisible() ? d : -d;
        const visX = (I.r === 0 || I.r === 3) ? -w : w;
        I.poly([I.pt(-w, visY, z0), I.pt(w, visY, z0), I.pt(w, visY, z1), I.pt(-w, visY, z1)], frontGlass, edgeCol, 1.0);
        I.poly([I.pt(visX, -d, z0), I.pt(visX, d, z0), I.pt(visX, d, z1), I.pt(visX, -d, z1)], sideGlass, edgeCol, 1.0);
        // Ön cam diyagonal parlaklık şeridi
        I.poly([I.pt(-w + 3, visY, z1 - 1), I.pt(-w + 9, visY, z1 - 1), I.pt(-w + 4, visY, z0 + 2), I.pt(-w + 1, visY, z0 + 2)], 'rgba(255, 255, 255, 0.22)');

        // Üst Siyah LED Aydınlatma Kapağı
        I.box(-21.5, 21.5, -9, 9, z1, z1 + 3.8, '#0f172a', '#38bdf8');
    },

    // 7. ANTİKA PİRİNÇ GRAMOFON (Oyma Maun Kaide, Kurma Kolu, Dönen Plak, İğne Kolu & Çiçek Ağızlı Pirinç Boru — 2:1 İzometrik 3D)
    'gramofon': function(ctx, x, y, rot, now) {
        now = now || Date.now();
        const I = _isoFurn.create(ctx, x, y + 18, rot);

        // Yan Kurma Kolu (Derinlik sırasına göre çizilir)
        const drawCrank = () => {
            const cBase = I.pt(13.2, 0, 11.5);
            const cElbow = I.pt(16.8, 0, 11.5);
            const cAng = (now / 900) % (Math.PI * 2);
            const cEnd = I.pt(17.2, Math.cos(cAng) * 3.2, 11.5 + Math.sin(cAng) * 3.6);
            ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 2.1; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(cBase.x, cBase.y); ctx.lineTo(cElbow.x, cElbow.y); ctx.lineTo(cEnd.x, cEnd.y); ctx.stroke();
            ctx.fillStyle = '#3b1606';
            ctx.beginPath(); ctx.arc(cEnd.x, cEnd.y, 2.1, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 0.7; ctx.stroke();
        };

        const drawBodyAndHorn = () => {
            // KATMAN 1: 4 Oyma Köşe Ayağı + Kademeli Alt Kaide (Z = 0..4.5)
            [[-12.2, -12.2], [12.2, -12.2], [-12.2, 12.2], [12.2, 12.2]].forEach(([fx, fy]) => {
                I.box(fx - 1.8, fx + 1.8, fy - 1.8, fy + 1.8, 0, 2.8, '#3b1606', '#1c0a03');
            });
            I.box(-14.2, 14.2, -14.2, 14.2, 2.4, 5.2, '#5c240a', '#2e1005');

            // KATMAN 2: Masif Maun Gövde + Ön Panjur Kapakları + Pirinç Köşe Süsleri (Z = 5.2..18.5)
            I.box(-12.8, 12.8, -12.8, 12.8, 5.2, 18.5, '#7c3412', '#3b1606');
            if (I.isFrontVisible()) {
                // Ön akustik panjur kapak çerçevesi + altın kapı topuzları
                I.frontQuad(-9.5, 9.5, 12.95, 7.2, 16.5, '#451a03', '#f59e0b', 0.95);
                ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)'; ctx.lineWidth = 0.8;
                for (let lz = 9.0; lz <= 15.0; lz += 2.0) {
                    const a = I.pt(-7.6, 13.05, lz), b = I.pt(7.6, 13.05, lz);
                    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                }
                // Orta bölme çizgisi + çift pirinç düğme
                const mA = I.pt(0, 13.05, 7.4), mB = I.pt(0, 13.05, 16.3);
                ctx.strokeStyle = '#2e1005'; ctx.lineWidth = 1.1;
                ctx.beginPath(); ctx.moveTo(mA.x, mA.y); ctx.lineTo(mB.x, mB.y); ctx.stroke();
                const kL = I.pt(-1.8, 13.1, 11.8), kR = I.pt(1.8, 13.1, 11.8);
                ctx.fillStyle = '#fde047';
                ctx.beginPath(); ctx.arc(kL.x, kL.y, 1.15, 0, Math.PI * 2); ctx.arc(kR.x, kR.y, 1.15, 0, Math.PI * 2); ctx.fill();
            }

            // Üst Kademeli Taç Kalıbı + Pirinç İnce Çerçeve (Z = 18.5..21.2)
            I.box(-14.2, 14.2, -14.2, 14.2, 18.5, 21.2, '#6d2c0e', '#f59e0b');
            I.topQuad(-12.6, 12.6, -12.6, 12.6, 21.35, '#4a1c08', '#facc15', 0.9);

            // KATMAN 3: Pirinç Plak Tablası + Dönen 78 Devir Siyah Plak + Kırmızı Etiket + İğne Kolu
            const pc = I.pt(0, 0, 22.4);
            // Alt pirinç tabla diski
            ctx.fillStyle = '#ca8a04';
            ctx.beginPath(); ctx.ellipse(pc.x, pc.y + 1.1, 12.2, 6.2, 0, 0, Math.PI * 2); ctx.fill();
            // Siyah taş plak
            ctx.fillStyle = '#090d16';
            ctx.beginPath(); ctx.ellipse(pc.x, pc.y, 11.6, 5.8, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)'; ctx.lineWidth = 0.7;
            ctx.beginPath(); ctx.ellipse(pc.x, pc.y, 9.2, 4.6, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.ellipse(pc.x, pc.y, 6.8, 3.4, 0, 0, Math.PI * 2); ctx.stroke();
            // Dönen plak ışık parlaması
            const spinA = (now / 420) % (Math.PI * 2);
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.36)'; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.ellipse(pc.x, pc.y, 8.6, 4.3, 0, spinA, spinA + 0.75); ctx.stroke();
            ctx.beginPath(); ctx.ellipse(pc.x, pc.y, 8.6, 4.3, 0, spinA + Math.PI, spinA + Math.PI + 0.75); ctx.stroke();
            // Kırmızı vintage plak etiketi + pirinç mil
            ctx.fillStyle = '#dc2626';
            ctx.beginPath(); ctx.ellipse(pc.x, pc.y, 4.0, 2.0, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 0.6; ctx.stroke();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(pc.x, pc.y - 0.5, 1.1, 0, Math.PI * 2); ctx.fill();

            // Pirinç İğne Kolu (Tonearm)
            const taBase = I.pt(9.8, -8.5, 22.8);
            const taTip  = I.pt(5.2, 2.2, 22.8);
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.arc(taBase.x, taBase.y, 2.0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(taBase.x, taBase.y); ctx.lineTo(taTip.x, taTip.y); ctx.stroke();
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath(); ctx.arc(taTip.x, taTip.y, 1.7, 0, Math.PI * 2); ctx.fill();

            // KATMAN 4: Antika S-Kıvrımlı Pirinç Braket + Dilimli Çiçek Ağızlı (Morning-Glory) Altın Boru
            const brBase = I.pt(-2, -10.5, 21.4);
            const brMid  = I.pt(-2, -12.8, 31.5);
            const throat = I.pt(-1, -7.2, 34.5);
            const mouth  = I.pt(0, 9.5, 44.5);

            // Arka ferforje destek braketi
            ctx.strokeStyle = '#92400e'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(brBase.x, brBase.y); ctx.quadraticCurveTo(brMid.x, brMid.y, throat.x, throat.y); ctx.stroke();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.5; ctx.stroke();

            // Genişleyen Konik Pirinç Boru Gövdesi (Throat -> Bell)
            const bellAngle = Math.atan2(mouth.y - throat.y, mouth.x - throat.x);
            const perpX = -Math.sin(bellAngle), perpY = Math.cos(bellAngle);
            const rBell = 11.2;
            const bTop = { x: mouth.x + perpX * rBell, y: mouth.y + perpY * rBell };
            const bBot = { x: mouth.x - perpX * rBell, y: mouth.y - perpY * rBell };
            const cTop = { x: (throat.x + bTop.x) * 0.52 - perpX * 2.5, y: (throat.y + bTop.y) * 0.52 - perpY * 2.5 };
            const cBot = { x: (throat.x + bBot.x) * 0.52 + perpX * 2.5, y: (throat.y + bBot.y) * 0.52 + perpY * 2.5 };

            const hornGrad = ctx.createLinearGradient(bTop.x, bTop.y, bBot.x, bBot.y);
            hornGrad.addColorStop(0, '#fef08a');
            hornGrad.addColorStop(0.32, '#facc15');
            hornGrad.addColorStop(0.70, '#d97706');
            hornGrad.addColorStop(1, '#78350f');

            ctx.fillStyle = hornGrad;
            ctx.beginPath();
            ctx.moveTo(throat.x, throat.y);
            ctx.quadraticCurveTo(cTop.x, cTop.y, bTop.x, bTop.y);
            ctx.lineTo(bBot.x, bBot.y);
            ctx.quadraticCurveTo(cBot.x, cBot.y, throat.x, throat.y);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.05; ctx.stroke();

            // Boru üzerindeki dilimli pirinç kaburga çizgileri
            ctx.strokeStyle = 'rgba(120, 53, 15, 0.45)'; ctx.lineWidth = 0.8;
            [-0.45, 0, 0.45].forEach(f => {
                const rimPt = { x: mouth.x + perpX * rBell * f, y: mouth.y + perpY * rBell * f };
                ctx.beginPath(); ctx.moveTo(throat.x, throat.y); ctx.lineTo(rimPt.x, rimPt.y); ctx.stroke();
            });

            // Boru Ağzı (Derin Kehribar İç Boşluk + Parlak Altın Çerçeve)
            const mouthGrad = ctx.createRadialGradient(mouth.x - 1.5, mouth.y - 1.5, 1.2, mouth.x, mouth.y, rBell);
            mouthGrad.addColorStop(0, '#451a03');
            mouthGrad.addColorStop(0.58, '#92400e');
            mouthGrad.addColorStop(0.85, '#eab308');
            mouthGrad.addColorStop(1, '#fef08a');
            ctx.save();
            ctx.translate(mouth.x, mouth.y);
            ctx.rotate(bellAngle);
            ctx.fillStyle = mouthGrad;
            ctx.beginPath();
            ctx.ellipse(0, 0, 5.2, rBell, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.35; ctx.stroke();
            ctx.strokeStyle = '#92400e'; ctx.lineWidth = 0.65;
            ctx.beginPath(); ctx.ellipse(0, 0, 3.2, rBell * 0.68, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();

            // Borudan Süzülen Çift Altın Müzik Notası (♪ & ♫)
            const n1 = (now / 48) % 20;
            const n2 = ((now / 48) + 10) % 20;
            ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(254, 240, 138, ' + (1 - n1 / 20).toFixed(2) + ')';
            ctx.fillText('♪', mouth.x + Math.cos(bellAngle) * 7 + Math.sin(now / 280) * 3.5, mouth.y - 5 - n1);
            ctx.fillStyle = 'rgba(250, 204, 21, ' + (1 - n2 / 20).toFixed(2) + ')';
            ctx.fillText('♫', mouth.x + Math.cos(bellAngle) * 10 + Math.cos(now / 320) * 4, mouth.y - 3 - n2);
        };

        if (I.depth(15, 0, 0) < I.depth(0, 0, 0)) {
            drawCrank();
            drawBodyAndHorn();
        } else {
            drawBodyAndHorn();
            drawCrank();
        }
    },

    // 8. MASİF MEŞE YEMEK MASASI & 4 ÇITALI SANDALYE + SERVİS TAKIMI (2:1 İzometrik 3D)
    'yemek_masasi': function(ctx, x, y, rot) {
        const I = _isoFurn.create(ctx, x, y + 14, rot);
        const parts = [];
        const addChair = (cx, cy, backSide) => {
            parts.push({ d: I.depth(cx, cy, 0), fn: () => {
                // 4 ince ahşap sandalye ayağı
                [[-4.2, -4.2], [4.2, -4.2], [-4.2, 4.2], [4.2, 4.2]].forEach(([ox, oy]) => {
                    I.box(cx + ox - 0.9, cx + ox + 0.9, cy + oy - 0.9, cy + oy + 0.9, 0, 10.5, '#451a03');
                });
                // Oturma çerçevesi + krem kumaş minder
                I.box(cx - 5.2, cx + 5.2, cy - 5.2, cy + 5.2, 10.2, 12.2, '#78350f', '#3b1606');
                I.box(cx - 4.6, cx + 4.6, cy - 4.6, cy + 4.6, 12.2, 13.8, '#fef3c7', '#d97706');
                // Çift çıtalı zarif sırtlık
                const by0 = backSide === -1 ? cy - 5.6 : cy + 3.8;
                const by1 = backSide === -1 ? cy - 3.8 : cy + 5.6;
                I.box(cx - 5.2, cx - 3.6, by0, by1, 12, 26, '#5c2409');
                I.box(cx + 3.6, cx + 5.2, by0, by1, 12, 26, '#5c2409');
                I.box(cx - 5.2, cx + 5.2, by0, by1, 22.5, 26, '#6d3010', '#3b1606');
                I.box(cx - 4.5, cx + 4.5, by0, by1, 16.5, 19.0, '#6d3010', '#3b1606');
            }});
        };
        addChair(-12, -17.5, -1);
        addChair(12, -17.5, -1);
        addChair(-12, 17.5, 1);
        addChair(12, 17.5, 1);

        // Masa (ayrı alt-üst katmanlı)
        parts.push({ d: I.depth(0, 0, 0), fn: () => {
            [[-21, -10.5], [21, -10.5], [-21, 10.5], [21, 10.5]].forEach(([lx, ly]) => {
                I.box(lx - 1.6, lx + 1.6, ly - 1.6, ly + 1.6, 0, 17.5, '#451a03');
            });
            I.box(-24.5, 24.5, -13.5, 13.5, 17.5, 21.2, '#b45309', '#451a03');
            // Dantel masa runner'ı
            I.topQuad(-5.5, 5.5, -13.5, 13.5, 21.4, '#f8fafc', '#cbd5e1', 0.8);
            // 4 Porselen Yemek Tabağı
            [[-12, -8], [12, -8], [-12, 8], [12, 8]].forEach(([px, py]) => {
                const pp = I.pt(px, py, 21.6);
                ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(pp.x, pp.y, 4.2, 2.2, 0, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 0.7; ctx.stroke();
            });
            // Orta Mavi Seramik Vazo + Çiçek Buketi + Altın Mumluk
            I.box(-2.4, 2.4, -2.4, 2.4, 21.4, 27.5, '#0284c7', '#0369a1');
            const fl = I.pt(0, 0, 29.5);
            ctx.fillStyle = '#16a34a'; ctx.beginPath(); ctx.arc(fl.x, fl.y + 1, 4.0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(fl.x - 2.3, fl.y - 0.5, 2.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(fl.x + 2.3, fl.y - 1.2, 2.3, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(fl.x, fl.y - 2.6, 2.0, 0, Math.PI * 2); ctx.fill();
        }});
        I.drawSorted(parts);
    },

    // 9. DEV SALON DEVE TABANI / MONSTERA (2:1 İzometrik 3D Saksı & Yapraklar)
    'bitki': function(ctx, x, y, rot) {
        const I = _isoFurn.create(ctx, x, y + 20, rot);
        I.box(-8, 8, -8, 8, 0, 4, '#5c2c12');
        I.box(-9, 9, -9, 9, 4, 18, '#e2e8f0', '#94a3b8');
        I.topQuad(-7.5, 7.5, -7.5, 7.5, 18.2, '#3b1804');
        const base = I.pt(0, 0, 18);
        const leaves = [
            [-13, -12, 11, 6.5, -0.45, '#15803d'],
            [13, -13, 11, 6.5, 0.45, '#15803d'],
            [-10, -23, 10, 6.5, -0.3, '#16a34a'],
            [10, -24, 10, 6.5, 0.3, '#16a34a'],
            [0, -30, 11, 7.5, 0, '#22c55e']
        ];
        const flip = (I.r === 1 || I.r === 2) ? -1 : 1;
        for (let i = 0; i < leaves.length; i++) {
            const [ox, oy, rx, ry, ang, col] = leaves[i];
            const lx = base.x + ox * flip, ly = base.y + oy;
            ctx.strokeStyle = '#14532d'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(lx, ly + 2); ctx.stroke();
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.ellipse(lx, ly, rx, ry, ang * flip, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 0.8; ctx.stroke();
        }
    },

    // 10. RGB OYUNCU BATTLE STATION (Masa + Çift Ekran + RGB Kasa + Kulaklık + Oyuncu Koltuğu — 2:1 İzometrik 3D)
    'bilgisayar': function(ctx, x, y, rot, now) {
        now = now || Date.now();
        const I = _isoFurn.create(ctx, x, y + 18, rot);
        const rgb  = 'hsl(' + ((now / 18) % 360) + ', 95%, 60%)';
        const rgb2 = 'hsl(' + (((now / 18) + 140) % 360) + ', 95%, 60%)';

        const drawChair = () => {
            // Tekerlekli yıldız ayak + amortisör + kırmızı-siyah ergonomik oyuncu koltuğu
            I.box(-5, 5, 13.5, 21.5, 0, 2.5, '#334155');
            I.box(-1.6, 1.6, 16, 19, 2.5, 11, '#475569');
            I.box(-7.5, 7.5, 12, 22, 11, 14.5, '#18181b', '#ef4444');
            I.box(-7.0, 7.0, 19.5, 22.8, 14.5, 31, '#18181b', '#ef4444');
            I.box(-4.2, 4.2, 19.2, 21.0, 25, 29.5, '#dc2626', false);
        };

        const drawDeskAndTop = () => {
            // KATMAN 1: RGB Oyuncu Masası
            const deskLegs = [
                { d: I.depth(-20, 0, 0), fn: () => I.box(-22.5, -18.5, -10, 10, 0, 18.2, '#1e293b') },
                { d: I.depth(20, 0, 0),  fn: () => I.box(18.5, 22.5, -10, 10, 0, 18.2, '#1e293b') }
            ];
            I.drawSorted(deskLegs);
            I.box(-25, 25, -11, 11, 18.2, 21.2, '#0f172a', rgb);
            // Geniş RGB mousepad + mekanik klavye + mouse
            I.topQuad(-16, 10, -1, 9.5, 21.35, '#1e293b', rgb2, 0.9);
            I.topQuad(-14, 3, 1.5, 7.5, 21.5, '#020617', rgb, 0.9);
            I.topQuad(5.5, 9, 2.5, 6.5, 21.5, '#020617', rgb2, 0.8);

            // KATMAN 2: Masa Üstü Nesneler (Kulaklık Standı, Çift Monitör, RGB PC Kulesi)
            const topParts = [];
            topParts.push({ d: I.depth(-21, 1, 0), fn: () => {
                // RGB Kulaklık Standı
                I.box(-23.2, -19.2, -1, 3, 21.2, 22.5, '#1e293b', rgb);
                I.box(-21.8, -20.6, 0.4, 1.6, 22.5, 31, '#475569');
                const hp = I.pt(-21.2, 1, 31.5);
                ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.arc(hp.x, hp.y + 1, 3.6, Math.PI, Math.PI * 2); ctx.stroke();
            }});
            topParts.push({ d: I.depth(17.5, -1, 0), fn: () => {
                // Şeffaf Camlı 3 Fanlı RGB PC Kasası
                I.box(13.5, 23.0, -9, 6.5, 21.2, 42, '#09090b', '#334155');
                if (I.isFrontVisible()) {
                    I.frontQuad(14.8, 21.8, 6.7, 23, 40.2, '#020617', rgb, 1.1);
                    [36.5, 31.5, 26.5].forEach((fz, idx) => {
                        const fp = I.pt(18.3, 6.8, fz);
                        ctx.fillStyle = idx % 2 === 0 ? rgb : rgb2;
                        ctx.beginPath(); ctx.arc(fp.x, fp.y, 2.0, 0, Math.PI * 2); ctx.fill();
                    });
                }
            }});
            topParts.push({ d: I.depth(-4, -6, 0), fn: () => {
                // Çift İnce Çerçeveli Monitör + Canlı Kod/Oyun İçeriği
                I.box(-14, -11, -8, -5, 21.2, 26.5, '#475569');
                I.box(1, 4, -8, -5, 21.2, 26.5, '#475569');
                I.box(-21.5, -3.5, -7.2, -4.5, 25.5, 40.5, '#0f172a', '#334155');
                I.box(-2.5, 11.5, -7.2, -4.5, 25.5, 40.5, '#0f172a', '#334155');
                if (I.isFrontVisible()) {
                    I.frontQuad(-20.4, -4.6, -4.3, 26.6, 39.4, '#0c4a6e');
                    I.frontQuad(-1.4, 10.4, -4.3, 26.6, 39.4, '#3b0764');
                    // Sol ekranda canlı kod/UI çizgileri
                    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.1;
                    for (let z = 30; z <= 37; z += 3.2) {
                        const a = I.pt(-18.5, -4.2, z), b = I.pt(-8 - (z % 4), -4.2, z);
                        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                    }
                    // Sağ ekranda parlayan oyun radarı
                    const rc = I.pt(4.5, -4.2, 33);
                    ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 1.1;
                    ctx.beginPath(); ctx.arc(rc.x, rc.y, 3.6, 0, Math.PI * 2); ctx.stroke();
                }
            }});
            I.drawSorted(topParts);
        };

        if (I.depth(0, 17, 0) < I.depth(0, 0, 0)) {
            drawChair();
            drawDeskAndTop();
        } else {
            drawDeskAndTop();
            drawChair();
        }
    },

    // 11. RETRO ATARİ / ARCADE KABİNİ (Eğimli CRT, Neon "ARCADE" Başlık & Synthwave Yan Şerit — 2:1 İzometrik 3D)
    'arcade': function(ctx, x, y, rot, now) {
        now = now || Date.now();
        const I = _isoFurn.create(ctx, x, y + 22, rot);

        // KATMAN 1: Alt Kabin + Jeton Kapısı
        I.box(-13.5, 13.5, -11, 10.5, 0, 26, '#131326', '#06b6d4');
        // KATMAN 2: Öne Çıkıntılı Joystick & Tuş Konsolu
        I.box(-13.5, 13.5, -11, 14.0, 26, 31.5, '#1e293b', '#06b6d4');
        // KATMAN 3: Üst Ekran Gövdesi + Parlayan Neon "ARCADE" Marquee
        I.box(-13.5, 13.5, -11, 8.8, 31.5, 50.5, '#131326', '#06b6d4');
        I.box(-14.0, 14.0, -11.2, 12.2, 50.5, 59.5, '#09090b', '#facc15');

        if (I.isFrontVisible()) {
            // Işıklı Jeton Kapısı
            I.frontQuad(-6, 6, 10.7, 8, 19.5, '#09090b', '#475569', 0.9);
            I.frontQuad(-3.5, -0.8, 10.8, 12, 15.5, '#ef4444', '#fca5a5', 0.6);
            I.frontQuad(0.8, 3.5, 10.8, 12, 15.5, '#ef4444', '#fca5a5', 0.6);

            // Girintili CRT Oyun Ekranı + Space Invaders + Lazer Işını
            I.frontQuad(-10.8, 10.8, 9.0, 33.2, 48.8, '#020617', '#38bdf8', 1.2);
            const ax = Math.sin(now / 280) * 5.2;
            const alien1 = I.pt(ax - 3.5, 9.15, 44.5);
            const alien2 = I.pt(ax + 3.5, 9.15, 44.5);
            const ship   = I.pt(-ax * 0.7, 9.15, 35.8);
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(alien1.x - 2.4, alien1.y - 1.6, 4.8, 3.2);
            ctx.fillRect(alien2.x - 2.4, alien2.y - 1.6, 4.8, 3.2);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(ship.x - 2.8, ship.y - 1.4, 5.6, 2.8);
            // Ateşlenen sarı lazer
            const lz = 37 + ((now / 45) % 8);
            const las = I.pt(-ax * 0.7, 9.15, lz);
            ctx.fillStyle = '#facc15'; ctx.fillRect(las.x - 0.8, las.y - 2.2, 1.6, 4.4);

            // Joystick + 4 Renkli Atari Tuşu
            const jsBase = I.pt(-6.8, 11.4, 31.8), jsTop = I.pt(-6.8, 11.4, 35.2);
            ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(jsBase.x, jsBase.y); ctx.lineTo(jsTop.x, jsTop.y); ctx.stroke();
            ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(jsTop.x, jsTop.y, 2.2, 0, Math.PI * 2); ctx.fill();
            ['#facc15', '#22c55e', '#38bdf8', '#ec4899'].forEach((c, idx) => {
                const bp = I.pt(-0.5 + idx * 3.2, 11.4 + (idx % 2) * 1.1, 31.8);
                ctx.fillStyle = c; ctx.beginPath(); ctx.arc(bp.x, bp.y, 1.45, 0, Math.PI * 2); ctx.fill();
            });

            // Işıklı Üst Neon Marquee + 2:1 Eğimli "ARCADE" Yazısı
            const glow = 0.82 + Math.sin(now / 160) * 0.16;
            I.frontQuad(-12.4, 12.4, 12.35, 51.8, 58.2, '#3b0764', '#facc15', 1.0);
            const mTxt = I.pt(0, 12.5, 54.4);
            ctx.save();
            ctx.translate(mTxt.x, mTxt.y);
            ctx.transform(1, (I.r === 0 ? -0.46 : 0.46), 0, 1, 0, 0);
            ctx.fillStyle = 'rgba(250, 204, 21, ' + glow.toFixed(2) + ')';
            ctx.font = '900 7.2px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('ARCADE', 0, 2.4);
            ctx.restore();
        }
    },

    // 12. MASİF AHŞAP KÜTÜPHANE (2:1 İzometrik 3D Kitaplık & Kitaplar)
    'kitaplik': function(ctx, x, y, rot) {
        const I = _isoFurn.create(ctx, x, y + 24, rot);
        I.box(-20, 20, -8, 8, 0, 56, '#6d3210', '#3b1606');
        I.box(-21.5, 21.5, -9, 9, 56, 60, '#854d0e', '#451a03');
        if (I.isFrontVisible()) {
            const shelves = [[6, 20], [23, 37], [40, 53]];
            const colors = [
                ['#991b1b', '#1e3a8a', '#15803d', '#b45309', '#7c3aed', '#0284c7'],
                ['#1e293b', '#9f1239', '#065f46', '#ca8a04', '#4338ca'],
                ['#7f1d1d', '#0f766e', '#a16207', '#1d4ed8', '#be185d', '#15803d']
            ];
            shelves.forEach(([z0, z1], sIdx) => {
                I.frontQuad(-17.5, 17.5, 8.15, z0, z1, '#291004', '#451a03', 0.8);
                colors[sIdx].forEach((col, bIdx) => {
                    const bx = -16 + bIdx * 5.2;
                    I.frontQuad(bx, bx + 4.1, 8.25, z0 + 0.6, z1 - 1.5 - (bIdx % 2) * 1.8, col, 'rgba(0,0,0,0.35)', 0.6);
                });
            });
            const gl = I.pt(12, 8.3, 29);
            ctx.fillStyle = '#0284c7'; ctx.beginPath(); ctx.arc(gl.x, gl.y, 3.6, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.2; ctx.stroke();
        }
    },

    // 13. LÜKS KUYRUKLU KONSER PİYANOSU (S-Kıvrımlı Kuyruk, Altın Pedallar, Nota Sehpası & Tabure — 2:1 İzometrik 3D)
    'piyano': function(ctx, x, y, rot) {
        const I = _isoFurn.create(ctx, x, y + 18, rot);

        const drawBench = () => {
            [[-9, 18.5], [9, 18.5], [-9, 24.5], [9, 24.5]].forEach(([bx, by]) => {
                I.box(bx - 1.2, bx + 1.2, by - 1.2, by + 1.2, 0, 11.5, '#18181b');
            });
            I.box(-10.5, 10.5, 17.5, 25.5, 11.5, 14.8, '#b91c1c', '#7f1d1d');
            I.topQuad(-9.5, 9.5, 18.2, 24.8, 15.0, '#dc2626', 'rgba(250,204,21,0.45)', 0.7);
        };

        const drawGrandPiano = () => {
            // KATMAN 1: 3 Tornalanmış Lake Ayak + Pirinç Pabuçlar + 3'lü Altın Pedal Liri
            const legs = [[-18, 12], [18, 12], [-8, -19]].map(([lx, ly]) => ({
                d: I.depth(lx, ly, 0),
                fn: () => {
                    I.box(lx - 1.8, lx + 1.8, ly - 1.8, ly + 1.8, 0, 2.5, '#facc15', '#a16207');
                    I.box(lx - 2.0, lx + 2.0, ly - 2.0, ly + 2.0, 2.5, 18, '#18181b', '#334155');
                }
            }));
            legs.push({ d: I.depth(0, 6, 0), fn: () => {
                // Altın pedal liri
                I.box(-4.5, 4.5, 5, 8.5, 2, 4.5, '#ca8a04', '#713f12');
                I.box(-3.2, -2.0, 5.8, 7.2, 4.5, 17.5, '#18181b');
                I.box(2.0, 3.2, 5.8, 7.2, 4.5, 17.5, '#18181b');
            }});
            I.drawSorted(legs);

            // KATMAN 2: S-Kıvrımlı Kuyruklu Lake Gövde (3 Kademeli Organik Kuyruk Silueti)
            I.box(-21.5, 21.5, 0, 15.5, 17.5, 29.2, '#111116', '#ca8a04');
            I.box(-21.5, 12.0, -10, 0, 17.5, 29.2, '#111116', '#ca8a04');
            I.box(-21.5, 2.5, -21, -10, 17.5, 29.2, '#111116', '#ca8a04');

            // Altın Dökme Arp Çerçevesi & Çapraz Pirinç Teller
            I.topQuad(-19.2, 18.5, 1.5, 11, 29.45, '#b45309', '#facc15', 0.9);
            I.topQuad(-19.2, 9.5, -9, 2, 29.45, '#b45309', '#facc15', 0.9);
            I.topQuad(-19.2, 0.5, -19, -8, 29.45, '#b45309', '#facc15', 0.9);
            ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)'; ctx.lineWidth = 0.7;
            for (let sx = -16; sx <= 0; sx += 4) {
                const a = I.pt(sx, -17, 29.6), b = I.pt(sx + 10, 9, 29.6);
                ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            }

            // Açık Parlak Lake Kuyruk Kapağı + Pirinç Destek Çubuğu
            I.poly([
                I.pt(-21, -20.5, 29.6), I.pt(-21, 14.5, 29.6),
                I.pt(12, 14.5, 47.5), I.pt(5, -6, 46.5), I.pt(-2, -19.5, 44.0)
            ], '#09090b', '#facc15', 1.3);
            // Kapak iç yüzey yansıması
            const stA = I.pt(10, 10, 29.5), stB = I.pt(10, 10, 45.8);
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.7;
            ctx.beginPath(); ctx.moveTo(stA.x, stA.y); ctx.lineTo(stB.x, stB.y); ctx.stroke();

            // Ön Klavye Çıkıntısı + Beyaz/Siyah Tuşlar + Beyaz Nota Sehpası
            I.box(-19.5, 19.5, 15.2, 20.8, 17.5, 21.5, '#f8fafc', '#475569');
            if (I.isFrontVisible()) {
                for (let k = -16.5; k <= 15.5; k += 4.2) {
                    const kp = I.pt(k, 17.6, 21.8);
                    ctx.fillStyle = '#09090b'; ctx.fillRect(kp.x - 1.1, kp.y - 1.1, 2.2, 2.2);
                }
                // Nota sehpası + beyaz nota kağıdı
                I.box(-8, 8, 11.5, 13.0, 29.4, 36.2, '#f8fafc', '#94a3b8');
                ctx.strokeStyle = '#475569'; ctx.lineWidth = 0.7;
                const n1 = I.pt(-6, 13.1, 33.8), n2 = I.pt(-1, 13.1, 33.8);
                const n3 = I.pt(1, 13.1, 33.8), n4 = I.pt(6, 13.1, 33.8);
                ctx.beginPath(); ctx.moveTo(n1.x, n1.y); ctx.lineTo(n2.x, n2.y); ctx.moveTo(n3.x, n3.y); ctx.lineTo(n4.x, n4.y); ctx.stroke();
            }
        };

        if (I.depth(0, 22, 0) < I.depth(0, 0, 0)) {
            drawBench();
            drawGrandPiano();
        } else {
            drawGrandPiano();
            drawBench();
        }
    },

    // 14. TAZE LİMONATA STANDI (ÖZGÜN İZOMETRİK TASARIM)
    'meyve_arabasi': function(ctx, x, y, rot, now) {
        if (rot === 0) {
            // EKRAN GÖRÜNTÜSÜ 1: Açılı Ön-Sol (Tente Kemeri Sol-Üstte, Büyük Tekerlek Altta, Kulp Solda)
            // 1. Zemin tekerlekleri
            // Büyük parmaklıklı tekerlek (Alt/Sol)
            ctx.strokeStyle = "#0d9488"; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(x + 10, y + 26, 15, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = "#5eead4";
            for (let i = 0; i < 8; i++) {
                let ang = i * Math.PI / 4;
                ctx.beginPath(); ctx.moveTo(x + 10, y + 26); ctx.lineTo(x + 10 + Math.cos(ang) * 14, y + 26 + Math.sin(ang) * 14); ctx.stroke();
            }
            // Küçük destek tekerleği (Sağ)
            ctx.fillStyle = "#0f766e"; ctx.beginPath(); ctx.arc(x + 42, y + 22, 6, 0, Math.PI * 2); ctx.fill();

            // 2. Yeşil Araba Gövdesi
            ctx.fillStyle = "#10b981"; ctx.beginPath(); ctx.roundRect(x - 22, y + 4, 62, 24, 6); ctx.fill();
            ctx.strokeStyle = "#047857"; ctx.lineWidth = 1.5; ctx.stroke();
            // Gövde dalga çizgisi & Taze Limonata rozeti
            ctx.fillStyle = "#34d399"; ctx.beginPath(); ctx.ellipse(x + 14, y + 16, 16, 7, -0.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#ffffff"; ctx.font = "bold 6px sans-serif"; ctx.textAlign = "center";
            ctx.fillText("LİMONATA", x + 14, y + 18);

            // Kulp (Solda)
            ctx.strokeStyle = "#047857"; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(x - 24, y + 10, 6, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();

            // 3. Ahşap Tezgah Tablası
            ctx.fillStyle = "#84cc16"; ctx.beginPath(); ctx.roundRect(x - 24, y - 4, 66, 8, 3); ctx.fill();

            // 4. Tezgah Üzerindeki Nesneler
            // Cam Fanus (Tatlı/Meyve Kapağı)
            ctx.fillStyle = "rgba(56, 189, 248, 0.4)"; ctx.beginPath(); ctx.arc(x + 14, y - 6, 10, Math.PI, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "rgba(255, 255, 255, 0.8)"; ctx.lineWidth = 1; ctx.stroke();
            // Şişeler (Sol)
            ctx.fillStyle = "#059669"; ctx.fillRect(x - 18, y - 14, 4, 10);
            ctx.fillStyle = "#dc2626"; ctx.fillRect(x - 12, y - 12, 3, 8);
            // Bardak Kulesi (Sağ)
            ctx.fillStyle = "#e0f2fe";
            for (let c = 0; c < 4; c++) { ctx.fillRect(x + 30, y - 8 - c * 4, 5, 3.5); }

            // 5. Tente Direkleri
            ctx.strokeStyle = "#047857"; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(x - 16, y - 4); ctx.lineTo(x - 16, y - 28); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x + 32, y - 4); ctx.lineTo(x + 32, y - 28); ctx.stroke();

            // 6. Çizgili Tente (Mint Yeşili & Turkuaz Çizgiler, Kemerli Kubbe Sol-Üstte)
            ctx.fillStyle = "#86efac"; ctx.beginPath(); ctx.roundRect(x - 26, y - 56, 64, 30, [16, 6, 6, 6]); ctx.fill();
            ctx.fillStyle = "#67e8f9";
            for (let s = 0; s < 4; s++) { ctx.fillRect(x - 22 + s * 14, y - 56, 7, 30); }
            // Tente dalgalı alt bordür
            ctx.fillStyle = "#4ade80";
            for (let w = 0; w < 6; w++) {
                ctx.beginPath(); ctx.arc(x - 21 + w * 10, y - 26, 5, 0, Math.PI); ctx.fill();
            }

        } else if (rot === 1) {
            // EKRAN GÖRÜNTÜSÜ 2: 90° Dönmüş (Kara Tahta "%100 Organik" Sağ-Önde, Tente Kemeri Sağda)
            // Büyük ve küçük tekerlekler
            ctx.strokeStyle = "#0d9488"; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(x - 14, y + 24, 14, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = "#0f766e"; ctx.beginPath(); ctx.arc(x + 16, y + 24, 6, 0, Math.PI * 2); ctx.fill();

            // Yeşil Gövde (Sol taraf Mutlu Meyve, Sağ kısa kenar Kara Tahta)
            ctx.fillStyle = "#10b981"; ctx.beginPath(); ctx.roundRect(x - 24, y + 4, 48, 22, 5); ctx.fill();
            // Kısa kenar Kara Tahta (%100 Organik)
            ctx.fillStyle = "#064e3b"; ctx.fillRect(x + 4, y + 6, 18, 16);
            ctx.strokeStyle = "#34d399"; ctx.lineWidth = 1; ctx.strokeRect(x + 4, y + 6, 18, 16);
            ctx.fillStyle = "#ffffff"; ctx.font = "bold 5px sans-serif"; ctx.textAlign = "center";
            ctx.fillText("Buz Gibi", x + 13, y + 13);
            ctx.fillText("15 TL", x + 13, y + 19);

            // Ahşap Tezgah
            ctx.fillStyle = "#84cc16"; ctx.beginPath(); ctx.roundRect(x - 26, y - 4, 52, 8, 3); ctx.fill();
            // Cam Fanus
            ctx.fillStyle = "rgba(56, 189, 248, 0.4)"; ctx.beginPath(); ctx.arc(x + 6, y - 6, 8, Math.PI, Math.PI * 2); ctx.fill();

            // Tente Direkleri
            ctx.strokeStyle = "#047857"; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(x - 18, y - 4); ctx.lineTo(x - 18, y - 28); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x + 18, y - 4); ctx.lineTo(x + 18, y - 28); ctx.stroke();

            // Tente (Kubbe/Kemer Sağda)
            ctx.fillStyle = "#86efac"; ctx.beginPath(); ctx.roundRect(x - 24, y - 56, 52, 30, [6, 16, 6, 6]); ctx.fill();
            ctx.fillStyle = "#67e8f9";
            for (let s = 0; s < 3; s++) { ctx.fillRect(x - 20 + s * 14, y - 56, 7, 30); }

        } else if (rot === 2) {
            // EKRAN GÖRÜNTÜSÜ 3: 180° Dönmüş (Kara Tahta "%100 Organik" Sol-Önde, Büyük Tekerlek Sağda)
            ctx.strokeStyle = "#0d9488"; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(x + 14, y + 24, 14, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = "#0f766e"; ctx.beginPath(); ctx.arc(x - 16, y + 24, 6, 0, Math.PI * 2); ctx.fill();

            ctx.fillStyle = "#10b981"; ctx.beginPath(); ctx.roundRect(x - 24, y + 4, 48, 22, 5); ctx.fill();
            // Kara Tahta Solda
            ctx.fillStyle = "#064e3b"; ctx.fillRect(x - 22, y + 6, 18, 16);
            ctx.strokeStyle = "#34d399"; ctx.lineWidth = 1; ctx.strokeRect(x - 22, y + 6, 18, 16);
            ctx.fillStyle = "#ffffff"; ctx.font = "bold 5px sans-serif"; ctx.textAlign = "center";
            ctx.fillText("Buz Gibi", x - 13, y + 13);
            ctx.fillText("15 TL", x - 13, y + 19);

            ctx.fillStyle = "#84cc16"; ctx.beginPath(); ctx.roundRect(x - 26, y - 4, 52, 8, 3); ctx.fill();
            ctx.fillStyle = "rgba(56, 189, 248, 0.4)"; ctx.beginPath(); ctx.arc(x - 6, y - 6, 8, Math.PI, Math.PI * 2); ctx.fill();

            ctx.strokeStyle = "#047857"; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(x - 18, y - 4); ctx.lineTo(x - 18, y - 28); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x + 18, y - 4); ctx.lineTo(x + 18, y - 28); ctx.stroke();

            ctx.fillStyle = "#86efac"; ctx.beginPath(); ctx.roundRect(x - 26, y - 56, 52, 30, [16, 6, 6, 6]); ctx.fill();
            ctx.fillStyle = "#67e8f9";
            for (let s = 0; s < 3; s++) { ctx.fillRect(x - 22 + s * 14, y - 56, 7, 30); }

        } else if (rot === 3) {
            // EKRAN GÖRÜNTÜSÜ 4: 270° Dönmüş (Araba Arkası, İtme Kulpu Sol-Önde, Tente Kemeri Sağ-Üstte)
            ctx.strokeStyle = "#0d9488"; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(x + 12, y + 24, 14, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = "#0f766e"; ctx.beginPath(); ctx.arc(x - 24, y + 22, 6, 0, Math.PI * 2); ctx.fill();

            ctx.fillStyle = "#059669"; ctx.beginPath(); ctx.roundRect(x - 28, y + 4, 58, 22, 5); ctx.fill();
            // İtme Kulpu
            ctx.strokeStyle = "#047857"; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(x - 30, y + 10, 6, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();

            ctx.fillStyle = "#65a30d"; ctx.beginPath(); ctx.roundRect(x - 30, y - 4, 62, 8, 3); ctx.fill();

            ctx.strokeStyle = "#047857"; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(x - 20, y - 4); ctx.lineTo(x - 20, y - 28); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x + 24, y - 4); ctx.lineTo(x + 24, y - 28); ctx.stroke();

            ctx.fillStyle = "#86efac"; ctx.beginPath(); ctx.roundRect(x - 30, y - 56, 60, 30, [6, 16, 6, 6]); ctx.fill();
            ctx.fillStyle = "#67e8f9";
            for (let s = 0; s < 4; s++) { ctx.fillRect(x - 26 + s * 14, y - 56, 7, 30); }
        }
    },

    // 15. DELUXE VEGAS "SLOT 777" MAKİNESİ (2:1 İzometrik 3D — Cafcaflı Neon & Sıfır Kırpılma)
    'slot_machine': function(ctx, x, y, rot, now) {
        now = now || Date.now();
        const I = _isoFurn.create(ctx, x, y + 23, rot);
        const bulbs = ['#ef4444', '#facc15', '#38bdf8', '#4ade80', '#f472b6'];

        const drawLever = () => {
            I.box(13.5, 16.8, -1.5, 4.5, 25, 31, '#94a3b8', '#475569');
            const bob = Math.sin(now / 650) * 1.6;
            const pBase = I.pt(15.6, 1.5, 29);
            const pMid  = I.pt(19.6, 2.5, 34);
            const pTop  = I.pt(19.6, 4.5, 48 + bob);
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3.0; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(pBase.x, pBase.y); ctx.lineTo(pMid.x, pMid.y); ctx.lineTo(pTop.x, pTop.y); ctx.stroke();
            ctx.strokeStyle = '#475569'; ctx.lineWidth = 0.9; ctx.stroke();
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(pTop.x, pTop.y, 4.3, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1; ctx.stroke();
            ctx.fillStyle = '#fef2f2';
            ctx.beginPath(); ctx.arc(pTop.x - 1.4, pTop.y - 1.5, 1.4, 0, Math.PI * 2); ctx.fill();
        };

        const drawCabinet = () => {
            // KATMAN 1 (Z = 0..22): Alt Kaide + Altın Jeton Tepsisi + Parlayan Elmas Camı
            I.box(-14, 14, -11, 11, 0, 5, '#1e1b2e', '#facc15');
            I.box(-13.5, 13.5, -10.5, 10.5, 5, 22, '#7f1030', '#facc15');
            if (I.isFrontVisible()) {
                I.frontQuad(-10.8, 10.8, 10.65, 11.2, 19.8, '#1e1b4b', '#facc15', 1.1);
                I.poly([
                    I.pt(0, 10.8, 18.6), I.pt(4.8, 10.8, 15.5),
                    I.pt(0, 10.8, 12.4), I.pt(-4.8, 10.8, 15.5)
                ], '#facc15', '#fef08a', 0.8);
                // Krom Jeton Dökülme Tepsisi + Bol Altın Jeton
                I.box(-10.8, 10.8, 9.5, 13.8, 5.2, 9.4, '#64748b', '#e2e8f0');
                I.topQuad(-9.4, 9.4, 10.2, 13.0, 9.55, '#0f172a');
                [[-6, 11.6], [-2.5, 11.2], [0.8, 11.7], [4.2, 11.3], [6.8, 11.6]].forEach(([cx, cy]) => {
                    const cp = I.pt(cx, cy, 10.1);
                    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(cp.x, cp.y, 1.8, 0, Math.PI * 2); ctx.fill();
                });
            }

            // KATMAN 2 (Z = 22..27): Öne Çıkıntılı Işıklı Tuş Konsolu
            I.box(-14.2, 14.2, -10.5, 14.2, 22, 27, '#1e293b', '#facc15');
            if (I.isFrontVisible()) {
                const spinP = I.pt(-7.8, 12.2, 27.3);
                const betP  = I.pt(-1.8, 12.2, 27.3);
                const infoP = I.pt(3.8, 12.2, 27.3);
                const coinP = I.pt(9.5, 12.2, 27.3);
                ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.ellipse(spinP.x, spinP.y, 3.1, 1.8, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.ellipse(betP.x, betP.y, 2.5, 1.5, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.ellipse(infoP.x, infoP.y, 2.3, 1.4, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#e2e8f0'; ctx.fillRect(coinP.x - 1.6, coinP.y - 1.8, 3.2, 3.6);
                ctx.fillStyle = '#09090b'; ctx.fillRect(coinP.x - 0.5, coinP.y - 1.2, 1.0, 2.4);
            }

            // KATMAN 3 (Z = 27..63): Üst 777 Çark Gövdesi + Yürüyen Neon + "SLOT" Taç + Tepe Feneri
            I.box(-13.5, 13.5, -10.5, 9.8, 27, 48.5, '#9f1239', '#facc15');
            I.box(-14.8, 14.8, -11.2, 11.2, 48.5, 58.5, '#1e1b4b', '#fde047');
            // Parlayan Tepe Jackpot Feneri
            I.box(-4.4, 4.4, -4.4, 4.4, 58.5, 63.5, '#ef4444', '#fde047');
            const topGlow = I.pt(0, 0, 63.2);
            const beaconA = 0.52 + Math.sin(now / 170) * 0.35;
            const bg = ctx.createRadialGradient(topGlow.x, topGlow.y, 1, topGlow.x, topGlow.y, 17);
            bg.addColorStop(0, 'rgba(254, 240, 138, ' + beaconA.toFixed(2) + ')');
            bg.addColorStop(0.5, 'rgba(244, 63, 94, ' + (beaconA * 0.7).toFixed(2) + ')');
            bg.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(topGlow.x, topGlow.y, 17, 0, Math.PI * 2); ctx.fill();

            if (I.isFrontVisible()) {
                // 3 Silindirik Fildişi 777 Çark Penceresi (Tam görünür — asla kapanmaz!)
                I.frontQuad(-11.4, 11.4, 10.0, 29.2, 46.0, '#090d16', '#facc15', 1.3);
                const reelXs = [-10.2, -3.2, 3.8];
                for (let r = 0; r < 3; r++) {
                    const rx0 = reelXs[r], rx1 = rx0 + 6.0;
                    const rTop = I.pt(rx0, 10.1, 44.8), rBot = I.pt(rx0, 10.1, 30.4);
                    const rg = ctx.createLinearGradient(rTop.x, rTop.y, rBot.x, rBot.y);
                    rg.addColorStop(0, '#cbd5e1');
                    rg.addColorStop(0.25, '#ffffff');
                    rg.addColorStop(0.75, '#ffffff');
                    rg.addColorStop(1, '#94a3b8');
                    I.frontQuad(rx0, rx1, 10.1, 30.4, 44.8, rg, 'rgba(15,23,42,0.28)', 0.6);

                    const sc = I.pt((rx0 + rx1) * 0.5, 10.25, 37.5);
                    ctx.fillStyle = '#dc2626';
                    ctx.font = 'bold 9.5px "Plus Jakarta Sans", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('7', sc.x, sc.y + 3.2);
                }
                const plA = I.pt(-11.2, 10.3, 37.6), plB = I.pt(11.2, 10.3, 37.6);
                ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)'; ctx.lineWidth = 1.2;
                ctx.beginPath(); ctx.moveTo(plA.x, plA.y); ctx.lineTo(plB.x, plB.y); ctx.stroke();

                // Kabin Yan Dikmelerinde Yürüyen Cafcaflı Vegas Neon Ampulleri
                for (let b = 0; b < 4; b++) {
                    const bz = 30.5 + b * 4.8;
                    const c1 = bulbs[Math.floor((b + now / 180) % bulbs.length)];
                    const c2 = bulbs[Math.floor((b + 2 + now / 180) % bulbs.length)];
                    const pL = I.pt(-12.6, 10.15, bz), pR = I.pt(12.6, 10.15, bz);
                    ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(pL.x, pL.y, 1.35, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(pR.x, pR.y, 1.35, 0, Math.PI * 2); ctx.fill();
                }

                // Işıklı Taç Marquee + Parlayan "SLOT" Yazısı + Üst Karnaval Ampulleri
                I.frontQuad(-13.2, 13.2, 11.35, 49.8, 57.2, '#312e81', '#fde047', 1.1);
                for (let b = 0; b < 6; b++) {
                    const bp = I.pt(-11 + b * 4.4, 11.45, 56.2);
                    ctx.fillStyle = bulbs[Math.floor((b + now / 170) % bulbs.length)];
                    ctx.beginPath(); ctx.arc(bp.x, bp.y, 1.35, 0, Math.PI * 2); ctx.fill();
                }
                const mTxt = I.pt(0, 11.48, 52.0);
                ctx.save();
                ctx.translate(mTxt.x, mTxt.y);
                ctx.transform(1, (I.r === 0 ? -0.46 : 0.46), 0, 1, 0, 0);
                ctx.fillStyle = '#fef08a';
                ctx.font = '900 8.5px "Plus Jakarta Sans", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('SLOT', 0, 2.5);
                ctx.restore();
            } else {
                I.frontQuad(-10, 10, -10.7, 10, 44, '#0f172a', '#475569', 0.9);
                ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)'; ctx.lineWidth = 0.9;
                for (let z = 18; z <= 38; z += 4.5) {
                    const a = I.pt(-7, -10.8, z), b = I.pt(7, -10.8, z);
                    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                }
            }
        };

        // Çekme kolunu kabinle derinlik sırasına göre çiz (rot 0/3: kol önde, rot 1/2: kol arkada!)
        if (I.depth(16, 2, 0) < I.depth(0, 0, 0)) {
            drawLever();
            drawCabinet();
        } else {
            drawCabinet();
            drawLever();
        }
    },

    // 16. VIP AVRUPA RULET MASASI (Maun Gövde, Zümrüt Çuha, Dönen 3D Çark & Bahis Izgarası — 2:1 İzometrik 3D)
    'roulette_table': function(ctx, x, y, rot, now) {
        now = now || Date.now();
        const I = _isoFurn.create(ctx, x, y + 16, rot);

        // KATMAN 1: 4 Tornalanmış Maun Ayak + Pirinç Pabuçlar
        const legs = [[-22, -11], [22, -11], [-22, 11], [22, 11]].map(([lx, ly]) => ({
            d: I.depth(lx, ly, 0),
            fn: () => {
                I.box(lx - 1.8, lx + 1.8, ly - 1.8, ly + 1.8, 0, 2.6, '#facc15', '#a16207');
                I.box(lx - 2.0, lx + 2.0, ly - 2.0, ly + 2.0, 2.6, 17, '#3b1404', '#1c0902');
            }
        }));
        I.drawSorted(legs);

        // KATMAN 2: Masif Maun Masa Gövdesi + Yastıklı Deri Kenarlık + Zümrüt Çuha
        I.box(-28, 28, -14.5, 14.5, 16.5, 22.8, '#5c2108', '#facc15');
        I.topQuad(-25.5, 25.5, -12.0, 12.0, 23.0, '#047857', '#facc15', 1.2);

        // KATMAN 3: Sol Tarafta Dönen 3D Rulet Çarkı + Sağ Tarafta Kırmızı/Siyah Bahis Izgarası & Fişler
        // Çark Kasesi (lx = -14.5, ly = 0)
        const wc = I.pt(-14.5, 0, 24.4);
        ctx.fillStyle = '#3b1404';
        ctx.beginPath(); ctx.ellipse(wc.x, wc.y + 1.2, 14.5, 7.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.4; ctx.stroke();

        // 12 Segmentli Dönen Rulet Çarkı (2:1 İzometrik Elips!)
        const spin = (now / 1100) % (Math.PI * 2);
        ctx.save();
        ctx.translate(wc.x, wc.y);
        ctx.scale(1, 0.52);
        for (let s = 0; s < 12; s++) {
            const a1 = spin + s * (Math.PI / 6);
            const a2 = a1 + (Math.PI / 6);
            ctx.fillStyle = (s === 0) ? '#10b981' : (s % 2 === 0 ? '#dc2626' : '#0f172a');
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 11.8, a1, a2); ctx.closePath(); ctx.fill();
        }
        // Dönen Fildişi Top
        const ballA = -spin * 1.9;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(Math.cos(ballA) * 9.5, Math.sin(ballA) * 9.5, 1.9, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Altın Merkez Taret (3D çıkıntı)
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.ellipse(wc.x, wc.y - 2.2, 4.2, 2.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#92400e'; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(wc.x, wc.y - 3.6, 1.5, 0, Math.PI * 2); ctx.fill();

        // Sağ Tarafta Yeşil 0 + 4x3 Kırmızı/Siyah Bahis Izgarası (Tam 2:1 İzometrik!)
        I.topQuad(0.5, 4.0, -8.5, 8.5, 23.25, '#10b981', '#fef08a', 0.7);
        for (let col = 0; col < 4; col++) {
            for (let row = 0; row < 3; row++) {
                const bx0 = 4.5 + col * 4.7, bx1 = bx0 + 4.3;
                const by0 = -8.5 + row * 5.7, by1 = by0 + 5.2;
                const isRed = ((col + row) % 2 === 0);
                I.topQuad(bx0, bx1, by0, by1, 23.25, isRed ? '#b91c1c' : '#18181b', 'rgba(254,240,138,0.65)', 0.6);
            }
        }

        // Masa Üstünde İstiflenmiş Casino Fişleri (Kırmızı, Mavi, Altın)
        [[24.5, -6, '#ef4444'], [24.5, -1, '#38bdf8'], [24.5, 4, '#facc15']].forEach(([cx, cy, col]) => {
            I.box(cx - 1.6, cx + 1.6, cy - 1.6, cy + 1.6, 23.1, 26.2, col, '#ffffff');
        });
    }
};