// public/js/renderers/k3/k3BaseBody.js
// Karakter 3 — Kıyafetsiz Temel Anatomik Manken Çizicisi (Faz 2)
// Tüm uzuvlar K3CSkeleton.computePose() tarafından üretilen kemik koordinatlarından beslenir.
(function (global) {
    'use strict';

    class K3CBaseBody {
        static shadeHex(hex, amount) {
            if (!hex || typeof hex !== 'string' || hex[0] !== '#') return hex || '#ffd1a4';
            let c = hex.slice(1);
            if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
            const num = parseInt(c, 16);
            if (Number.isNaN(num)) return hex;
            const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
            const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
            const b = Math.max(0, Math.min(255, (num & 255) + amount));
            return `rgb(${r},${g},${b})`;
        }

        static getSkinPalette(skinColor = '#ffd1a4', isFar = false) {
            // K3C: Uzak uzuv paleti de hex'ten türetilir (eski hali rgb() üstüne gölge uygulayamadığı için düz renk kalıyordu)
            const d = isFar ? -22 : 0;
            return {
                base: this.shadeHex(skinColor, d),
                light: this.shadeHex(skinColor, d + 14),
                mid: this.shadeHex(skinColor, d - 12),
                shadow: this.shadeHex(skinColor, d - 30),
                outline: this.shadeHex(skinColor, d - 50)
            };
        }

        /**
         * İki nokta (A -> B) arasına yumuşak konik 3D hacimli anatomik kapsül çizer (sıfır eklem boşluğu!)
         */
        static drawTaperedSegment(ctx, ax, ay, bx, by, wStart, wEnd, pal, capStart = true, capEnd = true, isBackLight = false) {
            const dx = bx - ax;
            const dy = by - ay;
            const len = Math.hypot(dx, dy);
            if (len < 0.05) return;
            const angle = Math.atan2(dy, dx);
            const r0 = wStart * 0.5;
            const r1 = wEnd * 0.5;

            ctx.save();
            ctx.translate(ax, ay);
            ctx.rotate(angle);

            // Silindirik 3D hacim gradyanı (üst/ön ışık -> alt/arka gölge)
            const grad = ctx.createLinearGradient(0, -r0, 0, r0);
            if (isBackLight) {
                grad.addColorStop(0, pal.mid);
                grad.addColorStop(0.55, pal.base);
                grad.addColorStop(1, pal.light);
            } else {
                grad.addColorStop(0, pal.light);
                grad.addColorStop(0.45, pal.base);
                grad.addColorStop(1, pal.shadow);
            }

            ctx.fillStyle = grad;
            ctx.beginPath();
            if (capStart) {
                ctx.arc(0, 0, r0, Math.PI * 0.5, -Math.PI * 0.5, false);
            } else {
                ctx.moveTo(0, r0);
                ctx.lineTo(0, -r0);
            }
            ctx.lineTo(len, -r1);
            if (capEnd) {
                ctx.arc(len, 0, r1, -Math.PI * 0.5, Math.PI * 0.5, false);
            } else {
                ctx.lineTo(len, r1);
            }
            ctx.closePath();
            ctx.fill();

            // İnce anatomik kontur çizgisi
            ctx.strokeStyle = 'rgba(30, 20, 15, 0.24)';
            ctx.lineWidth = 0.55;
            ctx.stroke();

            ctx.restore();
        }

        /**
         * K3C: Konik kapsül yolu (dönüşümsüz, doğrudan dünya koordinatında — ortak gradyan kaymasın diye)
         */
        static _capsulePath(ctx, ax, ay, bx, by, r0, r1) {
            const ang = Math.atan2(by - ay, bx - ax);
            const h = Math.PI * 0.5;
            ctx.beginPath();
            ctx.arc(ax, ay, r0, ang + h, ang + h * 3, false);
            ctx.lineTo(bx + Math.cos(ang - h) * r1, by + Math.sin(ang - h) * r1);
            ctx.arc(bx, by, r1, ang - h, ang + h, false);
            ctx.closePath();
        }

        /**
         * K3C: Boğumsuz (eklem çizgisi görünmeyen) tek parça uzuv.
         * Önce tüm parçalar opak kontur rengiyle biraz geniş çizilir, sonra aynı tek gradyanla doldurulur;
         * böylece dirsek/dizde iç çizgi kalmaz, yalnızca dış silüette ince kontur görünür.
         */
        static drawSmoothLimb(ctx, a, b, c, rA, rB, rC, pal, isBackLight = false) {
            const ex = c.x - a.x, ey = c.y - a.y;
            const L = Math.hypot(ex, ey) || 1;
            const nx = -ey / L, ny = ex / L;
            const R = Math.max(rA, rB) + 0.2;
            const grad = ctx.createLinearGradient(b.x - nx * R, b.y - ny * R, b.x + nx * R, b.y + ny * R);
            if (isBackLight) {
                grad.addColorStop(0, pal.light);
                grad.addColorStop(0.5, pal.base);
                grad.addColorStop(1, pal.mid);
            } else {
                grad.addColorStop(0, pal.shadow);
                grad.addColorStop(0.55, pal.base);
                grad.addColorStop(1, pal.light);
            }
            const o = 0.5;
            const pass = (fill, pad) => {
                ctx.fillStyle = fill;
                this._capsulePath(ctx, a.x, a.y, b.x, b.y, rA + pad, rB + pad); ctx.fill();
                this._capsulePath(ctx, b.x, b.y, c.x, c.y, rB + pad, rC + pad); ctx.fill();
                ctx.beginPath(); ctx.arc(b.x, b.y, rB + pad, 0, Math.PI * 2); ctx.fill();
            };
            pass(pal.outline, o);
            pass(grad, 0);
        }

        /**
         * Zemin Temas Gölgesi (İki katmanlı ambient + core shadow)
         */
        static drawGroundShadow(ctx, pose) {
            const gy = pose.metrics.groundY;
            const lift = Math.max(0, -pose.bounceY);
            const rx = pose.isSitting ? 10.5 : Math.max(8.5, 12.2 - lift * 0.5);
            const ry = pose.isSitting ? 4.0 : Math.max(3.1, 4.4 - lift * 0.16);
            const offsetX = (pose.isSitting && (pose.effFacing === 'down-right' || pose.effFacing === 'right')) ? 2.4 : 0;

            ctx.save();
            // Geniş yumuşak dış gölge
            ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
            ctx.beginPath();
            ctx.ellipse(offsetX, gy + 0.5, rx * 1.18, ry * 1.18, 0, 0, Math.PI * 2);
            ctx.fill();

            // Sıkı temas çekirdek gölgesi
            ctx.fillStyle = 'rgba(15, 23, 42, 0.30)';
            ctx.beginPath();
            ctx.ellipse(offsetX, gy + 0.3, rx * 0.82, ry * 0.78, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        /**
         * 2 Segmentli Anatomik Bacak (Kalça -> Diz -> Bilek -> Çıplak Ayak)
         */
        static drawLeg(ctx, bone, pose, skinColor, options = {}) {
            const m = pose.metrics;
            const pal = this.getSkinPalette(skinColor, bone.isFar);
            const ds = bone.depthScale || 1.0;

            const thighW = m.thighW * ds;
            const kneeW = m.kneeW * ds;
            const ankleW = m.ankleW * ds;

            ctx.save();
            // K3C: Uyluk + diz + kaval tek parça, boğumsuz (diz yalnızca iskelette var)
            this.drawSmoothLimb(ctx, bone.root, bone.mid, bone.end, thighW * 0.5, kneeW * 0.47, ankleW * 0.5, pal, pose.isBack);

            // Anatomik Çıplak Ayak (Bileğe %100 perçinli, dengelenmiş taban açısı!)
            this.drawBareFoot(ctx, bone, pose, pal);
            ctx.restore();
        }

        static drawBareFoot(ctx, bone, pose, pal) {
            const m = pose.metrics;
            const ds = bone.depthScale || 1.0;
            const fLen = m.footLen * ds;
            const fH = m.footH * ds;

            ctx.save();
            ctx.translate(bone.end.x, bone.end.y);
            ctx.rotate(bone.endWorldAngle);

            ctx.fillStyle = pal.base;
            ctx.strokeStyle = 'rgba(30, 20, 15, 0.28)';
            ctx.lineWidth = 0.55;

            ctx.beginPath();
            if (pose.isProfile || pose.isDiagonal) {
                // Yandan / 3/4 Çapraz Ayak (Topuk -> Kemer -> Burun)
                const heelX = -fLen * 0.30;
                const toeX = fLen * 0.72;
                ctx.moveTo(heelX, -0.4);
                ctx.lineTo(1.2, -0.4);
                ctx.quadraticCurveTo(toeX * 0.65, 0.2, toeX, fH * 0.55);
                ctx.quadraticCurveTo(toeX + 0.3, fH, toeX - 1.2, fH);
                ctx.lineTo(heelX + 0.4, fH);
                ctx.quadraticCurveTo(heelX - 0.5, fH * 0.7, heelX, -0.4);
            } else if (pose.isBack) {
                // Tam Arka: topuk görünür (yuvarlak topuk + bilekten inen aşil hattı)
                const w = m.ankleW * 1.36 * ds;
                ctx.moveTo(-w * 0.42, -0.4);
                ctx.lineTo(w * 0.42, -0.4);
                ctx.quadraticCurveTo(w * 0.62, fH * 0.55, w * 0.46, fH);
                ctx.lineTo(-w * 0.46, fH);
                ctx.quadraticCurveTo(-w * 0.62, fH * 0.55, -w * 0.42, -0.4);
            } else {
                // K3C Tam Ön: bilekten genişleyen ayak sırtı + yuvarlak parmak ucu (kameraya doğru)
                const w = m.ankleW * 1.62 * ds;
                ctx.moveTo(-w * 0.34, -0.4);
                ctx.lineTo(w * 0.34, -0.4);
                ctx.quadraticCurveTo(w * 0.52, fH * 0.35, w * 0.52, fH * 0.72);
                ctx.quadraticCurveTo(w * 0.5, fH + 0.35, 0, fH + 0.35);
                ctx.quadraticCurveTo(-w * 0.5, fH + 0.35, -w * 0.52, fH * 0.72);
                ctx.quadraticCurveTo(-w * 0.52, fH * 0.35, -w * 0.34, -0.4);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // K3C: Parmak ucu ışığı / ayak bileği kemiği
            if (!pose.isBack) {
                ctx.fillStyle = pal.light;
                ctx.beginPath();
                if (pose.isProfile || pose.isDiagonal) ctx.ellipse(fLen * 0.42, fH * 0.45, fLen * 0.16, fH * 0.2, 0.3, 0, Math.PI * 2);
                else ctx.ellipse(0, fH * 0.62, m.ankleW * 0.42 * ds, fH * 0.17, 0, 0, Math.PI * 2);
                ctx.fill();
            }

            // Taban alt gölgesi (ayak zemine sağlam basar)
            ctx.fillStyle = pal.shadow;
            if (pose.isProfile || pose.isDiagonal) {
                ctx.fillRect(-fLen * 0.26, fH - 0.55, fLen * 0.92, 0.55);
            } else {
                const w = m.ankleW * 1.38 * ds;
                ctx.fillRect(-w * 0.5, fH - 0.5, w, 0.5);
            }
            ctx.restore();
        }

        /**
         * 2 Segmentli Anatomik Kol (Omuz -> Dirsek -> Bilek -> El)
         */
        static drawArm(ctx, bone, pose, skinColor) {
            const m = pose.metrics;
            const pal = this.getSkinPalette(skinColor, bone.isFar);
            const ds = bone.depthScale || 1.0;

            const uW = m.upperArmW * ds;
            const eW = m.elbowW * ds;
            const wW = m.wristW * ds;

            ctx.save();
            // K3C: Üst kol + dirsek + ön kol tek parça, boğumsuz
            this.drawSmoothLimb(ctx, bone.root, bone.mid, bone.end, uW * 0.5, eW * 0.47, wW * 0.5, pal, pose.isBack);

            // K3C: Eldiven tipi okunaklı el (avuç + başparmak + parmak çizgisi) — eşya tutma/el sallama için
            ctx.translate(bone.end.x, bone.end.y);
            ctx.rotate(bone.endWorldAngle);

            const handR = wW * 0.95;
            // Başparmak: yandan/çaprazda ileri (+X), önden vücut dışına doğru; arkadan bakışta gizli
            const side = (pose.isProfile || pose.isDiagonal) ? 1 : (bone.root.x < 0 ? -1 : 1);
            const thumbX = side * handR * 0.78;
            ctx.strokeStyle = pal.outline;
            ctx.lineWidth = 0.5;
            if (!pose.isBack) {
                ctx.fillStyle = pal.mid;
                ctx.beginPath();
                ctx.ellipse(thumbX, handR * 0.55, handR * 0.34, handR * 0.6, side * 0.45, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
            const hg = ctx.createLinearGradient(-handR, 0, handR, 0);
            hg.addColorStop(0, pal.light);
            hg.addColorStop(1, pal.mid);
            ctx.fillStyle = hg;
            ctx.beginPath();
            ctx.moveTo(-handR * 0.72, -0.2);
            ctx.lineTo(handR * 0.72, -0.2);
            ctx.quadraticCurveTo(handR * 0.98, handR * 0.9, handR * 0.72, handR * 1.75);
            ctx.quadraticCurveTo(0, handR * 2.15, -handR * 0.72, handR * 1.75);
            ctx.quadraticCurveTo(-handR * 0.98, handR * 0.9, -handR * 0.72, -0.2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Parmak ayrım çizgisi (çok ince)
            ctx.strokeStyle = 'rgba(90, 50, 30, 0.28)';
            ctx.lineWidth = 0.32;
            ctx.beginPath();
            ctx.moveTo(-handR * 0.62, handR * 1.12);
            ctx.quadraticCurveTo(0, handR * 1.32, handR * 0.62, handR * 1.12);
            ctx.stroke();

            ctx.restore();
        }

        /**
         * Pelvis / Kalça Bloğu (İsteğe bağlı nötr temel içlik şortu ile)
         */
        static drawPelvis(ctx, pose, skinColor, options = {}) {
            const m = pose.metrics;
            const showBasewear = (options.showBasewear !== false);
            const pal = this.getSkinPalette(skinColor, false);
            const p = pose.bones.pelvis;

            ctx.save();
            ctx.translate(p.x, p.y);
            if (pose.pelvisTilt) ctx.rotate(pose.pelvisTilt); // K3C: yürüyüş/ağırlık aktarma kalça eğimi

            let halfW;
            if (pose.isProfile) halfW = m.isFemale ? 4.3 : 4.6;
            else if (pose.isDiagonal) halfW = m.hipHalfW * 0.96;
            else halfW = m.hipHalfW;

            const topW = halfW * (m.isFemale ? 0.84 : 0.94);
            const grad = ctx.createLinearGradient(-halfW, 0, halfW, 0);
            grad.addColorStop(0, pose.isBack ? pal.mid : pal.light);
            grad.addColorStop(0.5, pal.base);
            grad.addColorStop(1, pose.isBack ? pal.light : pal.shadow);

            // Anatomik Kalça Silüeti
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(-topW, -2.6);
            ctx.lineTo(topW, -2.6);
            ctx.quadraticCurveTo(halfW + 0.5, 0.4, halfW * 0.86, 3.0);
            ctx.quadraticCurveTo(0, 3.8, -halfW * 0.86, 3.0);
            ctx.quadraticCurveTo(-halfW - 0.5, 0.4, -topW, -2.6);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(30, 20, 15, 0.22)';
            ctx.lineWidth = 0.55;
            ctx.stroke();

            // Nötr Temel İçlik Şortu (Manken estetiği için — Saf Anatomi modunda kapatılabilir)
            if (showBasewear) {
                const wearGrad = ctx.createLinearGradient(-halfW, -2.4, halfW, 3.2);
                wearGrad.addColorStop(0, '#475569');
                wearGrad.addColorStop(0.5, '#334155');
                wearGrad.addColorStop(1, '#1e293b');
                ctx.fillStyle = wearGrad;
                ctx.beginPath();
                ctx.moveTo(-topW - 0.1, -2.4);
                ctx.lineTo(topW + 0.1, -2.4);
                ctx.quadraticCurveTo(halfW + 0.55, 0.4, halfW * 0.92, 3.1);
                ctx.lineTo(1.2, 3.3);
                ctx.lineTo(0, 2.2);
                ctx.lineTo(-1.2, 3.3);
                ctx.lineTo(-halfW * 0.92, 3.1);
                ctx.quadraticCurveTo(-halfW - 0.55, 0.4, -topW - 0.1, -2.4);
                ctx.closePath();
                ctx.fill();

                // İnce lastik bel bandı
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(-topW - 0.1, -2.5, (topW + 0.1) * 2, 1.15);
                ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
                ctx.fillRect(-topW + 0.4, -2.2, (topW - 0.4) * 2, 0.35);
            }
            ctx.restore();
        }

        /**
         * Anatomik Gövde (Omuz -> Göğüs -> Bel -> Kalça, Erkek/Kadın farklı hatlar + isteğe bağlı atlet/spor üstü)
         */
        static drawTorso(ctx, pose, skinColor, options = {}) {
            const m = pose.metrics;
            const showBasewear = (options.showBasewear !== false);
            const pal = this.getSkinPalette(skinColor, false);
            const p = pose.bones.pelvis;

            ctx.save();
            ctx.translate(p.x, p.y);
            if (pose.bodyLean) ctx.rotate(pose.bodyLean);
            if (pose.breathScaleX !== 1.0) ctx.scale(pose.breathScaleX, 1.0);
            ctx.translate(0, -m.pelvisY);

            const topY = m.torsoTopY;
            const waistY = m.waistY;
            const botY = m.pelvisY - 1.6;

            let leftChest, rightChest, leftWaist, rightWaist;
            if (pose.isProfile) {
                leftChest = m.isFemale ? -3.8 : -4.4;
                rightChest = m.isFemale ? 4.5 : 5.0;
                leftWaist = m.isFemale ? -3.0 : -3.8;
                rightWaist = m.isFemale ? 3.5 : 4.2;
            } else if (pose.isDiagonal) {
                if (pose.isBack) {
                    // 3/4 Arka Sağ Çapraz: sağ omuz (+X) yakın & hafif geniş
                    leftChest = -m.chestW * 0.44;
                    rightChest = m.chestW * 0.52;
                    leftWaist = -m.waistW * 0.44;
                    rightWaist = m.waistW * 0.50;
                } else {
                    // 3/4 Ön Sağ Çapraz: sol ekran (-X) yakın & hafif geniş
                    leftChest = -m.chestW * 0.52;
                    rightChest = m.chestW * 0.44;
                    leftWaist = -m.waistW * 0.50;
                    rightWaist = m.waistW * 0.44;
                }
            } else {
                leftChest = -m.chestW * 0.50;
                rightChest = m.chestW * 0.50;
                leftWaist = -m.waistW * 0.50;
                rightWaist = m.waistW * 0.50;
            }

            const grad = ctx.createLinearGradient(leftChest, topY, rightChest, botY);
            if (pose.isBack) {
                grad.addColorStop(0, pal.mid);
                grad.addColorStop(0.55, pal.base);
                grad.addColorStop(1, pal.light);
            } else {
                grad.addColorStop(0, pal.light);
                grad.addColorStop(0.5, pal.base);
                grad.addColorStop(1, pal.shadow);
            }

            // 1. Anatomik Gövde Silüeti
            ctx.fillStyle = grad;
            ctx.beginPath();
            // K3C Trapez: boyun kökünden omuz başlarına dışbükey eğim (erkekte yüksek/belirgin, kadında alçak/yumuşak)
            const trapH = m.isFemale ? 0.75 : 1.3;          // boyun kökünün omuz çizgisinden yüksekliği
            const trapBulge = m.isFemale ? 0.15 : 0.55;     // kas dolgunluğu
            const nkx = m.neckW * 0.62;
            ctx.moveTo(leftWaist * 1.04, botY);
            ctx.quadraticCurveTo(leftWaist, waistY, leftChest, topY + 2.0);
            ctx.bezierCurveTo(leftChest * 0.86, topY + 0.6, leftChest * 0.55, topY - trapBulge - 0.2, -nkx, topY - trapH);
            ctx.lineTo(nkx, topY - trapH);
            ctx.bezierCurveTo(rightChest * 0.55, topY - trapBulge - 0.2, rightChest * 0.86, topY + 0.6, rightChest, topY + 2.0);
            ctx.quadraticCurveTo(rightWaist, waistY, rightWaist * 1.04, botY);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = 'rgba(30, 20, 15, 0.24)';
            ctx.lineWidth = 0.55;
            ctx.stroke();

            // 2. Hafif Anatomik Hatlar (Köprücük / Omurga / Göbek rehberi — Saf Manken modunda çok net!)
            ctx.strokeStyle = 'rgba(120, 72, 48, 0.20)';
            ctx.lineWidth = 0.55;
            if (pose.isBack) {
                // Hafif sırt orta omurga çizgisi
                ctx.beginPath();
                ctx.moveTo(pose.isDiagonal ? 0.8 : 0, topY + 1.2);
                ctx.lineTo(pose.isDiagonal ? 0.5 : 0, botY - 0.8);
                ctx.stroke();
            } else if (!pose.isProfile) {
                // Köprücük kemiği vurgusu
                const cx = pose.isDiagonal ? -0.6 : 0;
                ctx.beginPath();
                ctx.moveTo(cx - 3.2, topY + 1.4);
                ctx.quadraticCurveTo(cx, topY + 2.2, cx + 3.2, topY + 1.4);
                ctx.stroke();
            }

            // 3. Nötr Temel İçlik Üstü (Erkek: atlet, Kadın: spor büstiyer — Saf Anatomi modunda gizlenebilir)
            if (showBasewear) {
                const wearGrad = ctx.createLinearGradient(leftChest, topY, rightChest, botY);
                wearGrad.addColorStop(0, '#475569');
                wearGrad.addColorStop(0.5, '#334155');
                wearGrad.addColorStop(1, '#1e293b');
                ctx.fillStyle = wearGrad;

                const topBottomY = m.isFemale ? (waistY - 1.2) : (botY - 0.2);
                const tLeftBot = m.isFemale ? (leftWaist * 1.03) : (leftWaist * 1.04);
                const tRightBot = m.isFemale ? (rightWaist * 1.03) : (rightWaist * 1.04);

                ctx.beginPath();
                ctx.moveTo(tLeftBot, topBottomY);
                ctx.quadraticCurveTo(leftWaist * 1.01, (topBottomY + topY) * 0.55, leftChest * 0.88, topY + 2.2);
                // Omuz askısı sol
                ctx.lineTo(leftChest * 0.56, topY + 0.1);
                ctx.lineTo(leftChest * 0.36, topY + 0.1);
                // Yaka oyuntusu
                const neckDrop = pose.isBack ? (topY + 1.6) : (topY + 2.9);
                ctx.quadraticCurveTo(0, neckDrop, rightChest * 0.36, topY + 0.1);
                // Omuz askısı sağ
                ctx.lineTo(rightChest * 0.56, topY + 0.1);
                ctx.lineTo(rightChest * 0.88, topY + 2.2);
                ctx.quadraticCurveTo(rightWaist * 1.01, (topBottomY + topY) * 0.55, tRightBot, topBottomY);
                ctx.closePath();
                ctx.fill();

                // K3C: Hafif göğüs hacmi (önden/çaprazda) — kadında büstiyer kavisi, erkekte göğüs kası gölgesi
                if (!pose.isBack && !pose.isProfile) {
                    const cx0 = pose.isDiagonal ? -0.7 : 0;
                    const sep = m.isFemale ? 2.5 : 3.1;
                    const cy0 = topY + (m.isFemale ? 4.4 : 3.9);
                    ctx.strokeStyle = m.isFemale ? 'rgba(15, 23, 42, 0.45)' : 'rgba(15, 23, 42, 0.30)';
                    ctx.lineWidth = 0.45;
                    ctx.beginPath();
                    ctx.moveTo(cx0 - sep - 2.0, cy0 - 0.4);
                    ctx.quadraticCurveTo(cx0 - sep, cy0 + 1.6, cx0, cy0 + 0.3);
                    ctx.quadraticCurveTo(cx0 + sep, cy0 + 1.6, cx0 + sep + 2.0, cy0 - 0.4);
                    ctx.stroke();
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
                    ctx.beginPath();
                    ctx.ellipse(cx0 - sep * 0.8, cy0 - 1.0, 1.8, 1.0, -0.3, 0, Math.PI * 2);
                    ctx.fill();
                }

                // İnce yaka & etek dikişi
                ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
                ctx.lineWidth = 0.55;
                ctx.beginPath();
                ctx.moveTo(tLeftBot + 0.4, topBottomY - 0.5);
                ctx.lineTo(tRightBot - 0.4, topBottomY - 0.5);
                ctx.stroke();

                // K3C: sırttaki "K3" test etiketi kaldırıldı
            }

            ctx.restore();
        }

        /**
         * Boyun & Temiz Stilize Manken Kafası (Faz 3'te K2 veya yeni K3 saç/yüz slotu buraya oturur)
         */
        static drawHead(ctx, pose, skinColor) {
            const m = pose.metrics;
            const pal = this.getSkinPalette(skinColor, false);
            const neck = pose.bones.neckBase;
            const head = pose.bones.head;

            ctx.save();
            // 1. Boyun Silindiri (Gövde -> Kafa bağlantısı)
            this.drawTaperedSegment(ctx, neck.x, neck.y + 0.5, head.x, head.y + m.headRY * 0.62, m.neckW, m.neckW * 0.88, pal, true, false, pose.isBack);

            // Çene altı gölge
            ctx.fillStyle = 'rgba(60, 30, 15, 0.16)';
            ctx.beginPath();
            ctx.ellipse(head.x, head.y + m.headRY * 0.72, m.neckW * 0.58, 1.3, 0, 0, Math.PI * 2);
            ctx.fill();

            // 2. Kafa Formu
            ctx.translate(head.x, head.y);
            const headTilt = pose.bodyLean * 0.4 + pose.lookShiftX * 0.02;
            if (headTilt) ctx.rotate(headTilt);

            const rx = pose.isProfile ? m.headRX * 0.94 : m.headRX;
            const ry = m.headRY;

            // Kulaklar (Kafanın arkasında/yanlarında)
            ctx.fillStyle = pal.mid;
            ctx.strokeStyle = 'rgba(30, 20, 15, 0.24)';
            ctx.lineWidth = 0.5;
            if (!pose.isProfile) {
                const earX = rx * 0.96;
                ctx.beginPath(); ctx.ellipse(-earX, 1.0, 1.45, 2.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.ellipse(earX, 1.0, 1.45, 2.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }

            // Kafa Hacim Gradyanı
            const headGrad = ctx.createRadialGradient(-rx * 0.25, -ry * 0.3, 1.2, 0, 0, ry * 1.15);
            headGrad.addColorStop(0, pal.light);
            headGrad.addColorStop(0.65, pal.base);
            headGrad.addColorStop(1, pal.shadow);

            ctx.fillStyle = headGrad;
            ctx.beginPath();
            if (pose.isProfile) {
                // Yandan hafif çene ve burun profili
                ctx.moveTo(-rx * 0.88, -ry * 0.2);
                ctx.bezierCurveTo(-rx * 0.88, -ry * 1.02, rx * 0.85, -ry * 1.02, rx * 0.88, -ry * 0.15);
                ctx.quadraticCurveTo(rx * 1.06, ry * 0.22, rx * 0.82, ry * 0.55);
                ctx.quadraticCurveTo(rx * 0.65, ry * 0.96, 0.2, ry * 0.96);
                ctx.quadraticCurveTo(-rx * 0.82, ry * 0.90, -rx * 0.88, -ry * 0.2);
            } else {
                // Ön / Arka / 3/4 yumuşak çeneli oval
                ctx.moveTo(-rx, -ry * 0.15);
                ctx.bezierCurveTo(-rx, -ry * 1.04, rx, -ry * 1.04, rx, -ry * 0.15);
                ctx.bezierCurveTo(rx, ry * 0.58, rx * 0.46, ry * 0.98, 0, ry * 0.98);
                ctx.bezierCurveTo(-rx * 0.46, ry * 0.98, -rx, ry * 0.58, -rx, -ry * 0.15);
            }
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(30, 20, 15, 0.26)';
            ctx.lineWidth = 0.6;
            ctx.stroke();

            // Profilde kulak önde çizilir
            if (pose.isProfile) {
                ctx.fillStyle = pal.base;
                ctx.beginPath();
                ctx.ellipse(-1.4, 1.2, 1.5, 2.3, -0.1, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }

            // İnce saç çizgisi / kafa rehberi (mankenin yönünü arkadan da anında okunur kılar)
            ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
            ctx.beginPath();
            if (pose.isBack) {
                ctx.ellipse(0, -ry * 0.22, rx * 0.88, ry * 0.72, 0, 0, Math.PI * 2);
            } else {
                ctx.ellipse(pose.isProfile ? -1.4 : (pose.isDiagonal ? -0.6 : 0), -ry * 0.52, rx * 0.84, ry * 0.44, 0, Math.PI, 0, false);
            }
            ctx.fill();

            // Minimal Yüz İfadesi (Ön / Ön Çapraz / Profil — Göz Kırpmalı)
            if (!pose.isBack) {
                const eyeOpen = Math.max(0.12, 1.0 - pose.blinkProgress);
                const lx = pose.lookShiftX * 0.45;
                ctx.fillStyle = '#0f172a';

                if (pose.isProfile) {
                    const ex = rx * 0.54 + lx * 0.4;
                    ctx.beginPath();
                    ctx.ellipse(ex, 0.4, 1.0, 1.35 * eyeOpen, 0, 0, Math.PI * 2);
                    ctx.fill();
                    // Kaş
                    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
                    ctx.lineWidth = 0.8;
                    ctx.beginPath(); ctx.moveTo(ex - 1.3, -1.7); ctx.lineTo(ex + 1.1, -1.6); ctx.stroke();
                    // Minimal gülümseme
                    ctx.strokeStyle = 'rgba(120, 62, 42, 0.55)';
                    ctx.lineWidth = 0.7;
                    ctx.beginPath(); ctx.moveTo(rx * 0.46, 4.4); ctx.quadraticCurveTo(rx * 0.70, 4.7, rx * 0.82, 4.2); ctx.stroke();
                } else {
                    const shift = pose.isDiagonal ? 1.8 : 0;
                    const sep = pose.isDiagonal ? 3.1 : 3.4;
                    const leftEyeX = -sep + shift + lx;
                    const rightEyeX = sep + shift + lx;

                    ctx.beginPath(); ctx.ellipse(leftEyeX, 0.6, 1.1, 1.35 * eyeOpen, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.beginPath(); ctx.ellipse(rightEyeX, 0.6, 1.1, 1.35 * eyeOpen, 0, 0, Math.PI * 2); ctx.fill();

                    if (eyeOpen > 0.4) {
                        ctx.fillStyle = '#ffffff';
                        ctx.beginPath(); ctx.arc(leftEyeX + 0.35, 0.15, 0.36, 0, Math.PI * 2); ctx.fill();
                        ctx.beginPath(); ctx.arc(rightEyeX + 0.35, 0.15, 0.36, 0, Math.PI * 2); ctx.fill();
                    }
                    // Kaşlar
                    ctx.strokeStyle = 'rgba(15, 23, 42, 0.52)';
                    ctx.lineWidth = 0.78;
                    ctx.beginPath();
                    ctx.moveTo(leftEyeX - 1.3, -1.5); ctx.lineTo(leftEyeX + 1.2, -1.6);
                    ctx.moveTo(rightEyeX - 1.2, -1.6); ctx.lineTo(rightEyeX + 1.3, -1.5);
                    ctx.stroke();

                    // Hafif burun & ağız
                    ctx.strokeStyle = 'rgba(120, 62, 42, 0.48)';
                    ctx.lineWidth = 0.7;
                    ctx.beginPath();
                    ctx.moveTo(shift - 1.5, 4.5);
                    ctx.quadraticCurveTo(shift, 5.2, shift + 1.5, 4.5);
                    ctx.stroke();
                }
            }

            ctx.restore();
        }

        /**
         * X-Ray İskelet & Kıyafet Slot Çapası Katmanı (Stüdyoda eklem doğrulama için)
         */
        static drawRigOverlay(ctx, pose) {
            const b = pose.bones;
            ctx.save();
            ctx.lineCap = 'round';

            const drawChain = (limb, color) => {
                ctx.strokeStyle = color;
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(limb.root.x, limb.root.y);
                ctx.lineTo(limb.mid.x, limb.mid.y);
                ctx.lineTo(limb.end.x, limb.end.y);
                ctx.stroke();

                [limb.root, limb.mid, limb.end].forEach((pt, idx) => {
                    ctx.fillStyle = idx === 1 ? '#fde047' : color;
                    ctx.beginPath();
                    ctx.arc(pt.x, pt.y, idx === 0 ? 1.4 : 1.15, 0, Math.PI * 2);
                    ctx.fill();
                });
            };

            // Omurga (Amber)
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 1.35;
            ctx.beginPath();
            ctx.moveTo(b.pelvis.x, b.pelvis.y);
            ctx.lineTo(b.spineMid.x, b.spineMid.y);
            ctx.lineTo(b.neckBase.x, b.neckBase.y);
            ctx.lineTo(b.head.x, b.head.y);
            ctx.stroke();
            [b.pelvis, b.spineMid, b.neckBase, b.head].forEach(pt => {
                ctx.fillStyle = '#fbbf24';
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, 1.45, 0, Math.PI * 2);
                ctx.fill();
            });

            // Uzak uzuvlar (Mavi), Yakın uzuvlar (Yeşil)
            drawChain(b.farLeg, '#38bdf8');
            drawChain(b.farArm, '#60a5fa');
            drawChain(b.nearLeg, '#22c55e');
            drawChain(b.nearArm, '#4ade80');

            // Zemin çizgisi referansı
            ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
            ctx.lineWidth = 0.7;
            ctx.setLineDash([2, 2]);
            ctx.beginPath();
            ctx.moveTo(-16, pose.metrics.groundY);
            ctx.lineTo(16, pose.metrics.groundY);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.restore();
        }
    }

    global.K3CBaseBody = K3CBaseBody;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = K3CBaseBody;
    }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
