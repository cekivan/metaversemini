// public/js/renderers/wardrobe/hairEngine.js
// Evrensel Kafa Sözleşmesi (Universal Head Contract) Üzerinden Çalışan Parametrik Saç Motoru.
// Tüm noktalar rig.head (rx, ry, botY, cx, sway, view) oranlarıyla hesaplanır;
// kafa daralsa, uzasa veya başka bir avatar modeline geçilse bile yeniden çizilmeden cuk oturur.
(function (global) {
    'use strict';

    const lerp = (a, b, t) => a + (b - a) * t;

    const _hairPalCache = new Map();

    class HairEngine {
        static _pal(style, hex) {
            const key = String(hex || '');
            const cached = _hairPalCache.get(key);
            if (cached) return cached;
            const shade = style.shade;
            const lineRaw = shade(hex, -110);
            const m = String(lineRaw).match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
            const line = m
                ? `rgb(${Math.min(82, +m[1])},${Math.min(72, +m[2])},${Math.min(68, +m[3])})`
                : lineRaw;
            const pal = {
                hex,
                base: shade(hex, 0),
                light: shade(hex, 22),
                shadow: shade(hex, -36),
                deep: shade(hex, -58),
                fade: shade(hex, -18, 0.44),
                line,
                groove: shade(hex, -44, 0.72),
                sheen: 'rgba(255, 255, 255, 0.20)'
            };
            if (_hairPalCache.size >= 128) _hairPalCache.clear();
            _hairPalCache.set(key, pal);
            return pal;
        }

        // Kafa-uzayı oran dönüştürücüsü: (u, v) -> piksel (rx, ry ölçekli)
        static _p(h, u, v) {
            return { x: h.cx + u * h.rx, y: v * h.ry };
        }

        // Çizgi + iki tonlu cel gölge (dış kontur altta, iç yüzey temiz)
        static _paintShape(ctx, rig, pathFn, pal, lineW, dx = 1.4, dy = 1.0) {
            const st = rig.style;
            const lw = lineW || (st.lineWidth || 0.75);
            ctx.beginPath();
            pathFn(ctx);
            ctx.strokeStyle = pal.line;
            ctx.lineWidth = lw * 2;
            ctx.stroke();
            st.celN(ctx, [pathFn], pal.base, pal.shadow, dx, dy);
        }

        // Yumuşak parlaklık (kask gibi kalın plastik şerit değil, hafif saç ışığı)
        static _drawSoftGloss(ctx, h, pal, alpha, yOff = -0.70) {
            ctx.save();
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha || 0.18})`;
            ctx.lineWidth = Math.max(0.85, h.rx * 0.11);
            ctx.lineCap = 'round';
            const rx = h.rx * 0.62, ry = h.ry * 0.52;
            ctx.beginPath();
            ctx.ellipse(h.cx - h.rx * 0.08, yOff * h.ry + ry * 0.52, rx, ry, -0.06, Math.PI * 1.15, Math.PI * 1.52);
            ctx.stroke();
            ctx.restore();
        }

        // ======================================================================
        // ANA GİRİŞ: part = 'back' | 'under' | 'over'
        // ======================================================================
        static drawHair(ctx, rig, item, part) {
            if (!rig || !rig.head || !item) return;
            const h = rig.head;
            const v = h.view;
            const pal = this._pal(rig.style, item.color);

            if (part === 'back') {
                // Uzun/katlı arka saç perdesi: önden/çaprazdan/yandan gövdenin arkasında salınır
                if (item.backLength > 0.1 && (v === 'front' || v === 'frontDiag' || v === 'side')) {
                    this._drawBackCurtain(ctx, rig, h, item, pal, false);
                }
                return;
            }

            if (part === 'under') {
                // Kulak/şakak gerisi yumuşak hacim desteği (uzun ve wolf cut saçlarda)
                if (item.sideLocks > 0.25 && (v === 'front' || v === 'frontDiag')) {
                    this._drawUnderVolume(ctx, rig, h, item, pal);
                }
                return;
            }

            if (part !== 'over') return;

            // --- 'over' katmanı: yüzün üstünde, kaşların altında ---
            if (v === 'back' || v === 'backDiag') {
                this._drawBackHeadMass(ctx, rig, h, item, pal);
                return;
            }

            // 1) Fade / undercut kısa yan geçiş (varsa)
            if (item.fadeSides) {
                this._drawFadeSides(ctx, h, pal);
            }

            // 2) Yüzü çerçeveleyen yan tutamlar (wolf cut / uzun dalgalı)
            if (item.sideLocks > 0.1) {
                this._drawSideLocks(ctx, rig, h, item, pal);
            }

            // 3) Üst hacim kubbesi + katmanlı tutam silüeti + perçem
            this._drawCrownAndBangs(ctx, rig, h, item, pal);

            // 4) Özel imza eklentileri (Topuz, İkili Kuyruk, Başörtüsü, Alevli Saç)
            this._drawSignatureExtras(ctx, rig, h, item, pal);
        }

        static _drawSignatureExtras(ctx, rig, h, item, pal) {
            const v = h.view;
            if (item.topBun) {
                const bx = v === 'side' ? h.cx - h.rx * 0.25 : h.cx;
                const by = -h.ry * 1.18;
                const bun = c => c.ellipse(bx, by, h.rx * 0.36, h.ry * 0.30, 0, 0, Math.PI * 2);
                this._paintShape(ctx, rig, bun, pal, 0.65);
                if (item.chopsticks) {
                    ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 0.85;
                    ctx.beginPath();
                    ctx.moveTo(bx - h.rx * 0.52, by + h.ry * 0.16); ctx.lineTo(bx + h.rx * 0.52, by - h.ry * 0.22);
                    ctx.moveTo(bx - h.rx * 0.44, by - h.ry * 0.18); ctx.lineTo(bx + h.rx * 0.48, by + h.ry * 0.16);
                    ctx.stroke();
                }
            }
            if (item.twinTails && v !== 'side') {
                const sw = (h.sway || 0) * h.rx * 0.18;
                const drawTail = (dir) => {
                    const rx = h.cx + dir * h.rx * 1.08;
                    const tPath = c => {
                        c.moveTo(rx, -0.25 * h.ry);
                        c.quadraticCurveTo(rx + dir * h.rx * 0.45, 0.45 * h.ry, rx + dir * h.rx * 0.22 + sw, h.botY + 0.55 * h.ry);
                        c.quadraticCurveTo(rx - dir * h.rx * 0.10 + sw, 0.65 * h.ry, rx - dir * h.rx * 0.12, -0.05 * h.ry);
                        c.closePath();
                    };
                    this._paintShape(ctx, rig, tPath, pal, 0.65);
                    if (item.ribbonColor) {
                        ctx.fillStyle = item.ribbonColor;
                        ctx.beginPath(); ctx.arc(rx, -0.20 * h.ry, h.rx * 0.15, 0, Math.PI * 2); ctx.fill();
                    }
                };
                drawTail(-1);
                drawTail(1);
            }
            if (item.hijab) {
                // Başörtüsü alt boyun/çene örtüsü
                const wrap = c => {
                    c.moveTo(h.cx - h.rx * 1.06, -0.15 * h.ry);
                    c.quadraticCurveTo(h.cx - h.rx * 1.08, h.botY * 1.15, h.cx, h.botY * 1.24);
                    c.quadraticCurveTo(h.cx + h.rx * 1.08, h.botY * 1.15, h.cx + h.rx * 1.06, -0.15 * h.ry);
                    c.lineTo(h.cx + h.rx * 0.88, -0.10 * h.ry);
                    c.quadraticCurveTo(h.cx + h.rx * 0.84, h.botY * 0.88, h.cx, h.botY * 0.94);
                    c.quadraticCurveTo(h.cx - h.rx * 0.84, h.botY * 0.88, h.cx - h.rx * 0.88, -0.10 * h.ry);
                    c.closePath();
                };
                this._paintShape(ctx, rig, wrap, pal, 0.68);
            }
            if (item.flaming) {
                // Canlı alev alan ateş tutamları
                const t = Date.now() / 160;
                for (let i = -2; i <= 2; i++) {
                    const fx = h.cx + i * h.rx * 0.34;
                    const fl = (0.36 + Math.abs(Math.sin(t + i * 1.3)) * 0.24) * h.ry;
                    ctx.fillStyle = (i % 2 === 0) ? '#f97316' : '#ef4444';
                    ctx.beginPath();
                    ctx.moveTo(fx - h.rx * 0.22, -h.ry * 0.88);
                    ctx.quadraticCurveTo(fx + Math.sin(t + i) * 1.4, -h.ry * 1.08 - fl, fx + h.rx * 0.22, -h.ry * 0.88);
                    ctx.closePath();
                    ctx.fill();
                    ctx.fillStyle = '#fef08a';
                    ctx.beginPath();
                    ctx.arc(fx, -h.ry * 0.98 - fl * 0.35, h.rx * 0.10, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        // ======================================================================
        // 1. ARKA SAÇ PERDESİ (Sallanan uzun dalgalar veya katlı wolf ensesi)
        // ======================================================================
        static _drawBackCurtain(ctx, rig, h, item, pal, onTop) {
            const v = h.view;
            const sw = (h.sway || 0) * h.rx * 0.28;
            const len = item.backLength;
            const topY = -0.45 * h.ry;
            const botY = h.botY + (len - 0.35) * h.ry;
            const wL = (v === 'side' ? 1.18 : (v === 'frontDiag' ? 1.16 : 1.18)) * h.rx;
            const wR = (v === 'side' ? 0.32 : (v === 'frontDiag' ? 0.96 : 1.18)) * h.rx;
            const isWolf = item.style === 'wolf_messy';

            const pathFn = c => {
                if (v === 'side') {
                    // Yandan: enseden arkaya (-x) dökülen katlı dalga
                    c.moveTo(h.cx - 0.15 * h.rx, topY);
                    c.bezierCurveTo(h.cx - wL * 0.95, topY + 0.1 * h.ry, h.cx - wL * 1.12, lerp(topY, botY, 0.45), h.cx - wL * 1.05 + sw, botY - 0.16 * h.ry);
                    if (isWolf) {
                        c.lineTo(h.cx - wL * 0.72 + sw, botY + 0.08 * h.ry);
                        c.lineTo(h.cx - wL * 0.48 + sw * 0.8, botY - 0.12 * h.ry);
                        c.lineTo(h.cx - wL * 0.20 + sw * 0.6, botY + 0.06 * h.ry);
                    } else {
                        c.quadraticCurveTo(h.cx - wL * 0.62 + sw, botY + 0.18 * h.ry, h.cx - wL * 0.18 + sw * 0.7, botY - 0.04 * h.ry);
                    }
                    c.quadraticCurveTo(h.cx + 0.15 * h.rx, lerp(topY, botY, 0.55), h.cx - 0.15 * h.rx, topY);
                    c.closePath();
                    return;
                }

                // Front / frontDiag / back / backDiag: omuzlara dökülen dalgalı perde
                const xL = h.cx - wL, xR = h.cx + wR;
                c.moveTo(xL, topY);
                c.bezierCurveTo(xL - 0.08 * h.rx, lerp(topY, botY, 0.42), xL - 0.14 * h.rx + sw * 0.7, lerp(topY, botY, 0.78), xL + 0.06 * h.rx + sw, botY - 0.08 * h.ry);
                if (isWolf) {
                    // Katlı sivri uçlu wolf cut etek ucu
                    c.lineTo(lerp(xL, xR, 0.16) + sw, botY + 0.12 * h.ry);
                    c.lineTo(lerp(xL, xR, 0.30) + sw * 0.9, botY - 0.06 * h.ry);
                    c.lineTo(lerp(xL, xR, 0.50) + sw * 0.8, botY + 0.16 * h.ry);
                    c.lineTo(lerp(xL, xR, 0.70) + sw * 0.9, botY - 0.06 * h.ry);
                    c.lineTo(lerp(xL, xR, 0.84) + sw, botY + 0.12 * h.ry);
                    c.lineTo(xR - 0.06 * h.rx + sw, botY - 0.08 * h.ry);
                } else {
                    // Yumuşak 3 dalgalı uzun saç ucu
                    c.quadraticCurveTo(lerp(xL, xR, 0.25) + sw, botY + 0.18 * h.ry, lerp(xL, xR, 0.50) + sw * 0.85, botY + 0.06 * h.ry);
                    c.quadraticCurveTo(lerp(xL, xR, 0.75) + sw, botY + 0.18 * h.ry, xR - 0.06 * h.rx + sw, botY - 0.08 * h.ry);
                }
                c.bezierCurveTo(xR + 0.14 * h.rx + sw * 0.7, lerp(topY, botY, 0.78), xR + 0.08 * h.rx, lerp(topY, botY, 0.42), xR, topY);
                c.closePath();
            };

            // Önden arka perde biraz daha derin gölgeli (derinlik hissi)
            const pCol = onTop ? pal : {
                base: pal.shadow,
                shadow: pal.deep,
                line: pal.line,
                groove: pal.deep
            };
            this._paintShape(ctx, rig, pathFn, pCol, 0.75, 1.3, 1.0);

            // Dalga olukları
            ctx.save();
            ctx.beginPath(); pathFn(ctx); ctx.clip();
            ctx.strokeStyle = pal.groove;
            ctx.lineWidth = 0.42;
            const cols = v === 'side' ? [-0.72, -0.42] : [-0.68, -0.22, 0.24, 0.68];
            for (const u of cols) {
                const sx = h.cx + u * h.rx;
                ctx.beginPath();
                ctx.moveTo(sx, topY + 0.25 * h.ry);
                ctx.quadraticCurveTo(sx + sw * 0.5 - 0.10 * h.rx, lerp(topY, botY, 0.55), sx + sw * 0.9, botY - 0.06 * h.ry);
                ctx.stroke();
            }
            ctx.restore();
        }

        // ======================================================================
        // 2. KAFATASI ARKASI HAFİF HACİM ('under')
        // ======================================================================
        static _drawUnderVolume(ctx, rig, h, item, pal) {
            const rx = h.rx * item.crownWidth;
            const pathFn = c => {
                c.ellipse(h.cx, -0.15 * h.ry, rx, h.ry * 0.96, 0, 0, Math.PI * 2);
            };
            this._paintShape(ctx, rig, pathFn, { base: pal.shadow, shadow: pal.deep, line: pal.line }, 0.72, 1.1, 0.9);
        }

        // ======================================================================
        // 3. FADE / UNDERCUT YAN GEÇİŞİ (Modern erkek kısa yan)
        // ======================================================================
        static _drawFadeSides(ctx, h, pal) {
            const v = h.view;
            ctx.save();
            if (typeof h.headPath === 'function') {
                ctx.beginPath(); h.headPath(ctx); ctx.clip();
            }
            ctx.fillStyle = pal.fade;
            if (v === 'side') {
                ctx.beginPath();
                ctx.moveTo(h.cx - h.rx * 0.94, -0.18 * h.ry);
                ctx.quadraticCurveTo(h.cx - h.rx * 0.85, 0.42 * h.ry, h.cx - h.rx * 0.45, 0.52 * h.ry);
                ctx.quadraticCurveTo(h.cx - h.rx * 0.18, 0.16 * h.ry, h.cx + h.rx * 0.15, 0.15 * h.ry);
                ctx.lineTo(h.cx + h.rx * 0.25, -0.28 * h.ry);
                ctx.lineTo(h.cx - h.rx * 0.94, -0.28 * h.ry);
                ctx.closePath();
                ctx.fill();
            } else {
                // Şakak favorileri (front / frontDiag)
                const drawSideburn = (sx, w) => {
                    ctx.beginPath();
                    ctx.moveTo(sx - w * 0.5, -0.34 * h.ry);
                    ctx.lineTo(sx + w * 0.5, -0.34 * h.ry);
                    ctx.lineTo(sx + w * 0.35, 0.24 * h.ry);
                    ctx.quadraticCurveTo(sx, 0.32 * h.ry, sx - w * 0.35, 0.20 * h.ry);
                    ctx.closePath();
                    ctx.fill();
                };
                if (v === 'front') {
                    drawSideburn(h.cx - h.rx * 0.92, h.rx * 0.16);
                    drawSideburn(h.cx + h.rx * 0.92, h.rx * 0.16);
                } else if (v === 'frontDiag') {
                    drawSideburn(h.cx - h.rx * 0.88, h.rx * 0.24);
                    drawSideburn(h.cx + h.rx * 0.82, h.rx * 0.12);
                }
            }
            ctx.restore();
        }

        // ======================================================================
        // 4. YÜZÜ ÇERÇEVELEYEN YAN TUTAMLAR (Wolf Cut & Uzun Dalgalı)
        // ======================================================================
        static _drawSideLocks(ctx, rig, h, item, pal) {
            const v = h.view;
            const len = item.sideLocks;
            const sw = (h.sway || 0) * h.rx * 0.12;
            const botY = lerp(0.18 * h.ry, h.botY * 1.06, len);

            const drawLock = (xRoot, dir, widthScale) => {
                const w = h.rx * 0.26 * widthScale;
                const pathFn = c => {
                    c.moveTo(xRoot - w * 0.5, -0.45 * h.ry);
                    c.quadraticCurveTo(xRoot + dir * w * 0.85, lerp(-0.3 * h.ry, botY, 0.45), xRoot + dir * w * 0.25 + sw, botY);
                    c.quadraticCurveTo(xRoot - dir * w * 0.65 + sw * 0.6, lerp(-0.2 * h.ry, botY, 0.72), xRoot - dir * w * 0.45, -0.35 * h.ry);
                    c.closePath();
                };
                this._paintShape(ctx, rig, pathFn, pal, 0.65, 0.8, 0.6);
            };

            if (v === 'front') {
                drawLock(h.cx - h.rx * 0.92, -1, 1.0);
                drawLock(h.cx + h.rx * 0.92, 1, 1.0);
            } else if (v === 'frontDiag') {
                drawLock(h.cx - h.rx * 0.88, -1, 1.15);
                drawLock(h.cx + h.rx * 0.84, 1, 0.72);
            } else if (v === 'side') {
                drawLock(h.cx + h.rx * 0.16, 1, 1.05);
            }
        }

        // ======================================================================
        // 5. ÜST HACİM KUBBESİ + KATMANLI TUTAMLAR + PERÇEM (Ön / Çapraz / Yan)
        // ======================================================================
        static _drawCrownAndBangs(ctx, rig, h, item, pal) {
            const v = h.view;
            const lift = item.crownLift * (h.hasHat ? 0.35 : 1.0);
            const cw = h.hasHat ? Math.min(item.crownWidth, 1.00) : item.crownWidth;
            const topY = -(1.0 + lift) * h.ry;
            const leftX = h.cx - h.rx * cw;
            const rightX = h.cx + h.rx * cw;

            const crownPath = c => {
                if (item.bangStyle === 'quiff') {
                    // Modern Fade & Dalgalı Tepe: sol-arkadan yükselip öne-sağa kıvrılan hacimli tepe tutamı
                    const peakX = v === 'side' ? h.cx + h.rx * 0.52 : (v === 'frontDiag' ? h.cx + h.rx * 0.36 : h.cx + h.rx * 0.18);
                    const startY = v === 'side' ? -0.18 * h.ry : -0.34 * h.ry;
                    const endY = v === 'side' ? -0.32 * h.ry : -0.36 * h.ry;
                    const qL = h.cx - h.rx * cw * 0.96;
                    const qR = h.cx + h.rx * cw * (v === 'side' ? 0.92 : 0.96);

                    c.moveTo(qL, startY);
                    // Sol üst kontur -> tepe dalgası
                    c.bezierCurveTo(h.cx - h.rx * cw * 1.02, -0.95 * h.ry, h.cx - h.rx * 0.55, topY - 0.04 * h.ry, peakX - h.rx * 0.25, topY);
                    // Öne uzanan keskin-yumuşak quiff tutamları
                    c.quadraticCurveTo(peakX + h.rx * 0.28, topY - 0.02 * h.ry, peakX + h.rx * 0.52, topY + 0.24 * h.ry);
                    c.quadraticCurveTo(peakX + h.rx * 0.68, topY + 0.42 * h.ry, qR, endY);
                    // Alın çizgisi (gözlerin üzerinde ferah, sağdan sola dalgalı)
                    if (v === 'side') {
                        c.quadraticCurveTo(h.cx + h.rx * 0.55, -0.45 * h.ry, h.cx + h.rx * 0.28, -0.26 * h.ry);
                        c.quadraticCurveTo(h.cx - h.rx * 0.12, -0.36 * h.ry, h.cx - h.rx * 0.36, -0.16 * h.ry);
                        c.quadraticCurveTo(h.cx - h.rx * 0.68, -0.02 * h.ry, qL, startY);
                    } else {
                        const shift = v === 'frontDiag' ? 0.18 * h.rx : 0;
                        c.quadraticCurveTo(h.cx + h.rx * 0.68 + shift, -0.52 * h.ry, h.cx + h.rx * 0.36 + shift, -0.30 * h.ry);
                        c.quadraticCurveTo(h.cx + h.rx * 0.16 + shift, -0.48 * h.ry, h.cx - h.rx * 0.18 + shift, -0.48 * h.ry);
                        c.quadraticCurveTo(h.cx - h.rx * 0.66, -0.46 * h.ry, qL, startY);
                    }
                    c.closePath();
                    return;
                }

                if (item.bangStyle === 'textured') {
                    // Katlı Wolf Cut: kabarık tutamlı kubbe + alında 4 doğal parçalı tutam
                    const shift = v === 'side' ? 0.42 * h.rx : (v === 'frontDiag' ? 0.18 * h.rx : 0);
                    const lx = v === 'side' ? h.cx - h.rx * 1.06 : leftX;
                    const rx = v === 'side' ? h.cx + h.rx * 0.96 : rightX;
                    c.moveTo(lx, 0.04 * h.ry);
                    c.bezierCurveTo(lx - 0.06 * h.rx, -0.78 * h.ry, h.cx - h.rx * 0.55, topY, h.cx - h.rx * 0.12, topY + 0.03 * h.ry);
                    // Tepe tutam çıkıntısı (kaskı kıran organik silüet!)
                    c.quadraticCurveTo(h.cx + h.rx * 0.06, topY - 0.12 * h.ry, h.cx + h.rx * 0.24, topY + 0.02 * h.ry);
                    c.bezierCurveTo(h.cx + h.rx * 0.66, topY + 0.04 * h.ry, rx + 0.06 * h.rx, -0.76 * h.ry, rx, -0.10 * h.ry);

                    // Parçalı alna düşen tutamlar (kaşın hemen üstünde biter → gözler 100% açık!)
                    if (v === 'side') {
                        c.lineTo(h.cx + h.rx * 0.72, -0.26 * h.ry);
                        c.lineTo(h.cx + h.rx * 0.54, -0.12 * h.ry);
                        c.lineTo(h.cx + h.rx * 0.34, -0.32 * h.ry);
                        c.lineTo(h.cx + h.rx * 0.06, -0.08 * h.ry);
                        c.quadraticCurveTo(h.cx - h.rx * 0.55, 0.22 * h.ry, lx, 0.04 * h.ry);
                    } else {
                        c.lineTo(h.cx + h.rx * 0.72 + shift * 0.4, -0.38 * h.ry);
                        c.lineTo(h.cx + h.rx * 0.48 + shift * 0.5, -0.16 * h.ry);
                        c.lineTo(h.cx + h.rx * 0.28 + shift * 0.6, -0.40 * h.ry);
                        c.lineTo(h.cx + h.rx * 0.04 + shift * 0.6, -0.14 * h.ry);
                        c.lineTo(h.cx - h.rx * 0.18 + shift * 0.5, -0.40 * h.ry);
                        c.lineTo(h.cx - h.rx * 0.46 + shift * 0.4, -0.16 * h.ry);
                        c.lineTo(h.cx - h.rx * 0.72 + shift * 0.2, -0.36 * h.ry);
                        c.lineTo(lx, 0.04 * h.ry);
                    }
                    c.closePath();
                    return;
                }

                // Curtain bangs (Uzun Dalgalı): ortadan zarifçe iki yana açılan yumuşak perde perçem
                const partX = h.cx + (v === 'side' ? 0.32 : (v === 'frontDiag' ? 0.18 : 0)) * h.rx;
                const lx = v === 'side' ? h.cx - h.rx * 1.06 : leftX;
                const rx = v === 'side' ? h.cx + h.rx * 0.94 : rightX;
                c.moveTo(lx, 0.14 * h.ry);
                c.bezierCurveTo(lx - 0.05 * h.rx, -0.78 * h.ry, h.cx - h.rx * 0.52, topY, partX, topY + 0.04 * h.ry);
                c.bezierCurveTo(h.cx + h.rx * 0.52, topY, rx + 0.05 * h.rx, -0.78 * h.ry, rx, v === 'side' ? -0.12 * h.ry : 0.14 * h.ry);
                if (v === 'side') {
                    c.quadraticCurveTo(h.cx + h.rx * 0.62, -0.16 * h.ry, h.cx + h.rx * 0.34, -0.34 * h.ry);
                    c.quadraticCurveTo(h.cx - h.rx * 0.25, 0.18 * h.ry, lx, 0.14 * h.ry);
                } else {
                    c.quadraticCurveTo(h.cx + h.rx * 0.74, -0.16 * h.ry, partX + 0.06 * h.rx, -0.48 * h.ry);
                    c.lineTo(partX, -0.60 * h.ry);
                    c.lineTo(partX - 0.06 * h.rx, -0.48 * h.ry);
                    c.quadraticCurveTo(h.cx - h.rx * 0.74, -0.16 * h.ry, lx, 0.14 * h.ry);
                }
                c.closePath();
            };

            this._paintShape(ctx, rig, crownPath, pal, 0.76, 1.45, 1.05);

            // İç detaylar: tutam çizgileri + yumuşak ışık (kask parlaması yok)
            ctx.save();
            ctx.beginPath(); crownPath(ctx); ctx.clip();
            ctx.strokeStyle = pal.groove;
            ctx.lineWidth = 0.44;
            ctx.lineCap = 'round';
            const shift = v === 'side' ? 0.35 * h.rx : (v === 'frontDiag' ? 0.16 * h.rx : 0);
            if (item.bangStyle === 'quiff') {
                ctx.beginPath();
                ctx.moveTo(h.cx - 0.45 * h.rx, -0.85 * h.ry);
                ctx.quadraticCurveTo(h.cx + 0.05 * h.rx + shift, -0.96 * h.ry, h.cx + 0.50 * h.rx + shift * 0.5, -0.46 * h.ry);
                ctx.moveTo(h.cx - 0.15 * h.rx, -1.06 * h.ry);
                ctx.quadraticCurveTo(h.cx + 0.35 * h.rx + shift * 0.7, -0.94 * h.ry, h.cx + 0.68 * h.rx, -0.42 * h.ry);
                ctx.stroke();
            } else if (item.bangStyle === 'textured') {
                for (const u of [-0.46, -0.06, 0.36]) {
                    ctx.beginPath();
                    ctx.moveTo(h.cx + u * h.rx * 0.6, -0.92 * h.ry);
                    ctx.quadraticCurveTo(h.cx + u * h.rx + shift * 0.3, -0.62 * h.ry, h.cx + u * h.rx + shift * 0.5, -0.22 * h.ry);
                    ctx.stroke();
                }
            } else {
                const px = h.cx + shift;
                ctx.beginPath();
                ctx.moveTo(px, -0.64 * h.ry);
                ctx.quadraticCurveTo(px - 0.38 * h.rx, -0.78 * h.ry, h.cx - 0.78 * h.rx, -0.28 * h.ry);
                ctx.moveTo(px, -0.64 * h.ry);
                ctx.quadraticCurveTo(px + 0.38 * h.rx, -0.78 * h.ry, h.cx + 0.78 * h.rx, -0.28 * h.ry);
                ctx.stroke();
            }
            this._drawSoftGloss(ctx, h, pal, item.gloss, -0.78 - lift * 0.35);
            ctx.restore();
        }

        // ======================================================================
        // 6. ARKA & ARKA-ÇAPRAZ GÖRÜNÜM ('back' | 'backDiag')
        // ======================================================================
        static _drawBackHeadMass(ctx, rig, h, item, pal) {
            const v = h.view;
            const lift = item.crownLift * (h.hasHat ? 0.35 : 1.0);
            const cw = h.hasHat ? Math.min(item.crownWidth, 1.00) : item.crownWidth;
            const topY = -(1.0 + lift) * h.ry;

            // Uzun / wolf saçsa önce sırta inen perdeyi çiz (arka görünümde kafanın/sırtın üstünde!)
            if (item.backLength > 0.1) {
                this._drawBackCurtain(ctx, rig, h, item, pal, true);
            }

            // Üst/ense ana kütlesi
            const lx = h.cx - h.rx * cw;
            const rx = h.cx + h.rx * cw;
            const napeY = item.fadeSides ? 0.36 * h.ry : 0.74 * h.ry;

            const backPath = c => {
                c.moveTo(lx, napeY * 0.55);
                c.bezierCurveTo(lx - 0.04 * h.rx, -0.78 * h.ry, h.cx - 0.52 * h.rx, topY, h.cx, topY + 0.02 * h.ry);
                c.bezierCurveTo(h.cx + 0.52 * h.rx, topY, rx + 0.04 * h.rx, -0.78 * h.ry, rx, napeY * 0.55);
                if (item.fadeSides) {
                    // Temiz fade ense hattı
                    c.quadraticCurveTo(h.cx + 0.65 * h.rx, napeY, h.cx, napeY + 0.06 * h.ry);
                    c.quadraticCurveTo(h.cx - 0.65 * h.rx, napeY, lx, napeY * 0.55);
                } else {
                    c.quadraticCurveTo(h.cx + 0.68 * h.rx, napeY + 0.12 * h.ry, h.cx, napeY + 0.16 * h.ry);
                    c.quadraticCurveTo(h.cx - 0.68 * h.rx, napeY + 0.12 * h.ry, lx, napeY * 0.55);
                }
                c.closePath();
            };

            if (item.fadeSides) {
                // Alt ensede hafif fade gölgesi (kafa hattına kırpılı)
                ctx.save();
                if (typeof h.headPath === 'function') {
                    ctx.beginPath(); h.headPath(ctx); ctx.clip();
                }
                ctx.fillStyle = pal.fade;
                ctx.beginPath();
                ctx.ellipse(h.cx, 0.44 * h.ry, h.rx * 0.86, h.ry * 0.44, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            this._paintShape(ctx, rig, backPath, pal, 0.76, 1.4, 1.0);

            // Arka oluklar + yumuşak tepe ışığı
            ctx.save();
            ctx.beginPath(); backPath(ctx); ctx.clip();
            ctx.strokeStyle = pal.groove;
            ctx.lineWidth = 0.42;
            const shift = v === 'backDiag' ? -0.14 * h.rx : 0;
            for (const u of [-0.45, 0, 0.45]) {
                ctx.beginPath();
                ctx.moveTo(h.cx + u * h.rx * 0.45 + shift, -0.88 * h.ry);
                ctx.quadraticCurveTo(h.cx + u * h.rx + shift, -0.15 * h.ry, h.cx + u * h.rx * 0.85 + shift, napeY);
                ctx.stroke();
            }
            this._drawSoftGloss(ctx, h, pal, item.gloss * 0.85, -0.76 - lift * 0.3);
            ctx.restore();
        }
    }

    global.HairEngine = HairEngine;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = HairEngine;
    }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
