// public/js/renderers/k4c/karakter4cRenderer.js
// Karakter 4C — Claude'un sıfırdan tasarladığı bağımsız avatar (K2 / K3 / K3C kodu KULLANMAZ)
//
// Tarz: "yumuşak vinil oyuncak"
//   - İki tonlu cel gölge (degrade yok): ışık sol-üstten, gölge sağ-altta net bir hilal
//   - Tek renk, tene uyumlu ince kontur; uzuvlarda ve gövdede vinil parlaması
//   - Kauçuk hortum kollar/bacaklar: yuvarlak eklem, kesintisiz bükülme
//   - İri, renkli irisli gözler; kalıcı hafif allık
//   - Yürüyüşte adım vuruşunda ezilip esneme, gecikmeli baş
//   - Dururken ayaklar yere sabit (IK): ağırlık bir bacaktan ötekine geçer, dansta dizler kırılır
//   - Oyunun hareketleri kendi kollarıyla: wave (el salla), clap (alkış), dance (dans), afk (uyuklama)
//   - Eşya katmanları: saç ve şapka, K4CItems kaydından (k4cItems.js) kafa çerçevesinde çizilir
//
// Ölçek: oyundaki karakterlerle aynı (ayak tabanı yerel y = 21.5, çizim ölçeği 1.11).
// İmza (K2/K3 ile aynı): draw(ctx, pX, pY, p, facing, isSitting, legSwing, walkCycle, isMoving, isPreview, options)
//   p: { id, gender, skinColor, eyeColor, expression, isSprinting, isTalking, action,
//        hair, hairColor, hat, hatColor }
//   options: { now, showBasewear, lookAt, showAnchors }
// Dönüş: poz nesnesi. P.anchors = çağıranın koordinatında çapa noktaları
//   (headTop, headCenter, nameTag, neck, handNear, handFar, footNear, footFar, clap)
(function (global) {
    'use strict';

    const GROUND = 21.5;
    const SCALE = 1.11;
    // Yerde oturuş: oyun oturana +6.5 px ekliyor (K2'ye göre ayarlı). K4C bağdaşta tümüyle (gölge dahil) bu kadar kalkar →
    // zemin teması K2'nin bağdaş gölgesiyle (yerel ~18.2) aynı hizaya gelir.
    const FLOOR_LIFT = 3.5;
    const HIP_Y = 7.0;
    const PUSH_OFF = 0.12;   // yürüyüşte arkadaki ayağın ek topuk kaldırma payı (radyan, adım sonunda)
    const THIGH = 6.8, SHIN = 6.2;
    const ANKLE_Y = HIP_Y + THIGH + SHIN;    // ayakta bilek yüksekliği (20)
    const SHOULDER_Y = -7.0;
    const UPPER_ARM = 5.6, FOREARM = 5.0;
    const HEAD_Y = -18.6;
    const HEAD_PIVOT = 8.6;   // kafa ölçeği bu noktadan (çene altı, kafa çerçevesinde) uygulanır
    const EXPRESSIONS = ['mutlu', 'saskin', 'kizgin', 'uzgun', 'goz_kirp'];
    const EMOTES = ['wave', 'clap', 'dance', 'afk'];

    // Renk → [r,g,b] (sınırlı önbellekli — 60 FPS çizimde tekrarlı regex/string tahsisini sıfırlar)
    const _rgbCache = new Map();
    function rgb(hex) {
        const key = String(hex || '#f6c8a0');
        const hit = _rgbCache.get(key);
        if (hit) return hit;
        const s = key.trim();
        const m = s.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
        let res;
        if (m) {
            res = [+m[1], +m[2], +m[3]];
        } else {
            let c = s.replace('#', '');
            if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
            const n = parseInt(c, 16);
            res = Number.isNaN(n) ? [246, 200, 160] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
        }
        if (_rgbCache.size >= 512) _rgbCache.clear();
        _rgbCache.set(key, res);
        return res;
    }
    const _shadeCache = new Map();
    function shade(hex, amt, alpha) {
        const key = `${hex || ''}|${amt}|${alpha === undefined ? '' : alpha}`;
        const hit = _shadeCache.get(key);
        if (hit !== undefined) return hit;
        const [r, g, b] = rgb(hex);
        const f = v => Math.max(0, Math.min(255, Math.round(v + amt)));
        const res = alpha === undefined ? `rgb(${f(r)},${f(g)},${f(b)})` : `rgba(${f(r)},${f(g)},${f(b)},${alpha})`;
        if (_shadeCache.size >= 1024) _shadeCache.clear();
        _shadeCache.set(key, res);
        return res;
    }
    // Algısal parlaklık (0–1): koyu tende yüz çizgileri koyulaşır, okunur kalır
    const _darkCache = new Map();
    function isDark(hex) {
        const key = String(hex || '#f6c8a0');
        const hit = _darkCache.get(key);
        if (hit !== undefined) return hit;
        const [r, g, b] = rgb(key);
        const res = (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.45;
        if (_darkCache.size >= 512) _darkCache.clear();
        _darkCache.set(key, res);
        return res;
    }
    const _skinPalCache = new Map();
    function getSkinPalette(skin) {
        const key = String(skin || '#f6c8a0');
        let pal = _skinPalCache.get(key);
        if (pal) return pal;
        pal = {
            base: shade(key, 0), light: shade(key, 22), shadow: shade(key, -30, 1), deep: shade(key, -48),
            line: shade(key, -92), lineSoft: shade(key, -70),
            hex: key, far: shade(key, -14), farShadow: shade(key, -40)
        };
        if (_skinPalCache.size >= 64) _skinPalCache.clear();
        _skinPalCache.set(key, pal);
        return pal;
    }
    const _itemPalCache = new Map();
    const BASE_CLOTH = { top: '#d97757', topShadow: '#b85b3d', bottom: '#3f3a36', bottomShadow: '#2a2623', bottomLine: '#1f1b18', trim: '#f2e3cf', line: '#5a2a18' };
    function hashStr(s) {
        let h = 7;
        const str = String(s || 'k4c');
        for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 100000;
        return h;
    }
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const lerpPt = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
    // Açı aşağı yönden ölçülür; pozitif açı +x'e doğru
    const pt = (o, a, L) => ({ x: o.x + Math.sin(a) * L, y: o.y + Math.cos(a) * L });
    // Döndürülmüş elipsi ayrı alt yol olarak ekle (önceki noktaya çizgi çekmeden)
    function addEll(c, x, y, rx, ry, rot) {
        c.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
        c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    }

    // İncelen kapsül: a'da r0, b'de r1 yarıçaplı; ayrı alt yol (aynı dönüş yönü → birleşim)
    function capsule(c, a, b, r0, r1) {
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d < 1e-3 || d <= Math.abs(r0 - r1)) {
            const big = r0 >= r1, r = big ? r0 : r1, p = big ? a : b;
            c.moveTo(p.x + r, p.y);
            c.arc(p.x, p.y, r, 0, Math.PI * 2);
            return;
        }
        const ang = Math.atan2(dy, dx);
        const t = Math.acos(clamp((r0 - r1) / d, -1, 1));
        c.moveTo(a.x + r0 * Math.cos(ang + t), a.y + r0 * Math.sin(ang + t));
        c.arc(a.x, a.y, r0, ang + t, ang + Math.PI * 2 - t);
        c.lineTo(b.x + r1 * Math.cos(ang - t), b.y + r1 * Math.sin(ang - t));
        c.arc(b.x, b.y, r1, ang - t, ang + t);
        c.closePath();
    }

    // İki kemikli IK: kök → hedef. (bx, by) dirseğin/dizin kırılacağı tarafı seçer.
    // Hedef erişilemezse uzuv düz uzanır ve uç noktası kısalır (ayak yerden kalkar).
    function ik2(root, target, L1, L2, bx, by) {
        const dx = target.x - root.x, dy = target.y - root.y;
        const d = Math.hypot(dx, dy) || 1e-4;
        const ux = dx / d, uy = dy / d;
        const reach = L1 + L2 - 0.02;
        if (d >= reach) {
            return { mid: { x: root.x + ux * L1, y: root.y + uy * L1 }, end: { x: root.x + ux * reach, y: root.y + uy * reach } };
        }
        const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
        let px = -uy, py = ux;
        if (px * bx + py * by < 0) { px = -px; py = -py; }
        const ca = Math.cos(a), sa = Math.sin(a);
        return {
            mid: { x: root.x + (ux * ca + px * sa) * L1, y: root.y + (uy * ca + py * sa) * L1 },
            end: { x: target.x, y: target.y }
        };
    }

    class Karakter4CRenderer {
        static get EXPRESSIONS() { return EXPRESSIONS.slice(); }
        static get EMOTES() { return EMOTES.slice(); }
        // Eşya çizicilerine verilen yardımcılar (tek paylaşımlı nesne — her karede yeniden oluşturulmaz)
        static get util() {
            return K4C_UTIL;
        }

        static normalize(facing) {
            const valid = ['down', 'down-right', 'right', 'up-right', 'up', 'up-left', 'left', 'down-left'];
            const f = valid.includes(facing) ? facing : 'down';
            const isLeft = f === 'left' || f === 'down-left' || f === 'up-left';
            const eff = f === 'left' ? 'right' : (f === 'down-left' ? 'down-right' : (f === 'up-left' ? 'up-right' : f));
            const view = eff === 'down' ? 'front' : eff === 'down-right' ? 'frontDiag' : eff === 'right' ? 'side' : eff === 'up-right' ? 'backDiag' : 'back';
            return { facing: f, isLeft, eff, view };
        }

        static evict(id) {
            if (this._st && id) this._st.delete(id);
        }

        static _motion(id, moving, sprinting, now, isPreview) {
            if (isPreview) return { mw: moving ? 1 : 0, sw: (moving && sprinting) ? 1 : 0 };
            if (!this._st) this._st = new Map();
            let s = this._st.get(id);
            if (!s) { s = { mw: moving ? 1 : 0, sw: (moving && sprinting) ? 1 : 0, t: now }; this._st.set(id, s); }
            const dt = Math.min(100, Math.max(1, now - s.t));
            s.t = now;
            s.mw = moving ? Math.min(1, s.mw + dt / 90) : Math.max(0, s.mw - dt / 160);
            if (moving) {
                s.sw = sprinting ? Math.min(1, s.sw + dt / 110) : Math.max(0, s.sw - dt / 130);
            } else if (s.mw <= 0.001) {
                s.sw = 0;
            }
            // Durmaya başlarken (!moving && s.mw > 0) son s.sw oranı korunur → koşudan duruşa sıçramasız iner!
            if (this._st.size > 300) for (const [k, v] of this._st) if (now - v.t > 30000) this._st.delete(k);
            return { mw: s.mw, sw: s.sw };
        }

        // ------------------------------------------------------------------
        // POZ
        // ------------------------------------------------------------------
        static computePose(p, facing, isSitting, walkCycle, isMoving, isPreview, now, bodyScale, sprintStep, armTune) {
            if (sprintStep === undefined) sprintStep = Karakter4CRenderer.sprintStep !== undefined ? Karakter4CRenderer.sprintStep : 2;
            if (armTune === undefined) armTune = Karakter4CRenderer.defaultArmTune || null;
            const n = this.normalize(facing);
            const v = n.view;
            const front = v === 'front' || v === 'back';
            const sideish = !front;
            const female = p.gender === 'female';
            const floor = p.action === 'sit_floor';
            const sit = !!(isSitting || floor);
            const moving = !!(isMoving && !sit);
            const rawSprint = moving && !!p.isSprinting;
            const id = p.id || p.name || 'k4c';
            const seed = hashStr(id);
            const mot = this._motion(id, moving, rawSprint, now, isPreview);
            const mw = mot.mw;
            const sw = mot.sw;                              // 0 = yürüyüş, 1 = tam koşu (yumuşak geçişli)
            const sprint = sw > 0.001;
            const idle = 1 - mw;
            const cyc = walkCycle || 0;
            const amp = lerp(1.0, 1.35, sw);

            // Oransal vücut ölçeği (varsayılan 1:1 — bacak/gövde uzasa da ANKLE_Y / GROUND sabit kalır)
            const bs = bodyScale || p.bodyScale || {};
            const legS = clamp(Number(bs.leg) || 1, 0.75, 1.45);
            const torsoS = clamp(Number(bs.torso) || 1, 0.75, 1.45);
            const widthS = clamp(Number(bs.width) || 1, 0.75, 1.45);
            const armS = lerp(1, legS * 0.45 + torsoS * 0.55, 0.75);
            const limbW = lerp(1, widthS, 0.55);
            const thighLen = THIGH * legS;
            const shinLen = SHIN * legS;
            const hipYBase = ANKLE_Y - (thighLen + shinLen);
            const shoulderYBase = hipYBase - (HIP_Y - SHOULDER_Y) * torsoS;
            const headYBase = shoulderYBase - (SHOULDER_Y - HEAD_Y);
            const upperArmLen = UPPER_ARM * armS;
            const forearmLen = FOREARM * armS;

            // Oyun hareketleri: wave / clap / dance (sunucu 3.5 sn sonra sıfırlar), afk (kalıcı)
            const act = EMOTES.includes(p.action) ? p.action : null;
            const afk = act === 'afk';
            const em = (act && !afk && !sit) ? act : null;
            const ew = em ? idle : 0;                       // yürümeye başlayınca hareket söner
            const beat = now / 230;
            const dance = em === 'dance' ? ew : 0;

            // Gövde dinamikleri
            const spOpt = Number(sprintStep) || 0;
            const spStep = sprint ? spOpt : 0;
            const walkBounce = -Math.abs(Math.sin(cyc)) * 1.35 * amp * mw;
            const sprintBounce = (0.90 * Math.cos(2 * cyc - 0.10) + 0.30) * mw;
            const bounce = spOpt >= 1 ? lerp(walkBounce, sprintBounce, sw) : walkBounce;
            const contact = Math.pow(Math.cos(cyc), 8) * mw;
            const breath = Math.sin(now / 900 + seed);
            const sitDrop = sit ? (floor ? (ANKLE_Y - 3.8 - hipYBase) : 4.6 * legS) : 0;
            const dip = dance * (1 - Math.cos(beat * 2)) * 0.65;        // dansta her vuruşta diz kırma
            // Ağırlık aktarımı: birkaç saniyede bir yük öteki bacağa geçer (plato + yumuşak geçiş)
            const ws = sit ? 0 : clamp(Math.sin(now / 2900 + seed * 0.37) * 1.8, -1, 1) * idle * (1 - dance);
            const sideK = v === 'side' ? 0.25 : (front ? 1 : 0.7);
            const bx = (ws * 0.55 + dance * Math.sin(beat) * 1.5) * sideK;   // kalça yana kayması
            const bodyY = bounce + sitDrop + dip;
            const walkLean = (v === 'side' ? lerp(0.065, 0.13, sw) : sideish ? lerp(0.035, 0.07, sw) : 0) * mw;
            const danceTilt = v === 'side' ? 0 : -dance * Math.sin(beat) * 0.07;   // kalça bir yana, omuz öbür yana
            const lean = walkLean + danceTilt;

            // Gözler: kırpma + boşta etrafa bakınma
            const bc = (now + seed * 13) % 4100;
            const blink = bc > 3960 ? Math.sin(((bc - 3960) / 140) * Math.PI) : 0;
            let lookX = 0;
            if (!moving && !afk) {
                const li = 9000 + (seed % 2500);
                const lt = (now + seed * 7) % li;
                if (lt > li - 1600) lookX = Math.sin(((lt - (li - 1600)) / 1600) * Math.PI) * ((Math.floor((now + seed * 7) / li) % 2) ? 1 : -1);
            }

            // Ölçüler (+ canlı omuz/kol düzenleyici desteği)
            const tuneActive = !!(armTune && (v === 'back' || (armTune.applyFront && v === 'front')));
            const shAdd = tuneActive ? (Number(armTune.shoulderAdd) || 0) : 0;
            const sh = ((female ? 6.2 : 7.4) + shAdd) * widthS;   // omuz ucu yarı genişliği (önden); omuz başı kolla eklenir
            const wa = (female ? 4.4 : 5.4) * widthS;   // bel
            const hp = (female ? 6.5 : 6.0) * widthS;   // kalça
            const hipX = (female ? 3.2 : 3.0) * widthS;

            const hy = hipYBase + bodyY;
            const sy = shoulderYBase + bodyY - breath * 0.22 * idle + (afk ? 0.45 : 0);

            // Omuz/kalça kökleri (yöne göre). Kalçalar bx'siz; bacak hesabında eklenir.
            let sNear, sFar, hNear, hFar;
            if (front) {
                const defaultInset = (v === 'back' && spOpt >= 3) ? 0.95 : 1.3;
                const rootAddX = tuneActive ? (Number(armTune.armRootX) || 0) : 0;
                const rootAddY = tuneActive ? (Number(armTune.armRootY) || 0) : 0;
                const armX = Math.max(1.5, sh - defaultInset * widthS + rootAddX * widthS);
                sNear = { x: armX, y: sy + 2.5 + rootAddY }; sFar = { x: -armX, y: sy + 2.5 + rootAddY };
                hNear = { x: hipX, y: hy }; hFar = { x: -hipX, y: hy };
            } else if (v === 'frontDiag') {
                sNear = { x: -(sh - 1.8 * widthS), y: sy + 2.6 }; sFar = { x: sh - 2.8 * widthS, y: sy + 2.6 };
                hNear = { x: -2.4 * widthS, y: hy + 0.2 }; hFar = { x: 2.6 * widthS, y: hy - 0.3 };
            } else if (v === 'backDiag') {
                sNear = { x: sh - 1.8 * widthS, y: sy + 2.6 }; sFar = { x: -(sh - 2.8 * widthS), y: sy + 2.6 };
                hNear = { x: 2.4 * widthS, y: hy + 0.2 }; hFar = { x: -2.6 * widthS, y: hy - 0.3 };
            } else {
                sNear = { x: 0.6, y: sy + 2.5 }; sFar = { x: -0.4, y: sy + 2.1 };
                hNear = { x: 0.5, y: hy }; hFar = { x: -0.5, y: hy - 0.2 };
            }

            const legs = {}, arms = {};
            const sideAmp = (v === 'side') ? 1.0 : 0.72;

            // --- Bacaklar -------------------------------------------------------------
            const sitLeg = (key, hip, sign) => {
                if (floor) {
                    if (sideish) {
                        const knee = { x: hip.x + 6.2 * legS * (v === 'side' ? 1 : 0.8), y: hip.y + 1.4 };
                        const foot = { x: hip.x + (key === 'near' ? 2.4 : 3.4) * legS, y: hip.y + 4.6 };
                        return { hip, knee, ankle: foot, footA: 1.3 };
                    }
                    const knee = { x: hip.x + sign * 6.0 * legS, y: hip.y + 2.6 };
                    const foot = { x: -sign * 1.2 * legS, y: hip.y + 4.8 };
                    return { hip, knee, ankle: foot, footA: 0 };
                }
                if (sideish) {
                    const k = (v === 'side') ? 1 : 0.78;
                    const knee = { x: hip.x + thighLen * 0.98 * k, y: hip.y + 0.6 };
                    const ankle = { x: knee.x + 0.3, y: knee.y + shinLen };
                    return { hip, knee, ankle, footA: 0 };
                }
                // Önden: uyluk kameraya doğru kısalır, kaval dik sarkar.
                // Arkadan: dizler kameradan uzakta (bankın ön kenarında) → daha yukarıda, kaval kısmen gövdenin ardında kalır
                if (v === 'back') {
                    const knee = { x: hip.x + sign * 0.4, y: hip.y + 1.2 * legS };
                    return { hip, knee, ankle: { x: knee.x, y: knee.y + shinLen * 0.72 }, footA: 0 };
                }
                const knee = { x: hip.x + sign * 0.5, y: hip.y + 2.8 * legS };
                const ankle = { x: knee.x, y: Math.min(knee.y + shinLen, ANKLE_Y + 0.2) };
                return { hip, knee, ankle, footA: 0 };
            };
            const walkLeg = (hip, phase, sign) => {
                if (sideish) {
                    const s = Math.sin(phase), c = Math.cos(phase);
                    const wThigh = s * 0.5 * amp * mw * sideAmp;
                    const wBend = Math.max(0, c) * 0.95 * amp * mw;
                    const wFoot = (wThigh - wBend) * 0.35 - (s < 0 ? -s * PUSH_OFF * mw : 0);
                    if (spStep >= 1) {
                        const sd = Math.sin(phase + 0.22);
                        const sThigh = ((sd >= 0 ? sd * 0.72 : sd * 0.60) + 0.04) * mw * sideAmp;
                        const swingBend = Math.pow(Math.max(0, Math.cos(phase + 0.06)), 1.05) * 1.64 * mw;
                        const stanceBend = Math.pow(Math.max(0, -Math.cos(phase + 0.35)), 1.9) * 0.56 * mw;
                        const sBend = swingBend + stanceBend + 0.08 * mw;
                        const sFoot = (sThigh - sBend) * 0.32 - (s < 0 ? -s * (PUSH_OFF + 0.10) * mw : 0);
                        const thighA = lerp(wThigh, sThigh, sw);
                        const kneeBend = lerp(wBend, sBend, sw);
                        const shinA = thighA - kneeBend;
                        const knee = pt(hip, thighA, thighLen);
                        const ankle = pt(knee, shinA, shinLen);
                        return { hip, knee, ankle, footA: lerp(wFoot, sFoot, sw), lift: 0 };
                    }
                    const shinA = wThigh - wBend;
                    const knee = pt(hip, wThigh, thighLen);
                    const ankle = pt(knee, shinA, shinLen);
                    return { hip, knee, ankle, footA: wFoot, lift: 0 };
                }
                const wLift = Math.max(0, Math.sin(phase)) * 2.4 * amp * mw;
                const wKnee = { x: hip.x + sign * 0.15 * wLift, y: hip.y + thighLen - wLift * 0.35 };
                const wAnkle = { x: wKnee.x, y: wKnee.y + shinLen - wLift * 0.75 };
                if (spStep >= 1) {
                    const s = Math.sin(phase + 0.15);
                    if (spOpt >= 2) {
                        const isBack = v === 'back';
                        const camDepth = (isBack ? -s : s) * mw * sw;
                        const sLift = Math.max(0, isBack ? -s : s) * (isBack ? 3.2 : 3.1) * mw;
                        const stanceDrop = Math.max(0, hip.y + thighLen + shinLen - ANKLE_Y);
                        const trailPull = Math.max(0, -camDepth) * 0.65;
                        const sKnee = {
                            x: hip.x + sign * (0.18 * sLift + 0.12 * stanceDrop),
                            y: hip.y + thighLen - sLift * (isBack ? 0.26 : 0.42) - stanceDrop * 0.35 - trailPull * 0.3
                        };
                        const sAnkle = {
                            x: hip.x + sign * 0.08 * sLift,
                            y: Math.min(ANKLE_Y, hip.y + thighLen + shinLen) - sLift * (isBack ? 1.25 : 1.15) - trailPull
                        };
                        const soleShow = isBack ? clamp((sLift - 0.35) / 1.8, 0, 1) * sw : 0;
                        return {
                            hip,
                            knee: lerpPt(wKnee, sKnee, sw),
                            ankle: lerpPt(wAnkle, sAnkle, sw),
                            footA: 0,
                            lift: lerp(wLift, sLift, sw),
                            depthScale: 1 + camDepth * 0.065,
                            depthDark: camDepth < -0.22,
                            soleShow
                        };
                    }
                    const sLift = Math.max(0, s) * 3.1 * mw;
                    const stanceDrop = Math.max(0, hip.y + thighLen + shinLen - ANKLE_Y);
                    const sKnee = { x: hip.x + sign * (0.18 * sLift + 0.12 * stanceDrop), y: hip.y + thighLen - sLift * 0.42 - stanceDrop * 0.35 };
                    const sAnkle = { x: hip.x + sign * 0.08 * sLift, y: Math.min(ANKLE_Y, hip.y + thighLen + shinLen) - sLift * 1.15 };
                    return { hip, knee: lerpPt(wKnee, sKnee, sw), ankle: lerpPt(wAnkle, sAnkle, sw), footA: 0, lift: lerp(wLift, sLift, sw) };
                }
                return { hip, knee: wKnee, ankle: wAnkle, footA: 0, lift: wLift };
            };
            // Ayakta: bilek yere sabit, diz IK ile bulunur
            const standLeg = (key, hip0, hip) => {
                const sgn = Math.sign(hip0.x) || (key === 'near' ? 1 : -1);
                let ax = hip0.x, ay = ANKLE_Y;
                if (front) ax = hip0.x + sgn * 0.25;
                else if (v === 'side') ax = hip0.x + (key === 'near' ? 0.5 : -0.3);
                const relax = Math.max(0, -ws * sgn);   // ağırlık öbür bacakta → bu bacak dinlenir
                if (front) ax += sgn * 0.3 * relax;      // dinlenen ayak hafif dışa
                else ax -= sgn * 0.2 * relax;
                ay -= 0.6 * relax;                       // topuk hafif kalkar
                if (front && dance < 0.05) {
                    // Önden: dinlenen diz kameraya doğru kırılır → yana sapmaz (X bacak olmaz), bacak yalnız kısalır
                    const t = thighLen / (thighLen + shinLen);
                    const knee = { x: lerp(hip.x, ax, t) + sgn * 0.12 * relax, y: lerp(hip.y, ay, t) };
                    return { hip, knee, ankle: { x: ax, y: ay }, footA: 0, lift: relax * 0.8 };
                }
                const bend = front ? [sgn, 0.15] : [1, 0];
                const s = ik2(hip, { x: ax, y: ay }, thighLen, shinLen, bend[0], bend[1]);
                return { hip, knee: s.mid, ankle: s.end, footA: 0, lift: relax * 0.8 };
            };
            const legFor = (key, hip0, phase, sign) => {
                const hip = { x: hip0.x + bx, y: hip0.y };
                if (sit) return sitLeg(key, hip, sign);
                const st = standLeg(key, hip0, hip);
                if (mw < 0.001) return st;
                const wk = walkLeg(hip, phase, sign);
                if (mw > 0.999) return wk;
                return {
                    hip,
                    knee: lerpPt(st.knee, wk.knee, mw),
                    ankle: lerpPt(st.ankle, wk.ankle, mw),
                    footA: (wk.footA || 0) * mw,
                    lift: lerp(st.lift, wk.lift || 0, mw),
                    depthScale: wk.depthScale !== undefined ? lerp(1, wk.depthScale, mw) : 1,
                    depthDark: !!wk.depthDark && mw > 0.45,
                    soleShow: (wk.soleShow || 0) * mw
                };
            };
            legs.near = legFor('near', hNear, cyc, 1);
            legs.far = legFor('far', hFar, cyc + Math.PI, -1);

            // --- Kollar ---------------------------------------------------------------
            const armFor = (key, sh0, phase, sign) => {
                if (sit) {
                    if (sideish) {
                        const elbow = pt(sh0, 0.12, upperArmLen);
                        const hand = pt(elbow, 1.25, forearmLen * 0.95);
                        return { sh: sh0, elbow, hand };
                    }
                    const elbow = { x: sh0.x + sign * 0.6, y: sh0.y + upperArmLen };
                    const hand = { x: elbow.x - sign * 1.6, y: elbow.y + forearmLen * 0.7 };
                    return { sh: sh0, elbow, hand };
                }
                if (sideish) {
                    // phase = bacak fazı + π → kol, aynı taraftaki bacak öndeyken geride
                    const swing = Math.sin(phase) * 0.55 * amp * mw * sideAmp + Math.sin(now / 1700 + seed) * 0.03 * idle;
                    const bend = lerp(0.22, 1.1, sw) * mw + Math.max(0, swing) * 0.6 + 0.08;
                    const elbow = pt(sh0, swing, upperArmLen);
                    const hand = pt(elbow, swing + bend, forearmLen);
                    return { sh: sh0, elbow, hand };
                }
                // Önden/arkadan: arkadan görünümde (spOpt >= 2 veya tuneActive) kollar içe katlanmadan gövde yanında paralel salınır
                const sArm = Math.sin(phase + (spOpt >= 2 ? 0.15 * sw : 0));
                if (tuneActive) {
                    const swAmp = (armTune.swingAmp !== undefined ? Number(armTune.swingAmp) : 1.0) * lerp(0.72, 1.0, sw);
                    const fwd = Math.max(0, sArm) * mw;
                    const back = Math.max(0, -sArm) * mw;
                    const userOut = (armTune.outAngle !== undefined && armTune.outAngle !== null) ? Number(armTune.outAngle) : 0.18;
                    const out = sign * ((afk ? 0.09 : userOut) + (v === 'back' ? (back * 0.06 - fwd * 0.02) : (-fwd * 0.06)) * swAmp + 0.025 * breath * idle);
                    const elbowYScale = v === 'back'
                        ? (1 - (back * 0.24 + fwd * 0.16) * swAmp)
                        : (1 - fwd * 0.16 * swAmp);
                    const elbow = {
                        x: sh0.x + Math.sin(out) * upperArmLen,
                        y: sh0.y + Math.cos(out) * upperArmLen * elbowYScale
                    };
                    const baseFl = 0.96 * idle + lerp(0.92, 0.82, sw) * mw;
                    const fl = forearmLen * Math.max(0.38, baseFl - (v === 'back' ? (back * 0.15 + fwd * 0.18) : (fwd * 0.30)) * swAmp);
                    const hOff = (armTune.handOffsetX !== undefined && armTune.handOffsetX !== null) ? Number(armTune.handOffsetX) : 0.15;
                    const hand = {
                        x: elbow.x + sign * (-0.22 * idle + (hOff + (v === 'back' ? back * 0.16 : -fwd * 0.35) * swAmp) * mw),
                        y: elbow.y + fl
                    };
                    const camDepth = (v === 'back' ? -sArm : sArm) * mw * lerp(0.75, 1.0, sw);
                    const layerMode = armTune.armLayer || 'auto';
                    const suppressDark = layerMode === 'front_blend';
                    return { sh: sh0, elbow, hand, camDepth, depthScale: 1 + camDepth * 0.06, depthDark: !suppressDark && camDepth < -0.22 };
                }
                if (v === 'back' && spOpt >= 2) {
                    const fwd = Math.max(0, sArm) * mw;    // kameradan uzağa (öne)
                    const back = Math.max(0, -sArm) * mw;  // kameraya doğru (arkaya)
                    const kAmp = sprint ? 1.0 : 0.72;
                    const anat = spOpt >= 3;
                    const idleOut = anat ? 0.17 : 0.24;
                    const movOut = anat ? 0.16 : 0.19;
                    const baseOut = afk ? 0.09 : (idleOut * idle + movOut * mw);
                    const out = sign * (baseOut + (back * 0.06 - fwd * 0.02) * kAmp + 0.025 * breath * idle);
                    const elbowYScale = 1 - (back * 0.24 + fwd * 0.16) * kAmp;
                    const elbow = {
                        x: sh0.x + Math.sin(out) * upperArmLen,
                        y: sh0.y + Math.cos(out) * upperArmLen * elbowYScale
                    };
                    const baseFl = 0.96 * idle + (sprint ? 0.82 : 0.92) * mw;
                    const fl = forearmLen * (baseFl - (back * 0.14 + fwd * 0.18) * kAmp);
                    const idleIn = anat ? -0.22 : -0.5;
                    const movSide = anat ? 0.14 : 0.22;
                    const hand = {
                        x: elbow.x + sign * (idleIn * idle + (movSide + back * 0.16 * kAmp) * mw),
                        y: elbow.y + fl
                    };
                    const camDepth = -sArm * mw * (sprint ? 1.0 : 0.75);
                    return { sh: sh0, elbow, hand, depthScale: 1 + camDepth * 0.06, depthDark: !anat && camDepth < -0.22 };
                }
                const fwd = Math.max(0, sArm) * mw * amp;
                const out = sign * ((afk ? 0.1 : 0.24 - 0.1 * mw) + 0.03 * breath * idle);
                const elbow = { x: sh0.x + Math.sin(out) * upperArmLen, y: sh0.y + Math.cos(out) * upperArmLen * (1 - fwd * 0.12) };
                const fl = forearmLen * (0.96 + 0.04 * mw - fwd * 0.42) - (sprint ? 1.6 * mw : 0);
                // Dururken dirsek hafif kırık: el gövdeye doğru gelir (kol çubuk gibi sarkmaz)
                const hand = { x: elbow.x + sign * (0.25 * mw - 0.5 * idle) - sign * fwd * 0.8, y: elbow.y + fl };
                if (spStep >= 2) {
                    const camDepth = sArm * mw;
                    return { sh: sh0, elbow, hand, depthScale: 1 + camDepth * 0.06, depthDark: spOpt < 3 && camDepth < -0.22 };
                }
                return { sh: sh0, elbow, hand };
            };
            arms.near = armFor('near', sNear, cyc + Math.PI, front ? 1 : (v === 'frontDiag' ? -1 : 1));
            arms.far = armFor('far', sFar, cyc, front ? -1 : (v === 'frontDiag' ? 1 : -1));

            let armsUp = { near: false, far: false }, clapAt = null, clapHit = false;
            if (ew > 0.001) {
                const sN = v === 'side' ? 1 : (Math.sign(sNear.x) || 1);
                const sF = v === 'side' ? 1 : (Math.sign(sFar.x) || -1);
                const E = this._emoteArms(em, v, sNear, sFar, sN, sF, sy, now, beat, upperArmLen, forearmLen);
                const blend = (a, b) => ({
                    sh: a.sh,
                    elbow: lerpPt(a.elbow, b.elbow, ew),
                    hand: lerpPt(a.hand, b.hand, ew),
                    open: !!b.open && ew > 0.5,
                    camDepth: (a.camDepth || 0) * (1 - ew),
                    depthScale: lerp(a.depthScale || 1, 1, ew),
                    depthDark: !!a.depthDark && ew < 0.35
                });
                if (E.near) arms.near = blend(arms.near, E.near);
                if (E.far) arms.far = blend(arms.far, E.far);
                if (ew > 0.5) armsUp = E.up;
                clapAt = E.clapAt || null;
                clapHit = !!E.hit && ew > 0.6;
            }

            // --- Baş: gövdeyi %80 takip eder, boşta hafif yana eğilir -------------------
            const headY = headYBase + bounce * 0.8 + sitDrop + dip * 0.85 - breath * 0.3 * idle + (afk ? 1.3 : 0);
            let headTilt = Math.sin(now / 3100 + seed) * 0.035 * idle + walkLean * 0.5 + dance * Math.sin(beat + 0.6) * 0.12 + (afk ? 0.13 : 0);
            if (em === 'wave' && v !== 'side') headTilt += 0.07 * ew * (Math.sign(sNear.x) || 1);

            // Saç/şapka sarkaçları için ortak salınım
            const sway = Math.sin(cyc - 0.6) * 0.24 * mw * amp + dance * Math.sin(beat - 0.8) * 0.35 + Math.sin(now / 760 + seed) * 0.035 * idle;

            const squashY = 1 - contact * 0.035 * amp;
            const squashX = 1 + contact * 0.03 * amp;

            const armLayerMode = tuneActive && armTune.armLayer && armTune.armLayer !== 'auto'
                ? armTune.armLayer
                : null;
            const clapActive = em === 'clap' && ew > 0.35;
            const backArmsOver = v === 'back' && !sit && !clapActive && (
                armLayerMode ? (armLayerMode === 'front_blend' || armLayerMode === 'front_raw') : (spOpt >= 3)
            );
            const skipArmBlend = armLayerMode === 'front_raw';

            return {
                ...n, female, sit, floor, moving, sprint, mw, idle, seed, cyc, lean, bx,
                act, afk, em, ew, clapActive, dance, beat, spOpt, backArmsOver, armLayerMode, skipArmBlend,
                sh, wa, hp, hipX, sy, hy, legs, arms, armsUp, clapAt, clapHit,
                thighLen, shinLen, upperArmLen, forearmLen, widthScale: widthS, limbW,
                headX: v === 'side' ? 0.7 : (sideish ? 0.25 : 0),   // kafa boynun biraz önünde durur
                headY, headTilt, blink, lookX, breath, bounce, sway,
                squashX, squashY, now,
                lx: lookX, ly: 0, lookShift: lookX * 0.25
            };
        }

        // Hareket kolları (yerel koordinat; sN/sF: kolun dışa doğru yönü, yan görünümde +1 = ileri)
        static _emoteArms(em, v, sN0, sF0, sN, sF, sy, now, beat, uLen = UPPER_ARM, fLen = FOREARM) {
            const side = v === 'side';
            const R = { up: { near: false, far: false } };
            if (em === 'wave') {
                const osc = Math.sin(now / 105) * 0.42;
                let e, h;
                if (side) {
                    // Yandan: kol öne uzanır, el çenenin önünde sallanır (iri kafayı örtmesin)
                    e = pt(sN0, 1.66, uLen);
                    h = pt(e, 2.1 + osc * 0.6, fLen);
                } else {
                    e = pt(sN0, sN * 2.25, uLen);
                    h = pt(e, sN * (Math.PI - 0.32) + osc, fLen);
                }
                R.near = { sh: sN0, elbow: e, hand: h, open: true };
                R.up.near = true;
            } else if (em === 'clap') {
                const k = Math.abs(Math.sin(now / 95));
                R.hit = k < 0.22;
                if (side) {
                    const c = { x: 5.4, y: sy + 5.6 };
                    R.near = this._ikArm(sN0, { x: c.x + 0.3, y: c.y - 0.6 * k }, -0.5, 1, uLen, fLen);
                    R.far = this._ikArm(sF0, { x: c.x - 0.2, y: c.y + 0.2 }, -0.5, 1, uLen, fLen);
                    R.clapAt = c;
                } else {
                    const gap = 3.3 + 2.8 * k;
                    const c = { x: v === 'frontDiag' ? 2.4 : (v === 'backDiag' ? -1.2 : 0), y: sy + 6.0 };
                    R.near = this._ikArm(sN0, { x: c.x + sN * gap / 2, y: c.y }, sN, 0.7, uLen, fLen);
                    R.far = this._ikArm(sF0, { x: c.x + sF * gap / 2, y: c.y }, sF, 0.7, uLen, fLen);
                    R.clapAt = c;
                }
            } else if (em === 'dance') {
                const uN = (Math.sin(beat) + 1) / 2, uF = 1 - uN;
                const mk = (s0, s, u) => {
                    if (side) {
                        // Yandan: kollar omuz hizasını aşmadan öne pompalanır (yüzü kapatmasın)
                        const e = pt(s0, 0.3 + 1.3 * u, uLen);
                        return { sh: s0, elbow: e, hand: pt(e, 1.0 + 1.4 * u, fLen) };
                    }
                    const e = pt(s0, s * (0.55 + 1.95 * u), uLen);
                    return { sh: s0, elbow: e, hand: pt(e, s * (1.45 + 1.65 * u), fLen) };
                };
                R.near = mk(sN0, sN, uN);
                R.far = mk(sF0, sF, uF);
                R.up.near = uN > 0.35;
                R.up.far = uF > 0.35;
            }
            return R;
        }

        static _ikArm(sh, hand, bx, by, uLen = UPPER_ARM, fLen = FOREARM) {
            const s = ik2(sh, hand, uLen, fLen, bx, by);
            return { sh, elbow: s.mid, hand: s.end };
        }

        // ------------------------------------------------------------------
        // EVRENSEL KIYAFET MOTORU İSKELET SÖZLEŞMESİ (Universal Rig Contract)
        // ------------------------------------------------------------------
        static _toRigContract(P, pal) {
            const d = this._torsoDims(P);
            const f = P.female;
            const lw = P.limbW || 1;
            const ws = P.widthScale || 1;
            return {
                view: P.view,
                isLeft: P.isLeft,
                female: f,
                sit: P.sit,
                floor: P.floor,
                bones: { legs: P.legs, arms: P.arms },
                body: {
                    sy: P.sy,
                    hy: P.hy,
                    wy: (P.sy + P.hy) / 2 + 1.2,
                    bx: P.bx,
                    thighLen: P.thighLen || THIGH,
                    shinLen: P.shinLen || SHIN,
                    footScale: lerp(1, ws, 0.3),
                    torsoDims: d,
                    torsoPath: c => this._torsoPath(c, P, d),
                    legW: {
                        tw0: (f ? 4.6 : 4.8) * lw,
                        tw1: (f ? 3.3 : 3.6) * lw,
                        sw0: (f ? 3.3 : 3.6) * lw,
                        sw1: (f ? 2.5 : 2.8) * lw
                    },
                    armW: {
                        cap: (f ? 3.5 : 4.1) * lw,
                        uw0: (f ? 3.0 : 3.5) * lw,
                        uw1: (f ? 2.6 : 2.95) * lw,
                        fw0: (f ? 2.6 : 2.95) * lw,
                        fw1: (f ? 2.1 : 2.4) * lw
                    }
                },
                style: K4C_STYLE
            };
        }

        // ------------------------------------------------------------------
        // ÇİZİM
        // ------------------------------------------------------------------
        static draw(ctx, pX, pY, p = {}, facing = 'down', isSitting = false, legSwing = 0, walkCycle = 0, isMoving = false, isPreview = false, options = {}) {
            p = p || {};
            options = options || {};
            const now = options.now !== undefined ? options.now : Date.now();
            const sprintStep = options.sprintStep !== undefined ? options.sprintStep : (Karakter4CRenderer.sprintStep !== undefined ? Karakter4CRenderer.sprintStep : 2);
            const armTune = options.armTune !== undefined ? options.armTune : Karakter4CRenderer.defaultArmTune;
            const P = this.computePose(p, facing, isSitting, walkCycle, isMoving, isPreview, now, options.bodyScale, sprintStep, armTune);
            // Kafa oranı: %92 (08.12.2026 kararı; K2'nin kafa/boy oranına yakın). options.headScale yalnızca karşılaştırma için.
            P.headScale = options.headScale || Karakter4CRenderer.headScale || 1;
            if (P.floor) pY -= FLOOR_LIFT;
            this._resolveLook(P, options.lookAt);
            const skin = p.skinColor || '#f6c8a0';
            const pal = getSkinPalette(skin);
            const wear = options.showBasewear !== false;
            const cloth = BASE_CLOTH;
            const eye = p.eyeColor || '#6b4423';

            // Evrensel kıyafet katmanı (varsa takım/elbise veya içliğin ilgili parçasının yerini alır)
            const cat = global.GarmentCatalog;
            const eng = global.GarmentEngine;
            const outfitSpec = (cat && eng && p.outfit && typeof cat.resolveOutfit === 'function')
                ? cat.resolveOutfit(p.outfit, p.outfitColor)
                : null;
            const topItem = outfitSpec ? outfitSpec.top : ((cat && eng) ? cat.resolve('top', p.top, p.topColor) : null);
            const bottomItem = outfitSpec ? outfitSpec.bottom : ((cat && eng) ? cat.resolve('bottom', p.bottom, p.bottomColor) : null);
            const shoesItem = (cat && eng) ? cat.resolve('shoes', p.shoes, p.shoesColor) : null;
            const wearFlags = { top: wear && !topItem, bottom: wear && !bottomItem };
            const rig = (topItem || bottomItem || shoesItem) ? this._toRigContract(P, pal) : null;
            const hasShortsLayer = !(P.view === 'front' && P.sit && !P.floor);

            ctx.save();
            ctx.translate(pX, pY);
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';

            // Zemin gölgesi (ölçek dışında, ayak altında)
            this._groundShadow(ctx, P);

            ctx.translate(0, GROUND);
            ctx.scale((P.isLeft ? -SCALE : SCALE) * P.squashX, SCALE * P.squashY);
            ctx.translate(0, -GROUND);

            const farDark = !(P.view === 'front' || P.view === 'back');   // önden/arkadan iki taraf aynı uzaklıkta
            let torsoDone = false;
            const arm = (A, far) => this._upper(ctx, P, () => {
                const isFar = far || !!A.depthDark;
                const ds = A.depthScale || 1;
                ctx.save();
                if (ds !== 1) { ctx.translate(A.sh.x, A.sh.y); ctx.scale(ds, ds); ctx.translate(-A.sh.x, -A.sh.y); }
                this._arm(ctx, P, A, pal, isFar);
                if (topItem) eng.drawArmSleeve(ctx, rig, A, topItem, isFar);
                ctx.restore();
                if (torsoDone && !P.skipArmBlend) {
                    if (topItem && topItem.sleeveRatio > 0.02) eng.drawShoulderBlend(ctx, rig, A, topItem);
                    else this._shoulderBlend(ctx, P, A, pal, wearFlags, cloth);
                }
            });
            const drawLeg = (L, far) => {
                const isFar = far || !!L.depthDark;
                const ds = L.depthScale || 1;
                ctx.save();
                if (ds !== 1) { ctx.translate(L.hip.x, L.hip.y); ctx.scale(ds, ds); ctx.translate(-L.hip.x, -L.hip.y); }
                this._leg(ctx, P, L, pal, isFar, wearFlags.bottom ? cloth : null, !!shoesItem, !!(bottomItem && bottomItem.cut === 'pants'));
                if (bottomItem) eng.drawLegBottom(ctx, rig, L, bottomItem, isFar);
                if (shoesItem) eng.drawShoe(ctx, rig, L, shoesItem, isFar);
                ctx.restore();
            };
            for (const layer of this._layers(P)) {
                if (layer === 'hairBack') { if (p.hair) this._upper(ctx, P, () => this._headFrame(ctx, P, () => this._items(ctx, P, p, 'back'))); }
                else if (layer === 'farLeg') drawLeg(P.legs.far, farDark);
                else if (layer === 'nearLeg') drawLeg(P.legs.near, false);
                else if (layer === 'farArm') arm(P.arms.far, farDark);
                else if (layer === 'nearArm') arm(P.arms.near, false);
                else if (layer === 'torso') {
                    this._upper(ctx, P, () => {
                        this._torso(ctx, P, pal, wearFlags, cloth);
                        if (!hasShortsLayer) {
                            if (bottomItem) eng.drawPelvisBottom(ctx, rig, bottomItem);
                            if (topItem) eng.drawTorsoTop(ctx, rig, topItem);
                        }
                    });
                    torsoDone = true;
                }
                else if (layer === 'shorts') {
                    if (wearFlags.bottom) this._shortsLayer(ctx, P, pal, cloth);
                    if (bottomItem || topItem) {
                        this._upper(ctx, P, () => {
                            if (bottomItem) eng.drawPelvisBottom(ctx, rig, bottomItem);
                            if (topItem) eng.drawTorsoTop(ctx, rig, topItem);
                        });
                    }
                }
                else if (layer === 'head') this._upper(ctx, P, () => this._head(ctx, P, p, pal, eye));
            }

            ctx.restore();

            P.anchors = this._anchors(P, pX, pY);
            this._effects(ctx, P);
            if (options.showAnchors) this._drawAnchors(ctx, P);
            return P;
        }

        // Fare/hedef bakışı → göz bebeği + hafif baş kayması
        static _resolveLook(P, la) {
            if (!la || typeof la.x !== 'number') return;
            const dx = P.isLeft ? -la.x : la.x;
            const dy = (typeof la.y === 'number' ? la.y : P.headY) - P.headY;
            P.lx = clamp(dx / 22, -1.3, 1.3);
            P.ly = clamp(dy / 30, -0.9, 0.9);
            P.lookShift = P.lx * 0.35;
        }

        static _layers(P) {
            const v = P.view;
            // Bacaklar her yönde gövdeden önce çizilir: şort kalçayı örter, uyluk altından çıkar
            let L;
            if (v === 'front') {
                if (P.sit && !P.floor) {
                    L = ['hairBack', 'torso', 'farLeg', 'nearLeg', 'farArm', 'nearArm', 'head'];   // bankta: uyluklar kameraya doğru
                } else if (P.sit || P.clapActive) {
                    // Önden yerde oturuş veya aktif önden alkış: eller gövde önünde kalmalı
                    L = ['hairBack', 'farLeg', 'nearLeg', 'torso', 'farArm', 'nearArm', 'head'];
                } else if (P.armLayerMode === 'behind') {
                    L = ['hairBack', 'farArm', 'nearArm', 'farLeg', 'nearLeg', 'torso', 'head'];
                } else if (P.armLayerMode === 'dynamic') {
                    const nearOver = (P.arms.near.camDepth || 0) >= 0;
                    const farOver = (P.arms.far.camDepth || 0) >= 0;
                    L = ['hairBack'];
                    if (!farOver) L.push('farArm');
                    if (!nearOver) L.push('nearArm');
                    L.push('farLeg', 'nearLeg', 'torso');
                    if (farOver) L.push('farArm');
                    if (nearOver) L.push('nearArm');
                    L.push('head');
                } else {
                    L = ['hairBack', 'farLeg', 'nearLeg', 'torso', 'farArm', 'nearArm', 'head'];
                }
            } else if (v === 'back') {
                if (!P.sit && !P.clapActive && P.armLayerMode === 'dynamic') {
                    const nearOver = (P.arms.near.camDepth || 0) >= 0;
                    const farOver = (P.arms.far.camDepth || 0) >= 0;
                    L = ['hairBack'];
                    if (!farOver) L.push('farArm');
                    if (!nearOver) L.push('nearArm');
                    L.push('farLeg', 'nearLeg', 'torso');
                    if (farOver) L.push('farArm');
                    if (nearOver) L.push('nearArm');
                    L.push('head');
                } else {
                    L = P.backArmsOver
                        ? ['hairBack', 'farLeg', 'nearLeg', 'torso', 'farArm', 'nearArm', 'head']
                        : ['hairBack', 'farArm', 'nearArm', 'farLeg', 'nearLeg', 'torso', 'head'];
                }
            } else L = ['hairBack', 'farArm', 'farLeg', 'nearLeg', 'torso', 'nearArm', 'head'];
            // Kalkan kol başın önünde (uzak kol çapraz/yan görünümde başın arkasında kalır)
            if (!(v === 'front' && P.sit && !P.floor)) L.splice(L.indexOf('torso') + 1, 0, 'shorts');
            const up = P.armsUp || {};
            const toEnd = k => { L = L.filter(x => x !== k); L.push(k); };
            if (up.near) toEnd('nearArm');
            if (up.far && (v === 'front' || v === 'back')) toEnd('farArm');
            return L;
        }

        // Üst gövde: kalça kayması + kalça etrafında eğim
        static _upper(ctx, P, fn) {
            ctx.save();
            if (P.bx) ctx.translate(P.bx, 0);
            if (P.lean) {
                ctx.translate(0, P.hy);
                ctx.rotate(P.lean);
                ctx.translate(0, -P.hy);
            }
            fn();
            ctx.restore();
        }

        // Kafa çerçevesi: kafa merkezi (0,0), eğim ve bakış kayması uygulanmış
        static _headFrame(ctx, P, fn) {
            ctx.save();
            ctx.translate(P.headX || 0, P.headY);
            ctx.rotate(P.headTilt);
            if (P.headScale && P.headScale !== 1) {
                // Çene altındaki boyun noktası sabit kalır; kafa, yüz, saç ve şapka birlikte ölçeklenir
                ctx.translate(0, HEAD_PIVOT); ctx.scale(P.headScale, P.headScale); ctx.translate(0, -HEAD_PIVOT);
            }
            ctx.translate(P.lookShift, 0);
            fn();
            ctx.restore();
        }

        static _groundShadow(ctx, P) {
            const lift = Math.max(0, -P.bounce);
            ctx.save();
            ctx.fillStyle = 'rgba(40, 30, 25, 0.22)';
            ctx.beginPath();
            if (P.sit && !P.floor) {
                // Bankta: bank kendi temas gölgesini çizer; avatarınki yalnızca ayakların altında, küçük (K2 de böyle)
                const a = P.legs.near.ankle, b = P.legs.far.ankle;
                const sx = ((a.x + b.x) / 2 + (P.view === 'front' || P.view === 'back' ? 0 : 1.2)) * SCALE * (P.isLeft ? -1 : 1);
                const sy = GROUND + (Math.max(a.y, b.y) + 1.6 - GROUND) * SCALE;
                ctx.ellipse(sx, sy, Math.abs(a.x - b.x) / 2 * SCALE + 5.0, 2.7, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
                return;
            }
            ctx.ellipse(P.bx * SCALE * (P.isLeft ? -1 : 1) * 0.5, GROUND + 0.4, Math.max(8.5, 12.5 - lift * 0.8) * SCALE, Math.max(3.0, 4.1 - lift * 0.2) * SCALE, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // --- Cel gölge yardımcıları -------------------------------------------------
        // fns: şekil fonksiyonları (beginPath çağırmaz). Hepsinin kesişimi boyanır:
        // önce gölge rengi, sonra sol-üste kaydırılmış kesişim ana renkle → sağ-alt hilal gölgede kalır.
        // Optimize akış: dev fillRect(-300,-300,600,600) ve ikinci gereksiz clip() kaldırıldı;
        // doğrudan şekil dolgusu ile matematiksel olarak birebir aynı A ∩ B kesişimi çizilir.
        static _celN(ctx, fns, base, shadow, dx = 1.3, dy = 0.9) {
            const len = fns.length;
            if (len === 0) return;
            ctx.save();
            if (len === 1) {
                const f = fns[0];
                ctx.beginPath();
                f(ctx);
                ctx.fillStyle = shadow;
                ctx.fill();
                ctx.clip();
                ctx.translate(-dx, -dy);
                ctx.beginPath();
                f(ctx);
                ctx.fillStyle = base;
                ctx.fill();
                ctx.restore();
                return;
            }
            for (let i = 0; i < len - 1; i++) {
                ctx.beginPath();
                fns[i](ctx);
                ctx.clip();
            }
            const last = fns[len - 1];
            ctx.beginPath();
            last(ctx);
            ctx.fillStyle = shadow;
            ctx.fill();
            ctx.clip();
            ctx.translate(-dx, -dy);
            for (let i = 0; i < len - 1; i++) {
                ctx.beginPath();
                fns[i](ctx);
                ctx.clip();
            }
            ctx.beginPath();
            last(ctx);
            ctx.fillStyle = base;
            ctx.fill();
            ctx.restore();
        }

        static _cel(ctx, pathFn, base, shadow, line, dx = 1.3, dy = 0.9, lw = 0.75) {
            this._celN(ctx, [pathFn], base, shadow, dx, dy);
            if (line) {
                ctx.beginPath(); pathFn(ctx);
                ctx.strokeStyle = line;
                ctx.lineWidth = lw;
                ctx.stroke();
            }
        }

        // Kauçuk uzuv: kontur → gölge → kaydırılmış ışık → vinil parlaması (eklem dikişi yok)
        // segs: { a, b, w0, w1 } (çaplar; w verilirse sabit). Her geçiş tüm bölütleri tek dolguda birleştirir.
        static _hose(ctx, segs, pal, far) {
            const base = far ? pal.far : pal.base;
            const shadow = far ? pal.farShadow : pal.shadow;
            const pass = (color, k, add, ox, oy) => {
                ctx.fillStyle = color;
                ctx.beginPath();
                for (const s of segs) {
                    const w0 = s.w0 !== undefined ? s.w0 : s.w, w1 = s.w1 !== undefined ? s.w1 : w0;
                    capsule(ctx, { x: s.a.x + ox, y: s.a.y + oy }, { x: s.b.x + ox, y: s.b.y + oy }, w0 / 2 * k + add, w1 / 2 * k + add);
                }
                ctx.fill();
            };
            pass(pal.line, 1, 0.75, 0, 0);
            pass(shadow, 1, 0, 0, 0);
            pass(base, 0.66, 0, -0.42, -0.2);
            if (!far) pass('rgba(255, 255, 255, 0.2)', 0.2, 0, -0.85, -0.5);
        }

        // --- Bacak & ayak -----------------------------------------------------------
        static _leg(ctx, P, L, pal, far, cloth, skipFoot = false, coveredKnee = false) {
            const f = P.female;
            const lw = P.limbW || 1;
            const tw0 = (f ? 4.6 : 4.8) * lw, tw1 = (f ? 3.3 : 3.6) * lw;     // uyluk kökü → diz
            const sw0 = (f ? 3.3 : 3.6) * lw, sw1 = (f ? 2.5 : 2.8) * lw;     // baldır → bilek
            const calf = lerpPt(L.knee, L.ankle, 0.3);
            this._hose(ctx, [
                { a: L.hip, b: L.knee, w0: tw0, w1: tw1 },
                { a: L.knee, b: calf, w0: tw1 * 0.94, w1: sw0 },
                { a: calf, b: L.ankle, w0: sw0, w1: sw1 }
            ], pal, far);
            if (!skipFoot) this._foot(ctx, P, L, pal, far);
            if (cloth && this._cuffInLegPass(P, L === P.legs.far)) this._shortsTube(ctx, P, L, cloth, 'leg', far);
            if (P.sit && !P.floor && P.view === 'front' && !coveredKnee) {
                // Önden oturuş: uyluk kameraya doğru → yuvarlak diz kapağı okunur
                const base = far ? pal.far : pal.base, shadow = far ? pal.farShadow : pal.shadow;
                this._cel(ctx, c => { c.ellipse(L.knee.x, L.knee.y + 0.3, tw1 / 2 + 0.45, tw1 / 2 + 0.2, 0, 0, Math.PI * 2); }, base, shadow, pal.line, 0.5, 0.5, 0.75);
                ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
                ctx.beginPath(); ctx.ellipse(L.knee.x - 0.6, L.knee.y - 0.3, 0.8, 0.45, -0.3, 0, Math.PI * 2); ctx.fill();
            }
        }

        // Önden bankta uyluklar kameraya doğru gelir: bacaklar gövdenin önünde çizilir
        static _legOverTorso(P) {
            return !!P.sit && P.view === 'front' && !P.floor;
        }

        // Paça hangi geçişte çizilir: gövdenin önündeki uyluk (bacakla birlikte); oturunca arkadan/çaprazdan
        // uyluk kökü kalçanın altına girer (bacak geçişi, gövde örter → kucakta kutu gibi paça olmaz);
        // yan/çaprazda uzak bacak yakın bacağın arkasında kalmalı (bacak geçişi); gerisi şort katmanında
        // (gövdenin üstünde, şortla tek parça).
        static _cuffInLegPass(P, isFar) {
            const v = P.view;
            if (this._legOverTorso(P)) return true;
            if (P.sit && (v === 'back' || v === 'backDiag' || v === 'frontDiag')) return true;
            return isFar && !(v === 'front' || v === 'back');
        }

        // Şort paçası: uyluğu saran, uca doğru hafif genişleyen kumaş tüp + dış yanda krem şerit.
        // mode 'layer': kontur altta (gövde üstünde çizilir, şortun gövde kısmıyla tek parça okunur)
        static _shortsTube(ctx, P, L, cloth, mode, dark) {
            const fem = P.female;
            const lw = P.limbW || 1;
            const tLen = P.thighLen || THIGH;
            const tw = (fem ? 4.6 : 4.8) * lw;
            const dx = L.knee.x - L.hip.x, dy = L.knee.y - L.hip.y;
            const len = Math.hypot(dx, dy) || 1;
            const ux = dx / len, uy = dy / len, px = -uy, py = ux;
            // Yan/çaprazda kalçanın arkasındaki uzak paça (bacak geçişi): genişlemez, dış üst köşesi
            // kalça çizgisinin altından eğimle çıkar (belde basamak gibi taşmasın)
            const behind = mode !== 'layer' && !this._legOverTorso(P);
            const hw0 = tw / 2 + 0.3, hw1 = behind ? hw0 : hw0 + (fem ? 0.25 : 0.4);
            const reach = fem ? Math.min(tLen * 0.32, len * 0.62) : Math.min(tLen * 0.5, len * 0.85);
            const back = behind ? 0.4 : 1.4;
            const s = { x: L.hip.x - ux * back, y: L.hip.y - uy * back };
            const e = { x: L.hip.x + ux * reach, y: L.hip.y + uy * reach };
            const outS = Math.sign(px * (L.hip.x - P.bx)) || 1;
            const tP = behind && outS > 0 ? hw0 - 1.4 : hw0, tM = behind && outS < 0 ? hw0 - 1.4 : hw0;
            // Önden/arkadan iç yan: paça ucu içe doğru daralır ve iç dikiş kısalır → iki paça arasında ters V (etek gibi okunmaz)
            let inS = 0;
            if (P.view === 'front' || P.view === 'back') inS = Math.sign(px * (P.bx - L.hip.x));
            const hwP = inS > 0 ? hw0 - 0.5 : hw1, hwM = inS < 0 ? hw0 - 0.5 : hw1;
            const eP = inS > 0 ? { x: e.x - ux * 0.6, y: e.y - uy * 0.6 } : e;
            const eM = inS < 0 ? { x: e.x - ux * 0.6, y: e.y - uy * 0.6 } : e;
            const path = c => {
                c.moveTo(s.x + px * tP, s.y + py * tP);
                c.lineTo(eP.x + px * hwP, eP.y + py * hwP);
                c.quadraticCurveTo(e.x + ux * 0.6, e.y + uy * 0.6, eM.x - px * hwM, eM.y - py * hwM);
                c.lineTo(s.x - px * tM, s.y - py * tM);
                c.closePath();
            };
            if (mode === 'clip') { ctx.beginPath(); path(ctx); ctx.clip(); return; }
            const base = dark ? shade(cloth.bottom, -8) : cloth.bottom;
            if (mode === 'layer') {
                ctx.beginPath(); path(ctx);
                ctx.strokeStyle = cloth.bottomLine; ctx.lineWidth = 1.5; ctx.stroke();
                this._cel(ctx, path, base, cloth.bottomShadow, null, 0.7, 0.5);
            } else {
                this._cel(ctx, path, base, cloth.bottomShadow, cloth.bottomLine, 0.7, 0.5, 0.75);
            }
            // Yan şerit: önden/arkadan dış yanda, yandan bacağın ortasında
            const v = P.view;
            let k = 0;
            if (v === 'front' || v === 'back') k = -(Math.sign(L.hip.x - P.bx) || 1) * 0.62;
            else if (v !== 'side') k = (L.hip.x < P.bx ? 1 : -1) * 0.35;
            ctx.save();
            ctx.beginPath(); path(ctx); ctx.clip();
            ctx.strokeStyle = cloth.trim;
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.moveTo(s.x + px * hw0 * k, s.y + py * hw0 * k);
            ctx.lineTo(e.x + px * hw1 * k + ux * 0.6, e.y + py * hw1 * k + uy * 0.6);
            ctx.stroke();
            ctx.restore();
        }

        // Şort katmanı: paçalar (bacak çerçevesinde) + gövde kısmı yeniden (gövde çerçevesinde) →
        // paça kökündeki leğen çizgisi kapanır, şort tek parça; ağ arası boşluk iki paçayı ayırır.
        static _shortsLayer(ctx, P, pal, cloth) {
            if (!this._cuffInLegPass(P, true)) this._shortsTube(ctx, P, P.legs.far, cloth, 'layer', false);
            else if (P.view !== 'front' && !P.sit) {
                // Uzak paça gövdenin arkasında: leğen alt konturu paçanın üstünde kalmasın (kumaş tek parça).
                // Yakın paça ve gövde dolgusu bunun üstüne gelir; kalça yan çizgisi aşağıda yeniden çizilir.
                ctx.save();
                this._shortsTube(ctx, P, P.legs.far, cloth, 'clip', true);
                this._upper(ctx, P, () => {
                    ctx.beginPath(); this._torsoPath(ctx, P, this._torsoDims(P));
                    ctx.strokeStyle = shade(cloth.bottom, -8); ctx.lineWidth = 1.1; ctx.stroke();
                });
                ctx.restore();
            }
            if (!this._cuffInLegPass(P, false)) this._shortsTube(ctx, P, P.legs.near, cloth, 'layer', false);
            this._upper(ctx, P, () => {
                const d = this._torsoDims(P);
                const pathFn = c => this._torsoPath(c, P, d);
                ctx.save();
                ctx.beginPath(); pathFn(ctx); ctx.clip();
                if (!P.female) { ctx.beginPath(); this._hemRegion(ctx, P, false); ctx.clip(); }   // atletin etek ucu korunur
                this._shortsBody(ctx, P, d, pathFn, cloth);
                ctx.restore();
                // Dolgu kalça kenar konturunun iç yarısını örttü → yenile (paça kökü çizgisi dönmesin)
                const top = this._shortTop(P);
                ctx.save();
                ctx.beginPath(); ctx.rect(-30, top - 0.3, 60, P.hy + 1.2 - (top - 0.3)); ctx.clip();
                ctx.beginPath(); pathFn(ctx);
                ctx.strokeStyle = pal.line; ctx.lineWidth = 0.75; ctx.stroke();
                ctx.restore();
            });
        }

        static _shortTop(P) { return (P.sy + P.hy) / 2 + 1.2 + 1.6; }

        // Atlet etek ucu bölgesi: above=true → ucun üstü (kumaş), false → ucun altı.
        // Erkek: belde şortun lastiğine biner, ortada hafif sarkar. Kadın: göbek üstünde kısa üst.
        static _hemRegion(c, P, above) {
            const wy = (P.sy + P.hy) / 2 + 1.2;
            const y0 = P.female ? wy - 1.0 : this._shortTop(P) - 0.3;
            const sag = P.female ? 0.35 : 0.7;
            const far = above ? -60 : 60;
            c.moveTo(-20, y0); c.lineTo(-9, y0);
            c.quadraticCurveTo(0, y0 + sag * 2, 9, y0);
            c.lineTo(20, y0); c.lineTo(20, far); c.lineTo(-20, far);
            c.closePath();
        }

        // Şortun gövde kısmı (gövde yoluna kırpılmış bağlamda çağrılır)
        static _shortsBody(ctx, P, d, pathFn, cloth) {
            const v = P.view, hy = P.hy;
            const top = this._shortTop(P);
            ctx.fillStyle = cloth.bottom;
            ctx.fillRect(-20, top, 40, 30);
            // Lastikli bel bandı + üst dikiş
            ctx.fillStyle = cloth.bottomShadow;
            ctx.fillRect(-20, top, 40, 1.15);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
            ctx.lineWidth = 0.28;
            ctx.beginPath(); ctx.moveTo(-20, top + 0.85); ctx.lineTo(20, top + 0.85); ctx.stroke();
            if (v !== 'side' && d.lobes) {
                const mx = (d.lobes[0].x + d.lobes[1].x) / 2;
                // Ağ dikişi: iki paçayı ayırır (etek gibi okunmasın)
                ctx.strokeStyle = 'rgba(15, 12, 10, 0.75)';
                ctx.lineWidth = 0.4;
                ctx.beginPath(); ctx.moveTo(mx, hy + 2.0); ctx.quadraticCurveTo(mx + 0.1, hy + 0.6, mx, hy - 0.5); ctx.stroke();
                // Bağcık (önden)
                if (v === 'front' || v === 'frontDiag') {
                    ctx.strokeStyle = cloth.trim;
                    ctx.lineWidth = 0.35;
                    ctx.beginPath();
                    ctx.moveTo(mx - 0.25, top + 0.6); ctx.quadraticCurveTo(mx - 0.6, top + 1.4, mx - 0.45, top + 2.3);
                    ctx.moveTo(mx + 0.25, top + 0.6); ctx.quadraticCurveTo(mx + 0.55, top + 1.3, mx + 0.5, top + 2.1);
                    ctx.stroke();
                    ctx.fillStyle = cloth.trim;
                    ctx.beginPath(); ctx.arc(mx - 0.45, top + 2.35, 0.22, 0, Math.PI * 2); ctx.arc(mx + 0.5, top + 2.15, 0.22, 0, Math.PI * 2); ctx.fill();
                }
            }
            // Kumaş cel gölgesi (sağ hilal) — leğen alt kenarında değil: orada paçalar devam ediyor,
            // alt kenar gölgesi ikinci bir etek çizgisi gibi okunuyordu
            ctx.save();
            ctx.beginPath(); ctx.rect(-30, -60, 60, hy + 0.4 + 60); ctx.clip();
            ctx.beginPath();
            ctx.rect(-300, -300, 600, 600);
            ctx.save(); ctx.translate(-1.4, -0.8); pathFn(ctx); ctx.restore();
            ctx.fillStyle = 'rgba(40, 15, 5, 0.22)';
            ctx.fill('evenodd');
            ctx.restore();
        }

        static _foot(ctx, P, L, pal, far) {
            const base = far ? pal.far : pal.base;
            const shadow = far ? pal.farShadow : pal.shadow;
            const v = P.view;
            ctx.save();
            ctx.translate(L.ankle.x, L.ankle.y);
            if (v === 'front' || v === 'back') {
                if (v === 'back' && (L.soleShow || 0) > 0.2) {
                    // Arkadan koşuda geriye kalkan çıplak ayak tabanı
                    const s = L.soleShow;
                    const h = 2.0 + s * 1.4;
                    this._cel(ctx, c => c.ellipse(0, 0.35, 2.15, h * 0.55, 0, 0, Math.PI * 2), shadow, pal.deep, pal.line, 0.4, 0.4, 0.75);
                    ctx.fillStyle = shade(pal.hex, -14, 0.5);
                    ctx.beginPath();
                    ctx.ellipse(0, 0.35 + h * 0.2, 1.3, 0.65, 0, 0, Math.PI * 2);
                    ctx.ellipse(0, 0.35 - h * 0.24, 1.55, 0.72, 0, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    const lift = L.lift || 0;
                    const fl = 1 - Math.min(0.4, lift * 0.12);
                    this._cel(ctx, c => c.ellipse(0, 0.9, 2.3, 1.55 * fl, 0, 0, Math.PI * 2), base, shadow, pal.line, 0.6, 0.6, 0.75);
                    if (v === 'front') {
                        ctx.strokeStyle = pal.lineSoft;
                        ctx.lineWidth = 0.3;
                        ctx.beginPath();
                        ctx.moveTo(-0.9, 1.6); ctx.lineTo(-0.9, 2.1);
                        ctx.moveTo(0.1, 1.7); ctx.lineTo(0.1, 2.2);
                        ctx.moveTo(1.0, 1.6); ctx.lineTo(1.0, 2.1);
                        ctx.stroke();
                    }
                }
            } else {
                ctx.rotate(-(L.footA || 0));
                const k = (v === 'side') ? 1 : 0.85;
                this._cel(ctx, c => {
                    c.moveTo(-1.6, -0.6);
                    c.quadraticCurveTo(-2.3, 1.6, -0.8, 1.9);
                    c.lineTo(3.8 * k, 1.9);
                    c.quadraticCurveTo(5.0 * k, 1.8, 4.6 * k, 0.6);
                    c.quadraticCurveTo(3.4 * k, -0.4, 1.4, -0.8);
                    c.closePath();
                }, base, shadow, pal.line, 0.6, 0.6, 0.75);
            }
            ctx.restore();
        }

        // --- Kol & el ---------------------------------------------------------------
        static _arm(ctx, P, A, pal, far) {
            const f = P.female;
            const lw = P.limbW || 1;
            const cap = (f ? 3.5 : 4.1) * lw;                           // omuz başı
            const uw0 = (f ? 3.0 : 3.5) * lw, uw1 = (f ? 2.6 : 2.95) * lw;     // üst kol → dirsek
            const fw0 = (f ? 2.6 : 2.95) * lw, fw1 = (f ? 2.1 : 2.4) * lw;     // ön kol → bilek
            const capEnd = lerpPt(A.sh, A.elbow, 0.38);
            this._hose(ctx, [
                { a: A.sh, b: capEnd, w0: cap, w1: uw0 },
                { a: capEnd, b: A.elbow, w0: uw0, w1: uw1 },
                { a: A.elbow, b: A.hand, w0: fw0, w1: fw1 }
            ], pal, far);
            if (A.open) { this._openHand(ctx, P, A, pal, far); return; }
            const base = far ? pal.far : pal.base;
            const shadow = far ? pal.farShadow : pal.shadow;
            const r = P.female ? 1.75 : 1.95;
            // Yuvarlak eldiven el + başparmak + kıvrık parmak çizgisi
            ctx.save();
            ctx.translate(A.hand.x, A.hand.y);
            this._cel(ctx, c => { c.arc(0, 0.5, r, 0, Math.PI * 2); }, base, shadow, pal.line, 0.5, 0.5, 0.75);
            if (P.view !== 'back') {
                const tx = (P.view === 'front') ? (A.sh.x > 0 ? -1 : 1) * r * 0.8 : r * 0.75;
                this._cel(ctx, c => { c.ellipse(tx, -0.1, 0.75, 1.05, 0.4, 0, Math.PI * 2); }, base, shadow, pal.line, 0.3, 0.3, 0.6);
                ctx.strokeStyle = pal.lineSoft;
                ctx.lineWidth = 0.3;
                ctx.beginPath();
                ctx.arc(0, 0.5, r * 0.55, Math.PI * 0.25, Math.PI * 0.75);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Açık el (el sallama): avuç + 4 parmak + gövdeye bakan başparmak
        static _openHand(ctx, P, A, pal, far) {
            const base = far ? pal.far : pal.base;
            const shadow = far ? pal.farShadow : pal.shadow;
            const r = P.female ? 1.8 : 2.0;
            const h = A.hand;
            const dx = h.x - A.elbow.x, dy = h.y - A.elbow.y;
            const d = Math.hypot(dx, dy) || 1;
            const ux = dx / d, uy = dy / d, px = -uy, py = ux;
            const rot = Math.atan2(py, px);
            const ts = Math.abs(h.x + px * r) < Math.abs(h.x - px * r) ? 1 : -1;
            const shapes = c => {
                for (const i of [-1.5, -0.5, 0.5, 1.5]) {
                    const along = r * 0.95 + 0.55 - Math.abs(i) * 0.22;
                    addEll(c, h.x + ux * along + px * i * 0.92, h.y + uy * along + py * i * 0.92, 0.62, 1.3, rot);
                }
                addEll(c, h.x + px * ts * r - ux * 0.1, h.y + py * ts * r - uy * 0.1, 0.72, 1.15, rot + ts * 0.6);
                c.moveTo(h.x + r, h.y);
                c.arc(h.x, h.y, r, 0, Math.PI * 2);
            };
            // Önce kalın kontur, üstüne dolgu: birleşik tek dış hat
            ctx.beginPath(); shapes(ctx);
            ctx.strokeStyle = pal.line;
            ctx.lineWidth = 1.5;
            ctx.stroke();
            this._celN(ctx, [shapes], base, shadow, 0.5, 0.5);
        }

        // --- Gövde ------------------------------------------------------------------
        // nb: boyun kökü yarı genişliği, nx: boyun kayması, lobes: bacak kökleri (soldan sağa, kalça eklemi x'i + yarıçap)
        static _torsoDims(P) {
            const v = P.view, f = P.female;
            const ws = P.widthScale || 1;
            const sws = lerp(1, ws, 0.8);
            const nb = f ? 1.95 : 2.35;
            const rr = (f ? 2.3 : 2.4) * (P.limbW || 1), rf = (f ? 1.95 : 2.05) * (P.limbW || 1);
            if (v === 'side') return { sL: 4.3 * sws, sR: (f ? 5.0 : 4.9) * sws, wL: 3.5 * sws, wR: (f ? 3.2 : 3.8) * sws, hL: (f ? 5.1 : 4.5) * sws, hR: 3.8 * sws, cx: 0, nb: nb * 0.85, nx: 0.6 };
            if (v === 'frontDiag') return { sL: P.sh * 0.95, sR: P.sh * 0.74, wL: P.wa * 0.95, wR: P.wa * 0.78, hL: P.hp * 0.94, hR: P.hp * 0.8, cx: -0.3, nb, nx: 0.7,
                lobes: [{ x: -2.4 * ws, r: rr }, { x: 2.6 * ws, r: rf }] };
            if (v === 'backDiag') return { sL: P.sh * 0.74, sR: P.sh * 0.95, wL: P.wa * 0.78, wR: P.wa * 0.95, hL: P.hp * 0.8, hR: P.hp * 0.94, cx: 0.3, nb, nx: -0.1,
                lobes: [{ x: -2.6 * ws, r: rf }, { x: 2.4 * ws, r: rr }] };
            return { sL: P.sh, sR: P.sh, wL: P.wa, wR: P.wa, hL: P.hp, hR: P.hp, cx: 0, nb, nx: 0,
                lobes: [{ x: -P.hipX, r: rr }, { x: P.hipX, r: rr }] };
        }

        static _torsoPath(c, P, d) {
            const sy = P.sy, hy = P.hy, x = d.cx;
            const wy = (sy + hy) / 2 + 1.2;
            const shY = sy + 1.9;                                   // omuz ucu (boyun kökünden aşağıda → eğimli omuz)
            const n0 = x + d.nx - d.nb, n1 = x + d.nx + d.nb;
            c.moveTo(n0, sy);
            c.quadraticCurveTo(x + d.nx, sy - 0.3, n1, sy);                                         // boyun kökü
            c.bezierCurveTo(n1 + 1.6, sy + 0.1, x + d.sR - 0.5, sy + 0.25, x + d.sR, shY);          // sağ trapez → omuz
            c.bezierCurveTo(x + d.sR + 0.15, wy - 3.0, x + d.wR, wy - 1.8, x + d.wR, wy);          // sağ bel
            c.bezierCurveTo(x + d.wR, wy + 1.8, x + d.hR, hy - 2.0, x + d.hR, hy);                // sağ kalça
            this._pelvisPath(c, P, d);                                                              // → (x - hL, hy)
            c.bezierCurveTo(x - d.hL, hy - 2.0, x - d.wL, wy + 1.8, x - d.wL, wy);
            c.bezierCurveTo(x - d.wL, wy - 1.8, x - d.sL - 0.15, wy - 3.0, x - d.sL, shY);
            c.bezierCurveTo(x - d.sL + 0.5, sy + 0.25, n0 - 1.6, sy + 0.1, n0, sy);
            c.closePath();
        }

        // Leğen: kalça dış hattı içe kıvrılıp uyluk köküne iner; iki yarım + ağ (önden/arkadan),
        // yandan önde uyluk kökü, arkada kalça yuvarlağı. Bacaklar bu kenarın altından çıkar.
        static _pelvisPath(c, P, d) {
            const hy = P.hy, x = d.cx;
            const R = x + d.hR, L = x - d.hL;
            if (P.view === 'side') {
                c.quadraticCurveTo(R, hy + 1.3, R - 1.0, hy + 2.2);
                c.bezierCurveTo(R - 2.6, hy + 3.1, L + 1.0, hy + 3.0, L + 0.3, hy + 1.6);
                c.quadraticCurveTo(L, hy + 0.9, L, hy);
                return;
            }
            const a = d.lobes[0], b = d.lobes[1];
            const by = hy + 2.6, cy = hy + 1.9, mx = (a.x + b.x) / 2;
            c.quadraticCurveTo(R, hy + 1.1, b.x + b.r, hy + 1.9);
            c.bezierCurveTo(b.x + b.r, by, mx + 0.7, by, mx, cy);
            c.bezierCurveTo(mx - 0.7, by, a.x - a.r, by, a.x - a.r, hy + 1.9);
            c.quadraticCurveTo(L, hy + 1.1, L, hy);
        }

        static _torso(ctx, P, pal, wear, cloth) {
            const d = this._torsoDims(P);
            const pathFn = c => this._torsoPath(c, P, d);
            const sy = P.sy;

            // Boyun: çene altında gölgede kalan kısa sütun; gövdenin boyun köküne oturur
            const nx = d.cx + d.nx;
            const nw = d.nb - 0.3;
            this._cel(ctx, c => { c.roundRect(nx - nw, sy - 4.4, nw * 2, 4.8, 1.0); }, pal.shadow, pal.deep, pal.line, 0.6, 0, 0.75);

            this._torsoFill(ctx, P, pal, wear, cloth, d, pathFn);

            // Tek kontur
            ctx.beginPath(); pathFn(ctx);
            ctx.strokeStyle = pal.line;
            ctx.lineWidth = 0.75;
            ctx.stroke();
        }

        // Omuz kaynaşması: kolun omuz başı gövdenin içinde kalan üst kısmında gövde dolgusu yeniden çizilir →
        // kolun iç konturu koltuk altında başlar, omuz gövdeden akarak kola döner (yapıştırılmış kol görünmez)
        static _shoulderBlend(ctx, P, A, pal, wear, cloth) {
            const d = this._torsoDims(P);
            const pathFn = c => this._torsoPath(c, P, d);
            const r = (P.female ? 3.5 : 4.1) * (P.limbW || 1) / 2 * 0.95;
            ctx.save();
            ctx.beginPath(); pathFn(ctx); ctx.clip();
            ctx.beginPath(); ctx.arc(A.sh.x, A.sh.y - 0.55, r, 0, Math.PI * 2); ctx.clip();
            this._torsoFill(ctx, P, pal, wear, cloth, d, pathFn);
            ctx.restore();
        }

        static _torsoFill(ctx, P, pal, wear, cloth, d, pathFn) {
            const v = P.view;
            const sy = P.sy, hy = P.hy;
            const wy = (sy + hy) / 2 + 1.2;
            const nx = d.cx + d.nx;
            const wearTop = typeof wear === 'object' ? !!wear.top : !!wear;
            const wearBottom = typeof wear === 'object' ? !!wear.bottom : !!wear;
            // Ten gövde
            this._cel(ctx, pathFn, pal.base, pal.shadow, null, 1.4, 0.8);

            ctx.save();
            ctx.beginPath(); pathFn(ctx); ctx.clip();
            const navel = () => {
                ctx.fillStyle = pal.deep;
                ctx.beginPath();
                ctx.ellipse(v === 'frontDiag' ? 0.2 : 0, wy + 0.8, 0.35, 0.5, 0, 0, Math.PI * 2);
                ctx.fill();
            };
            if (wearBottom) {
                // Şortun gövde kısmı (paçalar şort katmanında)
                this._shortsBody(ctx, P, d, pathFn, cloth);
            }
            if (wearTop) {
                if (P.female && (v === 'front' || v === 'frontDiag')) navel();   // kısa üst: göbek açıkta

                // Üst: erkekte atlet, kadında kısa spor üst — etek ucunun üstünde
                ctx.save();
                ctx.beginPath(); this._hemRegion(ctx, P, true); ctx.clip();
                ctx.fillStyle = cloth.top;
                ctx.fillRect(-20, sy - 6, 40, 40);
                // Yaka + kol oyuntusu (derin): aradaki şerit askı olur
                const f = P.female;
                const cut = [];
                if (v === 'front') {
                    cut.push([0, sy - 0.6, f ? 2.6 : 2.8, 2.8]);
                    cut.push([-(d.sL + 0.4), sy + 2.4, 2.7, 4.1], [d.sR + 0.4, sy + 2.4, 2.7, 4.1]);
                } else if (v === 'back') {
                    cut.push([0, sy - 0.8, 2.6, 1.6]);
                    if (f) cut.push([-(d.sL + 0.1), sy + 2.6, 3.4, 4.2], [d.sR + 0.1, sy + 2.6, 3.4, 4.2]);   // sporcu sırtı
                    else cut.push([-(d.sL + 0.4), sy + 2.4, 2.7, 4.1], [d.sR + 0.4, sy + 2.4, 2.7, 4.1]);
                } else if (v === 'frontDiag') {
                    cut.push([nx, sy - 0.6, 2.6, 2.6]);
                    cut.push([d.cx - d.sL - 0.3, sy + 2.5, 2.6, 4.0], [d.cx + d.sR + 0.3, sy + 2.3, 2.2, 3.6]);
                } else if (v === 'backDiag') {
                    cut.push([nx, sy - 0.8, 2.5, 1.5]);
                    cut.push([d.cx - d.sL - 0.3, sy + 2.3, 2.2, 3.6], [d.cx + d.sR + 0.3, sy + 2.5, 2.6, 4.0]);
                } else {
                    cut.push([1.9, sy - 0.3, 1.6, 2.0], [0.2, sy + 2.4, 2.5, 3.6]);
                }
                ctx.fillStyle = pal.base;
                const cutPath = () => {
                    ctx.beginPath();
                    for (const [x, y, rx, ry] of cut) { ctx.moveTo(x + rx, y); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
                };
                // Oyuntularda ten, gövdedeki aynı cel ışığıyla geri gelir (düz renk yama olmasın)
                cutPath();
                ctx.save(); ctx.clip();
                this._cel(ctx, pathFn, pal.base, pal.shadow, null, 1.4, 0.8);
                ctx.restore();
                cutPath();
                // Krem biye: yaka ve kol ağzı kenarları
                ctx.strokeStyle = cloth.trim;
                ctx.lineWidth = 0.5;
                ctx.stroke();
                // Kadın: alt lastik bandı
                if (f) {
                    ctx.strokeStyle = cloth.topShadow;
                    ctx.lineWidth = 1.5;
                    ctx.save(); ctx.translate(0, -0.75);
                    ctx.beginPath(); ctx.moveTo(-9, wy - 1.0); ctx.quadraticCurveTo(0, wy - 1.0 + 0.7, 9, wy - 1.0); ctx.stroke();
                    ctx.restore();
                    ctx.strokeStyle = cloth.trim;
                    ctx.lineWidth = 0.35;
                    ctx.save(); ctx.translate(0, -1.5);
                    ctx.beginPath(); ctx.moveTo(-9, wy - 1.0); ctx.quadraticCurveTo(0, wy - 1.0 + 0.7, 9, wy - 1.0); ctx.stroke();
                    ctx.restore();
                } else if (v !== 'side') {
                    // Erkek: etek ucunda koyu dikiş
                    const top = this._shortTop(P);
                    ctx.strokeStyle = cloth.topShadow;
                    ctx.lineWidth = 0.6;
                    ctx.save(); ctx.translate(0, -0.45);
                    ctx.beginPath(); ctx.moveTo(-9, top - 0.3); ctx.quadraticCurveTo(0, top - 0.3 + 1.4, 9, top - 0.3); ctx.stroke();
                    ctx.restore();
                    if (v === 'front' || v === 'frontDiag') {
                        // Göğüs çizgisi (çok hafif; kas tişörtü gibi okunmasın)
                        const cx = v === 'frontDiag' ? 0.4 : 0;
                        ctx.lineWidth = 0.35;
                        ctx.strokeStyle = 'rgba(90, 30, 15, 0.18)';
                        ctx.beginPath();
                        ctx.moveTo(cx - 3.2, sy + 4.4); ctx.quadraticCurveTo(cx - 1.6, sy + 5.3, cx, sy + 4.7);
                        ctx.quadraticCurveTo(cx + 1.6, sy + 5.3, cx + 3.2, sy + 4.4);
                        ctx.stroke();
                    }
                }
                ctx.restore();

                // Kumaş cel gölgesi (sağ-alt hilal), tenle aynı ışık — yalnız üst bölgede (şort kendi gölgesini çizdi)
                ctx.save();
                ctx.beginPath(); this._hemRegion(ctx, P, true); ctx.clip();
                ctx.beginPath();
                ctx.rect(-300, -300, 600, 600);
                ctx.save(); ctx.translate(-1.4, -0.8); pathFn(ctx); ctx.restore();
                ctx.fillStyle = 'rgba(40, 15, 5, 0.22)';
                ctx.fill('evenodd');
                ctx.restore();
            } else {
                if (v === 'front' || v === 'frontDiag') navel();
                // Vinil parlaması (sol-üst göğüs) — yalnız tende; kumaşta leke gibi okunuyordu
                ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
                ctx.beginPath();
                ctx.ellipse(d.cx - d.sL * 0.42, sy + 3.4, 1.5, 2.8, -0.25, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // --- Kafa -------------------------------------------------------------------
        // Tek parça Bezier kafa silüeti: üst kubbe mevcut saç/bereyle uyumlu (~20×19),
        // elmacıktan aşağıya çeneye daralır (erkekte hafif köşeli, kadında yumuşak çene);
        // çapraz ve yan profilde üst üste elips yerine tek akışlı alın-burun-çene hattı.
        static _headPath(c, v, female) {
            const rx = female ? 9.5 : 9.7;
            const botY = female ? 9.4 : 9.6;
            if (v === 'side') {
                const chinX = female ? 5.9 : 6.4;
                const noseX = female ? 9.35 : 9.65;
                c.moveTo(-0.8, -9.5);
                c.bezierCurveTo(4.8, -9.5, 8.2, -6.2, 8.3, -1.4);
                c.quadraticCurveTo(8.15, 0.2, 8.35, 1.0);
                c.quadraticCurveTo(noseX + 0.25, 2.0, noseX - 0.1, 2.75);
                c.quadraticCurveTo(8.9, 3.2, 8.3, 3.35);
                c.bezierCurveTo(8.7, 4.3, 8.6, 5.8, 7.9, 7.1);
                c.bezierCurveTo(7.4, 8.4, chinX + 0.5, botY - 0.2, chinX - 1.2, botY);
                c.bezierCurveTo(2.0, botY + 0.1, -2.8, 8.8, -5.8, 6.6);
                c.bezierCurveTo(-8.4, 4.6, -9.5, 1.6, -9.5, -1.6);
                c.bezierCurveTo(-9.5, -6.4, -5.8, -9.5, -0.8, -9.5);
                c.closePath();
            } else if (v === 'frontDiag') {
                const chinX = female ? 1.8 : 2.1;
                c.moveTo(-0.3, -9.5);
                c.bezierCurveTo(5.6, -9.5, 9.2, -6.0, 8.9, -1.2);
                c.bezierCurveTo(8.8, 1.4, 9.15, 3.8, 8.15, 5.9);
                c.bezierCurveTo(7.05, 8.0, chinX + (female ? 2.4 : 3.2), botY, chinX, botY);
                c.bezierCurveTo(chinX - (female ? 3.8 : 4.2), botY - 0.1, -7.2, 7.6, -8.5, 4.4);
                c.bezierCurveTo(-9.5, 2.0, -rx, 0.2, -rx, -1.4);
                c.bezierCurveTo(-rx, -6.2, -5.8, -9.5, -0.3, -9.5);
                c.closePath();
            } else if (v === 'backDiag') {
                c.moveTo(0.3, -9.5);
                c.bezierCurveTo(5.8, -9.5, rx, -6.2, rx, -1.4);
                c.bezierCurveTo(rx, 0.8, 9.2, 3.6, 8.0, 5.8);
                c.bezierCurveTo(6.6, 8.2, 2.6, botY, -0.8, botY);
                c.bezierCurveTo(-4.6, botY - 0.1, -7.8, 7.2, -8.7, 4.0);
                c.bezierCurveTo(-9.3, 1.8, -9.2, -0.4, -9.1, -1.6);
                c.bezierCurveTo(-8.8, -6.2, -5.4, -9.5, 0.3, -9.5);
                c.closePath();
            } else {
                const jawX = female ? 6.6 : 7.3;
                const chinX = female ? 2.4 : 3.2;
                c.moveTo(0, -9.5);
                c.bezierCurveTo(rx * 0.60, -9.5, rx, -6.2, rx, -1.2);
                c.bezierCurveTo(rx, 2.4, jawX + 1.5, 5.4, chinX + 1.8, 7.9);
                c.bezierCurveTo(chinX + 0.5, botY - 0.1, chinX * 0.45, botY, 0, botY);
                c.bezierCurveTo(-chinX * 0.45, botY, -(chinX + 0.5), botY - 0.1, -(chinX + 1.8), 7.9);
                c.bezierCurveTo(-(jawX + 1.5), 5.4, -rx, 2.4, -rx, -1.2);
                c.bezierCurveTo(-rx, -6.2, -rx * 0.60, -9.5, 0, -9.5);
                c.closePath();
            }
        }

        static _head(ctx, P, p, pal, eye) {
            const v = P.view;
            this._headFrame(ctx, P, () => {
                // Kulaklar (daha derli toplu ve kafa hattına yakın)
                const ex = P.female ? 9.1 : 9.3;
                const ear = (x, y, flip) => this._cel(ctx, c => { c.ellipse(x, y, 1.45, 2.15, flip * 0.14, 0, Math.PI * 2); }, pal.base, pal.shadow, pal.line, 0.45, 0.35, 0.72);
                if (v === 'front' || v === 'back') { ear(-ex, 1.1, -1); ear(ex, 1.1, 1); }
                else if (v === 'frontDiag') ear(-(ex - 0.5), 1.1, -1);
                else if (v === 'backDiag') ear(ex - 0.5, 1.1, 1);

                this._items(ctx, P, p, 'under');

                // Kafatası: tek akışlı dış kontur + iki tonlu cel gölge
                const hp = c => this._headPath(c, v, P.female);
                ctx.beginPath(); hp(ctx);
                ctx.strokeStyle = pal.line;
                ctx.lineWidth = 1.5;                         // alttan kontur → görünen 0.75, gövdeyle aynı
                ctx.stroke();
                this._celN(ctx, [hp], pal.base, pal.shadow, 1.45, 1.05);

                // Alın parlaması ('soft' varsayılan: hafif; 'classic': eski parlak vinil) + ense
                const classicGloss = Karakter4CRenderer.foreheadGloss === 'classic';
                ctx.save();
                ctx.beginPath(); hp(ctx); ctx.clip();
                ctx.fillStyle = classicGloss ? 'rgba(255, 255, 255, 0.28)' : 'rgba(255, 255, 255, 0.08)';
                ctx.beginPath();
                ctx.ellipse(v === 'side' ? -2.5 : -3.6, -5.6, classicGloss ? 3.0 : 2.5, classicGloss ? 1.5 : 1.15, -0.45, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = classicGloss ? 'rgba(255, 255, 255, 0.5)' : 'rgba(255, 255, 255, 0.14)';
                ctx.beginPath();
                ctx.ellipse(v === 'side' ? -1.0 : -1.8, -7.0, classicGloss ? 0.8 : 0.65, classicGloss ? 0.45 : 0.35, -0.45, 0, Math.PI * 2);
                ctx.fill();
                if (v === 'back' || v === 'backDiag') {
                    ctx.fillStyle = shade(pal.hex, -18, 0.5);
                    ctx.beginPath();
                    ctx.ellipse(v === 'backDiag' ? -0.6 : 0, 8.4, 5.2, 2.2, 0, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();

                if (v === 'side') {
                    ear(-1.9, 1.3, -1);
                    ctx.strokeStyle = pal.lineSoft;
                    ctx.lineWidth = 0.38;
                    ctx.beginPath();
                    ctx.arc(-1.75, 1.35, 0.85, -Math.PI * 0.4, Math.PI * 0.7);
                    ctx.stroke();
                }

                const faceView = v === 'front' || v === 'frontDiag' || v === 'side';
                const faceEng = global.FaceAccessoryEngine;
                const faceItem = (faceEng && p && p.face) ? faceEng.resolve(p.face, p.faceColor) : null;
                const headRig = (faceItem || (p && p.hat && global.HatEngine)) ? this._toHeadContract(P, p) : null;

                if (faceView) {
                    ctx.save();
                    ctx.beginPath(); hp(ctx); ctx.clip();   // yüz kafa hattının dışına taşmasın
                    this._face(ctx, P, p, pal, eye);
                    if (faceItem && headRig) faceEng.draw(ctx, headRig, faceItem, 'skin');
                    ctx.restore();
                    if (faceItem && headRig) faceEng.draw(ctx, headRig, faceItem, 'chin');
                }

                this._items(ctx, P, p, 'over');            // saç kütlesi / perçem

                if (faceView) {                             // kaşlar perçemin üstünde (çizgi film geleneği)
                    ctx.save();
                    ctx.beginPath(); hp(ctx); ctx.clip();
                    this._brows(ctx, P, p);
                    ctx.restore();
                    if (faceItem && headRig) faceEng.draw(ctx, headRig, faceItem, 'over');
                }

                this._items(ctx, P, p, 'hat');
            });
        }

        // --- Eşyalar (saç / şapka) ----------------------------------------------------
        static _itemPalette(hex) {
            const key = String(hex || '');
            let pal = _itemPalCache.get(key);
            if (pal) return pal;
            pal = {
                hex, base: shade(hex, 0), shadow: shade(hex, -38), deep: shade(hex, -60), light: shade(hex, 24),
                line: shade(hex, -95), groove: shade(hex, -34, 0.8), sheen: 'rgba(255, 255, 255, 0.22)'
            };
            if (_itemPalCache.size >= 128) _itemPalCache.clear();
            _itemPalCache.set(key, pal);
            return pal;
        }

        static _toHeadContract(P, p) {
            const f = P.female;
            const v = P.view;
            return {
                head: {
                    rx: f ? 9.5 : 9.7,
                    ry: 9.5,
                    botY: f ? 9.4 : 9.6,
                    cx: v === 'side' ? -0.6 : (v === 'frontDiag' ? -0.25 : (v === 'backDiag' ? 0.25 : 0)),
                    sway: P.sway || 0,
                    view: v,
                    female: f,
                    hasHat: !!(p && p.hat && p.hat !== 'none'),
                    face: (v === 'front' || v === 'frontDiag' || v === 'side') ? this._faceLayout(v) : null,
                    headPath: c => this._headPath(c, v, f)
                },
                style: K4C_STYLE
            };
        }

        static _items(ctx, P, p, part) {
            if (part === 'hat' && p.hat && global.HatEngine) {
                const uHat = global.HatEngine.resolve(p.hat, p.hatColor);
                if (uHat) {
                    global.HatEngine.draw(ctx, this._toHeadContract(P, p), uHat);
                    return;
                }
            }
            if (part !== 'hat' && p.hair && global.HairCatalog && global.HairEngine) {
                const uHair = global.HairCatalog.resolve(p.hair, p.hairColor);
                if (uHair) {
                    global.HairEngine.drawHair(ctx, this._toHeadContract(P, p), uHair, part);
                    return;
                }
            }
            const reg = global.K4CItems;
            if (!reg) return;
            if (part === 'hat') {
                const hat = p.hat && reg.hats && reg.hats[p.hat];
                if (hat) hat.draw(ctx, P, this._itemPalette(p.hatColor || hat.color), this.util);
                return;
            }
            const hair = p.hair && reg.hair && reg.hair[p.hair];
            if (hair) hair.draw(ctx, part, P, this._itemPalette(p.hairColor || hair.color), this.util);
        }

        // --- Yüz --------------------------------------------------------------------
        // Tek temiz yüz: derli toplu ve yukarıda gözler (ry ~2.0, ±3.6), göze yakın kaş (-3.1)
        // ve sakin yarım tebessümlü nötr ağız.
        static _faceLayout(v) {
            if (v === 'side') {
                return { eyes: [{ x: 5.4, y: 0.0, s: 0.6, side: 1 }], mouth: { x: 7.0, y: 4.7, s: 0.52 }, nose: null, blush: [{ x: 4.0, y: 3.3, s: 0.7 }] };
            }
            if (v === 'frontDiag') {
                return {
                    eyes: [{ x: -1.1, y: 0.0, s: 0.98, side: -1 }, { x: 4.9, y: -0.05, s: 0.72, side: 1 }],
                    mouth: { x: 2.6, y: 4.7, s: 0.82 }, nose: { x: 3.5, y: 2.6 },
                    blush: [{ x: -3.7, y: 3.3, s: 0.85 }, { x: 6.7, y: 3.2, s: 0.5 }]
                };
            }
            return {
                eyes: [{ x: -3.6, y: 0.0, s: 1.0, side: -1 }, { x: 3.6, y: 0.0, s: 1.0, side: 1 }],
                mouth: { x: 0, y: 4.7, s: 0.92 }, nose: { x: 0, y: 2.6 },
                blush: [{ x: -5.4, y: 3.3, s: 0.85 }, { x: 5.4, y: 3.3, s: 0.85 }]
            };
        }

        static _expr(P, p) {
            if (p && EXPRESSIONS.includes(p.expression)) return p.expression;
            if (P.em === 'dance' && P.ew > 0.5) return 'mutlu';
            return '';
        }

        static _face(ctx, P, p, pal, eyeColor) {
            const F = this._faceLayout(P.view);
            const expr = this._expr(P, p);
            const afk = P.afk;
            const talking = !!(p && p.isTalking);

            // Allık + yanak parıltısı. 'soft' (varsayılan): çok hafif allık, beyaz parıltı yalnızca mutlu ifadede.
            const soft = Karakter4CRenderer.cheekStyle !== 'classic';
            const happy = expr === 'mutlu';
            F.blush.forEach(b => {
                const a = happy ? 0.36 : (soft ? (P.female ? 0.16 : 0.08) : (P.female ? 0.30 : 0.22));
                ctx.fillStyle = `rgba(255, 118, 132, ${a})`;
                ctx.beginPath();
                ctx.ellipse(b.x, b.y, 2.0 * b.s, 1.15, 0, 0, Math.PI * 2);
                ctx.fill();
                if (soft && !happy) return;
                ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
                ctx.beginPath();
                ctx.ellipse(b.x - 0.55 * b.s, b.y - 0.45, 0.42 * b.s, 0.26, -0.3, 0, Math.PI * 2);
                ctx.fill();
            });

            const ink = '#181412';
            F.eyes.forEach(e => {
                let kind = afk ? 'closed' : ({ mutlu: 'happy', saskin: 'wide', kizgin: 'angry', uzgun: 'sad', goz_kirp: 'open' }[expr] || 'open');
                if (expr === 'goz_kirp' && e.side === -1) kind = 'happy';
                if (P.blink > 0.7 && kind !== 'happy') kind = 'closed';
                this._eye(ctx, e, kind, eyeColor, P.lx, P.ly, P.blink, P.female, ink);
            });

            if (F.nose) {
                const nx = F.nose.x + P.lx * 0.25;
                ctx.fillStyle = shade(pal.hex, -34, 0.38);
                ctx.beginPath(); ctx.ellipse(nx + 0.1, F.nose.y + 0.15, 0.72, 0.46, 0, 0, Math.PI * 2); ctx.fill();
            }

            const talkOpen = talking ? Math.max(0, Math.sin(P.now / 105) * 0.65 + Math.sin(P.now / 175) * 0.35) : 0;
            const cheer = (P.em === 'wave' || P.em === 'clap') && P.ew > 0.5;
            const mk = afk ? 'flat' : (talkOpen > 0.18 ? 'talk' : ({ mutlu: 'grin', saskin: 'o', kizgin: 'frown', uzgun: 'down', goz_kirp: 'smirk' }[expr] || (cheer ? 'open' : 'smile')));
            this._mouth(ctx, F.mouth, mk, talkOpen, P.female, ink, isDark(pal.hex));
        }

        static _brows(ctx, P, p) {
            const F = this._faceLayout(P.view);
            const expr = this._expr(P, p);
            const dark = isDark(p && p.skinColor || '#f6c8a0');
            F.eyes.forEach(e => this._brow(ctx, e, expr, P.female, P.afk, dark));
        }

        // Göz: K2 netliğinde çerçevesiz, yüksek kontrastlı 3 katmanlı roundRect göz
        // (saf beyaz ak + derin renkli iris + tek keskin beyaz ışıltı; 1x'te 4 px'de bile jilet gibi okunur)
        static _eye(ctx, e, kind, iris, lx, ly, blink, female, ink) {
            ctx.save();
            ctx.translate(e.x, e.y);
            ctx.scale(e.s, 1);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = ink;
            const lw = w => w / Math.max(0.6, e.s);
            const lash = (open, halfH, halfW) => {
                // Kadın için dış köşeden yukarı kıvrılan çift kirpik
                ctx.strokeStyle = ink;
                ctx.lineWidth = lw(0.75);
                ctx.beginPath();
                ctx.moveTo(e.side * (halfW - 0.1), -halfH * 0.65 * open);
                ctx.quadraticCurveTo(e.side * (halfW + 0.8), -halfH * 0.95 * open, e.side * (halfW + 1.35), -halfH * 1.18 * open);
                ctx.moveTo(e.side * (halfW - 0.45), -halfH * 0.85 * open);
                ctx.quadraticCurveTo(e.side * (halfW + 0.25), -halfH * 1.25 * open, e.side * (halfW + 0.65), -halfH * 1.5 * open);
                ctx.stroke();
            };

            if (kind === 'happy') {
                // ^ gülen göz
                ctx.lineWidth = lw(1.2);
                ctx.beginPath();
                ctx.arc(0, 0.9, 1.75, Math.PI * 1.14, Math.PI * 1.86);
                ctx.stroke();
                if (female) {
                    ctx.lineWidth = lw(0.7);
                    ctx.beginPath();
                    ctx.moveTo(e.side * 1.55, 0.25);
                    ctx.quadraticCurveTo(e.side * 2.2, 0.0, e.side * 2.6, -0.45);
                    ctx.stroke();
                }
            } else if (kind === 'closed') {
                // ◡ huzurlu kapalı göz
                ctx.lineWidth = lw(1.15);
                ctx.beginPath();
                ctx.arc(0, -0.4, 1.7, Math.PI * 0.16, Math.PI * 0.84);
                ctx.stroke();
                if (female) {
                    ctx.lineWidth = lw(0.7);
                    ctx.beginPath();
                    ctx.moveTo(e.side * 1.55, 0.35);
                    ctx.quadraticCurveTo(e.side * 2.2, 0.25, e.side * 2.6, -0.15);
                    ctx.stroke();
                }
            } else {
                const wide = kind === 'wide';
                const w = wide ? 3.8 : 3.5;
                const h = wide ? 4.2 : 3.7;
                const hw = w / 2, hh = h / 2;
                const rad = 1.15;
                const open = Math.max(0.08, 1 - blink * 0.92);
                const inner = -e.side;
                let lidA = null, lidB = null;
                if (kind === 'angry') { lidA = { x: inner * (hw + 0.3), y: -hh * 0.2 }; lidB = { x: -inner * (hw + 0.3), y: -hh * 0.92 }; }
                else if (kind === 'sad') { lidA = { x: inner * (hw + 0.3), y: -hh * 0.95 }; lidB = { x: -inner * (hw + 0.3), y: -hh * 0.25 }; }

                ctx.save();
                ctx.translate(0, 0.45); ctx.scale(1, open); ctx.translate(0, -0.45);
                if (lidA) {
                    ctx.beginPath();
                    ctx.moveTo(lidA.x, lidA.y); ctx.lineTo(lidB.x, lidB.y);
                    ctx.lineTo(lidB.x, hh + 2); ctx.lineTo(lidA.x, hh + 2);
                    ctx.closePath();
                    ctx.clip();
                }
                // 1. Saf beyaz göz akı (çerçeve çizgisiz → 1x'te ferah ve parlak)
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.roundRect(-hw, -hh, w, h, rad);
                ctx.fill();

                // 2. Yüksek kontrastlı koyu iris + seçili göz rengi alt vurgusu
                ctx.save();
                ctx.clip();
                const ix = clamp(lx * 0.55, -0.55, 0.55);
                const iy = clamp(0.15 + ly * 0.45, -0.35, 0.55);
                const iw = wide ? 1.9 : 2.35;
                const ih = wide ? 2.3 : 2.85;
                ctx.fillStyle = shade(iris, -58);
                ctx.beginPath();
                ctx.roundRect(ix - iw / 2, iy - ih / 2, iw, ih, 0.9);
                ctx.fill();

                ctx.fillStyle = iris;
                ctx.beginPath();
                ctx.ellipse(ix, iy + ih * 0.28, iw * 0.42, ih * 0.28, 0, 0, Math.PI * 2);
                ctx.fill();

                // 3. Tek keskin beyaz ışıltı noktası (K2 gibi 1x'te pırıl pırıl okunur)
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(ix - 0.38, iy - 0.55, wide ? 0.55 : 0.68, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
                ctx.restore();

                // Üst kapak çizgisi (kızgın/üzgün veya kadında zarif kirpik vurgusu)
                ctx.strokeStyle = ink;
                if (lidA) {
                    ctx.lineWidth = lw(0.95);
                    ctx.beginPath();
                    ctx.moveTo(lidA.x * 0.9, 0.45 + (lidA.y - 0.45) * open);
                    ctx.lineTo(lidB.x * 0.9, 0.45 + (lidB.y - 0.45) * open);
                    ctx.stroke();
                } else {
                    ctx.lineWidth = lw(0.75);
                    ctx.beginPath();
                    const topY = 0.45 + (-hh - 0.45) * open;
                    ctx.moveTo(-hw + 0.35, topY + 0.15);
                    ctx.quadraticCurveTo(0, topY - 0.15, hw - 0.35, topY + 0.15);
                    ctx.stroke();
                    if (female && open > 0.5) lash(open, hh, hw);
                }

                if (kind === 'sad') {
                    ctx.fillStyle = 'rgba(125, 200, 245, 0.92)';
                    ctx.beginPath(); ctx.ellipse(e.side * 1.35, hh + 0.85, 0.45, 0.72, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath(); ctx.arc(e.side * 1.35 - 0.14, hh + 0.68, 0.16, 0, Math.PI * 2); ctx.fill();
                }
            }
            ctx.restore();
        }

        // Kaş: K2 okunurluğunda net dolgulu yuvarlak çubuk (1x'te her tende net okunur)
        static _brow(ctx, e, expr, female, afk, dark) {
            const inner = -e.side;
            let by = -3.15, tilt = 0;
            if (afk) { by = -2.75; }
            else if (expr === 'mutlu' || expr === 'goz_kirp') { by = -3.55; tilt = inner * -0.06; }
            else if (expr === 'saskin') { by = -4.1; }
            else if (expr === 'kizgin') { by = -2.85; tilt = inner * -0.28; }
            else if (expr === 'uzgun') { by = -3.3; tilt = inner * 0.24; }
            const bw = female ? 2.85 : 3.2;
            const bh = female ? 0.72 : 1.0;
            ctx.save();
            ctx.translate(e.x, e.y + by);
            ctx.scale(e.s, 1);
            if (tilt) ctx.rotate(tilt);
            ctx.fillStyle = dark ? '#140c08' : '#1e1a18';
            ctx.beginPath();
            ctx.roundRect(-bw / 2, -bh / 2, bw, bh, bh * 0.48);
            ctx.fill();
            ctx.restore();
        }

        static _mouth(ctx, m, kind, open, female, ink, dark) {
            ctx.save();
            ctx.translate(m.x, m.y);
            ctx.scale(m.s, 1);
            const lip = dark ? (female ? '#f07a92' : '#1f0c06') : (female ? '#b8405a' : '#7a3a22');
            ctx.strokeStyle = lip;
            ctx.lineWidth = 0.8;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            const cavity = '#7a1f2b', tongue = '#ef8a96';
            const openSmile = (w, h, lift) => {
                // Üstü hafif kavisli, altı dolgun "D" gülüş + dil
                const mp = () => {
                    ctx.beginPath();
                    ctx.moveTo(-w, -0.15 - lift);
                    ctx.quadraticCurveTo(0, 0.25, w, -0.15 - lift);
                    ctx.quadraticCurveTo(w * 0.85, h, 0, h);
                    ctx.quadraticCurveTo(-w * 0.85, h, -w, -0.15 - lift);
                    ctx.closePath();
                };
                mp();
                ctx.fillStyle = cavity;
                ctx.fill();
                ctx.save();
                ctx.clip();
                ctx.fillStyle = tongue;
                ctx.beginPath(); ctx.ellipse(0, h + 0.15, w * 0.55, h * 0.42, 0, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
                mp();
                ctx.stroke();
            };
            if (kind === 'talk') {
                openSmile(1.45 + open * 0.35, 1.0 + open * 1.5, 0.1);
            } else if (kind === 'grin') {
                openSmile(2.2, 2.6, 0.25);
            } else if (kind === 'open') {
                openSmile(1.75, 2.0, 0.15);
            } else if (kind === 'o') {
                ctx.fillStyle = cavity;
                ctx.beginPath(); ctx.ellipse(0, 0.7, 0.9, 1.2, 0, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();
            } else if (kind === 'frown') {
                // Somurtkan ama sevimli: küçük ters kavis
                ctx.beginPath(); ctx.moveTo(-1.4, 1.0); ctx.quadraticCurveTo(0, -0.2, 1.4, 1.0); ctx.stroke();
            } else if (kind === 'down') {
                ctx.beginPath(); ctx.moveTo(-1.3, 1.0); ctx.quadraticCurveTo(-0.6, 0.2, 0, 0.45); ctx.quadraticCurveTo(0.6, 0.2, 1.3, 1.0); ctx.stroke();
            } else if (kind === 'smirk') {
                // Göz kırparken yan gülüş + dil ucu
                ctx.beginPath(); ctx.moveTo(-1.7, 0.0); ctx.quadraticCurveTo(0.2, 1.9, 2.0, -0.5); ctx.stroke();
                ctx.fillStyle = tongue;
                ctx.beginPath(); ctx.ellipse(0.55, 1.15, 0.6, 0.5, 0.2, 0, Math.PI); ctx.fill();
                ctx.strokeStyle = shade(lip, 0, 0.6); ctx.lineWidth = 0.4; ctx.stroke();
            } else if (kind === 'flat') {
                ctx.beginPath(); ctx.moveTo(-0.9, 0.5); ctx.quadraticCurveTo(0, 0.85, 0.9, 0.5); ctx.stroke();
            } else {
                // Nötr: sakin, kendinden emin hafif yarım tebessüm
                ctx.beginPath();
                ctx.moveTo(-1.55, 0.35);
                ctx.quadraticCurveTo(0.1, 0.9, 1.65, -0.05);
                ctx.stroke();
                if (female) {
                    ctx.fillStyle = 'rgba(220, 88, 112, 0.30)';
                    ctx.beginPath(); ctx.ellipse(0.05, 0.85, 0.95, 0.34, -0.08, 0, Math.PI * 2); ctx.fill();
                }
            }
            ctx.restore();
        }

        // --- Çapalar & efektler (çağıranın koordinatında, aynalanmamış) ------------------
        static _anchors(P, pX, pY) {
            const mx = (P.isLeft ? -SCALE : SCALE) * P.squashX, my = SCALE * P.squashY;
            const c = Math.cos(P.lean), s = Math.sin(P.lean);
            const W = (q, upper) => {
                let x = q.x, y = q.y;
                if (upper) {
                    const yy = y - P.hy;
                    const rx = x * c - yy * s, ry = x * s + yy * c;
                    x = rx + P.bx; y = ry + P.hy;
                }
                return { x: pX + x * mx, y: pY + GROUND + (y - GROUND) * my };
            };
            const hx = P.lookShift + (P.headX || 0);
            const hs = P.headScale || 1;   // kafa çene altından ölçeklenir
            const headTop = W({ x: hx, y: P.headY + HEAD_PIVOT - (HEAD_PIVOT + 10.2) * hs }, true);
            const scaleFrom = (root, pt, ds) => (!ds || ds === 1) ? pt : {
                x: root.x + (pt.x - root.x) * ds,
                y: root.y + (pt.y - root.y) * ds
            };
            const nearArm = P.arms.near;
            const wristLocal = lerpPt(nearArm.elbow, nearArm.hand, 0.78);
            return {
                headTop,
                headCenter: W({ x: hx, y: P.headY + HEAD_PIVOT * (1 - hs) }, true),
                nameTag: { x: headTop.x, y: headTop.y - 5 },
                neck: W({ x: 0, y: P.sy - 1.2 }, true),
                backPack: W({ x: 0, y: lerp(P.sy, P.hy, 0.45) }, true),
                handNear: W(scaleFrom(nearArm.sh, nearArm.hand, nearArm.depthScale), true),
                wristNear: W(scaleFrom(nearArm.sh, wristLocal, nearArm.depthScale), true),
                handFar: W(scaleFrom(P.arms.far.sh, P.arms.far.hand, P.arms.far.depthScale), true),
                footNear: W(scaleFrom(P.legs.near.hip, P.legs.near.ankle, P.legs.near.depthScale), false),
                footFar: W(scaleFrom(P.legs.far.hip, P.legs.far.ankle, P.legs.far.depthScale), false),
                clap: P.clapAt ? W(P.clapAt, true) : null
            };
        }

        static _effects(ctx, P) {
            const A = P.anchors, now = P.now;
            if (!A) return;
            if (!P.afk && P.dance <= 0.3 && !P.clapHit && !(P.em === 'wave' && P.ew > 0.5)) return;
            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            if (P.afk) {
                for (let i = 0; i < 3; i++) {
                    const t = ((now / 1900) + i / 3) % 1;
                    ctx.globalAlpha = Math.sin(t * Math.PI) * 0.9;
                    this._zGlyph(ctx, A.headTop.x + 7 + t * 7 + Math.sin(t * 6 + i) * 1.2, A.headTop.y + 6 - t * 13, 2.2 + t * 2.4);
                }
            }
            if (P.dance > 0.3) {
                for (let i = 0; i < 2; i++) {
                    const t = ((now / 1500) + i * 0.5) % 1;
                    ctx.globalAlpha = Math.sin(t * Math.PI) * P.dance;
                    this._note(ctx, A.headTop.x + (i ? -12 : 11) + Math.sin(t * 5 + i * 2) * 1.6, A.headTop.y + 6 - t * 14, i ? '#5d8a72' : '#d97757');
                }
            }
            if (P.clapHit && A.clap) {
                ctx.globalAlpha = 0.95;
                ctx.strokeStyle = '#f2b84b';
                ctx.lineWidth = 0.7;
                for (const a of [-2.35, -1.9, -1.25, -0.8]) {
                    ctx.beginPath();
                    ctx.moveTo(A.clap.x + Math.cos(a) * 2.8, A.clap.y + Math.sin(a) * 2.8);
                    ctx.lineTo(A.clap.x + Math.cos(a) * 4.8, A.clap.y + Math.sin(a) * 4.8);
                    ctx.stroke();
                }
            }
            if (P.em === 'wave' && P.ew > 0.5) {
                const h = A.handNear;
                const dir = h.x >= A.headCenter.x ? 1 : -1;
                const ph = (now / 210) % 1;
                ctx.strokeStyle = 'rgba(90, 60, 45, 0.6)';
                ctx.lineWidth = 0.6;
                [3.6, 5.2].forEach((rr, i) => {
                    ctx.globalAlpha = 0.3 + 0.45 * Math.sin(((ph + i * 0.3) % 1) * Math.PI);
                    ctx.beginPath();
                    if (dir > 0) ctx.arc(h.x, h.y - 0.6, rr, -0.75, 0.3);
                    else ctx.arc(h.x, h.y - 0.6, rr, Math.PI - 0.3, Math.PI + 0.75);
                    ctx.stroke();
                });
            }
            ctx.restore();
        }

        static _zGlyph(ctx, x, y, s) {
            ctx.beginPath();
            ctx.moveTo(x - s / 2, y - s / 2);
            ctx.lineTo(x + s / 2, y - s / 2);
            ctx.lineTo(x - s / 2, y + s / 2);
            ctx.lineTo(x + s / 2, y + s / 2);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.strokeStyle = '#6d7fc0';
            ctx.lineWidth = 0.75;
            ctx.stroke();
        }

        static _note(ctx, x, y, color) {
            ctx.fillStyle = color;
            ctx.strokeStyle = color;
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.ellipse(x, y, 1.3, 0.95, -0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(x + 1.15, y - 0.3);
            ctx.lineTo(x + 1.15, y - 5.2);
            ctx.quadraticCurveTo(x + 2.8, y - 4.4, x + 3.0, y - 2.6);
            ctx.stroke();
        }

        static _drawAnchors(ctx, P) {
            const A = P.anchors;
            if (!A) return;
            const dot = (q, col) => {
                if (!q) return;
                ctx.fillStyle = col;
                ctx.beginPath(); ctx.arc(q.x, q.y, 1.1, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 0.35;
                ctx.stroke();
            };
            ctx.save();
            dot(A.nameTag, '#a855f7');
            dot(A.headTop, '#f97316');
            dot(A.headCenter, '#f97316');
            dot(A.neck, '#eab308');
            dot(A.handNear, '#22c55e');
            dot(A.handFar, '#15803d');
            dot(A.footNear, '#3b82f6');
            dot(A.footFar, '#1d4ed8');
            dot(A.clap, '#ef4444');
            ctx.restore();
        }
    }

    const K4C_STYLE = {
        shade,
        cel: (ctx, pathFn, base, shadow, line, dx, dy, lineW) => Karakter4CRenderer._cel(ctx, pathFn, base, shadow, line, dx, dy, lineW),
        celN: (ctx, fns, base, shadow, dx, dy) => Karakter4CRenderer._celN(ctx, fns, base, shadow, dx, dy),
        lineWidth: 0.75
    };
    const K4C_UTIL = {
        celN: K4C_STYLE.celN,
        shade,
        clamp,
        addEll
    };

    Karakter4CRenderer.headScale = 0.92;          // kafa oranı (08.12.2026 kararı)
    Karakter4CRenderer.cheekStyle = 'soft';       // yanak: hafif allık, parıltı yalnızca mutlu ifadede
    Karakter4CRenderer.foreheadGloss = 'soft';    // alın parlaması: 'soft' (hafif) | 'classic' (eski parlak vinil)
    Karakter4CRenderer.sprintStep = 2;            // varsayılan koşu: Adım 1 zemin/atletik bacak + Ön/Arka derinlik + Arka ayakkabı tabanı
    Karakter4CRenderer.defaultArmTune = {         // kullanıcı tarafından seçilen ön/arka omuz & kol anatomisi (16.12.2026)
        armLayer: 'behind',
        shoulderAdd: 0.1,
        armRootX: 1.3,
        armRootY: 1.2,
        outAngle: 0.36,
        swingAmp: 0.75,
        handOffsetX: 0.1,
        applyFront: true
    };
    global.Karakter4CRenderer = Karakter4CRenderer;
    if (typeof module !== 'undefined' && module.exports) module.exports = Karakter4CRenderer;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
