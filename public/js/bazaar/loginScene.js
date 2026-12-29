// public/js/bazaar/loginScene.js — Beta v1.5 Canlı Oyun Tanıtımlı Gece Giriş Arka Planı
// 5 sahneyi yumuşak geçişle döndürür (Balık, Bahçe, Kıraathane, Maden, Tarz & Sohbet).
// Giriş başarılı olunca animasyon döngüsü anında durdurulur (oyun içinde 0 CPU yükü).
(function () {
    'use strict';

    const screen = document.getElementById('loginScreen');
    const canvas = document.getElementById('loginBgCanvas');
    if (!screen || !canvas) return;

    const ctx = canvas.getContext('2d');
    const reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const isCoarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

    const SCENES = [
        {
            id: 'fishing',
            icon: '🎣',
            chip: 'Balık',
            text: 'Sahilde olta atıp nadir balıklar yakalayabilirsin',
            skyTop: [8, 17, 34],
            skyBot: [30, 62, 96]
        },
        {
            id: 'garden',
            icon: '🌸',
            chip: 'Bahçe',
            text: 'Evinde çiçek büyütüp bahçeni dekore edebilirsin',
            skyTop: [10, 24, 30],
            skyBot: [28, 72, 66]
        },
        {
            id: 'kiraathane',
            icon: '🀄',
            chip: 'Kıraathane',
            text: "Dostlar Kıraathanesi'nde 101 Okey, Batak & Tavla atabilirsin",
            skyTop: [15, 19, 36],
            skyBot: [56, 52, 74]
        },
        {
            id: 'mining',
            icon: '⛏️',
            chip: 'Maden',
            text: 'Madende altın & elmas kazıp kazancını katlayabilirsin',
            skyTop: [10, 12, 26],
            skyBot: [34, 36, 68]
        },
        {
            id: 'social',
            icon: '🧥',
            chip: 'Tarz & Sohbet',
            text: "AVM & Dolabım'da kombin yapıp arkadaşlarınla takılabilirsin",
            skyTop: [12, 20, 40],
            skyBot: [38, 68, 92]
        }
    ];
    const SCENE_MS = 5800;
    const FADE_MS = 650;

    let W = 0, H = 0, dpr = 1;
    let rafId = 0;
    let running = false;
    let dismissed = false;

    let sceneIdx = 0;
    let prevIdx = -1;
    let sceneStartTs = 0;
    let fadeStartTs = 0;
    let curSkyTop = SCENES[0].skyTop.slice();
    let curSkyBot = SCENES[0].skyBot.slice();

    // Masaüstü hafif fare derinliği (parallax)
    let targetPx = 0, targetPy = 0;
    let px = 0, py = 0;

    const stars = Array.from({ length: 64 }, (_, i) => ({
        x: (i * 0.1733 + 0.03) % 1,
        y: ((i * 0.0897 + 0.02) % 1) * 0.46,
        r: 0.7 + (i % 3) * 0.55,
        ph: i * 1.13
    }));
    const clouds = [
        { x: 0.10, y: 0.17, s: 1.0, sp: 0.0038 },
        { x: 0.54, y: 0.12, s: 1.25, sp: 0.0026 },
        { x: 0.84, y: 0.23, s: 0.85, sp: 0.0045 }
    ];
    const fireflies = Array.from({ length: 18 }, (_, i) => ({
        x: (i * 0.137 + 0.05) % 1,
        y: 0.54 + ((i * 0.19) % 0.34),
        ph: i * 0.9,
        sp: 0.38 + (i % 4) * 0.14
    }));

    function rgb(c) {
        return `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
    }

    function syncShowcaseUI() {
        const s = SCENES[sceneIdx];
        const ico = document.getElementById('loginShowcaseIcon');
        const chip = document.getElementById('loginShowcaseChip');
        const txt = document.getElementById('loginShowcaseText');
        const row = document.getElementById('loginShowcaseCaption');
        if (ico) ico.textContent = s.icon;
        if (chip) chip.textContent = s.chip || '';
        if (txt) txt.textContent = s.text;
        if (row) {
            row.classList.remove('is-swap');
            void row.offsetWidth;
            row.classList.add('is-swap');
        }
    }

    function setScene(nextIdx, nowTs) {
        const idx = ((nextIdx % SCENES.length) + SCENES.length) % SCENES.length;
        if (idx === sceneIdx && prevIdx !== -1) return;
        prevIdx = sceneIdx;
        sceneIdx = idx;
        const ts = typeof nowTs === 'number' ? nowTs : performance.now();
        sceneStartTs = ts;
        fadeStartTs = ts;
        syncShowcaseUI();
        if (reducedMotion && running) drawFrame(ts);
    }

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = screen.clientWidth || window.innerWidth;
        H = screen.clientHeight || window.innerHeight;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        if (reducedMotion && running) drawFrame(performance.now());
    }

    function drawCloud(x, y, s, fill) {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(x, y, 22 * s, 0, Math.PI * 2);
        ctx.arc(x + 22 * s, y - 7 * s, 26 * s, 0, Math.PI * 2);
        ctx.arc(x + 48 * s, y, 20 * s, 0, Math.PI * 2);
        ctx.arc(x + 24 * s, y + 6 * s, 22 * s, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawSwanBoat(x, y, bob) {
        ctx.save();
        ctx.translate(x, y + bob);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.beginPath(); ctx.ellipse(0, 5, 16, 3.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(235, 244, 255, 0.84)';
        ctx.beginPath();
        ctx.moveTo(-13, 3);
        ctx.quadraticCurveTo(0, 7, 13, 2);
        ctx.quadraticCurveTo(10, -4, -2, -4);
        ctx.quadraticCurveTo(-11, -3, -13, 3);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(240, 248, 255, 0.88)';
        ctx.lineWidth = 2.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(8, -1); ctx.quadraticCurveTo(14, -10, 9, -13); ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(11.2, -12.6, 1.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255, 232, 163, 0.25)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-15, 4); ctx.lineTo(-34, 5.5); ctx.stroke();
        ctx.restore();
    }

    // --- SAHNE 1: 🎣 SAHİL & BALIK TUTMA ---
    function drawFishingScene(t, horizon, mx) {
        // Deniz
        const sea = ctx.createLinearGradient(0, horizon, 0, H);
        sea.addColorStop(0, '#163252');
        sea.addColorStop(1, '#091424');
        ctx.fillStyle = sea;
        ctx.fillRect(0, horizon, W, H - horizon);

        // Ay yakamozu
        for (let i = 0; i < 15; i++) {
            const ry = horizon + 8 + i * ((H - horizon) / 16);
            const rw = (22 + (15 - i) * 3.4) + Math.sin(t * 2.1 + i) * 9;
            const rx = mx - rw / 2 + Math.sin(t * 1.4 + i * 0.8) * 7;
            ctx.fillStyle = `rgba(255, 214, 122, ${(0.25 - i * 0.013).toFixed(3)})`;
            ctx.fillRect(rx, ry, rw, 2.4);
        }

        // Sol ahşap iskele + olta atan balıkçı silüeti
        if (W > 420) {
            const pierW = Math.min(180, W * 0.22);
            const pierY = horizon + 18;
            ctx.fillStyle = '#241811';
            ctx.fillRect(0, pierY, pierW, 9);
            for (let x = 22; x < pierW; x += 42) ctx.fillRect(x, pierY + 7, 7, 46);
            // Balıkçı silüeti
            const fx = pierW - 28, fy = pierY;
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.arc(fx, fy - 27, 7, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.roundRect(fx - 7, fy - 20, 14, 21, 5); ctx.fill();
            // Esneyen olta kamışı & misina
            const tipX = fx + 54, tipY = fy - 42 + Math.sin(t * 2.4) * 3;
            const bobX = tipX + 18, bobY = horizon + 34 + Math.sin(t * 3.6) * 2.5;
            ctx.strokeStyle = '#d6a354'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(fx + 5, fy - 14); ctx.quadraticCurveTo(fx + 28, fy - 34, tipX, tipY); ctx.stroke();
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.lineTo(bobX, bobY); ctx.stroke();
            // Şamandıra & su halkaları
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(bobX, bobY, 3.2, 0, Math.PI * 2); ctx.fill();
            const r1 = ((t * 18) % 28);
            ctx.strokeStyle = `rgba(125, 211, 252, ${(0.55 * (1 - r1 / 28)).toFixed(2)})`;
            ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.ellipse(bobX, bobY + 2, 6 + r1, 2.5 + r1 * 0.25, 0, 0, Math.PI * 2); ctx.stroke();
        }

        // Zıplayan parıltılı balık
        const jumpP = (t * 0.45) % 1;
        if (jumpP < 0.45) {
            const u = jumpP / 0.45;
            const jx = W * 0.22 + u * 74;
            const jy = horizon + 44 - Math.sin(u * Math.PI) * 36;
            const ang = Math.atan2(-Math.cos(u * Math.PI) * 36, 74);
            ctx.save();
            ctx.translate(jx, jy); ctx.rotate(ang);
            ctx.fillStyle = '#7dd3fc';
            ctx.beginPath(); ctx.ellipse(0, 0, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(-14, -4); ctx.lineTo(-14, 4); ctx.closePath(); ctx.fill();
            ctx.restore();
        }

        // Kuğu tekne & sağ deniz feneri
        drawSwanBoat(((t * 15 + W * 0.55) % (W + 140)) - 70, horizon + Math.min(54, (H - horizon) * 0.36), Math.sin(t * 2.2) * 1.6);
        if (W > 460) {
            const lx = W - 82 + px * 1.1, ly = horizon - 92;
            ctx.fillStyle = '#142033';
            ctx.beginPath(); ctx.moveTo(lx - 13, horizon); ctx.lineTo(lx - 7, ly); ctx.lineTo(lx + 7, ly); ctx.lineTo(lx + 13, horizon); ctx.closePath(); ctx.fill();
            ctx.save(); ctx.translate(lx, ly + 4); ctx.rotate(Math.sin(t * 0.85) * 0.35);
            const beam = ctx.createLinearGradient(0, 0, -220, 0);
            beam.addColorStop(0, 'rgba(255, 232, 150, 0.32)'); beam.addColorStop(1, 'rgba(255, 232, 150, 0)');
            ctx.fillStyle = beam;
            ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(-220, -34); ctx.lineTo(-220, 34); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
            ctx.restore();
            ctx.fillStyle = '#ffe58f'; ctx.beginPath(); ctx.arc(lx, ly + 4, 5, 0, Math.PI * 2); ctx.fill();
        }
    }

    // --- SAHNE 2: 🌸 EV & ÇİÇEK BÜYÜTME BAHÇESİ ---
    function drawGardenScene(t, horizon) {
        // Sıcak bahçe çimi
        const grass = ctx.createLinearGradient(0, horizon, 0, H);
        grass.addColorStop(0, '#164638');
        grass.addColorStop(1, '#0b251e');
        ctx.fillStyle = grass;
        ctx.fillRect(0, horizon, W, H - horizon);

        // Sol sıcak ışıklı ev silüeti
        if (W > 460) {
            const hx = 30 + px * 1.0, hy = horizon - 92;
            ctx.fillStyle = '#16282a';
            ctx.fillRect(hx, hy + 26, 136, 70);
            ctx.fillStyle = '#5c2a24';
            ctx.beginPath(); ctx.moveTo(hx - 12, hy + 28); ctx.lineTo(hx + 68, hy - 14); ctx.lineTo(hx + 148, hy + 28); ctx.closePath(); ctx.fill();
            // Pencereler
            ctx.fillStyle = 'rgba(255, 218, 128, 0.88)';
            ctx.fillRect(hx + 18, hy + 42, 28, 28);
            ctx.fillRect(hx + 88, hy + 42, 28, 28);
            ctx.fillStyle = '#3b2416';
            ctx.fillRect(hx + 56, hy + 56, 22, 40);
        }

        // Sağ sera & sıcak fener
        if (W > 460) {
            const sx = W - 185 + px * 1.0, sy = horizon - 76;
            ctx.fillStyle = 'rgba(52, 211, 153, 0.14)';
            ctx.strokeStyle = 'rgba(167, 243, 208, 0.45)';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(sx, sy, 145, 78, [34, 34, 4, 4]); ctx.fill(); ctx.stroke();
            for (let i = 1; i < 4; i++) {
                ctx.beginPath(); ctx.moveTo(sx + i * 36, sy); ctx.lineTo(sx + i * 36, sy + 78); ctx.stroke();
            }
        }

        // Filizlenip açan renkli çiçekler (alt kenar boyunca)
        const colors = ['#f472b6', '#facc15', '#fb7185', '#c084fc', '#38bdf8', '#fb923c'];
        const count = Math.max(8, Math.floor(W / 95));
        for (let i = 0; i < count; i++) {
            const fx = (i + 0.5) * (W / count) + Math.sin(i * 2.1) * 14;
            const fy = horizon + 24 + (i % 3) * 26;
            const grow = 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(t * 1.1 + i * 0.9));
            const sway = Math.sin(t * 1.8 + i) * 4;
            const h = 28 * grow;
            ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(fx, fy); ctx.quadraticCurveTo(fx + sway * 0.5, fy - h * 0.5, fx + sway, fy - h); ctx.stroke();
            // Yapraklar
            ctx.fillStyle = '#10b981';
            ctx.beginPath(); ctx.ellipse(fx - 5, fy - h * 0.4, 5, 2.5, -0.5, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(fx + 5, fy - h * 0.45, 5, 2.5, 0.5, 0, Math.PI * 2); ctx.fill();
            // Taç yaprakları
            const bx = fx + sway, by = fy - h, r = 5.5 * grow;
            ctx.fillStyle = colors[i % colors.length];
            for (let p = 0; p < 5; p++) {
                const a = (p / 5) * Math.PI * 2 + t * 0.3;
                ctx.beginPath(); ctx.arc(bx + Math.cos(a) * r, by + Math.sin(a) * r, r * 0.72, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(bx, by, r * 0.55, 0, Math.PI * 2); ctx.fill();
        }

        // Süzülen minik kelebekler
        for (let b = 0; b < 3; b++) {
            const bx = ((t * (22 + b * 7) + b * 240) % (W + 60)) - 30;
            const by = horizon - 10 + Math.sin(t * 3 + b * 2) * 24;
            const flap = Math.abs(Math.sin(t * 11 + b)) * 6;
            ctx.fillStyle = b === 1 ? '#fde047' : '#f9a8d4';
            ctx.beginPath(); ctx.ellipse(bx - 3, by, 4, 2 + flap * 0.5, -0.4, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(bx + 3, by, 4, 2 + flap * 0.5, 0.4, 0, Math.PI * 2); ctx.fill();
        }
    }

    // --- SAHNE 3: 🀄 DOSTLAR KIRAATHANESİ & 101 OKEY ---
    function drawKiraathaneScene(t, horizon) {
        // Sıcak taş avlu zemini
        const floor = ctx.createLinearGradient(0, horizon, 0, H);
        floor.addColorStop(0, '#222638');
        floor.addColorStop(1, '#121420');
        ctx.fillStyle = floor;
        ctx.fillRect(0, horizon, W, H - horizon);

        // Sol DOSTLAR ÇAY kıraathanesi
        if (W > 440) {
            const bx = 28 + px * 1.1, bw = Math.min(208, W * 0.23), bh = 110, by = horizon - bh + 4;
            const cx = bx + bw * 0.5;
            ctx.fillStyle = '#182133';
            ctx.fillRect(bx, by, bw, bh);

            const pulse = 0.86 + 0.14 * Math.sin(t * 2.1);
            const sw = Math.min(136, bw - 16), sx = bx + (bw - sw) / 2, sy = by - 16;
            const sg = ctx.createRadialGradient(cx, sy + 10, 4, cx, sy + 10, sw * 0.72);
            sg.addColorStop(0, `rgba(246, 205, 90, ${(0.30 * pulse).toFixed(2)})`);
            sg.addColorStop(1, 'rgba(246, 205, 90, 0)');
            ctx.fillStyle = sg; ctx.fillRect(bx - 16, sy - 20, bw + 32, 62);

            ctx.fillStyle = '#1b1410';
            ctx.strokeStyle = `rgba(246, 205, 90, ${(0.88 * pulse).toFixed(2)})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.roundRect(sx, sy, sw, 20, 6); ctx.fill(); ctx.stroke();
            ctx.fillStyle = `rgba(255, 232, 163, ${pulse.toFixed(2)})`;
            ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('☕ DOSTLAR ÇAY', cx, sy + 10.5);

            const stripes = 8, stw = bw / stripes;
            for (let i = 0; i < stripes; i++) {
                ctx.fillStyle = i % 2 === 0 ? '#b83527' : '#f7e6c4';
                ctx.fillRect(bx + i * stw, by + 24, stw + 0.5, 13);
            }
            ctx.fillStyle = 'rgba(255, 209, 102, 0.85)';
            for (let i = 0; i < 3; i++) ctx.fillRect(bx + 15 + i * (bw - 30) / 3, by + 47, 28, 34);
        }

        // Sağ tarafta yeşil çuhalı Okey masası & yükselen çay buharı + taş simgeleri
        if (W > 460) {
            const tx = W - 125 + px * 1.0, ty = horizon + 22;
            const glow = ctx.createRadialGradient(tx, ty - 28, 6, tx, ty - 28, 86);
            glow.addColorStop(0, 'rgba(251, 191, 36, 0.25)');
            glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
            ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(tx, ty - 28, 86, 0, Math.PI * 2); ctx.fill();

            // Masa
            ctx.fillStyle = '#0f5c41';
            ctx.strokeStyle = '#78350f'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.ellipse(tx, ty, 54, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#451a03'; ctx.fillRect(tx - 6, ty + 18, 12, 26);

            // Yükselen okey taşları & ince belli çay
            for (let i = 0; i < 3; i++) {
                const ph = (t * 0.45 + i * 0.33) % 1;
                const y = ty - 16 - ph * 72;
                const x = tx - 26 + i * 26 + Math.sin(t * 2 + i) * 5;
                const al = Math.sin(ph * Math.PI) * 0.9;
                ctx.save(); ctx.globalAlpha *= al;
                ctx.fillStyle = '#fff7e2'; ctx.strokeStyle = '#33200f'; ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.roundRect(x - 9, y - 12, 18, 24, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = i === 1 ? '#dc2626' : (i === 2 ? '#2563eb' : '#18181b');
                ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(i === 0 ? '13' : (i === 1 ? '★' : '11'), x, y - 1);
                ctx.restore();
            }
        }
    }

    // --- SAHNE 4: ⛏️ MADEN & ELMAS KAZMA ---
    function drawMiningScene(t, horizon) {
        // Mağara zemini
        const g = ctx.createLinearGradient(0, horizon, 0, H);
        g.addColorStop(0, '#1d1c2e');
        g.addColorStop(1, '#0d0c18');
        ctx.fillStyle = g;
        ctx.fillRect(0, horizon, W, H - horizon);

        // Sol ve sağ kaya kütleleri
        ctx.fillStyle = '#171628';
        ctx.beginPath();
        ctx.moveTo(0, H); ctx.lineTo(0, horizon - 115);
        ctx.lineTo(W * 0.14, horizon - 75); ctx.lineTo(W * 0.24, horizon + 12); ctx.lineTo(W * 0.18, H);
        ctx.closePath(); ctx.fill();

        ctx.beginPath();
        ctx.moveTo(W, H); ctx.lineTo(W, horizon - 125);
        ctx.lineTo(W * 0.85, horizon - 78); ctx.lineTo(W * 0.76, horizon + 14); ctx.lineTo(W * 0.82, H);
        ctx.closePath(); ctx.fill();

        // Parlayan elmas & altın cevher damarları
        const gems = [
            { x: W * 0.08, y: horizon - 38, c: '#38bdf8' },
            { x: W * 0.14, y: horizon + 18, c: '#facc15' },
            { x: W * 0.11, y: horizon + 66, c: '#38bdf8' },
            { x: W * 0.91, y: horizon - 46, c: '#facc15' },
            { x: W * 0.86, y: horizon + 20, c: '#38bdf8' },
            { x: W * 0.89, y: horizon + 68, c: '#a855f7' }
        ];
        gems.forEach((gm, idx) => {
            const p = 0.55 + 0.45 * Math.sin(t * 3.1 + idx * 1.4);
            const gg = ctx.createRadialGradient(gm.x, gm.y, 2, gm.x, gm.y, 26);
            gg.addColorStop(0, gm.c + '77');
            gg.addColorStop(1, gm.c + '00');
            ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(gm.x, gm.y, 26 * p, 0, Math.PI * 2); ctx.fill();

            ctx.save(); ctx.translate(gm.x, gm.y); ctx.rotate(0.4 + idx);
            ctx.fillStyle = gm.c;
            ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(7, 0); ctx.lineTo(0, 9); ctx.lineTo(-7, 0); ctx.closePath(); ctx.fill();
            ctx.restore();
        });

        // Kazma kıvılcım patlamaları
        const sp = (t * 0.9) % 1;
        const sx = W * 0.15, sy = horizon + 12;
        for (let i = 0; i < 6; i++) {
            const a = -0.3 - (i / 6) * 2.4;
            const d = sp * 44;
            ctx.fillStyle = `rgba(253, 224, 71, ${(1 - sp).toFixed(2)})`;
            ctx.beginPath(); ctx.arc(sx + Math.cos(a) * d, sy + Math.sin(a) * d + sp * sp * 28, 2.2, 0, Math.PI * 2); ctx.fill();
        }
    }

    // --- SAHNE 5: 🧥 AVM, ÇARŞI & SOSYAL SOHBET ---
    function drawSocialScene(t, horizon) {
        const floor = ctx.createLinearGradient(0, horizon, 0, H);
        floor.addColorStop(0, '#1d344a');
        floor.addColorStop(1, '#0d1a29');
        ctx.fillStyle = floor;
        ctx.fillRect(0, horizon, W, H - horizon);

        // Sol ve sağ ışıklı AVM / Butik vitrinleri
        if (W > 460) {
            const drawShop = (x, label, col) => {
                const bw = 156, bh = 104, by = horizon - bh + 4;
                ctx.fillStyle = '#152438';
                ctx.fillRect(x, by, bw, bh);
                ctx.strokeStyle = col; ctx.lineWidth = 2;
                ctx.strokeRect(x + 12, by + 34, bw - 24, 52);
                ctx.fillStyle = col + '28';
                ctx.fillRect(x + 12, by + 34, bw - 24, 52);
                ctx.fillStyle = col;
                ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(label, x + bw / 2, by + 20);
            };
            drawShop(26 + px * 1.1, '✨ ÇARŞI BUTİK', '#f6cd5a');
            drawShop(W - 182 + px * 1.1, '🛍️ AVM MODA', '#38bdf8');
        }

        // Yürüyüş yolunda el sallayan / dans eden karakter silüetleri + müzik notaları & kalpler
        const spots = W > 460 ? [W * 0.14, W * 0.21, W * 0.80, W * 0.87] : [W * 0.18, W * 0.82];
        spots.forEach((ax, idx) => {
            const bounce = Math.abs(Math.sin(t * 4.2 + idx * 1.3)) * 5;
            const ay = horizon + 36 - bounce;
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.arc(ax, ay - 22, 7.5, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.roundRect(ax - 7.5, ay - 14, 15, 20, 5); ctx.fill();

            // Yükselen kalp / nota
            const p = (t * 0.55 + idx * 0.27) % 1;
            ctx.save();
            ctx.globalAlpha *= Math.sin(p * Math.PI) * 0.9;
            ctx.fillStyle = idx % 2 === 0 ? '#f472b6' : '#facc15';
            ctx.font = '700 14px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(idx % 2 === 0 ? '♥' : '♪', ax + Math.sin(t * 2.5 + idx) * 8, ay - 32 - p * 44);
            ctx.restore();
        });
    }

    function drawSceneByIndex(idx, t, horizon, mx) {
        const id = SCENES[idx].id;
        if (id === 'fishing') drawFishingScene(t, horizon, mx);
        else if (id === 'garden') drawGardenScene(t, horizon);
        else if (id === 'kiraathane') drawKiraathaneScene(t, horizon);
        else if (id === 'mining') drawMiningScene(t, horizon);
        else drawSocialScene(t, horizon);
    }

    function drawFrame(ts) {
        if (!sceneStartTs) sceneStartTs = ts;

        // Otomatik sahne döngüsü
        const elapsed = ts - sceneStartTs;
        if (!reducedMotion && elapsed >= SCENE_MS) {
            setScene(sceneIdx + 1, ts);
        }

        const t = ts * 0.001;
        px += (targetPx - px) * 0.06;
        py += (targetPy - py) * 0.06;

        // Gökyüzü tonunu aktif sahneye yumuşakça geçir
        const wantTop = SCENES[sceneIdx].skyTop;
        const wantBot = SCENES[sceneIdx].skyBot;
        for (let i = 0; i < 3; i++) {
            curSkyTop[i] += (wantTop[i] - curSkyTop[i]) * 0.05;
            curSkyBot[i] += (wantBot[i] - curSkyBot[i]) * 0.05;
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const horizon = H * 0.70;

        // 1) Gökyüzü
        const sky = ctx.createLinearGradient(0, 0, 0, horizon);
        sky.addColorStop(0, rgb(curSkyTop));
        sky.addColorStop(1, rgb(curSkyBot));
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, horizon + 2);

        // 2) Yıldızlar
        for (const st of stars) {
            const a = 0.80 * (0.45 + 0.55 * Math.sin(t * 1.7 + st.ph));
            ctx.fillStyle = `rgba(255, 248, 220, ${a.toFixed(2)})`;
            ctx.beginPath(); ctx.arc(st.x * W + px * 0.45, st.y * H + py * 0.35, st.r, 0, Math.PI * 2); ctx.fill();
        }

        // 3) Hilal ay
        const mx = W * 0.82 + px * 0.65, my = H * 0.16 + py * 0.45;
        const mg = ctx.createRadialGradient(mx, my, 8, mx, my, 74);
        mg.addColorStop(0, 'rgba(255, 232, 163, 0.28)');
        mg.addColorStop(1, 'rgba(255, 232, 163, 0)');
        ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, 74, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff1be'; ctx.beginPath(); ctx.arc(mx, my, 17, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgb(curSkyTop); ctx.beginPath(); ctx.arc(mx + 6.5, my - 4, 14.5, 0, Math.PI * 2); ctx.fill();

        // 4) Bulutlar
        for (const cl of clouds) {
            const cx = ((cl.x + t * cl.sp) % 1.26 - 0.13) * W + px * 0.9;
            drawCloud(cx, cl.y * H + py * 0.5, cl.s, 'rgba(148, 179, 214, 0.10)');
        }

        // 5) Uzak tepeler
        ctx.fillStyle = 'rgba(12, 20, 34, 0.72)';
        ctx.beginPath();
        ctx.moveTo(0, horizon);
        ctx.quadraticCurveTo(W * 0.18 + px * 0.5, horizon - 56, W * 0.36 + px * 0.5, horizon - 18);
        ctx.quadraticCurveTo(W * 0.60 + px * 0.5, horizon - 68, W * 0.82 + px * 0.5, horizon - 20);
        ctx.quadraticCurveTo(W * 0.94 + px * 0.5, horizon - 44, W, horizon - 12);
        ctx.lineTo(W, horizon + 2); ctx.closePath(); ctx.fill();

        // 6) Aktif tanıtım sahnesi (yumuşak cross-fade ile)
        const fadeP = prevIdx >= 0 ? Math.min(1, (ts - fadeStartTs) / FADE_MS) : 1;
        if (fadeP < 1 && prevIdx >= 0) {
            ctx.save();
            ctx.globalAlpha = 1 - fadeP;
            drawSceneByIndex(prevIdx, t, horizon, mx);
            ctx.restore();
        }
        ctx.save();
        ctx.globalAlpha = fadeP;
        drawSceneByIndex(sceneIdx, t, horizon, mx);
        ctx.restore();

        // 7) Üstten sarkan sıcak Çarşı ampul dizisi
        const bulbCount = Math.max(9, Math.floor(W / 92));
        const sag = 38 + Math.sin(t * 1.1) * 3;
        ctx.strokeStyle = 'rgba(18, 26, 36, 0.55)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(W * 0.5, sag, W, 8); ctx.stroke();
        for (let i = 1; i < bulbCount; i++) {
            const u = i / bulbCount;
            const bx = u * W;
            const by = (1 - u) * (1 - u) * 8 + 2 * (1 - u) * u * sag + u * u * 8;
            const glow = 0.72 + 0.28 * Math.sin(t * 2.3 + i * 1.3);
            const bgGlow = ctx.createRadialGradient(bx, by + 4, 1, bx, by + 4, 22);
            bgGlow.addColorStop(0, `rgba(255, 218, 120, ${(0.50 * glow).toFixed(2)})`);
            bgGlow.addColorStop(1, 'rgba(255, 218, 120, 0)');
            ctx.fillStyle = bgGlow; ctx.beginPath(); ctx.arc(bx, by + 4, 22, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fff2be'; ctx.beginPath(); ctx.arc(bx, by + 4, 3.4, 0, Math.PI * 2); ctx.fill();
        }

        // 8) Ateş böcekleri
        for (const ff of fireflies) {
            const fx = ff.x * W + Math.sin(t * ff.sp + ff.ph) * 18;
            const fy = ff.y * H + Math.cos(t * ff.sp * 0.8 + ff.ph) * 12;
            const fa = 0.20 + 0.48 * (0.5 + 0.5 * Math.sin(t * 2.4 + ff.ph));
            ctx.fillStyle = `rgba(255, 226, 130, ${fa.toFixed(2)})`;
            ctx.beginPath(); ctx.arc(fx, fy, 2.0, 0, Math.PI * 2); ctx.fill();
        }
    }

    function loop(ts) {
        if (!running) return;
        drawFrame(ts);
        rafId = requestAnimationFrame(loop);
    }

    function start() {
        if (running || screen.style.display === 'none') return;
        dismissed = false;
        running = true;
        sceneStartTs = performance.now();
        syncShowcaseUI();
        resize();
        if (reducedMotion) drawFrame(sceneStartTs);
        else rafId = requestAnimationFrame(loop);
    }

    function stop() {
        running = false;
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
        }
    }

    const onResize = () => { if (running) resize(); };

    function dismiss() {
        stop();
        closeBetaNotes();
        window.removeEventListener('resize', onResize);
        if (dismissed || screen.style.display === 'none') return;
        dismissed = true;
        screen.classList.add('is-leaving');
        const finish = () => {
            screen.style.display = 'none';
            screen.classList.remove('is-leaving');
            if (typeof window.checkMobileDeviceHUD === 'function') window.checkMobileDeviceHUD();
            if (window.HudShell && typeof window.HudShell.syncAll === 'function') window.HudShell.syncAll();
            if (window.OnboardingHud && typeof window.OnboardingHud.renderAll === 'function') window.OnboardingHud.renderAll();
        };
        if (reducedMotion) finish();
        else setTimeout(finish, 360);
    }

    function toggleBetaNotes(evt) {
        if (evt && evt.stopPropagation) evt.stopPropagation();
        const modal = document.getElementById('betaV15NotesModal');
        if (!modal) return;
        modal.style.display = (modal.style.display !== 'flex') ? 'flex' : 'none';
    }
    function closeBetaNotes() {
        const modal = document.getElementById('betaV15NotesModal');
        if (modal) modal.style.display = 'none';
    }

    window.addEventListener('resize', onResize);
    if (!isCoarse && !reducedMotion) {
        screen.addEventListener('pointermove', (e) => {
            if (!running) return;
            targetPx = ((e.clientX / (W || 1)) - 0.5) * -10;
            targetPy = ((e.clientY / (H || 1)) - 0.5) * -7;
        });
    }
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeBetaNotes();
    });

    start();

    window.LoginScene = { start, stop, dismiss, setScene, toggleBetaNotes, closeBetaNotes };
    window.toggleBetaV15Notes = toggleBetaNotes;
    window.closeBetaV15Notes = closeBetaNotes;
})();
