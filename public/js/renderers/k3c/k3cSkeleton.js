// public/js/renderers/k3/k3Skeleton.js
// Karakter 3 — Tek Kaynak 2.5D Forward Kinematics İskelet & Poz Motoru (Faz 1)
// Hem temel manken hem gelecekteki tüm kıyafet katmanları bu kemik koordinatlarından beslenir.
(function (global) {
    'use strict';

    class K3CSkeleton {
        static normalizeFacing(facing) {
            const valid = ['down', 'down-right', 'right', 'up-right', 'up', 'up-left', 'left', 'down-left'];
            const f = valid.includes(facing) ? facing : 'down';
            const isLeft = (f === 'left' || f === 'down-left' || f === 'up-left');
            let effFacing = f;
            if (f === 'left') effFacing = 'right';
            else if (f === 'down-left') effFacing = 'down-right';
            else if (f === 'up-left') effFacing = 'up-right';
            return { facing: f, effFacing, isLeft };
        }

        /**
         * Erkek ve Kadın temel anatomik oranları (mevcut harita/bank/kapı ölçeğiyle birebir uyumlu: GROUND_Y = 21.5, scale = 1.11)
         */
        static getBodyMetrics(gender = 'male') {
            const isFemale = (gender === 'female');
            return {
                isFemale,
                scale: 1.11,
                groundY: 21.5,
                // Baş & Boyun
                headRX: isFemale ? 9.0 : 9.4,
                headRY: isFemale ? 9.3 : 9.7,
                neckW: isFemale ? 3.4 : 4.2,
                neckH: 4.0, // K3C: boyun 1 birim uzatıldı (yaka/kolye için görünür boyun)
                // Gövde & Pelvis
                // K3C siluet: kadın = dar omuz, ince bel, geniş kalça; erkek = geniş omuz, düz bel, dar kalça
                shoulderHalfW: isFemale ? 6.7 : 9.1,
                chestW: isFemale ? 13.2 : 17.4,
                waistW: isFemale ? 8.6 : 13.4,
                hipHalfW: isFemale ? 6.9 : 6.1,
                torsoTopY: -7.8,
                waistY: 2.2,
                pelvisY: 5.8,
                // Kollar (2 segment: üst kol + ön kol)
                upperArmLen: isFemale ? 5.6 : 6.0,
                forearmLen: isFemale ? 5.5 : 5.8,
                upperArmW: isFemale ? 3.5 : 4.4,
                elbowW: isFemale ? 2.9 : 3.6,
                wristW: isFemale ? 2.1 : 2.7,
                // Bacaklar (2 segment: uyluk + kaval)
                thighLen: 6.4,
                shinLen: 6.2,
                thighW: isFemale ? 4.9 : 5.6,
                kneeW: isFemale ? 3.8 : 4.4,
                ankleW: isFemale ? 2.7 : 3.2,
                footLen: isFemale ? 6.8 : 7.6,
                footH: 2.6
            };
        }

        /**
         * Hareket dinamikleri: eylemsizlik, 60ms 45° çapraz tuş debounce, 160ms oturma süspansiyonu
         */
        static getMotionDynamics(pId, isMoving, facing, isLeft, now, isSitting = false) {
            if (!this._states) this._states = new Map();
            let s = this._states.get(pId);
            if (!s) {
                s = {
                    weight: isMoving ? 1.0 : 0.0,
                    wasMoving: !!isMoving,
                    wasSitting: !!isSitting,
                    satAt: isSitting ? now : 0,
                    stoppedAt: 0,
                    lastFacing: facing,
                    lastIsLeft: isLeft,
                    turnStartAt: 0,
                    lastTurnAt: 0,
                    turnFromFacing: facing,
                    turnFromIsLeft: isLeft,
                    smoothLean: 0,
                    lastTime: now
                };
                this._states.set(pId, s);
            }

            const dt = Math.min(100, Math.max(1, now - s.lastTime));
            s.lastTime = now;

            // Oturma süspansiyonu
            if (!s.wasSitting && isSitting) {
                s.satAt = now;
                s.turnStartAt = 0;
                s.lastFacing = facing;
                s.lastIsLeft = isLeft;
            }
            s.wasSitting = !!isSitting;

            let sitSettleY = 0;
            let sitSquashY = 1.0;
            if (isSitting && s.satAt) {
                const e = now - s.satAt;
                if (e < 160) {
                    const t = e / 160;
                    sitSettleY = -2.6 * Math.pow(1 - t, 2) + Math.sin(t * Math.PI) * 0.85;
                    sitSquashY = 1.0 - Math.sin(t * Math.PI) * 0.036;
                }
            }

            // Hareket ağırlığı
            if (isMoving && !isSitting) {
                s.weight = Math.min(1.0, s.weight + dt / 70);
            } else {
                if (s.wasMoving && !isMoving && !isSitting) s.stoppedAt = now;
                s.weight = Math.max(0.0, s.weight - dt / 170);
            }
            s.wasMoving = !!(isMoving && !isSitting);

            // 8 yön yumuşak dönüş + 60ms 45° debounce
            if (s.lastFacing !== facing || s.lastIsLeft !== isLeft) {
                const isHFlip = (s.lastIsLeft !== isLeft);
                const isVFlip = (
                    (s.lastFacing.includes('up') && facing.includes('down')) ||
                    (s.lastFacing.includes('down') && facing.includes('up'))
                );
                const isMinor45 = (!isHFlip && !isVFlip);
                if (!isMinor45 || (now - s.lastTurnAt) > 60) {
                    s.turnStartAt = now;
                    s.lastTurnAt = now;
                    s.turnFromFacing = s.lastFacing;
                    s.turnFromIsLeft = s.lastIsLeft;
                }
                s.lastFacing = facing;
                s.lastIsLeft = isLeft;
            }

            let turnScaleX = 1.0;
            let turnScaleY = 1.0;
            let turnTilt = 0.0;
            const te = now - s.turnStartAt;
            if (!isSitting && s.turnStartAt && te < 115) {
                const t = te / 115;
                const sq = Math.sin(t * Math.PI);
                const isHFlip = (s.turnFromIsLeft !== isLeft);
                const isVFlip = (
                    (s.turnFromFacing.includes('up') && facing.includes('down')) ||
                    (s.turnFromFacing.includes('down') && facing.includes('up'))
                );
                if (isHFlip) {
                    turnScaleX = 1.0 - sq * 0.10;
                    turnScaleY = 1.0 + sq * 0.035;
                    turnTilt = (isLeft ? -1 : 1) * sq * 0.015;
                } else if (isVFlip) {
                    turnScaleY = 1.0 - sq * 0.065;
                    turnScaleX = 1.0 + sq * 0.03;
                } else {
                    turnScaleX = 1.0 - sq * 0.03;
                    turnScaleY = 1.0 - sq * 0.015;
                    turnTilt = (isLeft ? -1 : 1) * sq * 0.005;
                }
            }

            // İniş yaylanması
            let stopCushionY = 0;
            let stopSquashY = 1.0;
            if (!isSitting && s.stoppedAt) {
                const se = now - s.stoppedAt;
                if (se < 200) {
                    const t = se / 200;
                    const wave = Math.sin(t * Math.PI) * (1 - t);
                    stopCushionY = wave * 1.3;
                    stopSquashY = 1.0 - wave * 0.03;
                }
            }

            if (this._states.size > 200) {
                for (const [k, st] of this._states.entries()) {
                    if (now - st.lastTime > 30000) this._states.delete(k);
                }
            }

            return {
                motionWeight: s.weight,
                turnScaleX,
                turnScaleY,
                turnTilt,
                cushionY: isSitting ? sitSettleY : stopCushionY,
                squashScaleY: isSitting ? sitSquashY : stopSquashY,
                stateRef: s,
                dt
            };
        }

        /**
         * 2 Segmentli Forward Kinematics Çözücü (Omuz->Dirsek->Bilek veya Kalça->Diz->Ayak Bileği)
         * Canvas 2D koordinat kuralı (+Y aşağı, +X ileri):
         *  - upperAngle < 0 => uzuv öne (+X) sallanır
         *  - upperAngle > 0 => uzuv arkaya (-X) sallanır
         *  - lowerRelAngle > 0 => diz geriye (-X) bükülür; lowerRelAngle < 0 => dirsek öne (+X) bükülür!
         */
        static solveLimb2Seg(rootX, rootY, upperLen, upperAngle, lowerLen, lowerRelAngle, endWorldAngle, depthScale = 1.0, lowerShorten = 0) {
            const uLen = upperLen * depthScale;
            const lLen = Math.max(2.2, lowerLen * depthScale - lowerShorten);

            // Canvas 2D: (0, +L) vektörünü `a` kadar döndürünce: dx = -L * sin(a), dy = L * cos(a)
            const midX = rootX - Math.sin(upperAngle) * uLen;
            const midY = rootY + Math.cos(upperAngle) * uLen;

            const lowerWorldAngle = upperAngle + lowerRelAngle;
            const endX = midX - Math.sin(lowerWorldAngle) * lLen;
            const endY = midY + Math.cos(lowerWorldAngle) * lLen;

            return {
                root: { x: rootX, y: rootY },
                mid: { x: midX, y: midY },
                end: { x: endX, y: endY },
                upperLen: uLen,
                lowerLen: lLen,
                upperAngle,
                lowerRelAngle,
                lowerWorldAngle,
                endWorldAngle: (endWorldAngle !== undefined && endWorldAngle !== null) ? endWorldAngle : lowerWorldAngle,
                depthScale
            };
        }

        /**
         * Noktayı pelvis pivotu etrafında döndür (gövde eğimi / yürüyüş aerodinamik eğimi)
         */
        static rotateAround(x, y, px, py, angle) {
            if (!angle) return { x, y };
            const dx = x - px;
            const dy = y - py;
            const c = Math.cos(angle);
            const s = Math.sin(angle);
            return {
                x: px + dx * c - dy * s,
                y: py + dx * s + dy * c
            };
        }

        /**
         * 8 Yönlü Kesin Derinlik Katman Sırası
         * Hem temel manken hem kıyafet katmanları bu sırayla çizilir!
         */
        static getLayerOrder(effFacing, isSitting, isFloorSitting) {
            if (effFacing === 'up') {
                // Tam Kuzey: İki kol da sırtın arkasında, bacaklar pelvisin altında, gövde ve kafa üstte
                return ['shadow', 'hairBack', 'farArm', 'nearArm', 'farLeg', 'nearLeg', 'pelvis', 'torso', 'head'];
            }
            if (effFacing === 'down') {
                // Tam Güney: Bacaklar ve pelvis, üstüne gövde, iki kol yan/önde, kafa üstte
                return isSitting
                    ? ['shadow', 'hairBack', 'pelvis', 'farLeg', 'nearLeg', 'torso', 'farArm', 'nearArm', 'head']
                    : ['shadow', 'hairBack', 'farLeg', 'nearLeg', 'pelvis', 'torso', 'farArm', 'nearArm', 'head'];
            }
            if (effFacing === 'up-right') {
                // 3/4 Arka Sağ Çapraz (↗): Sol kol & sol bacak UZAK (arkada), Sağ kol & sağ bacak YAKIN (sağ kol önde!)
                // (↖ up-left yatay aynasında otomatik olarak SOL kol önde, SAĞ kol arkada olur!)
                return ['shadow', 'hairBack', 'farArm', 'farLeg', 'pelvis', 'nearLeg', 'torso', 'nearArm', 'head'];
            }
            // 3/4 Ön Sağ Çapraz (↘ down-right) ve Sağ Profil (→ right):
            // Otururken yakın bacak (diz öne uzandığı için) pelvis/alt gövdenin önünde!
            if (isSitting && !isFloorSitting) {
                return ['shadow', 'hairBack', 'farArm', 'farLeg', 'pelvis', 'torso', 'nearLeg', 'nearArm', 'head'];
            }
            return ['shadow', 'hairBack', 'farArm', 'farLeg', 'pelvis', 'nearLeg', 'torso', 'nearArm', 'head'];
        }

        /**
         * Ana Poz Çözücü: Tüm kemik noktalarını, açıları, katman sırasını ve kıyafet slot çapalarını hesaplar.
         */
        static computePose(p = {}, facing = 'down', isSitting = false, walkCycle = 0, isMoving = false, isPreview = false, now = Date.now()) {
            const norm = this.normalizeFacing(facing);
            const effFacing = norm.effFacing;
            const isLeft = norm.isLeft;
            const gender = (p && p.gender === 'female') ? 'female' : 'male';
            const m = this.getBodyMetrics(gender);

            const isFloorSitting = !!(p && p.action === 'sit_floor');
            const sitting = !!(isSitting || isFloorSitting);
            const isSprinting = !!(p && p.isSprinting && isMoving && !sitting);
            const pId = (p && (p.id || p.socketId || p.name)) || 'k3_preview';

            const dyn = isPreview
                ? { motionWeight: (isMoving && !sitting) ? 1.0 : 0.0, turnScaleX: 1.0, turnScaleY: 1.0, turnTilt: 0.0, cushionY: 0.0, squashScaleY: 1.0, stateRef: null, dt: 16 }
                : this.getMotionDynamics(pId, isMoving, norm.facing, isLeft, now, sitting);

            const mw = dyn.motionWeight;
            const cycle = walkCycle || 0;
            const sprintMul = isSprinting ? 1.24 : 1.0;

            // Zıplama / nefes / gövde eğimi
            let bounceY = 0;
            let bodyLean = 0;
            let breathScaleX = 1.0;
            let lookShiftX = 0;
            let blinkProgress = 0;
            let breathLift = 0;     // K3C: üst gövde nefes yükselmesi (negatif = yukarı)
            let weightShift = 0;    // K3C: -1 (yakın bacak dinlenir) .. +1 (uzak bacak dinlenir)
            let walkSwayX = 0;      // K3C: yürüyüş kalça salınımı
            let pelvisTilt = 0;     // K3C: pelvis eğimi (radyan)

            // Doğal göz kırpma
            const seed = (pId ? String(pId).charCodeAt(0) : 17) * 131;
            const blinkCycle = (now + seed * 37) % 4300;
            if (blinkCycle > 4160) {
                blinkProgress = Math.sin(((blinkCycle - 4160) / 140) * Math.PI);
            }

            if (sitting) {
                bounceY = Math.sin(now / 540) * 0.25 + dyn.cushionY + (isFloorSitting ? 5.4 : 2.6);
                breathScaleX = 1.0 + Math.sin(now / 540) * 0.014;
                if (effFacing === 'down-right' || effFacing === 'right') bodyLean = -0.055; // Bank sırtlığına rahat yaslanma
                else if (effFacing === 'up-right') bodyLean = 0.04;
            } else {
                const walkBounce = Math.abs(Math.sin(cycle * 2)) * (isSprinting ? 1.7 : 1.25);
                const stepCushion = Math.pow(Math.sin(cycle), 2) * 0.42 * mw;
                // K3C: Dururken tüm vücut zıplamaz; yalnızca göğüs/omuz/baş nefesle yükselir (ayaklar yere sabit)
                bounceY = walkBounce * mw + dyn.cushionY + stepCushion;
                breathScaleX = 1.0 + Math.sin(now / 760) * (0.018 * (1 - mw) + 0.006 * mw);
                breathLift = -Math.max(0, Math.sin(now / 760)) * 0.42 * (1 - mw);

                // K3C: Ağırlık aktarma (contrapposto) — birkaç saniyede bir ağırlık bir bacaktan diğerine geçer
                const wsRaw = Math.sin(now / 2600 + seed * 0.013);
                weightShift = Math.sign(wsRaw) * Math.min(1, Math.abs(wsRaw) * 1.6) * (1 - mw);

                // K3C: Yürürken kalça yana salınır, pelvis hafif eğilir
                walkSwayX = Math.sin(cycle) * 0.42 * mw * (isSprinting ? 0.7 : 1.0);
                pelvisTilt = Math.sin(cycle) * 0.06 * mw + weightShift * 0.045;

                let targetLean = 0;
                if (effFacing === 'right') targetLean = (isSprinting ? 0.085 : 0.042) + Math.sin(cycle * 2) * 0.008;
                else if (effFacing === 'down-right') targetLean = (isSprinting ? 0.055 : 0.028) + Math.sin(cycle * 2) * 0.006;
                else if (effFacing === 'up-right') targetLean = (isSprinting ? 0.048 : 0.024) + Math.sin(cycle * 2) * 0.006;
                targetLean *= mw;
                if (dyn.stateRef) {
                    const blend = Math.min(1.0, dyn.dt / 85);
                    dyn.stateRef.smoothLean += (targetLean - dyn.stateRef.smoothLean) * blend;
                    bodyLean = dyn.stateRef.smoothLean;
                } else {
                    bodyLean = targetLean;
                }

                // Dururken hafif etrafa bakınma
                if (!isMoving) {
                    const lookInt = 11000 + (seed % 3000);
                    const lt = (now + seed * 19) % lookInt;
                    if (lt > lookInt - 1500) {
                        const dir = (Math.floor((now + seed * 19) / lookInt) % 2 === 0) ? 1 : -1;
                        lookShiftX = Math.sin(((lt - (lookInt - 1500)) / 1500) * Math.PI) * 1.1 * dir;
                    }
                }
            }

            // 1. Omurga & Pelvis Çapaları
            const pelvisCenter = { x: 0, y: m.pelvisY + bounceY };
            const spineMidRaw = { x: 0, y: (m.pelvisY + m.torsoTopY) * 0.5 + bounceY + breathLift * 0.5 };
            const neckBaseRaw = { x: 0, y: m.torsoTopY + bounceY + breathLift };
            const headCenterRaw = { x: 0, y: m.torsoTopY - m.neckH - m.headRY * 0.72 + bounceY * 0.75 + breathLift };

            const spineMid = this.rotateAround(spineMidRaw.x, spineMidRaw.y, pelvisCenter.x, pelvisCenter.y, bodyLean);
            const neckBase = this.rotateAround(neckBaseRaw.x, neckBaseRaw.y, pelvisCenter.x, pelvisCenter.y, bodyLean);
            const headCenter = this.rotateAround(headCenterRaw.x, headCenterRaw.y, pelvisCenter.x, pelvisCenter.y, bodyLean * 0.9);

            // 2. Yöne Göre Omuz ve Kalça Kök Koordinatları (3D projeksiyon)
            let farShoulderRaw, nearShoulderRaw, farHip, nearHip;
            const shoulderY = m.torsoTopY + 1.6 + bounceY + breathLift;
            const hipY = m.pelvisY + 1.1 + bounceY;

            if (effFacing === 'down') {
                const sX = m.shoulderHalfW;
                const hX = m.isFemale ? 3.8 : 3.6;
                farShoulderRaw = { x: -sX, y: shoulderY };   // Ekran sol (karakterin sağ omzu)
                nearShoulderRaw = { x: sX, y: shoulderY };   // Ekran sağ (karakterin sol omzu)
                farHip = { x: -hX, y: hipY };
                nearHip = { x: hX, y: hipY };
            } else if (effFacing === 'up') {
                const sX = m.shoulderHalfW;
                const hX = m.isFemale ? 3.8 : 3.6;
                farShoulderRaw = { x: -sX, y: shoulderY };   // Ekran sol (karakterin sol omzu)
                nearShoulderRaw = { x: sX, y: shoulderY };   // Ekran sağ (karakterin sağ omzu)
                farHip = { x: -hX, y: hipY };
                nearHip = { x: hX, y: hipY };
            } else if (effFacing === 'down-right') {
                // Ön sağ çapraz (↘): -X yakın (karakterin sağ tarafı), +X uzak (sol tarafı)
                const nearSX = -(m.isFemale ? 5.6 : 6.8);
                const farSX = (m.isFemale ? 4.8 : 5.8);
                nearShoulderRaw = { x: nearSX, y: shoulderY + 0.4 };
                farShoulderRaw = { x: farSX, y: shoulderY - 0.8 };
                nearHip = { x: m.isFemale ? -2.9 : -3.3, y: hipY };
                farHip = { x: m.isFemale ? 2.4 : 2.8, y: hipY - 0.6 };
            } else if (effFacing === 'up-right') {
                // Arka sağ çapraz (↗): +X YAKIN (karakterin sağ tarafı), -X UZAK (sol tarafı)
                // (up-left yatay aynasında otomatik: ekran sol = sol kol YAKIN/ÖNDE, ekran sağ = sağ kol UZAK/ARKADA!)
                const farSX = -(m.isFemale ? 5.6 : 6.9);
                const nearSX = (m.isFemale ? 5.9 : 7.3);
                farShoulderRaw = { x: farSX, y: shoulderY - 0.6 };
                nearShoulderRaw = { x: nearSX, y: shoulderY + 0.2 };
                farHip = { x: m.isFemale ? -2.8 : -3.2, y: hipY - 0.8 };
                nearHip = { x: m.isFemale ? 2.4 : 2.8, y: hipY };
            } else {
                // Sağ profil (→)
                farShoulderRaw = { x: m.isFemale ? -1.4 : -1.8, y: shoulderY - 0.4 };
                nearShoulderRaw = { x: m.isFemale ? 0.8 : 1.1, y: shoulderY + 0.2 };
                farHip = { x: -1.1, y: hipY - 0.4 };
                nearHip = { x: 0.9, y: hipY };
            }

            const farShoulder = this.rotateAround(farShoulderRaw.x, farShoulderRaw.y, pelvisCenter.x, pelvisCenter.y, bodyLean);
            const nearShoulder = this.rotateAround(nearShoulderRaw.x, nearShoulderRaw.y, pelvisCenter.x, pelvisCenter.y, bodyLean);

            // 3. Bacak & Kol FK Hesabı (Oturma / Yerde Bağdaş / Yürüme / Koşma / Durma)
            let farLeg, nearLeg, farArm, nearArm;

            const solveWalkLeg = (hip, phase, viewType, relax = 0) => {
                const s = Math.sin(phase);     // +1: öne adım zirvesi, -1: arkaya itiş
                const c = Math.cos(phase);     // +1: havada ileri geçiş (mid-swing), -1: yerde destek
                const swing = Math.max(0, c);
                const push = Math.max(0, -s);

                if (viewType === 'down' || viewType === 'up') {
                    const depthSign = (viewType === 'down') ? 1 : -1;
                    const depthScale = 1.0 + s * 0.068 * depthSign * mw;
                    // K3C: dinlenen bacağın dizi hafif kırılır (perspektifte kaval kısalır, ayak içe döner)
                    const shinShorten = (swing * 2.1 + push * 0.5) * sprintMul * mw + relax * 0.9;
                    const restAngle = (hip.x < 0 ? 0.03 : -0.03) * (1 - mw) + (hip.x < 0 ? -0.05 : 0.05) * relax;
                    return this.solveLimb2Seg(hip.x, hip.y + relax * 0.35, m.thighLen, restAngle, m.shinLen, 0, 0, depthScale, shinShorten);
                }

                const isDiag = (viewType === 'down-right' || viewType === 'up-right');
                const maxThighAmp = (isDiag ? (isSprinting ? 0.40 : 0.30) : (isSprinting ? 0.48 : 0.36)) * mw;
                const kneeScale = isDiag ? 0.92 : 1.06;

                // K3C: dinlenen bacak — uyluk hafif öne, diz hafif kırık
                const thighAngle = -s * maxThighAmp - swing * (isDiag ? 0.19 : 0.24) * sprintMul * mw - relax * 0.10;
                const kneeBend = (swing * 0.50 + push * 0.15) * sprintMul * kneeScale * mw + relax * 0.22; // Daima >= 0 (geriye bükülme)
                const shinWorld = thighAngle + kneeBend;

                // Bilek Dengelemesi: Yerde 0°, heel-strike -7°, push-off +12..16°, swing +5..7°
                const targetFoot = (
                    -Math.max(0, s) * (isDiag ? 0.12 : 0.14)
                    + push * (isDiag ? 0.21 : 0.25)
                    + swing * (isDiag ? 0.09 : 0.11)
                ) * (isSprinting ? 1.15 : 1.0) * mw;
                const ankleRel = Math.max(-0.38, Math.min(0.28, targetFoot - shinWorld));
                const footWorld = shinWorld + ankleRel;

                return this.solveLimb2Seg(hip.x, hip.y + relax * 0.25, m.thighLen, thighAngle, m.shinLen, kneeBend, footWorld, 1.0, 0);
            };

            const solveWalkArm = (shoulder, armAngle, viewType, depthScale = 1.0, shorten = 0) => {
                // Dirsek yalnızca öne (-elbowBend) bükülür!
                let elbowBend = 0;
                if (mw > 0.02 && (viewType === 'right' || viewType === 'down-right' || viewType === 'up-right')) {
                    const fwd = Math.max(0, -armAngle);
                    const vScale = (viewType === 'right') ? 1.0 : 0.85;
                    const base = isSprinting ? 0.28 : 0.08;
                    const dynBend = fwd * (isSprinting ? 0.65 : 0.46);
                    elbowBend = Math.min(0.68, (base + dynBend) * vScale * mw);
                }
                // lowerRelAngle = -elbowBend (Canvas 2D'de negatif açı +X öne kıvırır!)
                return this.solveLimb2Seg(shoulder.x, shoulder.y, m.upperArmLen, armAngle, m.forearmLen, -elbowBend, armAngle - elbowBend, depthScale, shorten);
            };

            if (sitting) {
                if (isFloorSitting) {
                    // Yerde Bağdaş Kurma (Tüm yönlerde dizler yanlara/öne kırık)
                    if (effFacing === 'down' || effFacing === 'up') {
                        const s = (effFacing === 'down') ? 1 : -1;
                        farLeg = this.solveLimb2Seg(farHip.x, farHip.y, m.thighLen * 0.85, 0.95, m.shinLen * 0.8, -1.55, -0.3 * s, 1.0, 0);
                        nearLeg = this.solveLimb2Seg(nearHip.x, nearHip.y, m.thighLen * 0.85, -0.95, m.shinLen * 0.8, 1.55, 0.3 * s, 1.0, 0);
                        farArm = this.solveLimb2Seg(farShoulder.x, farShoulder.y, m.upperArmLen, 0.22, m.forearmLen, -0.58, -0.35, 1.0, 0);
                        nearArm = this.solveLimb2Seg(nearShoulder.x, nearShoulder.y, m.upperArmLen, -0.22, m.forearmLen, 0.58, 0.35, 1.0, 0);
                    } else {
                        farLeg = this.solveLimb2Seg(farHip.x, farHip.y, m.thighLen * 0.9, -1.25, m.shinLen * 0.82, 2.05, 0.25, 0.96, 0);
                        nearLeg = this.solveLimb2Seg(nearHip.x, nearHip.y, m.thighLen * 0.92, -1.10, m.shinLen * 0.82, 1.85, 0.15, 1.0, 0);
                        farArm = this.solveLimb2Seg(farShoulder.x, farShoulder.y, m.upperArmLen, -0.18, m.forearmLen, -0.62, -0.75, 0.97, 0);
                        nearArm = this.solveLimb2Seg(nearShoulder.x, nearShoulder.y, m.upperArmLen, 0.08, m.forearmLen, -0.78, -0.68, 1.0, 0);
                    }
                } else {
                    // 8 Yönlü Gerçek Bankta Oturma (2 Segmentli Bacak + Dirsekli Kol!)
                    if (effFacing === 'down') {
                        farLeg = this.solveLimb2Seg(farHip.x, farHip.y, m.thighLen * 0.58, 0.10, m.shinLen * 0.88, -0.08, 0, 1.06, 0);
                        nearLeg = this.solveLimb2Seg(nearHip.x, nearHip.y, m.thighLen * 0.58, -0.10, m.shinLen * 0.88, 0.08, 0, 1.06, 0);
                        farArm = this.solveLimb2Seg(farShoulder.x, farShoulder.y, m.upperArmLen, 0.14, m.forearmLen * 0.92, -0.52, -0.38, 1.0, 0);
                        nearArm = this.solveLimb2Seg(nearShoulder.x, nearShoulder.y, m.upperArmLen, -0.14, m.forearmLen * 0.92, 0.52, 0.38, 1.0, 0);
                    } else if (effFacing === 'up') {
                        farLeg = this.solveLimb2Seg(farHip.x, farHip.y, m.thighLen * 0.60, 0.06, m.shinLen * 0.82, -0.04, 0, 0.94, 0);
                        nearLeg = this.solveLimb2Seg(nearHip.x, nearHip.y, m.thighLen * 0.60, -0.06, m.shinLen * 0.82, 0.04, 0, 0.94, 0);
                        farArm = this.solveLimb2Seg(farShoulder.x, farShoulder.y, m.upperArmLen, 0.12, m.forearmLen * 0.9, -0.30, -0.18, 0.96, 0);
                        nearArm = this.solveLimb2Seg(nearShoulder.x, nearShoulder.y, m.upperArmLen, -0.12, m.forearmLen * 0.9, 0.30, 0.18, 0.96, 0);
                    } else if (effFacing === 'down-right') {
                        // Ön çapraz oturma: uyluk ileri (-1.15 rad), dizden kaval dikey aşağı (+1.12 rad), ayak yere düz (0 rad)!
                        farLeg = this.solveLimb2Seg(farHip.x, farHip.y, m.thighLen * 0.92, -1.16, m.shinLen * 0.96, 1.12, 0.04, 0.96, 0);
                        nearLeg = this.solveLimb2Seg(nearHip.x, nearHip.y, m.thighLen * 0.96, -1.10, m.shinLen * 0.98, 1.06, 0.02, 1.0, 0);
                        farArm = this.solveLimb2Seg(farShoulder.x, farShoulder.y, m.upperArmLen, -0.22, m.forearmLen, -0.58, -0.78, 0.96, 0);
                        nearArm = this.solveLimb2Seg(nearShoulder.x, nearShoulder.y, m.upperArmLen, 0.12, m.forearmLen, -0.82, -0.68, 1.0, 0);
                    } else if (effFacing === 'up-right') {
                        // Arka çapraz oturma: uyluk ileri-yukarı (-1.22 rad), kaval aşağı, yakın SAĞ kol önde dirsekli!
                        farLeg = this.solveLimb2Seg(farHip.x, farHip.y, m.thighLen * 0.86, -1.24, m.shinLen * 0.92, 1.20, 0.05, 0.94, 0);
                        nearLeg = this.solveLimb2Seg(nearHip.x, nearHip.y, m.thighLen * 0.90, -1.14, m.shinLen * 0.94, 1.10, 0.04, 1.0, 0);
                        farArm = this.solveLimb2Seg(farShoulder.x, farShoulder.y, m.upperArmLen, -0.16, m.forearmLen * 0.92, -0.52, -0.66, 0.95, 0);
                        nearArm = this.solveLimb2Seg(nearShoulder.x, nearShoulder.y, m.upperArmLen, 0.08, m.forearmLen * 0.94, -0.68, -0.58, 1.0, 0);
                    } else {
                        // Yan profil oturma (→)
                        farLeg = this.solveLimb2Seg(farHip.x, farHip.y, m.thighLen * 0.96, -1.32, m.shinLen * 0.98, 1.28, 0.02, 0.96, 0);
                        nearLeg = this.solveLimb2Seg(nearHip.x, nearHip.y, m.thighLen * 1.00, -1.26, m.shinLen * 1.00, 1.22, 0.0, 1.0, 0);
                        farArm = this.solveLimb2Seg(farShoulder.x, farShoulder.y, m.upperArmLen, -0.24, m.forearmLen, -0.68, -0.88, 0.96, 0);
                        nearArm = this.solveLimb2Seg(nearShoulder.x, nearShoulder.y, m.upperArmLen, 0.06, m.forearmLen, -0.92, -0.82, 1.0, 0);
                    }
                }
            } else {
                // Yürüme / Koşma / Durma (Ters Kol — Ters Bacak Zıt Faz)
                const walkArm = Math.sin(cycle) * (isSprinting ? 0.56 : 0.42) * mw;
                const idleArm = Math.sin(now / 640) * 0.035 * (1 - mw);
                const armSwing = walkArm + idleArm;
                const relaxFar = Math.max(0, weightShift);
                const relaxNear = Math.max(0, -weightShift);

                if (effFacing === 'down') {
                    farLeg = solveWalkLeg(farHip, cycle + Math.PI, 'down', relaxFar);
                    nearLeg = solveWalkLeg(nearHip, cycle, 'down', relaxNear);
                    // Tam önde iki kol ileri-geri derinlik perspektifiyle salınır (kanat gibi açılmaz)
                    const s = Math.sin(cycle) * mw;
                    const rest = m.isFemale ? 0.07 : 0.04;
                    const sprintFold = isSprinting ? 1.6 : 0;
                    farArm = solveWalkArm(farShoulder, rest + Math.max(0, s) * 0.10, 'down', 1.0 + s * 0.055, Math.max(0, -s) * 0.7 + sprintFold);
                    nearArm = solveWalkArm(nearShoulder, -rest - Math.max(0, -s) * 0.10, 'down', 1.0 - s * 0.055, Math.max(0, s) * 0.7 + sprintFold);
                } else if (effFacing === 'up') {
                    farLeg = solveWalkLeg(farHip, cycle + Math.PI, 'up', relaxFar);
                    nearLeg = solveWalkLeg(nearHip, cycle, 'up', relaxNear);
                    // Tam kuzeyde iki kol da sırtın arkasında, bacaklara zıt fazlı derinlik hareketiyle!
                    const s = Math.sin(cycle) * mw;
                    const rest = m.isFemale ? 0.07 : 0.04;
                    farArm = solveWalkArm(farShoulder, rest + Math.max(0, -s) * 0.10, 'up', 1.0 - s * 0.055, Math.max(0, s) * 0.8);
                    nearArm = solveWalkArm(nearShoulder, -rest - Math.max(0, s) * 0.10, 'up', 1.0 + s * 0.055, Math.max(0, -s) * 0.8);
                } else if (effFacing === 'down-right') {
                    nearLeg = solveWalkLeg(nearHip, cycle, 'down-right', relaxNear);
                    farLeg = solveWalkLeg(farHip, cycle + Math.PI, 'down-right', relaxFar);
                    nearArm = solveWalkArm(nearShoulder, armSwing * 0.90, 'down-right');
                    farArm = solveWalkArm(farShoulder, -armSwing * 0.90, 'down-right');
                } else if (effFacing === 'up-right') {
                    // Arka sağ çapraz (↗): farLeg(sol)=cycle, nearLeg(sağ)=cycle+PI
                    // Kontralateral: farArm(sol)=+armSwing, nearArm(sağ)=-armSwing (ileri rahat, geri ölçülü)
                    farLeg = solveWalkLeg(farHip, cycle, 'up-right', relaxFar);
                    nearLeg = solveWalkLeg(nearHip, cycle + Math.PI, 'up-right', relaxNear);
                    const nearAng = (armSwing >= 0) ? (-armSwing * 0.80) : (-armSwing * 0.56);
                    farArm = solveWalkArm(farShoulder, armSwing * 0.78, 'up-right');
                    nearArm = solveWalkArm(nearShoulder, nearAng, 'up-right');
                } else {
                    // Sağ profil (→)
                    nearLeg = solveWalkLeg(nearHip, cycle, 'right', relaxNear * 0.6);
                    farLeg = solveWalkLeg(farHip, cycle + Math.PI, 'right', relaxFar * 0.6);
                    nearArm = solveWalkArm(nearShoulder, armSwing * 1.12, 'right');
                    farArm = solveWalkArm(farShoulder, -armSwing * 1.12, 'right');
                }
            }

            // K3C: Yürüyüş kalça salınımı + dururken ağırlık tarafına kayma (önden/arkadan/çaprazda yana)
            const swayX = (effFacing === 'right') ? 0 : (walkSwayX + weightShift * 0.38 * (effFacing === 'down-right' ? -1 : 1)); // ağırlık taşıyan (yakın) bacağa doğru
            if (swayX) {
                const shiftPt = (pt) => { if (pt) pt.x += swayX; };
                [pelvisCenter, spineMid, neckBase, headCenter].forEach(shiftPt);
                [farArm, nearArm, farLeg, nearLeg].forEach(l => { shiftPt(l.root); shiftPt(l.mid); shiftPt(l.end); });
            }

            // Gölge bayrakları (3D projeksiyona göre kesin)
            const farArmIsShaded = (effFacing !== 'down' && effFacing !== 'up');
            const farLegIsShaded = (effFacing !== 'down' && effFacing !== 'up');

            return {
                facing: norm.facing,
                effFacing,
                isLeft,
                isBack: (effFacing === 'up' || effFacing === 'up-right'),
                isProfile: (effFacing === 'right'),
                isDiagonal: (effFacing === 'down-right' || effFacing === 'up-right'),
                isSitting: sitting,
                isFloorSitting,
                isMoving: !!(isMoving && !sitting),
                isSprinting,
                metrics: m,
                motionWeight: mw,
                bounceY,
                bodyLean,
                breathScaleX,
                breathLift,
                weightShift,
                pelvisTilt: (effFacing === 'right') ? 0 : pelvisTilt,
                lookShiftX,
                blinkProgress,
                transform: {
                    scale: m.scale,
                    groundY: m.groundY,
                    turnScaleX: dyn.turnScaleX,
                    turnScaleY: dyn.turnScaleY * dyn.squashScaleY,
                    turnTilt: dyn.turnTilt
                },
                layerOrder: this.getLayerOrder(effFacing, sitting, isFloorSitting),
                bones: {
                    pelvis: pelvisCenter,
                    spineMid,
                    neckBase,
                    head: headCenter,
                    farArm: Object.assign(farArm, { isFar: farArmIsShaded, side: 'far' }),
                    nearArm: Object.assign(nearArm, { isFar: false, side: 'near' }),
                    farLeg: Object.assign(farLeg, { isFar: farLegIsShaded, side: 'far' }),
                    nearLeg: Object.assign(nearLeg, { isFar: false, side: 'near' })
                }
            };
        }
    }

    global.K3CSkeleton = K3CSkeleton;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = K3CSkeleton;
    }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
