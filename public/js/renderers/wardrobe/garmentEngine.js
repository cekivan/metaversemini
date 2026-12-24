// public/js/renderers/wardrobe/garmentEngine.js
// Evrensel İskelet Sözleşmesi (Universal Rig Contract) Üzerinden Çalışan Avatardan Bağımsız Kıyafet Motoru.
// Hiçbir sabit piksel avatar ölçüsü varsaymaz; tüm kumaşlar rig.bones ve rig.body oranlarına göre otomatik ölçeklenir.
(function (global) {
    'use strict';

    const lerp = (a, b, t) => a + (b - a) * t;
    const lerpPt = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });

    function _tubePath(c, a, b, hwStart, hwEnd, capStart, capEnd, extendStart = 0, extendEnd = 0) {
        const dx = b.x - a.x, dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len < 0.05) {
            const r = Math.max(hwStart, hwEnd);
            c.moveTo(a.x + r, a.y);
            c.arc(a.x, a.y, r, 0, Math.PI * 2);
            return;
        }
        const ux = dx / len, uy = dy / len;
        const px = -uy, py = ux;
        const s = { x: a.x - ux * extendStart, y: a.y - uy * extendStart };
        const e = { x: b.x + ux * extendEnd, y: b.y + uy * extendEnd };
        const ang = Math.atan2(uy, ux);

        c.moveTo(s.x + px * hwStart, s.y + py * hwStart);
        c.lineTo(e.x + px * hwEnd, e.y + py * hwEnd);
        if (capEnd) {
            c.arc(e.x, e.y, hwEnd, ang + Math.PI * 0.5, ang - Math.PI * 0.5, true);
        } else {
            c.quadraticCurveTo(e.x + ux * 0.55, e.y + uy * 0.55, e.x - px * hwEnd, e.y - py * hwEnd);
        }
        c.lineTo(s.x - px * hwStart, s.y - py * hwStart);
        if (capStart) {
            c.arc(s.x, s.y, hwStart, ang - Math.PI * 0.5, ang + Math.PI * 0.5, true);
        } else {
            c.closePath();
        }
        c.closePath();
    }

    function _drawUprightText(ctx, rig, text, tx, ty, font, color) {
        if (!text) return;
        ctx.save();
        ctx.fillStyle = color;
        ctx.font = font;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (rig.isLeft) {
            ctx.translate(tx, ty);
            ctx.scale(-1, 1);
            ctx.fillText(text, 0, 0);
        } else {
            ctx.fillText(text, tx, ty);
        }
        ctx.restore();
    }

    class GarmentEngine {
        static _pal(style, hex, far) {
            const shade = style.shade;
            const base = far ? shade(hex, -14) : shade(hex, 0);
            // Beyaz / çok açık renk kıyafetlerde dış konturun krem zeminde erimemesi için yeterli kontrast garantisi
            const lineRaw = shade(hex, -115);
            const m = String(lineRaw).match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
            const line = m
                ? `rgb(${Math.min(92, +m[1])},${Math.min(96, +m[2])},${Math.min(106, +m[3])})`
                : lineRaw;
            return {
                base,
                light: shade(base, 18),
                shadow: shade(base, -30),
                deep: shade(base, -52),
                line
            };
        }

        // ======================================================================
        // 1. ALT KIYAFET — BACAK PARÇASI (Pantolon & Şort: hip -> knee -> ankle)
        // ======================================================================
        static drawLegBottom(ctx, rig, leg, item, far) {
            if (!item || item.cut === 'skirt') return;
            const st = rig.style;
            const lw = rig.body.legW;
            const pal = this._pal(st, item.color, far);
            const ease = item.ease || 0.5;
            const hwHip = lw.tw0 * 0.5 + ease * 0.7;
            const hwKnee = lw.tw1 * 0.5 + ease * 0.9;
            const hwAnkle = lw.sw1 * 0.5 + (item.cuff ? ease * 0.55 : ease * 0.95);

            const isShorts = (item.cut === 'shorts' || (item.lengthRatio || 0.95) <= 0.65);
            const tRatio = isShorts ? Math.min(0.92, (item.lengthRatio || 0.55)) : 1.0;
            const thighEnd = lerpPt(leg.hip, leg.knee, tRatio);

            const combinedPath = c => {
                _tubePath(c, leg.hip, thighEnd, hwHip, isShorts ? hwKnee + 0.25 : hwKnee, true, !isShorts, 0.9, 0.2);
                if (!isShorts) {
                    const shinRatio = Math.max(0.2, Math.min(1.0, item.lengthRatio || 0.95));
                    const shinEnd = lerpPt(leg.knee, leg.ankle, shinRatio);
                    _tubePath(c, leg.knee, shinEnd, hwKnee * 0.98, hwAnkle, true, false, 0.1, 0.2);
                }
            };

            // Önce birleşik dış kontur, üstüne cel dolgu → diz ekleminde 0 dikiş, 0 kopma!
            ctx.beginPath(); combinedPath(ctx);
            ctx.strokeStyle = pal.line;
            ctx.lineWidth = (st.lineWidth || 0.72) * 2;
            ctx.stroke();
            st.celN(ctx, [combinedPath], pal.base, pal.shadow, 1.0, 0.65);

            // Detaylar (Kargo cebi / yan şerit / kot dikişi / ribana paça)
            ctx.save();
            ctx.beginPath(); combinedPath(ctx); ctx.clip();

            const dxT = leg.knee.x - leg.hip.x, dyT = leg.knee.y - leg.hip.y;
            const lenT = Math.hypot(dxT, dyT) || 1;
            const uxT = dxT / lenT, uyT = dyT / lenT, pxT = -uyT, pyT = uxT;

            if (item.sideStripe) {
                const side = (rig.view === 'front' || rig.view === 'back') ? (Math.sign(leg.hip.x - rig.body.bx) || 1) : 0;
                const offset = side * hwHip * 0.62;
                ctx.strokeStyle = item.accent || '#f8fafc';
                ctx.lineWidth = 0.65;
                ctx.beginPath();
                ctx.moveTo(leg.hip.x + pxT * offset, leg.hip.y + pyT * offset);
                ctx.lineTo(thighEnd.x + pxT * offset, thighEnd.y + pyT * offset);
                ctx.stroke();
            }

            if (item.cargoPocket && !far) {
                const pMid = lerpPt(leg.hip, leg.knee, 0.56);
                const side = (rig.view === 'side') ? 0 : ((rig.view === 'front' || rig.view === 'back') ? (Math.sign(leg.hip.x - rig.body.bx) || 1) * 0.55 : 0.3);
                const px = pMid.x + pxT * hwKnee * side;
                const py = pMid.y + pyT * hwKnee * side;
                const ang = Math.atan2(uyT, uxT);
                ctx.save();
                ctx.translate(px, py);
                ctx.rotate(ang);
                ctx.fillStyle = pal.shadow;
                ctx.strokeStyle = pal.line;
                ctx.lineWidth = 0.45;
                ctx.beginPath();
                ctx.roundRect(-1.4, -1.25, 2.8, 2.5, 0.5);
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = item.accent || pal.deep;
                ctx.fillRect(-1.3, -1.2, 0.75, 2.4);
                ctx.restore();
            }

            if (item.seamStitch && !isShorts) {
                ctx.strokeStyle = item.accent || '#d97706';
                ctx.globalAlpha = 0.45;
                ctx.lineWidth = 0.4;
                ctx.beginPath();
                ctx.moveTo(leg.hip.x, leg.hip.y);
                ctx.lineTo(leg.knee.x, leg.knee.y);
                ctx.lineTo(leg.ankle.x, leg.ankle.y);
                ctx.stroke();
                ctx.globalAlpha = 1;
            }

            if (item.cuff && !isShorts) {
                const shinRatio = Math.max(0.2, Math.min(1.0, item.lengthRatio || 0.95));
                const cuffEnd = lerpPt(leg.knee, leg.ankle, shinRatio);
                const cuffStart = lerpPt(leg.knee, leg.ankle, Math.max(0.1, shinRatio - 0.18));
                ctx.fillStyle = pal.deep;
                ctx.beginPath();
                _tubePath(ctx, cuffStart, cuffEnd, hwAnkle + 0.2, hwAnkle + 0.1, false, false, 0, 0.3);
                ctx.fill();
            }

            ctx.restore();
        }

        // ======================================================================
        // 2. ALT KIYAFET — PELVİS / BEL / ETEK PARÇASI (Gövde üstünde)
        // ======================================================================
        static drawPelvisBottom(ctx, rig, item) {
            if (!item) return;
            const st = rig.style;
            const b = rig.body;
            const d = b.torsoDims;
            const pal = this._pal(st, item.color, false);
            const beltY = lerp(b.wy, b.hy, 0.36);

            if (item.cut === 'skirt') {
                // Oransal Pilili A-Kesim Etek (Bel -> uyluk ortası; boy/genişlik değiştikçe otomatik uyar!)
                const skirtH = b.thighLen * (item.lengthRatio || 0.62) + (b.hy - beltY) * 0.85;
                const topL = d.cx - lerp(d.wL, d.hL, 0.42) - 0.55;
                const topR = d.cx + lerp(d.wR, d.hR, 0.42) + 0.55;
                const flare = (item.flare || 2.2) * (rig.view === 'side' ? 0.65 : 1.0);
                const botL = d.cx - d.hL - flare;
                const botR = d.cx + d.hR + flare;
                const botY = beltY + skirtH * (rig.sit ? 0.72 : 1.0);

                const skPath = c => {
                    c.moveTo(topL, beltY);
                    c.lineTo(topR, beltY);
                    c.quadraticCurveTo(botR + 0.3, (beltY + botY) * 0.55, botR, botY - 0.5);
                    c.quadraticCurveTo(d.cx, botY + 1.4, botL, botY - 0.5);
                    c.quadraticCurveTo(botL - 0.3, (beltY + botY) * 0.55, topL, beltY);
                    c.closePath();
                };
                st.cel(ctx, skPath, pal.base, pal.shadow, pal.line, 1.3, 0.8, st.lineWidth || 0.75);

                // Bel bandı & pile çizgileri
                ctx.save();
                ctx.beginPath(); skPath(ctx); ctx.clip();
                ctx.fillStyle = pal.deep;
                ctx.fillRect(botL - 2, beltY, (botR - botL) + 4, 1.4);
                if (item.pleats) {
                    ctx.strokeStyle = 'rgba(0, 0, 0, 0.24)';
                    ctx.lineWidth = 0.55;
                    const count = rig.view === 'side' ? 3 : 5;
                    for (let i = 1; i < count; i++) {
                        const t = i / count;
                        ctx.beginPath();
                        ctx.moveTo(lerp(topL, topR, t), beltY + 1.3);
                        ctx.lineTo(lerp(botL, botR, t), botY + 0.8);
                        ctx.stroke();
                    }
                }
                if (item.accent) {
                    ctx.strokeStyle = item.accent;
                    ctx.lineWidth = 0.55;
                    ctx.beginPath();
                    ctx.moveTo(botL - 1, botY - 1.1);
                    ctx.quadraticCurveTo(d.cx, botY + 0.7, botR + 1, botY - 1.1);
                    ctx.stroke();
                }
                ctx.restore();
                return;
            }

            // Pantolon / Şort Pelvis Bölümü (gövde yoluna kırpılmış + kemer + ağ dikişi)
            const pathFn = b.torsoPath;
            ctx.save();
            ctx.beginPath(); pathFn(ctx); ctx.clip();
            ctx.fillStyle = pal.base;
            ctx.fillRect(-30, beltY, 60, 35);

            // Kemer & toka
            if (item.belt) {
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(-30, beltY, 60, 1.55);
                if (rig.view === 'front' || rig.view === 'frontDiag') {
                    const bx = rig.view === 'frontDiag' ? d.cx + 1.0 : d.cx;
                    ctx.fillStyle = '#cbd5e1';
                    ctx.fillRect(bx - 1.05, beltY + 0.2, 2.1, 1.15);
                }
            } else {
                ctx.fillStyle = pal.shadow;
                ctx.fillRect(-30, beltY, 60, 1.1);
            }

            // Ağ dikişi (önden/arkadan pantolon/şort iki bacağını ayırır)
            if (rig.view !== 'side' && d.lobes) {
                const mx = (d.lobes[0].x + d.lobes[1].x) / 2;
                ctx.strokeStyle = 'rgba(10, 12, 18, 0.65)';
                ctx.lineWidth = 0.45;
                ctx.beginPath();
                ctx.moveTo(mx, b.hy + 2.2);
                ctx.quadraticCurveTo(mx + 0.1, b.hy + 0.6, mx, b.hy - 0.6);
                ctx.stroke();
            }

            // Cel gölge (gövdeyle aynı ışık yönü — pelvis ağ tabanı hy+2.6'ya kadar tam kapsar)
            ctx.save();
            ctx.beginPath(); ctx.rect(-35, beltY, 70, b.hy - beltY + 3.2); ctx.clip();
            ctx.beginPath();
            ctx.rect(-300, -300, 600, 600);
            ctx.save(); ctx.translate(-1.4, -0.8); pathFn(ctx); ctx.restore();
            ctx.fillStyle = 'rgba(20, 12, 8, 0.22)';
            ctx.fill('evenodd');
            ctx.restore();

            ctx.restore();

            // Kalça yan kontur yenileme
            ctx.save();
            ctx.beginPath(); ctx.rect(-35, beltY - 0.2, 70, b.hy - beltY + 3.4); ctx.clip();
            ctx.beginPath(); pathFn(ctx);
            ctx.strokeStyle = pal.line;
            ctx.lineWidth = st.lineWidth || 0.75;
            ctx.stroke();
            ctx.restore();
        }

        // ======================================================================
        // 3. AYAKKABI (Sneaker / Runner / Bot — GROUND=21.5 hizası %100 korunur!)
        // ======================================================================
        static drawShoe(ctx, rig, leg, item, far) {
            if (!item) return;
            const st = rig.style;
            const pal = this._pal(st, item.color, far);
            const bodyPal = this._pal(st, item.bodyColor || '#f8fafc', far);
            const soleCol = far ? st.shade(item.soleColor || '#ffffff', -20) : (item.soleColor || '#ffffff');
            const v = rig.view;
            const fs = rig.body.footScale || 1.0;

            ctx.save();
            ctx.translate(leg.ankle.x, leg.ankle.y);
            ctx.scale(fs, fs);

            if (v === 'front' || v === 'back') {
                if (v === 'back' && (leg.soleShow || 0) > 0.2) {
                    // Arkadan koşuda geriye kalkan ayakkabının taban görünümü (sole flip)
                    const s = leg.soleShow;
                    const w = item.cut === 'boot' ? 5.1 : 5.3;
                    const h = 2.6 + s * 2.5;
                    const topY = -1.2 - s * 0.4;
                    // Üst kenardan hafif görünen ayakkabı sayası
                    ctx.fillStyle = item.cut === 'boot' ? pal.shadow : pal.base;
                    ctx.strokeStyle = pal.line;
                    ctx.lineWidth = 0.65;
                    ctx.beginPath();
                    ctx.roundRect(-w * 0.46, topY - 0.55, w * 0.92, 1.5, 0.7);
                    ctx.fill(); ctx.stroke();

                    // Taban yüzeyi (kauçuk alt taban)
                    const soleFace = st.shade(item.soleColor || '#ffffff', item.cut === 'boot' ? 18 : -16);
                    const soleDark = st.shade(item.soleColor || '#ffffff', item.cut === 'boot' ? -8 : -44);
                    const solePath = c => {
                        c.roundRect(-w / 2, topY, w, h, [1.5, 1.5, 1.7, 1.7]);
                    };
                    st.cel(ctx, solePath, soleFace, soleDark, pal.line, 0.5, 0.45, 0.74);

                    // Dişli taban deseni (topuk bloğu + ön tutuş çizgileri → 1x'te net okunur)
                    ctx.save();
                    ctx.beginPath(); solePath(ctx); ctx.clip();
                    ctx.fillStyle = item.cut === 'boot' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.24)';
                    ctx.beginPath();
                    ctx.roundRect(-w * 0.34, topY + 0.55, w * 0.68, h * 0.32, 0.5);
                    ctx.fill();
                    ctx.strokeStyle = item.cut === 'boot' ? 'rgba(255, 255, 255, 0.20)' : 'rgba(15, 23, 42, 0.30)';
                    ctx.lineWidth = 0.48;
                    for (let i = 0; i < 3; i++) {
                        const ty = topY + h * (0.50 + i * 0.16);
                        ctx.beginPath();
                        ctx.moveTo(-w * 0.33, ty);
                        ctx.lineTo(w * 0.33, ty);
                        ctx.stroke();
                    }
                    ctx.restore();
                } else {
                    const lift = leg.lift || 0;
                    const fl = 1 - Math.min(0.38, lift * 0.12);
                    const w = item.cut === 'boot' ? 5.2 : 5.4;
                    const topY = item.cut === 'boot' ? -1.4 : -0.6;
                    const botY = 2.0 * fl;
                    const shPath = c => {
                        c.roundRect(-w / 2, topY, w, botY - topY, [1.1, 1.1, 1.2, 1.2]);
                    };
                    st.cel(ctx, shPath, item.cut === 'boot' ? pal.base : bodyPal.base, item.cut === 'boot' ? pal.shadow : bodyPal.shadow, pal.line, 0.6, 0.5, 0.72);
                    ctx.save();
                    ctx.beginPath(); shPath(ctx); ctx.clip();
                    // Burun/topuk renk vurgusu
                    ctx.fillStyle = pal.base;
                    ctx.fillRect(-w / 2, v === 'front' ? botY - 1.4 : topY, w, 1.15);
                    // Taban (tam y=2.0 çizgisinde → zemin değişmez!)
                    ctx.fillStyle = soleCol;
                    ctx.fillRect(-w / 2, botY - 0.65, w, 0.68);
                    // Bağcık (önden)
                    if (v === 'front' && item.cut !== 'boot') {
                        ctx.fillStyle = item.accent || '#18181b';
                        ctx.fillRect(-1.0, topY + 0.55, 2.0, 0.35);
                        ctx.fillRect(-1.1, topY + 1.15, 2.2, 0.35);
                    }
                    ctx.restore();
                }
            } else {
                ctx.rotate(-(leg.footA || 0));
                const k = (v === 'side') ? 1.0 : 0.86;
                const topY = item.cut === 'boot' ? -1.6 : -0.75;
                const shPath = c => {
                    c.moveTo(-2.1, topY);
                    c.lineTo(1.5, topY);
                    c.quadraticCurveTo(3.4 * k, -0.35, 5.1 * k, 0.55);
                    c.quadraticCurveTo(5.6 * k, 1.35, 5.0 * k, 2.0);
                    c.lineTo(-1.8, 2.0);
                    c.quadraticCurveTo(-2.5, 1.6, -2.1, topY);
                    c.closePath();
                };
                st.cel(ctx, shPath, item.cut === 'boot' ? pal.base : bodyPal.base, item.cut === 'boot' ? pal.shadow : bodyPal.shadow, pal.line, 0.65, 0.55, 0.72);

                ctx.save();
                ctx.beginPath(); shPath(ctx); ctx.clip();
                // Topuk & burun renk panelleri
                ctx.fillStyle = pal.base;
                ctx.fillRect(-2.6, topY, 2.4, 2.2);
                if (item.cut === 'sneaker') {
                    ctx.fillRect(3.2 * k, 0.1, 2.6 * k, 1.4);
                    // Yan şerit / swoosh
                    ctx.strokeStyle = item.accent || '#18181b';
                    ctx.lineWidth = 0.65;
                    ctx.beginPath();
                    ctx.moveTo(-0.5, 0.55);
                    ctx.quadraticCurveTo(1.2 * k, 1.25, 3.0 * k, 0.3);
                    ctx.stroke();
                } else if (item.cut === 'runner') {
                    ctx.fillStyle = item.accent || '#0ea5e9';
                    ctx.fillRect(0.2, 0.3, 2.2 * k, 0.85);
                }
                // Kauçuk taban (tam y=2.0 çizgisinde!)
                ctx.fillStyle = soleCol;
                ctx.fillRect(-2.6, 1.32, 8.6 * k, 0.72);
                ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
                ctx.fillRect(-2.6, 1.82, 8.6 * k, 0.22);
                ctx.restore();
            }

            ctx.restore();
        }

        // ======================================================================
        // 4. ÜST KIYAFET — GÖVDE (Tişört / Hoodie / Crop / Gömlek / Bomber)
        // ======================================================================
        static _topOuterPath(c, rig, item) {
            const b = rig.body;
            const d = b.torsoDims;
            const ease = item.torsoEase || 0.5;
            const sy = b.sy;
            const hy = b.hy;
            const wy = b.wy;
            const hemY = lerp(sy + 2.0, hy + 2.2, item.hemRatio || 0.96);
            const shY = sy + 1.8;
            const sleeveless = !item.sleeveRatio || item.sleeveRatio <= 0.02;
            const n0 = d.cx + d.nx - d.nb - 0.15;
            const n1 = d.cx + d.nx + d.nb + 0.15;
            const sL = (sleeveless ? d.sL * 0.78 : d.sL) + ease * 0.75;
            const sR = (sleeveless ? d.sR * 0.78 : d.sR) + ease * 0.75;
            const botL = (item.cut === 'crop' ? d.wL : lerp(d.wL, d.hL, 0.72)) + ease * 0.95;
            const botR = (item.cut === 'crop' ? d.wR : lerp(d.wR, d.hR, 0.72)) + ease * 0.95;
            const sag = item.cut === 'crop' ? 0.3 : 0.75;

            c.moveTo(n0, sy);
            c.quadraticCurveTo(d.cx + d.nx, sy + (rig.view === 'back' || rig.view === 'backDiag' ? 0.5 : (sleeveless ? 2.6 : 1.7)), n1, sy);
            c.bezierCurveTo(n1 + 1.4, sy + 0.1, d.cx + sR - 0.4, sy + 0.25, d.cx + sR, shY);
            c.bezierCurveTo(d.cx + sR + 0.2, wy - 2.2, d.cx + botR, (wy + hemY) * 0.5, d.cx + botR, hemY);
            c.quadraticCurveTo(d.cx, hemY + sag, d.cx - botL, hemY);
            c.bezierCurveTo(d.cx - botL, (wy + hemY) * 0.5, d.cx - sL - 0.2, wy - 2.2, d.cx - sL, shY);
            c.bezierCurveTo(d.cx - sL + 0.4, sy + 0.25, n0 - 1.4, sy + 0.1, n0, sy);
            c.closePath();
        }

        static drawTorsoTop(ctx, rig, item) {
            if (!item) return;
            const st = rig.style;
            const b = rig.body;
            const d = b.torsoDims;
            const pal = this._pal(st, item.color, false);
            const v = rig.view;
            const isFront = (v === 'front' || v === 'frontDiag');
            const isBack = (v === 'back' || v === 'backDiag');
            const hemY = lerp(b.sy + 2.0, b.hy + 2.2, item.hemRatio || 0.96);
            const pathFn = c => this._topOuterPath(c, rig, item);

            st.cel(ctx, pathFn, pal.base, pal.shadow, pal.line, 1.35, 0.8, st.lineWidth || 0.75);

            ctx.save();
            ctx.beginPath(); pathFn(ctx); ctx.clip();

            // Yaka detayları
            const nx = d.cx + d.nx;
            if (item.collar === 'crew' || item.collar === 'rib') {
                ctx.strokeStyle = item.accent || pal.deep;
                ctx.lineWidth = 0.8;
                ctx.beginPath();
                ctx.ellipse(nx, b.sy + (isBack ? -0.1 : 0.4), d.nb + 0.45, isBack ? 0.9 : 1.65, 0, 0, Math.PI * 2);
                ctx.stroke();
            } else if (item.collar === 'hood') {
                // Kapüşon yakası + ipler (önden) / katlı kapüşon (arkadan)
                ctx.fillStyle = pal.deep;
                ctx.beginPath();
                ctx.ellipse(nx, b.sy + (isBack ? 1.5 : 0.7), d.nb + 1.5, isBack ? 2.4 : 1.7, 0, 0, Math.PI * 2);
                ctx.fill();
                if (isFront) {
                    const fx = v === 'frontDiag' ? d.cx + 1.1 : d.cx;
                    ctx.strokeStyle = item.accent || '#f8fafc';
                    ctx.lineWidth = 0.55;
                    ctx.beginPath();
                    ctx.moveTo(fx - 1.1, b.sy + 1.6); ctx.lineTo(fx - 1.3, b.sy + 5.6);
                    ctx.moveTo(fx + 1.1, b.sy + 1.6); ctx.lineTo(fx + 1.3, b.sy + 5.2);
                    ctx.stroke();
                }
            } else if (item.collar === 'v_shirt' && isFront) {
                const fx = v === 'frontDiag' ? d.cx + 1.0 : d.cx;
                ctx.strokeStyle = pal.shadow;
                ctx.lineWidth = 0.65;
                ctx.beginPath();
                ctx.moveTo(nx - d.nb, b.sy + 0.2); ctx.lineTo(fx, b.sy + 3.0); ctx.lineTo(nx + d.nb, b.sy + 0.2);
                ctx.stroke();
            }

            // Ön detaylar: fermuar / düğme / kanguru cep
            if (isFront) {
                const fx = v === 'frontDiag' ? d.cx + 1.0 : d.cx;
                if (item.zipper) {
                    ctx.strokeStyle = item.accent || pal.deep;
                    ctx.lineWidth = 0.75;
                    ctx.beginPath(); ctx.moveTo(fx, b.sy + 1.2); ctx.lineTo(fx, hemY + 0.6); ctx.stroke();
                }
                if (item.buttons) {
                    ctx.fillStyle = item.accent || '#475569';
                    for (let i = 0; i < 3; i++) {
                        const by = lerp(b.sy + 3.6, hemY - 1.8, i / 2);
                        ctx.beginPath(); ctx.arc(fx, by, 0.42, 0, Math.PI * 2); ctx.fill();
                    }
                }
                if (item.pocket === 'kangaroo') {
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
                    ctx.strokeStyle = pal.line;
                    ctx.lineWidth = 0.45;
                    ctx.beginPath();
                    ctx.roundRect(fx - 3.6, hemY - 4.0, 7.2, 3.0, 0.9);
                    ctx.fill(); ctx.stroke();
                }
            }

            // Ribana etek ucu (hoodie / bomber / crop — etek kavisine paralel akar)
            if (item.cut === 'hoodie' || item.cut === 'bomber' || item.cut === 'crop') {
                const sag = item.cut === 'crop' ? 0.3 : 0.75;
                const ribH = 1.25;
                ctx.fillStyle = pal.deep;
                ctx.beginPath();
                ctx.moveTo(-35, hemY - ribH);
                ctx.quadraticCurveTo(d.cx, hemY + sag - ribH, 35, hemY - ribH);
                ctx.lineTo(35, hemY + sag + 2.5);
                ctx.lineTo(-35, hemY + sag + 2.5);
                ctx.closePath();
                ctx.fill();
            }

            // Ayna-korumalı ön / arka baskı (↖, ←, ↙ yönlerinde ASLA ters çıkmaz!)
            if (isBack && item.printBack) {
                const bx = v === 'backDiag' ? d.cx - 0.6 : d.cx;
                const by = lerp(b.sy, hemY, 0.52);
                if (item.accent) {
                    ctx.fillStyle = item.accent;
                    ctx.fillRect(bx - 3.6, by - 3.2, 7.2, 1.0);
                }
                _drawUprightText(ctx, rig, item.printBack, bx, by + 0.6, 'bold 5.6px sans-serif', item.accent || '#f8fafc');
            } else if (isFront && item.printFront) {
                const fx = v === 'frontDiag' ? d.cx + 1.1 : d.cx;
                const fy = lerp(b.sy, hemY, 0.44);
                _drawUprightText(ctx, rig, item.printFront, fx, fy, 'bold 4.4px sans-serif', item.accent || '#f8fafc');
            }

            ctx.restore();

            // Ribana/detay sonrası dış konturu tazele (alt kenar çizgisi incelmesin)
            ctx.beginPath(); pathFn(ctx);
            ctx.strokeStyle = pal.line;
            ctx.lineWidth = st.lineWidth || 0.75;
            ctx.stroke();
        }

        // ======================================================================
        // 5. ÜST KIYAFET — KOL YENİ (Kısa / Uzun Kol: shoulder -> elbow -> hand)
        // ======================================================================
        static drawArmSleeve(ctx, rig, arm, item, far) {
            if (!item || !item.sleeveRatio || item.sleeveRatio <= 0.02) return;
            const st = rig.style;
            const aw = rig.body.armW;
            const pal = this._pal(st, item.color, far);
            const ease = item.sleeveEase || 0.6;
            const isShort = item.sleeveRatio <= 0.78;

            const rSh = aw.cap * 0.5 + ease * 0.6;
            const rEl = aw.uw1 * 0.5 + ease * 0.65;
            const rWr = aw.fw1 * 0.5 + (item.cuff ? ease * 0.42 : ease * 0.6);

            const uEnd = isShort ? lerpPt(arm.sh, arm.elbow, Math.min(1.0, item.sleeveRatio)) : arm.elbow;
            const fEnd = isShort ? null : lerpPt(arm.elbow, arm.hand, Math.max(0.2, Math.min(0.95, item.sleeveRatio)));

            const sleevePath = c => {
                _tubePath(c, arm.sh, uEnd, rSh, isShort ? rEl + 0.25 : rEl, true, !isShort, 0.3, 0.2);
                if (fEnd) {
                    _tubePath(c, arm.elbow, fEnd, rEl * 0.98, rWr, true, false, 0.1, 0.2);
                }
            };

            ctx.beginPath(); sleevePath(ctx);
            ctx.strokeStyle = pal.line;
            ctx.lineWidth = (st.lineWidth || 0.72) * 2;
            ctx.stroke();
            st.celN(ctx, [sleevePath], pal.base, pal.shadow, 0.85, 0.55);

            // Kısa kol şeridi veya uzun kol ribana manşet
            ctx.save();
            ctx.beginPath(); sleevePath(ctx); ctx.clip();
            if (isShort && item.accent) {
                const c0 = lerpPt(arm.sh, uEnd, 0.76);
                ctx.fillStyle = item.accent;
                ctx.beginPath();
                _tubePath(ctx, c0, uEnd, rEl + 0.4, rEl + 0.4, false, false, 0, 0.4);
                ctx.fill();
            } else if (fEnd && item.cuff) {
                const c0 = lerpPt(arm.elbow, fEnd, 0.78);
                ctx.fillStyle = pal.deep;
                ctx.beginPath();
                _tubePath(ctx, c0, fEnd, rWr + 0.2, rWr + 0.2, false, false, 0, 0.4);
                ctx.fill();
            }
            ctx.restore();
        }

        // Kısa/uzun kollu üst kıyafetlerde omuz kaynaşması (koltuk altından sonra kontur başlar!)
        static drawShoulderBlend(ctx, rig, arm, item) {
            if (!item || !item.sleeveRatio || item.sleeveRatio <= 0.02) return false;
            const r = rig.body.armW.cap * 0.5 + (item.sleeveEase || 0.6) * 0.55;
            const pathFn = c => this._topOuterPath(c, rig, item);
            ctx.save();
            ctx.beginPath(); pathFn(ctx); ctx.clip();
            ctx.beginPath(); ctx.arc(arm.sh.x, arm.sh.y - 0.4, r, 0, Math.PI * 2); ctx.clip();
            const st = rig.style;
            const pal = this._pal(st, item.color, false);
            st.celN(ctx, [pathFn], pal.base, pal.shadow, 1.35, 0.8);
            ctx.restore();
            return true;
        }
    }

    global.GarmentEngine = GarmentEngine;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = GarmentEngine;
    }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
