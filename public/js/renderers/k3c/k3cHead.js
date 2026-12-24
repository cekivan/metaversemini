// public/js/renderers/k3c/k3cHead.js
// Karakter 3C — Kendi Kafa Modülü (saçsız / kel taban avatar)
// K2 koduna bağımlı DEĞİL. Saç ileride ayrı bir eşya katmanı olarak bu kafanın üstüne giyilecek.
//
// Kafa yerel koordinatları (K2 saç/şapka eşyaları da aynı çerçeveye oturabilsin diye K2 ile aynı ölçü):
//   kafatası merkezi (0, -2.5), yarıçap 9.8 → tepe y ≈ -12.3, çene y ≈ 7.2
//   boyun kökü (gövde üstü) y = 9.4 + NECK_EXTRA
//   Yüz: gözler ±4.2 / y -2.3, kaşlar y ≈ -6.3, burun y -0.4, ağız y 2.0
//   Sol yönler (left, up-left, down-left) renderer tarafından aynalanır; burada yalnızca sağ yönler çizilir.
//
// İfade: p.expression = 'mutlu' | 'saskin' | 'kizgin' | 'uzgun' | 'utangac' | 'goz_kirp' (boş → nötr)
// Bakış: options.lookAt = { x, y } avatar yerel biriminde.
(function (global) {
    'use strict';

    const NECK_EXTRA = 1.0;
    const PIVOT = 9.4 + NECK_EXTRA;
    const EXPRESSIONS = ['mutlu', 'saskin', 'kizgin', 'uzgun', 'utangac', 'goz_kirp'];

    function shade(hex, amt) {
        if (!hex || hex[0] !== '#') return hex || '#ffd1a4';
        let c = hex.slice(1);
        if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
        const n = parseInt(c, 16);
        if (Number.isNaN(n)) return hex;
        const f = v => Math.max(0, Math.min(255, v + amt));
        return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
    }

    function skinPal(skin) {
        return {
            base: shade(skin, 0),
            light: shade(skin, 16),
            mid: shade(skin, -12),
            shadow: shade(skin, -30),
            deep: shade(skin, -46),
            outline: shade(skin, -60)
        };
    }

    class K3CHead {
        static get EXPRESSIONS() { return EXPRESSIONS.slice(); }
        static get NECK_EXTRA() { return NECK_EXTRA; }

        // ------------------------------------------------------------------
        // ÇERÇEVE & BAKIŞ
        // ------------------------------------------------------------------
        static gaze(pose, options) {
            let lx = pose.lookShiftX || 0;
            let ly = (options && options.lookShiftY) || 0;
            let turn = 0;
            const la = options && options.lookAt;
            if (la && typeof la.x === 'number' && typeof la.y === 'number') {
                const head = pose.bones.head;
                const dx = (pose.isLeft ? -la.x : la.x) - head.x;
                const dy = la.y - head.y;
                const clamp = (v, a) => Math.max(-a, Math.min(a, v));
                lx = clamp(dx / 22, -1.3, 1.3);
                ly = clamp(dy / 30, -0.9, 0.9);
                turn = lx;
            }
            return { lx, ly, turn };
        }

        /**
         * Kafa çerçevesi: boyun kökü (PIVOT) gövdeye SABİT kalır; eğim bu nokta etrafında döner.
         * (Bakışta baş kayması artık tüm boynu değil yalnızca boynun üst ucunu ve kafayı taşır.)
         */
        static enterHeadFrame(ctx, pose, options, gz) {
            const neck = pose.bones.neckBase;
            const headScale = (options && options.headScale) ? options.headScale : 1.0;
            const headTilt = pose.bodyLean * 0.55 + (!pose.isMoving ? (pose.lookShiftX || 0) * 0.016 : 0) + gz.turn * 0.035;
            ctx.translate(neck.x, neck.y - PIVOT);
            if (headTilt !== 0) {
                ctx.translate(0, PIVOT);
                ctx.rotate(headTilt);
                ctx.translate(0, -PIVOT);
            }
            if (headScale !== 1.0) {
                ctx.translate(0, PIVOT);
                ctx.scale(headScale, headScale);
                ctx.translate(0, -PIVOT);
            }
        }

        /**
         * Baş ofseti (boyun tabanına göre): bakış yönüne kayma + yürürken hafif gecikme + nefeste boyun kısalması
         */
        static headOffset(pose, gz) {
            const dx = gz.turn * 0.35;
            // Gövde aşağı yaylandığında baş %18 daha az iner (gecikmeli, yumuşak baş); nefeste omuz kalkar, baş daha az kalkar
            const dy = -(pose.bounceY || 0) * 0.18 - (pose.breathLift || 0) * 0.45;
            return { dx, dy };
        }

        static view(pose) {
            if (pose.isProfile) return 'side';
            if (pose.effFacing === 'down-right') return 'frontDiag';
            if (pose.effFacing === 'up-right') return 'backDiag';
            if (pose.effFacing === 'up') return 'back';
            return 'front';
        }

        // ------------------------------------------------------------------
        // ANA ÇİZİM
        // ------------------------------------------------------------------
        static draw(ctx, pose, p = {}, options = {}) {
            const skin = (p && p.skinColor) || '#ffd1a4';
            const pal = skinPal(skin);
            const isFemale = pose.metrics.isFemale;
            const v = this.view(pose);
            const gz = this.gaze(pose, options);
            const off = this.headOffset(pose, gz);

            // Kıyafet slotları için boyun/yaka çapaları (avatar yerel birimi)
            pose.anchors = pose.anchors || {};
            pose.anchors.neck = this.neckAnchors(pose, off);

            ctx.save();
            this.enterHeadFrame(ctx, pose, options, gz);
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';

            this.drawNeck(ctx, v, pal, isFemale, off);

            ctx.translate(off.dx, off.dy);
            this.drawEars(ctx, v, pal, 'behind');
            this.drawSkull(ctx, v, pal, isFemale);
            this.drawEars(ctx, v, pal, 'front');

            if (v === 'front' || v === 'frontDiag' || v === 'side') {
                const expr = (p && EXPRESSIONS.includes(p.expression)) ? p.expression : '';
                const isAfk = !!(p && p.action === 'afk');
                this.drawFace(ctx, v, pal, expr, pose.blinkProgress || 0, gz.lx, gz.ly, !!(p && p.isTalking), isFemale, isAfk);
            }

            ctx.restore();
            return true;
        }

        // ------------------------------------------------------------------
        // BOYUN ÖLÇÜLERİ (tek kaynak: çizim + yaka çapaları)
        // ------------------------------------------------------------------
        static neckDims(v, isFemale) {
            const tw = isFemale ? 4.4 : 5.6;       // üst genişlik (çene altı)
            const bw = isFemale ? 5.8 : 7.4;       // taban genişliği (trapez gövdede başlar)
            if (v === 'side') {
                return {
                    bottom: PIVOT + 0.2,
                    backBot: isFemale ? -3.4 : -3.9, frontBot: isFemale ? 1.8 : 2.3,
                    backTop: isFemale ? -2.9 : -3.3, frontTop: isFemale ? 3.3 : 3.8,
                    topY: 3.0, throatTopY: 5.0
                };
            }
            if (v === 'frontDiag') {
                // Boyun yüzle birlikte döner: boğaz (+x) tarafı geniş, ense (-x) tarafı dar
                return { bottom: PIVOT + 0.9, lTop: -tw * 0.42 + 0.5, rTop: tw * 0.62 + 0.5, lBot: -bw * 0.45 + 0.4, rBot: bw * 0.55 + 0.4, topY: 3.5 };
            }
            if (v === 'backDiag') {
                return { bottom: PIVOT + 0.9, lTop: -tw * 0.5 - 0.3, rTop: tw * 0.56 - 0.3, lBot: -bw * 0.5 - 0.3, rBot: bw * 0.52 - 0.3, topY: 3.5 };
            }
            const extra = (v === 'back') ? 0.5 : 0;  // ense kasları arkadan biraz daha geniş
            return { bottom: PIVOT + 0.9, lTop: -tw / 2 - extra / 2, rTop: tw / 2 + extra / 2, lBot: -bw / 2 - extra / 2, rBot: bw / 2 + extra / 2, topY: 3.5 };
        }

        /**
         * Yaka/kolye/fular eşyaları için boyun çapaları (avatar yerel birimi, renderer ölçeğinden önce)
         *  base: boyun tabanı ortası (yaka buraya oturur), baseL/baseR: taban kenarları
         *  top: boyun üst ortası (dik yaka/fular üst sınırı), collarY: dik yakanın çıkabileceği en üst y
         */
        static neckAnchors(pose, off = { dx: 0, dy: 0 }) {
            const v = this.view(pose);
            const d = this.neckDims(v, pose.metrics.isFemale);
            const n = pose.bones.neckBase;
            const ox = n.x, oy = n.y - PIVOT;
            let bl, br, tl, tr;
            if (v === 'side') { bl = d.backBot; br = d.frontBot; tl = d.backTop; tr = d.frontTop; }
            else { bl = d.lBot; br = d.rBot; tl = d.lTop; tr = d.rTop; }
            const topY = (v === 'side') ? d.throatTopY : d.topY;
            return {
                view: v,
                base: { x: ox + (bl + br) / 2, y: n.y + 0.4 },
                baseL: { x: ox + bl, y: n.y + 0.4 },
                baseR: { x: ox + br, y: n.y + 0.4 },
                top: { x: ox + (tl + tr) / 2 + off.dx, y: oy + topY + 2.5 + off.dy },
                topHalfW: (tr - tl) / 2,
                baseHalfW: (br - bl) / 2,
                collarY: n.y - 3.2
            };
        }

        // ------------------------------------------------------------------
        // BOYUN
        // ------------------------------------------------------------------
        static drawNeck(ctx, v, pal, isFemale, off = { dx: 0, dy: 0 }) {
            const d = this.neckDims(v, isFemale);
            const ox = off.dx, oy = off.dy;
            const path = new Path2D();
            let xL, xR;
            if (v === 'side') {
                // Profil: ~15° öne eğik; ense kafatası altından (kulak arkası), boğaz çene köşesi altından başlar
                path.moveTo(d.backTop + ox, d.topY + oy);
                path.quadraticCurveTo(d.backBot + 0.1 + ox * 0.4, PIVOT - 2.6, d.backBot, d.bottom);
                path.lineTo(d.frontBot, d.bottom);
                path.quadraticCurveTo(d.frontBot + 0.2 + ox * 0.4, PIVOT - 2.2, d.frontTop + ox, d.throatTopY + oy);
                path.lineTo(0.8 + ox, 3.6 + oy);
                path.closePath();
                xL = d.backBot; xR = d.frontTop;
            } else {
                path.moveTo(d.lTop + ox, d.topY + oy);
                path.quadraticCurveTo(d.lTop - 0.1 + ox * 0.5, PIVOT - 1.6, d.lBot, d.bottom);
                path.lineTo(d.rBot, d.bottom);
                path.quadraticCurveTo(d.rTop + 0.1 + ox * 0.5, PIVOT - 1.6, d.rTop + ox, d.topY + oy);
                path.closePath();
                xL = d.lBot; xR = d.rBot;
            }

            // 1. Temel ten (yukarıdan hafif koyu → tabanda gövde tonuna)
            const g = ctx.createLinearGradient(0, 3, 0, d.bottom);
            g.addColorStop(0, pal.mid);
            g.addColorStop(1, pal.base);
            ctx.fillStyle = g;
            ctx.fill(path);

            ctx.save();
            ctx.clip(path);

            // 2. Işık yönü (gövde/kafa ile aynı: sol-üstten) — sol yan açık, sağ yan koyu
            const lg = ctx.createLinearGradient(xL, 0, xR, 0);
            lg.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
            lg.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
            lg.addColorStop(1, 'rgba(60, 30, 15, 0.16)');
            ctx.fillStyle = lg;
            ctx.fillRect(-12, 0, 24, d.bottom + 1);

            // 3. Çenenin boyna düşen gölgesi: kafatası şeklinin aşağı kaydırılmış kopyası (önden U, çaprazdan asimetrik, yandan çene köşesi altında)
            const back = (v === 'back' || v === 'backDiag');
            const sdx = ox + (v === 'side' ? -0.5 : 0.35);
            [[2.7, back ? 0.08 : 0.10], [1.7, back ? 0.14 : 0.24]].forEach(([dy, a]) => {
                ctx.save();
                ctx.translate(sdx, oy + dy);
                this._skullPath(ctx, v, isFemale);
                ctx.fillStyle = `rgba(80, 36, 14, ${a})`;
                ctx.fill();
                ctx.restore();
            });

            // 4. Anatomi
            const male = !isFemale;
            const muscle = `rgba(120, 58, 26, ${male ? 0.24 : 0.13})`;
            ctx.lineCap = 'round';
            if (v === 'front') {
                // Boyun yan kasları: kulak arkasından köprücük çukuruna inen iki ince çapraz
                ctx.strokeStyle = muscle;
                ctx.lineWidth = 0.42;
                ctx.beginPath();
                ctx.moveTo(d.lTop + 0.5 + ox, 5.0 + oy); ctx.quadraticCurveTo(-1.9 + ox * 0.5, PIVOT - 2.4, -0.8, PIVOT + 0.1);
                ctx.moveTo(d.rTop - 0.5 + ox, 5.0 + oy); ctx.quadraticCurveTo(1.9 + ox * 0.5, PIVOT - 2.4, 0.8, PIVOT + 0.1);
                ctx.stroke();
                if (male) this._adamsApple(ctx, ox * 0.6, 7.7 + oy * 0.5, pal);
            } else if (v === 'frontDiag') {
                ctx.strokeStyle = muscle;
                ctx.lineWidth = 0.42;
                ctx.beginPath();
                // Yakın (-x) taraftaki belirgin kas + boğaz tarafında daha silik olanı
                ctx.moveTo(d.lTop + 0.4 + ox, 4.6 + oy); ctx.quadraticCurveTo(-0.6 + ox * 0.5, PIVOT - 2.6, 0.9, PIVOT + 0.1);
                ctx.stroke();
                ctx.strokeStyle = `rgba(120, 58, 26, ${male ? 0.12 : 0.07})`;
                ctx.beginPath();
                ctx.moveTo(d.rTop - 0.6 + ox, 5.2 + oy); ctx.quadraticCurveTo(2.4 + ox * 0.5, PIVOT - 2.2, 1.5, PIVOT + 0.1);
                ctx.stroke();
                if (male) this._adamsApple(ctx, 1.9 + ox * 0.6, 7.5 + oy * 0.5, pal);
            } else if (v === 'side') {
                if (male) {
                    // Profilde gırtlak boğaz hattında küçük çıkıntı
                    ctx.restore();
                    ctx.save();
                    const ax = d.frontBot + (d.frontTop - d.frontBot) * 0.55 + ox * 0.5;
                    const ay = d.bottom + (d.throatTopY - d.bottom) * 0.55 + oy * 0.5;
                    ctx.fillStyle = pal.base;
                    ctx.beginPath();
                    ctx.ellipse(ax - 0.1, ay, 0.6, 0.85, -0.3, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.strokeStyle = pal.outline;
                    ctx.lineWidth = 0.4;
                    ctx.beginPath();
                    ctx.ellipse(ax - 0.1, ay, 0.6, 0.85, -0.3, -Math.PI * 0.45, Math.PI * 0.45);
                    ctx.stroke();
                    ctx.clip(path);
                }
                // Ense ile omuz arasındaki kas hattı
                ctx.strokeStyle = muscle;
                ctx.lineWidth = 0.4;
                ctx.beginPath();
                ctx.moveTo(-1.6 + ox, 4.6 + oy);
                ctx.quadraticCurveTo(-0.6 + ox * 0.4, PIVOT - 2.0, 0.6, PIVOT);
                ctx.stroke();
            } else {
                // Arkadan: ortada omurga oluğu, iki yanında ense kas kabarıklıkları
                const cx = (v === 'backDiag') ? -0.3 : 0;
                ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
                [-1.25, 1.25].forEach(sx => {
                    ctx.beginPath();
                    ctx.ellipse(cx + sx + ox * 0.5, 6.9 + oy * 0.4, 0.95, 2.6, 0, 0, Math.PI * 2);
                    ctx.fill();
                });
                ctx.strokeStyle = 'rgba(90, 45, 20, 0.16)';
                ctx.lineWidth = 0.4;
                ctx.beginPath();
                ctx.moveTo(cx + ox * 0.8, 4.6 + oy);
                ctx.lineTo(cx + ox * 0.2, PIVOT - 0.4);
                ctx.stroke();
            }
            ctx.restore();

            // 5. Köprücük çukuru (önden/çaprazdan, boyun tabanında küçük V)
            if (v === 'front' || v === 'frontDiag') {
                const nx = (v === 'frontDiag') ? 1.1 : 0;
                ctx.strokeStyle = `rgba(110, 52, 22, ${isFemale ? 0.30 : 0.26})`;
                ctx.lineWidth = 0.42;
                ctx.beginPath();
                ctx.moveTo(nx - 1.0, PIVOT + 0.05);
                ctx.quadraticCurveTo(nx, PIVOT + 0.75, nx + 1.0, PIVOT + 0.05);
                ctx.stroke();
            }

            // 6. Kontur yalnız yan kenarlarda (alt kenar gövdeye karışır)
            ctx.save();
            ctx.beginPath();
            ctx.rect(-12, -2, 24, PIVOT - 0.3 + 2);
            ctx.clip();
            ctx.strokeStyle = pal.outline;
            ctx.lineWidth = 0.45;
            ctx.stroke(path);
            ctx.restore();
        }

        static _adamsApple(ctx, x, y, pal) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.20)';
            ctx.beginPath();
            ctx.ellipse(x, y, 0.65, 0.9, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(90, 45, 20, 0.14)';
            ctx.beginPath();
            ctx.ellipse(x, y + 1.0, 0.7, 0.4, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // ------------------------------------------------------------------
        // KULAKLAR
        // ------------------------------------------------------------------
        static _ear(ctx, x, y, rx, ry, pal, flip) {
            ctx.fillStyle = pal.base;
            ctx.strokeStyle = pal.outline;
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.ellipse(x, y, rx, ry, flip * 0.12, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // İç kıvrım
            ctx.strokeStyle = pal.shadow;
            ctx.lineWidth = 0.55;
            ctx.beginPath();
            ctx.arc(x + flip * 0.25, y + 0.1, Math.min(rx, ry) * 0.52, -Math.PI * 0.45, Math.PI * 0.65);
            ctx.stroke();
            ctx.fillStyle = 'rgba(244, 114, 182, 0.12)';
            ctx.beginPath();
            ctx.ellipse(x + flip * 0.2, y + 0.3, rx * 0.45, ry * 0.5, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        static drawEars(ctx, v, pal, pass) {
            const y = -2.2;
            if (pass === 'behind') {
                if (v === 'front' || v === 'back') {
                    this._ear(ctx, -9.3, y, 2.0, 3.0, pal, -1);
                    this._ear(ctx, 9.3, y, 2.0, 3.0, pal, 1);
                } else if (v === 'frontDiag') {
                    this._ear(ctx, -8.6, y, 1.9, 2.9, pal, -1);   // yakın (karakterin sağ) kulak
                } else if (v === 'backDiag') {
                    this._ear(ctx, 8.6, y, 1.9, 2.9, pal, 1);
                }
            } else if (pass === 'front' && v === 'side') {
                this._ear(ctx, -1.9, y, 2.1, 3.1, pal, -1);      // profilde kulak kafanın ortasında, önde
            }
        }

        // ------------------------------------------------------------------
        // KAFATASI (kel)
        // ------------------------------------------------------------------
        static _skullPath(ctx, v, isFemale) {
            const chinY = isFemale ? 6.9 : 7.3;
            const jaw = isFemale ? 5.2 : 6.0;
            ctx.beginPath();
            if (v === 'side') {
                // Kafatası arkası kulak arkasındaki ense çıkıntısında (≈ -3, 6.8) biter
                ctx.arc(0, -2.5, 9.8, Math.PI * 0.60, Math.PI * 1.5, false);
                ctx.quadraticCurveTo(5.6, -12.0, 7.6, -7.8);       // alın
                ctx.quadraticCurveTo(8.4, -5.6, 8.2, -4.0);        // kaş kemiği
                ctx.lineTo(9.9, -1.6);                              // burun ucu
                ctx.quadraticCurveTo(9.6, -0.5, 8.5, -0.5);         // burun altı
                ctx.quadraticCurveTo(8.7, 1.2, 8.3, 2.4);           // dudaklar
                ctx.quadraticCurveTo(8.0, chinY - 2.2, 6.4, chinY - 1.4); // çene ucu
                // Çene altı geriye-yukarı çene köşesine çıkar → çene/boyun açısı net okunur
                ctx.quadraticCurveTo(4.2, chinY - 0.6, 1.6, 5.3);
                ctx.quadraticCurveTo(0.2, 5.1, -0.8, 5.6);          // çene köşesi → kulak altı
                ctx.closePath();
            } else if (v === 'frontDiag') {
                ctx.arc(0, -2.5, 9.8, Math.PI * 0.96, Math.PI * 0.03, false);
                ctx.bezierCurveTo(9.9, 2.6, jaw + 0.6, chinY - 0.4, 2.2, chinY);   // yüz tarafı (+x)
                ctx.bezierCurveTo(-2.6, chinY + 0.1, -9.6, 3.6, -9.8, -2.5);       // arka yanak (-x)
                ctx.closePath();
            } else if (v === 'backDiag') {
                ctx.arc(0, -2.5, 9.8, Math.PI * 0.97, Math.PI * 0.04, false);
                ctx.bezierCurveTo(9.9, 3.4, 4.4, chinY - 0.2, 0.6, chinY - 0.4);
                ctx.bezierCurveTo(-4.0, chinY - 0.6, -9.7, 2.8, -9.8, -2.5);
                ctx.closePath();
            } else {
                ctx.arc(0, -2.5, 9.8, Math.PI, 0, false);
                ctx.bezierCurveTo(9.9, 2.8, jaw, chinY - 0.2, 0, chinY);
                ctx.bezierCurveTo(-jaw, chinY - 0.2, -9.9, 2.8, -9.8, -2.5);
                ctx.closePath();
            }
        }

        static drawSkull(ctx, v, pal, isFemale) {
            const back = (v === 'back' || v === 'backDiag');
            // Işık sol-üstten: önde yanak/alın aydınlık, arkada kafa arkası yarı gölgede
            const lx = (v === 'side') ? 2.0 : (v === 'frontDiag' ? 1.0 : (back ? -2.5 : -2.6));
            const g = ctx.createRadialGradient(lx, -6.2, 1.0, 0, -2.0, 12.2);
            g.addColorStop(0, pal.light);
            g.addColorStop(0.55, pal.base);
            g.addColorStop(1, back ? pal.shadow : pal.mid);
            this._skullPath(ctx, v, isFemale);
            ctx.fillStyle = g;
            ctx.fill();
            ctx.strokeStyle = pal.outline;
            ctx.lineWidth = 0.6;
            if (back) {
                // Arkadan: kafatasının alt yayında kontur YOK — kafa enseye yumuşak geçer ("sopa üstünde top" görüntüsü biter)
                ctx.save();
                ctx.beginPath();
                ctx.rect(-14, -16, 28, 16 + 2.2);
                ctx.clip();
                this._skullPath(ctx, v, isFemale);
                ctx.stroke();
                ctx.restore();
                this._skullPath(ctx, v, isFemale);
            } else {
                ctx.stroke();
            }

            // Kel tepe parlaması (saçsız tabanın hacmini okutur; saç eşyası bunu kapatır)
            ctx.save();
            this._skullPath(ctx, v, isFemale);
            ctx.clip();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.20)';
            ctx.beginPath();
            const hx = (v === 'side') ? -1.0 : (v === 'frontDiag' ? -1.4 : -2.6);
            ctx.ellipse(hx, -9.6, 3.6, 1.6, -0.25, 0, Math.PI * 2);
            ctx.fill();

            // Çene altı / ense gölgesi
            ctx.fillStyle = 'rgba(60, 30, 15, 0.10)';
            ctx.beginPath();
            if (back) {
                // Ense geçişi: kafatası alt kenarını boyun tonuna eriten yumuşak bant
                ctx.fill();
                const bg = ctx.createLinearGradient(0, 3.0, 0, 7.6);
                // Saydam ucu da aynı tenden (rgba(0,0,0,0) ara tonları karartıyordu)
                bg.addColorStop(0, pal.mid.replace('rgb(', 'rgba(').replace(')', ', 0)'));
                bg.addColorStop(1, pal.mid);
                ctx.fillStyle = bg;
                ctx.beginPath();
                ctx.ellipse(v === 'backDiag' ? -0.3 : 0, 7.2, 5.2, 4.2, 0, 0, Math.PI * 2);
            }
            else if (v === 'side') ctx.ellipse(3.6, 5.9, 3.0, 0.9, -0.2, 0, Math.PI * 2);
            else ctx.ellipse(v === 'frontDiag' ? 0.8 : 0, 7.4, 4.8, 1.6, 0, 0, Math.PI * 2);
            ctx.fill();

            // Yanak dolgunluğu (önden ve çaprazdan çok hafif)
            if (v === 'front' || v === 'frontDiag') {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
                ctx.beginPath();
                ctx.ellipse(v === 'frontDiag' ? -3.6 : -5.0, 1.8, 2.6, 2.0, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // ------------------------------------------------------------------
        // YÜZ (nötr + 6 ifade)
        // ------------------------------------------------------------------
        static drawFace(ctx, v, pal, expr, blink, lx, ly, isTalking, isFemale, isAfk) {
            const ink = '#0f172a';
            ctx.save();

            let eyes, mouth, nose;
            if (v === 'side') {
                eyes = [{ x: 5.7, y: -2.6, s: 0.85, side: 1 }];
                mouth = { x: 7.0, y: 2.1, s: 0.62 };
                nose = null;
            } else if (v === 'frontDiag') {
                eyes = [{ x: -1.6, y: -2.3, s: 1.0, side: -1 }, { x: 4.5, y: -2.2, s: 0.72, side: 1 }];
                mouth = { x: 1.9, y: 2.1, s: 0.88 };
                nose = { x: 2.6, y: -0.3 };
            } else {
                eyes = [{ x: -4.2, y: -2.3, s: 1.0, side: -1 }, { x: 4.2, y: -2.3, s: 1.0, side: 1 }];
                mouth = { x: 0, y: 2.0, s: 1.0 };
                nose = { x: 0, y: -0.3 };
            }

            const eyeKind = isAfk ? 'closed' : ({ mutlu: 'happy', saskin: 'wide', kizgin: 'angry', uzgun: 'sad', utangac: 'happy', goz_kirp: 'normal' }[expr] || 'normal');
            const browKind = { mutlu: 'up', saskin: 'high', kizgin: 'angry', uzgun: 'sad', utangac: 'sad', goz_kirp: 'up' }[expr] || 'flat';
            const neutralMouth = isFemale ? 'lips' : 'smile';
            const mouthKind = isAfk ? 'flat' : ({ mutlu: 'grin', saskin: 'o', kizgin: 'frown', uzgun: 'down', utangac: 'wavy', goz_kirp: 'smirk' }[expr] || neutralMouth);

            // Allık
            const blushA = (expr === 'utangac') ? 0.55 : (isFemale ? 0.26 : (expr === 'mutlu' ? 0.2 : 0.08));
            eyes.forEach(e => {
                const bx = e.x + e.side * 0.6 * e.s;
                ctx.fillStyle = `rgba(244, 114, 182, ${blushA})`;
                ctx.beginPath();
                ctx.ellipse(bx, 0.8, 2.1 * e.s, 1.15, 0, 0, Math.PI * 2);
                ctx.fill();
                if (expr === 'utangac') {
                    ctx.strokeStyle = 'rgba(225, 29, 72, 0.55)';
                    ctx.lineWidth = 0.35;
                    ctx.beginPath();
                    for (let i = -1; i <= 1; i++) {
                        ctx.moveTo(bx + i * 0.9 * e.s - 0.3, 1.3);
                        ctx.lineTo(bx + i * 0.9 * e.s + 0.3, 0.3);
                    }
                    ctx.stroke();
                }
            });

            const blinkClosed = blink > 0.72;
            eyes.forEach(e => {
                let kind = eyeKind;
                if (expr === 'goz_kirp' && e.side === -1) kind = 'closed';
                if (blinkClosed && (kind === 'normal' || kind === 'wide' || kind === 'angry' || kind === 'sad')) kind = 'closed';
                const glx = (expr === 'utangac') ? 0.5 : lx;
                const gly = (expr === 'utangac') ? 0.6 : ly;
                this._eye(ctx, e, kind, glx, gly, isFemale, blink, ink);
                this._brow(ctx, e, browKind, isFemale, isAfk);
            });

            if (nose) {
                ctx.fillStyle = 'rgba(160, 72, 20, 0.22)';
                ctx.beginPath();
                ctx.ellipse(nose.x + lx * 0.3, nose.y, 1.0, 0.7, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
                ctx.beginPath();
                ctx.arc(nose.x + lx * 0.3 - 0.25, nose.y - 0.25, 0.35, 0, Math.PI * 2);
                ctx.fill();
            } else if (v === 'side') {
                ctx.fillStyle = 'rgba(120, 50, 20, 0.35)';
                ctx.beginPath();
                ctx.ellipse(8.9, -0.9, 0.45, 0.3, 0.4, 0, Math.PI * 2);
                ctx.fill();
            }

            const now = Date.now();
            const talkOpen = isTalking ? Math.max(0, Math.sin(now / 105) * 0.65 + Math.sin(now / 175) * 0.35) : 0;
            this._mouth(ctx, mouth, (talkOpen > 0.18) ? 'talk' : mouthKind, talkOpen, isFemale);
            ctx.restore();
        }

        static _eye(ctx, e, kind, lx, ly, isFemale, blink, ink) {
            const s = e.s;
            ctx.save();
            ctx.translate(e.x, e.y);
            ctx.scale(s, 1);
            ctx.strokeStyle = ink;
            ctx.lineCap = 'round';

            if (kind === 'happy') {
                ctx.lineWidth = 1.25 / Math.max(0.7, s);
                ctx.beginPath();
                ctx.arc(0, 0.6, 1.8, Math.PI * 1.12, Math.PI * 1.88);
                ctx.stroke();
            } else if (kind === 'closed') {
                ctx.lineWidth = 1.2 / Math.max(0.7, s);
                ctx.beginPath();
                ctx.arc(0, -1.0, 1.8, Math.PI * 0.18, Math.PI * 0.82);
                ctx.stroke();
                if (isFemale) {
                    ctx.lineWidth = 0.75;
                    ctx.beginPath();
                    ctx.moveTo(e.side * 1.6, -0.1);
                    ctx.lineTo(e.side * 2.4, -0.7);
                    ctx.stroke();
                }
            } else {
                const wide = (kind === 'wide');
                const w = wide ? 4.0 : 3.6;
                const h = wide ? 4.6 : 3.9;
                const open = Math.max(0.1, 1 - blink * 0.92);
                ctx.save();
                ctx.scale(1, open);
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.roundRect(-w / 2, -h / 2, w, h, 1.3);
                ctx.fill();
                ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
                ctx.lineWidth = 0.35;
                ctx.stroke();
                const pw = wide ? 1.7 : 2.4;
                const ph = wide ? 2.1 : 3.0;
                const px = Math.max(-w / 2 + pw / 2, Math.min(w / 2 - pw / 2, lx * 0.8));
                const py = Math.max(-h / 2 + ph / 2, Math.min(h / 2 - ph / 2, 0.15 + ly * 0.6));
                // İris (koyu kahve) + göz bebeği
                ctx.fillStyle = '#3b2412';
                ctx.beginPath();
                ctx.roundRect(px - pw / 2, py - ph / 2, pw, ph, 1.0);
                ctx.fill();
                ctx.fillStyle = ink;
                ctx.beginPath();
                ctx.roundRect(px - pw * 0.32, py - ph * 0.34, pw * 0.64, ph * 0.68, 0.7);
                ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(px - 0.35, py - 0.6, wide ? 0.5 : 0.72, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();

                // Üst kapak çizgisi (göze çerçeve; kızgın/üzgünde eğik)
                const inner = -e.side;
                ctx.strokeStyle = ink;
                ctx.lineWidth = 0.85;
                ctx.beginPath();
                if (kind === 'angry') {
                    ctx.moveTo(inner * (w / 2 + 0.2), -h / 2 * open + 1.3);
                    ctx.lineTo(-inner * (w / 2 + 0.2), -h / 2 * open - 0.1);
                } else if (kind === 'sad') {
                    ctx.moveTo(inner * (w / 2 + 0.2), -h / 2 * open - 0.1);
                    ctx.lineTo(-inner * (w / 2 + 0.2), -h / 2 * open + 1.1);
                } else {
                    ctx.moveTo(-w / 2 - 0.1, -h / 2 * open + 0.5);
                    ctx.quadraticCurveTo(0, -h / 2 * open - 0.5, w / 2 + 0.1, -h / 2 * open + 0.5);
                }
                ctx.stroke();
                if (kind === 'sad') {
                    ctx.fillStyle = 'rgba(125, 211, 252, 0.85)';
                    ctx.beginPath();
                    ctx.ellipse(e.side * 1.2, h / 2 + 0.6, 0.45, 0.7, 0, 0, Math.PI * 2);
                    ctx.fill();
                }
                if (isFemale && open > 0.5) {
                    // Kısa, kalkık dış kirpik (kaşla birleşmez)
                    const ox = e.side * (w / 2 + 0.05);
                    ctx.lineWidth = 0.6;
                    ctx.beginPath();
                    ctx.moveTo(ox, -h / 2 * open + 0.55);
                    ctx.quadraticCurveTo(ox + e.side * 0.6, -h / 2 * open + 0.1, ox + e.side * 0.95, -h / 2 * open - 0.25);
                    ctx.stroke();
                }
            }
            ctx.restore();
        }

        static _brow(ctx, e, kind, isFemale, isAfk) {
            const s = e.s;
            const inner = -e.side;
            const thick = isFemale ? 0.55 : 1.1;
            let yIn = isFemale ? -6.6 : -6.3, yOut = isFemale ? -6.6 : -6.3, lift = isFemale ? 0.35 : 0;
            if (isAfk) { yIn = -5.7; yOut = -5.7; }
            else if (kind === 'up') { yIn = -6.7; yOut = -6.9; }
            else if (kind === 'high') { yIn = -7.7; yOut = -7.6; lift = 0.8; }
            else if (kind === 'angry') { yIn = -5.0; yOut = -6.8; }
            else if (kind === 'sad') { yIn = -7.2; yOut = -5.9; }
            ctx.save();
            ctx.translate(e.x, 0);
            ctx.scale(s, 1);
            ctx.strokeStyle = isFemale ? '#3b2a20' : '#2a1d15';
            ctx.lineWidth = thick;
            ctx.lineCap = 'round';
            ctx.beginPath();
            const xi = inner * 1.5, xo = -inner * (isFemale ? 1.5 : 1.7);
            ctx.moveTo(xi, yIn);
            ctx.quadraticCurveTo((xi + xo) / 2, Math.min(yIn, yOut) - 0.4 - lift, xo, yOut);
            ctx.stroke();
            ctx.restore();
        }

        static _mouth(ctx, mo, kind, talkOpen, isFemale) {
            const lip = isFemale ? '#be185d' : '#8a4a1c';
            ctx.save();
            ctx.translate(mo.x, mo.y);
            ctx.scale(mo.s, 1);
            ctx.strokeStyle = lip;
            ctx.lineWidth = 0.95;
            ctx.lineCap = 'round';
            ctx.beginPath();
            if (kind === 'talk') {
                const w = 1.7 + talkOpen * 1.2, h = 1.0 + talkOpen * 1.4;
                ctx.fillStyle = '#881337';
                ctx.ellipse(0, 0.2, w, h, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.roundRect(-w * 0.6, 0.2 - h * 0.85, w * 1.2, Math.min(0.9, h * 0.5), 0.3);
                ctx.fill();
            } else if (kind === 'grin') {
                ctx.fillStyle = '#7f1d1d';
                ctx.moveTo(-2.4, -0.3);
                ctx.quadraticCurveTo(0, -0.6, 2.4, -0.3);
                ctx.quadraticCurveTo(2.0, 2.8, 0, 2.9);
                ctx.quadraticCurveTo(-2.0, 2.8, -2.4, -0.3);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.roundRect(-1.7, -0.25, 3.4, 0.8, 0.3);
                ctx.fill();
                ctx.fillStyle = '#f472b6';
                ctx.beginPath();
                ctx.ellipse(0, 2.1, 1.1, 0.6, 0, 0, Math.PI * 2);
                ctx.fill();
            } else if (kind === 'o') {
                ctx.fillStyle = '#7f1d1d';
                ctx.ellipse(0, 0.6, 1.1, 1.45, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            } else if (kind === 'frown') {
                ctx.moveTo(-2.0, 1.4);
                ctx.quadraticCurveTo(0, -0.4, 2.0, 1.4);
                ctx.stroke();
            } else if (kind === 'down') {
                ctx.moveTo(-1.6, 1.3);
                ctx.quadraticCurveTo(0, 0.1, 1.6, 1.3);
                ctx.stroke();
            } else if (kind === 'wavy') {
                ctx.moveTo(-1.6, 0.4);
                ctx.quadraticCurveTo(-0.8, -0.2, 0, 0.4);
                ctx.quadraticCurveTo(0.8, 1.0, 1.6, 0.4);
                ctx.stroke();
            } else if (kind === 'smirk') {
                ctx.moveTo(-1.6, 0.3);
                ctx.quadraticCurveTo(0.4, 1.3, 2.2, -0.5);
                ctx.stroke();
            } else if (kind === 'flat') {
                ctx.moveTo(-1.5, 0.3);
                ctx.lineTo(1.5, 0.3);
                ctx.stroke();
            } else if (kind === 'lips') {
                // Kadın nötr: cupid's bow üst dudak + dolgun alt dudak
                ctx.lineWidth = 0.85;
                ctx.moveTo(-1.8, 0.1);
                ctx.quadraticCurveTo(-0.9, -0.3, 0, 0.0);
                ctx.quadraticCurveTo(0.9, -0.3, 1.8, 0.1);
                ctx.stroke();
                ctx.fillStyle = 'rgba(236, 72, 153, 0.42)';
                ctx.beginPath();
                ctx.ellipse(0, 0.8, 1.4, 0.7, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
                ctx.beginPath();
                ctx.ellipse(0.3, 0.7, 0.5, 0.22, -0.1, 0, Math.PI * 2);
                ctx.fill();
            } else {
                // Erkek nötr: hafif tebessüm
                ctx.arc(0, -0.9, 2.2, 0.3, Math.PI - 0.3);
                ctx.stroke();
            }
            ctx.restore();
        }
    }

    global.K3CHead = K3CHead;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = K3CHead;
    }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
