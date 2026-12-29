// public/js/okey101_3d.js - Canlı 101 Okey WebGL 3D Masa + Ergonomik 2 Raflı Istaka (Sunucu Kurallarıyla %100 Entegre)
(function () {
    if (window.Okey101_3D) return;

    const RACK_ROW_SIZE = 15;
    const RACK_TOTAL_SLOTS = 30;
    const COLORS = ['kirmizi', 'siyah', 'mavi', 'sari'];
    const COLOR_HEX = { kirmizi: '#dc2626', siyah: '#0f172a', mavi: '#0284c7', sari: '#d97706', sahte: '#7e22ce' };
    const COLOR_SHORT = { kirmizi: 'K', siyah: 'S', mavi: 'M', sari: 'Sa' };
    const PREFS_KEY = 'okey3d_prefs_v1';
    const SESSION_KEY = 'okey3d_session_v1';
    const DEFAULT_PREFS = { viewMode: '3d', cam: 'normal', felt: 'green', rackWood: 'walnut', sound: true, quality: 'high', showPerf: false };

    let userPrefs = { ...DEFAULT_PREFS };
    let sessionStats = { opensCount: 0, bestOpenScore: 0, processedCount: 0 };
    try {
        const rp = localStorage.getItem(PREFS_KEY);
        if (rp) userPrefs = { ...DEFAULT_PREFS, ...JSON.parse(rp) };
        const rs = localStorage.getItem(SESSION_KEY);
        if (rs) sessionStats = { opensCount: 0, bestOpenScore: 0, processedCount: 0, ...JSON.parse(rs) };
    } catch (_) {}

    const savePrefs = () => { try { localStorage.setItem(PREFS_KEY, JSON.stringify(userPrefs)); } catch (_) {} };
    const saveStats = () => { try { localStorage.setItem(SESSION_KEY, JSON.stringify(sessionStats)); } catch (_) {} };

    // =========================================================================
    // PROSEDÜREL WEB AUDIO OKEY SES SENTEZLEYİCİ (0 Harici Dosya)
    // =========================================================================
    const SFX = (() => {
        let ctx = null, noiseBuf = null;
        function ensure() {
            if (!userPrefs.sound) return null;
            if (!ctx) {
                if (window.audioCtx) {
                    ctx = window.audioCtx;
                } else {
                    const AC = window.AudioContext || window.webkitAudioContext;
                    if (!AC) return null;
                    ctx = new AC();
                }
            }
            if (ctx.state === 'suspended') ctx.resume().catch(() => {});
            if (!noiseBuf && ctx) {
                const len = Math.floor(ctx.sampleRate * 0.14);
                noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
                const d = noiseBuf.getChannelData(0);
                for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
            }
            return ctx;
        }
        function clack(pitch = 1, vol = 0.34) {
            const c = ensure(); if (!c) return;
            const now = c.currentTime;
            const src = c.createBufferSource(); src.buffer = noiseBuf;
            const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(1650 * pitch, now); bp.Q.value = 2.4;
            const ng = c.createGain(); ng.gain.setValueAtTime(vol * 0.88, now); ng.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
            src.connect(bp).connect(ng).connect(c.destination); src.start(now);

            const osc = c.createOscillator(); osc.type = 'triangle';
            osc.frequency.setValueAtTime(290 * pitch, now); osc.frequency.exponentialRampToValueAtTime(92, now + 0.065);
            const og = c.createGain(); og.gain.setValueAtTime(vol * 0.70, now); og.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
            osc.connect(og).connect(c.destination); osc.start(now); osc.stop(now + 0.075);
        }
        function slide() {
            const c = ensure(); if (!c) return;
            const now = c.currentTime;
            const osc = c.createOscillator(); osc.type = 'sine';
            osc.frequency.setValueAtTime(640, now); osc.frequency.exponentialRampToValueAtTime(920, now + 0.035);
            const g = c.createGain(); g.gain.setValueAtTime(0.10, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
            osc.connect(g).connect(c.destination); osc.start(now); osc.stop(now + 0.045);
        }
        function draw() { clack(1.18, 0.22); }
        function error() {
            const c = ensure(); if (!c) return;
            const now = c.currentTime;
            const osc = c.createOscillator(); osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(165, now); osc.frequency.exponentialRampToValueAtTime(105, now + 0.12);
            const g = c.createGain(); g.gain.setValueAtTime(0.11, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
            osc.connect(g).connect(c.destination); osc.start(now); osc.stop(now + 0.14);
        }
        function notes(freqs, step, dur, type, vol) {
            const c = ensure(); if (!c) return;
            const now = c.currentTime;
            freqs.forEach((f, i) => {
                const osc = c.createOscillator(); osc.type = type;
                osc.frequency.setValueAtTime(f, now + i * step);
                const g = c.createGain();
                g.gain.setValueAtTime(0.001, now + i * step);
                g.gain.linearRampToValueAtTime(vol, now + i * step + 0.016);
                g.gain.exponentialRampToValueAtTime(0.001, now + i * step + dur);
                osc.connect(g).connect(c.destination);
                osc.start(now + i * step); osc.stop(now + i * step + dur + 0.02);
            });
        }
        function tick(urgent) {
            const c = ensure(); if (!c) return;
            const now = c.currentTime;
            const osc = c.createOscillator(); osc.type = 'sine';
            osc.frequency.setValueAtTime(urgent ? 1050 : 780, now);
            const g = c.createGain(); g.gain.setValueAtTime(urgent ? 0.075 : 0.04, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
            osc.connect(g).connect(c.destination); osc.start(now); osc.stop(now + 0.036);
        }
        return {
            clack, slide, draw, error, tick,
            success: () => notes([523.25, 659.25, 783.99], 0.055, 0.22, 'triangle', 0.11),
            fanfare: () => notes([523.25, 659.25, 783.99, 1046.5], 0.065, 0.36, 'triangle', 0.15),
            okey: () => notes([880, 1174.66, 1567.98], 0.05, 0.28, 'sine', 0.12)
        };
    })();

    // =========================================================================
    // YARDIMCI KURAL & AUTO-FIT 4 BÖLGE YERLEŞİM FONKSİYONLARI
    // =========================================================================
    const ZONE_BOXES = {
        top:    { minX: -3.95, maxX:  3.95, minZ: -3.72, maxZ: -1.70 },
        bottom: { minX: -3.95, maxX:  3.95, minZ:  1.65, maxZ:  3.72 },
        left:   { minX: -5.15, maxX: -1.25, minZ: -1.52, maxZ:  1.48 },
        right:  { minX:  1.25, maxX:  5.15, minZ: -1.52, maxZ:  1.48 }
    };

    function isOkeyTile(t, okeyDef) {
        return !!(t && okeyDef && !t.isFakeOkey && t.color === okeyDef.color && Number(t.value) === Number(okeyDef.value));
    }
    function effectiveTile(t, okeyDef) {
        if (!t) return null;
        if (t.isFakeOkey) return { color: okeyDef ? okeyDef.color : 'sari', value: okeyDef ? Number(okeyDef.value) : 1, wild: false };
        if (isOkeyTile(t, okeyDef)) return { color: t.color, value: Number(t.value), wild: true };
        return { color: t.color, value: Number(t.value), wild: false };
    }
    function tileJitter(id) {
        let h = 0; const s = String(id || '0');
        for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
        return ((Math.abs(h) % 11) - 5) * 0.006;
    }

    // Canlı masadaki açılmış pere taş işlenebilir mi? ('left' | 'right' | 'both' | 'steal_okey' | null)
    function checkTileFitOnLivePer(tile, perObj, okeyDef) {
        if (!tile || !perObj || !Array.isArray(perObj.tiles)) return null;
        if (perObj.type === 'cift' || perObj.tiles.length < 3) return null;

        const sortedTiles = (typeof window.sortPerTiles === 'function')
            ? window.sortPerTiles(perObj.tiles, perObj.type, okeyDef)
            : perObj.tiles;
        const tEff = effectiveTile(tile, okeyDef);
        const eff = sortedTiles.map(x => effectiveTile(x, okeyDef));
        const nonWild = eff.filter(e => !e.wild);
        if (!nonWild.length) return null;

        // 0) Okey Çalma Kontrolü: Perde gerçek Okey varsa ve bu taş tam Okey'in yerine geçiyorsa -> 'steal_okey'!
        const hasOkey = eff.some(e => e.wild);
        if (hasOkey && !tEff.wild) {
            const sameVal = nonWild.every(e => e.value === nonWild[0].value);
            const usedCols = new Set(nonWild.map(e => e.color));
            const isSet = perObj.type === 'grup' || (nonWild.length >= 2 && sameVal && usedCols.size === nonWild.length);
            if (isSet) {
                if (tEff.value === nonWild[0].value && !usedCols.has(tEff.color)) {
                    // 4'lü grupta kesin Okey çalar; 3'lü grupta ise işleme mi çalma mı? (Normal 101'de 3'lü grupta 4. renk işlenir, ama 4'lü grupta Okey'in yerine geçer)
                    if (sortedTiles.length === 4) return 'steal_okey';
                }
            } else if (typeof window.resolveSeries === 'function') {
                const seriInfo = window.resolveSeries(sortedTiles, okeyDef);
                if (seriInfo && seriInfo.req) {
                    const runColor = nonWild[0].color;
                    if (tEff.color === runColor) {
                        for (let i = 0; i < seriInfo.sortedTiles.length; i++) {
                            if (isOkeyTile(seriInfo.sortedTiles[i], okeyDef) && seriInfo.req[i] === tEff.value) {
                                return 'steal_okey';
                            }
                        }
                    }
                }
            }
        }

        // 1) Grup (SET)
        const sameVal = nonWild.every(e => e.value === nonWild[0].value);
        const uniqueCols = new Set(nonWild.map(e => e.color));
        const isDefiniteSet = perObj.type === 'grup' || (nonWild.length >= 2 && sameVal && uniqueCols.size === nonWild.length);
        if (isDefiniteSet) {
            if (sortedTiles.length >= 4) return null;
            if (tEff.wild) return 'right';
            if (tEff.value === nonWild[0].value && !uniqueCols.has(tEff.color)) return 'right';
            return null;
        }

        // 2) Seri (RUN)
        const sameColor = nonWild.every(e => e.color === nonWild[0].color);
        if (sameColor && sortedTiles.length < 13) {
            const runColor = nonWild[0].color;
            const firstIdx = eff.findIndex(e => !e.wild);
            const startVal = eff[firstIdx].value - firstIdx;
            const endVal = startVal + sortedTiles.length - 1;
            if (startVal >= 1 && endVal <= 13) {
                const canLeft = startVal > 1 && (tEff.wild || (tEff.color === runColor && tEff.value === startVal - 1));
                const canRight = endVal < 13 && (tEff.wild || (tEff.color === runColor && tEff.value === endVal + 1));
                if (canLeft && canRight) return 'both';
                if (canLeft) return 'left';
                if (canRight) return 'right';
            }
        }
        return null;
    }

    function computeZoneLayout(perEntries, box) {
        if (!perEntries || !perEntries.length) return { scale: 1, items: [], meldMetas: [] };
        const baseW = 0.54, baseD = 0.76, tileGap = 0.03, meldGap = 0.24, rowGap = 0.12;
        const boxW = box.maxX - box.minX;
        const boxH = box.maxZ - box.minZ;
        const centerX = (box.minX + box.maxX) * 0.5;
        const centerZ = (box.minZ + box.maxZ) * 0.5;

        let chosen = null;
        for (let s = 1.0; s >= 0.52; s = +(s - 0.04).toFixed(2)) {
            const tw = baseW * s, td = baseD * s, tg = tileGap * s, mg = meldGap * s, rg = rowGap * s;
            const rows = [];
            let curRow = [], curW = 0, tooWide = false;
            for (let idx = 0; idx < perEntries.length; idx++) {
                const entry = perEntries[idx];
                const perW = entry.displayTiles.length * tw + Math.max(0, entry.displayTiles.length - 1) * tg;
                if (perW > boxW + 0.01) { tooWide = true; break; }
                const addW = curRow.length ? (mg + perW) : perW;
                if (curRow.length && curW + addW > boxW) {
                    rows.push({ melds: curRow, width: curW });
                    curRow = [{ entry, perW }]; curW = perW;
                } else {
                    curRow.push({ entry, perW }); curW += addW;
                }
            }
            if (tooWide) continue;
            if (curRow.length) rows.push({ melds: curRow, width: curW });
            const totalH = rows.length * td + Math.max(0, rows.length - 1) * rg;
            if (totalH <= boxH + 0.01) { chosen = { scale: s, rows, tw, td, tg, mg, rg, totalH }; break; }
        }
        if (!chosen) {
            const s = 0.48, tw = baseW * s, td = baseD * s, tg = tileGap * s, mg = meldGap * s, rg = rowGap * s;
            const rows = []; let curRow = [], curW = 0;
            perEntries.forEach(entry => {
                const perW = entry.displayTiles.length * tw + Math.max(0, entry.displayTiles.length - 1) * tg;
                const addW = curRow.length ? (mg + perW) : perW;
                if (curRow.length && curW + addW > boxW) { rows.push({ melds: curRow, width: curW }); curRow = [{ entry, perW }]; curW = perW; }
                else { curRow.push({ entry, perW }); curW += addW; }
            });
            if (curRow.length) rows.push({ melds: curRow, width: curW });
            chosen = { scale: s, rows, tw, td, tg, mg, rg, totalH: rows.length * td + Math.max(0, rows.length - 1) * rg };
        }

        const items = [], meldMetas = [];
        const startZ = centerZ - chosen.totalH * 0.5 + chosen.td * 0.5;
        chosen.rows.forEach((row, rIdx) => {
            const z = startZ + rIdx * (chosen.td + chosen.rg);
            let x = centerX - row.width * 0.5;
            row.melds.forEach(({ entry, perW }) => {
                const leftX = x;
                entry.displayTiles.forEach((tile, tIdx) => {
                    items.push({ tile, x: x + chosen.tw * 0.5, z, scale: chosen.scale, originalIndex: entry.originalIndex, perObj: entry.per });
                    x += chosen.tw + (tIdx < entry.displayTiles.length - 1 ? chosen.tg : 0);
                });
                const rightX = x;
                meldMetas.push({
                    originalIndex: entry.originalIndex,
                    perObj: entry.per,
                    centerX: (leftX + rightX) * 0.5,
                    centerZ: z,
                    width: perW,
                    depth: chosen.td,
                    scale: chosen.scale,
                    leftSlotX: leftX - chosen.tw * 0.5 - chosen.tg,
                    rightSlotX: rightX + chosen.tw * 0.5 + chosen.tg
                });
                x += chosen.mg;
            });
        });
        return { scale: chosen.scale, items, meldMetas };
    }

    // Akıllı Kaydırarak Araya Sokma & Üstten-Tut Blok Taşıma (window.okey101RackSlots string ID dizisi üzerinde)
    function moveSingleIdShift(slots, fromIdx, targetIdx, side) {
        if (fromIdx === targetIdx || !slots[fromIdx]) return null;
        const next = [...slots];
        const tid = next[fromIdx];
        if (!next[targetIdx]) {
            next[targetIdx] = tid; next[fromIdx] = null;
            return { slots: next, newIdx: targetIdx };
        }
        const row = Math.floor(targetIdx / RACK_ROW_SIZE);
        const rowStart = row * RACK_ROW_SIZE, rowEnd = rowStart + RACK_ROW_SIZE - 1;
        next[fromIdx] = null;
        const findR = (st) => { for (let k = st; k <= rowEnd; k++) if (next[k] === null) return k; return -1; };
        const findL = (st) => { for (let k = st; k >= rowStart; k--) if (next[k] === null) return k; return -1; };

        if (side === 'left') {
            if (targetIdx - 1 >= rowStart && next[targetIdx - 1] === null) { next[targetIdx - 1] = tid; return { slots: next, newIdx: targetIdx - 1 }; }
            const rg = findR(targetIdx);
            if (rg >= 0) { for (let k = rg; k > targetIdx; k--) next[k] = next[k - 1]; next[targetIdx] = tid; return { slots: next, newIdx: targetIdx }; }
            const lg = findL(targetIdx - 1);
            if (lg >= 0) { for (let k = lg; k < targetIdx - 1; k++) next[k] = next[k + 1]; next[targetIdx - 1] = tid; return { slots: next, newIdx: targetIdx - 1 }; }
        } else {
            if (targetIdx + 1 <= rowEnd && next[targetIdx + 1] === null) { next[targetIdx + 1] = tid; return { slots: next, newIdx: targetIdx + 1 }; }
            const rg = findR(targetIdx + 1);
            if (rg >= 0) { for (let k = rg; k > targetIdx + 1; k--) next[k] = next[k - 1]; next[targetIdx + 1] = tid; return { slots: next, newIdx: targetIdx + 1 }; }
            const lg = findL(targetIdx);
            if (lg >= 0) { for (let k = lg; k < targetIdx; k++) next[k] = next[k + 1]; next[targetIdx] = tid; return { slots: next, newIdx: targetIdx }; }
        }
        next[fromIdx] = slots[targetIdx]; next[targetIdx] = tid;
        return { slots: next, newIdx: targetIdx };
    }

    function moveBlockIdsShift(slots, blockIndices, targetIdx) {
        if (!Array.isArray(blockIndices) || blockIndices.length < 2) return null;
        const sortedIdx = [...blockIndices].sort((a, b) => a - b);
        const k = sortedIdx.length;
        const ids = sortedIdx.map(i => slots[i]);
        if (ids.some(x => !x)) return null;
        const next = [...slots];
        sortedIdx.forEach(i => { next[i] = null; });
        const row = Math.floor(targetIdx / RACK_ROW_SIZE);
        const rowStart = row * RACK_ROW_SIZE, rowEnd = rowStart + RACK_ROW_SIZE - 1;
        const existing = [];
        for (let i = rowStart; i <= rowEnd; i++) if (next[i]) existing.push({ orig: i, id: next[i] });
        if (existing.length + k > RACK_ROW_SIZE) return null;

        let destStart = Math.max(rowStart, Math.min(rowEnd - k + 1, targetIdx - Math.floor(k / 2)));
        let directEmpty = true;
        for (let i = destStart; i < destStart + k; i++) if (next[i] !== null) { directEmpty = false; break; }
        if (directEmpty) {
            for (let j = 0; j < k; j++) next[destStart + j] = ids[j];
            return { slots: next, destStart, count: k };
        }
        const leftItems = existing.filter(x => x.orig < destStart);
        const rightItems = existing.filter(x => x.orig >= destStart);
        destStart = Math.max(rowStart + leftItems.length, Math.min(rowEnd - k + 1 - rightItems.length, destStart));
        for (let i = rowStart; i <= rowEnd; i++) next[i] = null;
        let leftLim = destStart - 1;
        for (let m = leftItems.length - 1; m >= 0; m--) { const p = Math.min(leftItems[m].orig, leftLim); next[p] = leftItems[m].id; leftLim = p - 1; }
        for (let j = 0; j < k; j++) next[destStart + j] = ids[j];
        let rightLim = destStart + k;
        for (let m = 0; m < rightItems.length; m++) { const p = Math.max(rightItems[m].orig, rightLim); next[p] = rightItems[m].id; rightLim = p + 1; }
        return { slots: next, destStart, count: k };
    }

    // =========================================================================
    // 3D SAHNE & DOM DURUMU
    // =========================================================================
    let THREE = null;
    let loadingThree = null;
    let cssLoaded = false;
    let domBuilt = false;
    let sceneReady = false;
    let isVisible = false;
    let rafId = null;
    let currentData = null;

    // Canlı durum farkı (animasyon & Peak-End tetikleyicileri)
    let prevSnap = { round: -1, turnIndex: -1, lastDrawnId: null, myOpenedCount: 0, discards: {} };

    let scene, camera, renderer, tableGroup, feltMat, lamp, raycaster, pointer;
    let CORNER_POS = {};
    let tileGeo, tileSideMat, tileBackMat, okeyRimMat, ghostMat;
    const tileTexCache = new Map();
    const tileMatCache = new Map();
    const tilePool = [];
    let activePoolCount = 0;
    let lastMoveAllocations = 0;
    let initialPoolWarmed = false;

    let deckHitMeshes = [], meldHitMeshes = [], sideDiscardHitMeshes = [];
    let discardDropPlane = null;
    let currentMeldMetas = new Map();
    let highlightPool = [], ghostMesh = null, ghostTarget = null;
    let sidePickupRing = null, discardGlowRing = null, deckGlowRing = null;
    let timerBarBg = null, timerBarFill = null;
    let sharedImpactRingGeo = null;
    const impactRings = [], flyingTiles = [], confettiPool = [], steamWisps = [];
    const opponentRackMeshes = {};
    const CAM_PRESETS = {
        normal: { radius: 12.6, pitch: 0.84, targetZ: 1.10 },
        low:    { radius: 11.4, pitch: 0.62, targetZ: 0.90 },
        top:    { radius: 13.0, pitch: 1.24, targetZ: 0.65 }
    };
    let camGoal = { ...CAM_PRESETS.normal, yaw: 0 };
    let camCur = { ...camGoal };
    let camPunchOffset = 0;
    let turnRemaining = 40.0, turnDuration = 40.0, turnDeadline = 0, lastTickSec = 11;
    let activeSeatKey = 'bottom';

    let pointerDrag = null;
    let draggingRackIdx = -1;
    let toastTimer = null, peakTimer = null;

    function ensureCSS() {
        if (cssLoaded) return;
        cssLoaded = true;
        if (!document.getElementById('okey101_3d_css')) {
            const link = document.createElement('link');
            link.id = 'okey101_3d_css';
            link.rel = 'stylesheet';
            link.href = 'css/okey101_3d.css?v=20261220_4';
            document.head.appendChild(link);
        }
    }

    async function ensureThree() {
        if (THREE) return THREE;
        if (loadingThree) return loadingThree;
        loadingThree = (async () => {
            try { THREE = await import('/js/vendor/three.module.min.js'); }
            catch (_) {
                try { THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'); }
                catch (__) { THREE = null; }
            }
            return THREE;
        })();
        return loadingThree;
    }

    function getGoalTarget(opens) {
        if (opens < 3) return 3;
        if (opens < 5) return 5;
        if (opens < 10) return 10;
        return Math.ceil((opens + 1) / 5) * 5;
    }

    function showToast(msg, isWarn = false) {
        const el = document.getElementById('ok3dToast');
        if (!el) return;
        el.textContent = msg;
        el.classList.toggle('warn', !!isWarn);
        el.classList.add('show');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), isWarn ? 3000 : 2200);
    }

    function triggerPeakBanner(title, sub, isGold = false) {
        const el = document.getElementById('ok3dPeakBanner');
        if (!el) return;
        document.getElementById('ok3dPeakTitle').textContent = title;
        document.getElementById('ok3dPeakSub').textContent = sub || '';
        el.classList.toggle('gold', !!isGold);
        el.classList.add('show');
        if (peakTimer) clearTimeout(peakTimer);
        peakTimer = setTimeout(() => el.classList.remove('show'), 1450);
    }

    function renderGoalPill() {
        const oEl = document.getElementById('ok3dGoalOpens');
        const bEl = document.getElementById('ok3dGoalBest');
        if (oEl) oEl.textContent = `${sessionStats.opensCount}/${getGoalTarget(sessionStats.opensCount)}`;
        if (bEl) bEl.textContent = sessionStats.bestOpenScore > 0 ? `· 🏆 ${sessionStats.bestOpenScore}p` : '';
    }

    function buildOverlayDOM() {
        if (domBuilt) return;
        domBuilt = true;
        const root = document.createElement('div');
        root.id = 'okey101_3dOverlay';
        root.innerHTML = `
            <div id="ok3dGlWrap" class="ok3d-gl-wrap"></div>

            <div class="ok3d-top-hud">
                <div class="ok3d-hud-group">
                    <div class="ok3d-okey-badge" id="ok3dOkeyBadge" title="Bu elin Okey taşı">
                        <span id="ok3dMiniOkey" class="ok3d-mini-okey mavi">11</span>
                        <span>OKEY</span>
                    </div>
                    <span id="ok3dRoundPill" class="ok3d-round-pill">1. El</span>
                    <div class="ok3d-goal-pill">
                        <span>🎯 <b id="ok3dGoalOpens">0/3</b></span>
                        <span class="best-tag" id="ok3dGoalBest"></span>
                    </div>
                </div>
                <div class="ok3d-hud-group">
                    <button class="ok3d-icon-btn" id="ok3dBtnYazboz" title="A4 Kıraathane Yazboz">📋</button>
                    <button class="ok3d-icon-btn" id="ok3dBtnVoice" title="Masa İçi Sesli Sohbet">🎤<span id="ok3dVoiceDot" class="ok3d-voice-dot"></span></button>
                    <button class="ok3d-icon-btn active" id="ok3dBtnSound" title="Taş Sesleri Aç/Kapat">🔊</button>
                    <button class="ok3d-icon-btn" id="ok3dBtnSettings" title="Masa, Istaka & Görünüm Ayarları">⚙️</button>
                    <button class="ok3d-icon-btn" id="ok3dBtnHelp" title="Kontroller & Kısayollar">❓</button>
                    <button class="ok3d-icon-btn" id="ok3dBtnMin" title="Oyunu Alta Al">−</button>
                    <button class="ok3d-icon-btn danger" id="ok3dBtnLeave" title="Masadan Ayrıl">✕</button>
                </div>
            </div>

            <div id="ok3dDrawer" class="ok3d-drawer">
                <div class="ok3d-drawer-sec">
                    <div class="ok3d-drawer-title"><span>Kamera Açısı</span><span style="color:#7dd3fc;">Canlı 101 3D</span></div>
                    <div class="ok3d-drawer-row">
                        <button class="ok3d-btn active" data-cam="normal">48° Normal</button>
                        <button class="ok3d-btn" data-cam="low">35° Yakın</button>
                        <button class="ok3d-btn" data-cam="top">70° Tepe</button>
                    </div>
                </div>
                <div class="ok3d-drawer-sec">
                    <div class="ok3d-drawer-title"><span>Masa Çuhası</span></div>
                    <div class="ok3d-drawer-row">
                        <button class="ok3d-btn active" data-felt="green">Yeşil</button>
                        <button class="ok3d-btn" data-felt="wine">VIP Bordo</button>
                        <button class="ok3d-btn" data-felt="navy">Lacivert</button>
                    </div>
                </div>
                <div class="ok3d-drawer-sec">
                    <div class="ok3d-drawer-title"><span>Istaka Ağacı</span></div>
                    <div class="ok3d-drawer-row">
                        <button class="ok3d-btn active" data-wood="walnut">🪵 Ceviz</button>
                        <button class="ok3d-btn" data-wood="mahogany">🍷 Maun</button>
                        <button class="ok3d-btn" data-wood="ebony">🖤 Lake</button>
                    </div>
                </div>
                <div class="ok3d-drawer-sec">
                    <div class="ok3d-drawer-title"><span>Performans & Görünüm</span></div>
                    <div class="ok3d-drawer-row">
                        <button class="ok3d-btn" id="ok3dBtnQuality">⚙️ Yüksek Kalite</button>
                        <button class="ok3d-btn info" id="ok3dBtn2D">📋 Klasik 2D</button>
                    </div>
                    <div class="ok3d-drawer-row">
                        <button class="ok3d-btn" id="ok3dBtnPerf">📊 GPU Havuz: Gizli</button>
                    </div>
                </div>
                <div class="ok3d-drawer-sec" style="border-top:1px solid rgba(255,255,255,0.1);padding-top:8px;">
                    <div class="ok3d-drawer-title"><span>Masa İşlemleri</span></div>
                    <div class="ok3d-drawer-row">
                        <button class="ok3d-btn danger" id="ok3dBtnVoid">🔄 Eli Boz</button>
                        <button class="ok3d-btn" id="ok3dBtnChat">💬 Sohbet</button>
                    </div>
                </div>
            </div>

            <div id="ok3dToast" class="ok3d-toast"></div>
            <div id="ok3dPeakBanner" class="ok3d-peak-banner">
                <div id="ok3dPeakTitle" class="ok3d-peak-title"></div>
                <div id="ok3dPeakSub" class="ok3d-peak-sub"></div>
            </div>

            <div id="ok3dSeatTop" class="ok3d-seat ok3d-seat-top"></div>
            <div id="ok3dSeatLeft" class="ok3d-seat ok3d-seat-left"></div>
            <div id="ok3dSeatRight" class="ok3d-seat ok3d-seat-right"></div>

            <div id="ok3dPerfPill" class="ok3d-perf-pill">
                <div>⚡ <b id="ok3dPerfFps">60</b> FPS · Masa Taşı: <b id="ok3dPerfTiles">0</b></div>
                <div>♻️ Havuz: <b id="ok3dPerfPool">0/0</b> · Mat Cache: <b id="ok3dPerfMats">0</b></div>
                <div>🛡️ Yeni GPU Tahsisi: <b id="ok3dPerfLeak">0</b></div>
            </div>

            <div id="ok3dHintBox" class="ok3d-hint-box">
                <b>Canlı 101 Okey 3D Kontrolleri:</b><br>
                • <b>Üstten tut</b> (veya puan etiketinden) → <b>Tüm per birlikte taşınır!</b><br>
                • <b>Orta / Alttan tut</b> → Tek taş sürükle (araya kaydırarak sokar).<br>
                • <b>3D Masa:</b> Desteye tıkla (çek), sol alt yığına tıkla (yandan al), taşı yeşil pere (işle) veya turuncu sağ köşeye (at) sürükle!<br>
                • <b>Klavye:</b> <b>A</b> Çift Diz · <b>S</b> Seri Diz · <b>D</b> Çek · <b>←→↑↓</b> Kaydır · <b>Esc</b> Temizle
            </div>

            <div class="ok3d-ctx-bar">
                <div id="ok3dCtxReturn" class="ok3d-ctx-pill warn">
                    <span>⚠️ Yandan taş aldın! Açmak veya işlemek zorundasın.</span>
                    <button id="ok3dBtnReturnSide">↩️ Geri Bırak</button>
                </div>
                <div id="ok3dCtxGosterge" class="ok3d-ctx-pill gold">
                    <span>⭐ Elinde Gösterge var!</span>
                    <button id="ok3dBtnRevealGost">📢 Göstergeyi Göster</button>
                </div>
            </div>

            <div id="ok3dSpectatorBar" class="ok3d-spectator-bar">👀 İzleyici Modu (Yancı)</div>

            <div id="ok3dRackShell" class="ok3d-rack-shell">
                <div class="ok3d-wing">
                    <button class="ok3d-wing-btn" id="ok3dBtnSeri" title="Akıllı Seri Diz (S)">
                        <span class="ic">🔢</span><span>Seri</span><span class="key">[S]</span>
                    </button>
                    <button class="ok3d-wing-btn" id="ok3dBtnCift" title="Akıllı Çift Diz (A)">
                        <span class="ic">👥</span><span>Çift</span><span class="key">[A]</span>
                    </button>
                </div>

                <div id="ok3dRackDock" class="ok3d-rack-dock">
                    <div class="ok3d-rack-head">
                        <div class="ok3d-rack-info">
                            <span id="ok3dScore101Chip" class="ok3d-p101-chip"><i class="ok3d-p101-fill" id="ok3dScore101Fill" style="width:0%"></i><span id="ok3dScore101Text">📊 0/101</span></span>
                            <span id="ok3dPairChip" class="ok3d-pair-chip">👥 0/5 Çift</span>
                            <span class="ok3d-chip"><b id="ok3dMyCount">0</b> Taş · Deste <b id="ok3dDeckCount" style="color:#7dd3fc;">0</b> · Ceza <b id="ok3dMyPenalty" style="color:#facc15;">0</b></span>
                        </div>
                        <span id="ok3dTimerChip" class="ok3d-timer-chip">⏱️ 40s</span>
                    </div>
                    <div class="ok3d-rack-body">
                        <div id="ok3dRowTop" class="ok3d-shelf"></div>
                        <div class="ok3d-ledge-mid"></div>
                        <div id="ok3dRowBottom" class="ok3d-shelf"></div>
                        <div class="ok3d-ledge-front"></div>
                    </div>
                </div>

                <div class="ok3d-wing">
                    <button id="ok3dBtnOpenHand" class="ok3d-wing-btn open-cta" title="Geçerli Perleri Masaya Aç">
                        <span class="ic">✨</span><span id="ok3dOpenLabel">101 AÇ</span>
                    </button>
                    <button id="ok3dBtnOpenPairs" class="ok3d-wing-btn pair-cta" title="Çiftleri Masaya Aç">
                        <span class="ic">👥</span><span id="ok3dPairLabel">ÇİFT AÇ</span>
                    </button>
                    <button id="ok3dBtnDiscard" class="ok3d-wing-btn discard-cta" title="Seçili Taşı Sağ Köşeye At">
                        <span class="ic">🗑️</span><span>Taşı At</span>
                    </button>
                    <div class="ok3d-wing-mini-row">
                        <button class="ok3d-wing-btn" id="ok3dBtnDraw" title="Desteden Çek (D)">
                            <span class="ic">🀄</span><span>Çek</span>
                        </button>
                        <button class="ok3d-wing-btn" id="ok3dBtnTakeSide" title="Sol Köşeden Yandan Al">
                            <span class="ic">⬅️</span><span>Al</span>
                        </button>
                    </div>
                </div>
            </div>

            <div id="ok3dDragGhost" class="ok3d-drag-ghost"></div>
        `;
        document.body.appendChild(root);
        bindOverlayControls();
    }

    // =========================================================================
    // THREE.JS SAHNE KURULUMU (SIFIR BELLEK SIZINTISI HAVUZU + ÇAY BUHARI + KONFETİ)
    // =========================================================================
    function makeFeltTexture(c0, c1, c2) {
        const c = document.createElement('canvas'); c.width = 512; c.height = 512;
        const g = c.getContext('2d');
        const gr = g.createRadialGradient(256, 256, 20, 256, 256, 360);
        gr.addColorStop(0, c0); gr.addColorStop(0.65, c1); gr.addColorStop(1, c2);
        g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 5500; i++) {
            g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.045)';
            g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
        }
        g.strokeStyle = 'rgba(250, 204, 21, 0.30)'; g.lineWidth = 4; g.setLineDash([12, 8]);
        g.strokeRect(20, 20, 472, 472);
        const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8;
        return tex;
    }
    function makeWoodTexture() {
        const c = document.createElement('canvas'); c.width = 256; c.height = 256;
        const g = c.getContext('2d'); g.fillStyle = '#4e2a12'; g.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 256; y += 3) {
            g.fillStyle = (y % 9 === 0) ? 'rgba(30,12,4,0.28)' : 'rgba(130,78,38,0.16)';
            g.fillRect(0, y, 256, 2 + Math.sin(y * 0.2));
        }
        const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        return tex;
    }
    function getTileFaceTexture(tile, okeyGlow) {
        const col = tile.isFakeOkey ? 'sahte' : tile.color;
        const val = tile.isFakeOkey ? '★' : String(tile.value);
        const key = col + '_' + val + (okeyGlow ? '_ok' : '');
        if (tileTexCache.has(key)) return tileTexCache.get(key);
        const c = document.createElement('canvas'); c.width = 128; c.height = 176;
        const g = c.getContext('2d');
        const bg = g.createLinearGradient(0, 0, 128, 176);
        if (okeyGlow) { bg.addColorStop(0, '#fffbeb'); bg.addColorStop(0.55, '#fef3c7'); bg.addColorStop(1, '#fde68a'); }
        else { bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.5, '#fefcf2'); bg.addColorStop(1, '#f3e2c3'); }
        g.fillStyle = bg; g.fillRect(0, 0, 128, 176);
        g.strokeStyle = okeyGlow ? '#f59e0b' : '#d6c3a3'; g.lineWidth = okeyGlow ? 10 : 6; g.strokeRect(4, 4, 120, 168);
        g.fillStyle = COLOR_HEX[col] || '#0f172a';
        g.font = '900 76px "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(val, 64, 72);
        g.beginPath(); g.arc(64, 134, 11, 0, Math.PI * 2); g.fill();
        if (okeyGlow) { g.fillStyle = '#d97706'; g.font = '900 26px "Segoe UI", sans-serif'; g.fillText('★', 102, 28); }
        const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
        tileTexCache.set(key, tex);
        return tex;
    }
    function getSharedTileMaterials(tile, faceUp) {
        if (!faceUp) return tileBackMat;
        const okey = currentData && isOkeyTile(tile, currentData.okeyDef);
        const col = tile.isFakeOkey ? 'sahte' : tile.color;
        const val = tile.isFakeOkey ? '★' : String(tile.value);
        const key = col + '_' + val + (okey ? '_ok' : '');
        if (tileMatCache.has(key)) return tileMatCache.get(key);
        const topMat = new THREE.MeshStandardMaterial({
            map: getTileFaceTexture(tile, okey),
            roughness: okey ? 0.20 : 0.28, metalness: okey ? 0.14 : 0.04,
            emissive: okey ? new THREE.Color('#f59e0b') : new THREE.Color('#000000'),
            emissiveIntensity: okey ? 0.16 : 0
        });
        const side = okey ? okeyRimMat : tileSideMat;
        const mats = [side, side, topMat, tileSideMat, side, side];
        tileMatCache.set(key, mats);
        return mats;
    }

    function acquirePooledTile(tile, faceUp) {
        let mesh;
        if (activePoolCount < tilePool.length) {
            mesh = tilePool[activePoolCount];
        } else {
            mesh = new THREE.Mesh(tileGeo, tileBackMat);
            mesh.castShadow = (userPrefs.quality === 'high'); mesh.receiveShadow = true;
            tableGroup.add(mesh); tilePool.push(mesh);
            if (initialPoolWarmed) lastMoveAllocations++;
        }
        activePoolCount++;
        mesh.material = getSharedTileMaterials(tile, faceUp);
        mesh.visible = true; mesh.scale.set(1, 1, 1); mesh.rotation.set(0, 0, 0); mesh.userData = {};
        return mesh;
    }
    function releaseAllPooledTiles() {
        for (let i = 0; i < activePoolCount; i++) { tilePool[i].visible = false; tilePool[i].userData = {}; }
        activePoolCount = 0;
    }

    function initScene() {
        if (sceneReady || !THREE) return sceneReady;
        const wrap = document.getElementById('ok3dGlWrap');
        if (!wrap) return false;
        scene = new THREE.Scene();
        scene.background = new THREE.Color('#130d0a');
        scene.fog = new THREE.FogExp2('#130d0a', 0.022);
        camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
        try {
            renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        } catch (err) {
            return false;
        }
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;
        wrap.innerHTML = '';
        wrap.appendChild(renderer.domElement);

        renderer.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            switchToClassic2D(true);
        });

        scene.add(new THREE.AmbientLight('#ffe9cc', 0.60));
        scene.add(new THREE.HemisphereLight('#fff3db', '#1c120c', 0.45));
        lamp = new THREE.SpotLight('#ffebc2', 54, 36, Math.PI * 0.44, 0.55, 1.4);
        lamp.position.set(0, 12.6, 1.3); lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0005;
        scene.add(lamp); scene.add(lamp.target);
        const rim = new THREE.DirectionalLight('#7dd3fc', 0.42); rim.position.set(-7, 6, -8); scene.add(rim);

        tableGroup = new THREE.Group(); scene.add(tableGroup);
        feltMat = new THREE.MeshStandardMaterial({ map: makeFeltTexture('#0c7a59', '#06543d', '#022c20'), roughness: 0.88, metalness: 0.04 });
        const woodMat = new THREE.MeshStandardMaterial({ map: makeWoodTexture(), roughness: 0.42, metalness: 0.08 });
        const brassMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.28, metalness: 0.82 });
        tileGeo = new THREE.BoxGeometry(0.54, 0.16, 0.76);
        tileSideMat = new THREE.MeshStandardMaterial({ color: '#efe1c4', roughness: 0.32, metalness: 0.05 });
        tileBackMat = [tileSideMat, tileSideMat, tileSideMat, tileSideMat, tileSideMat, tileSideMat];
        okeyRimMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.25, metalness: 0.45, emissive: '#b45309', emissiveIntensity: 0.25 });
        ghostMat = new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.52, depthWrite: false });

        const feltMesh = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.3, 8.6), feltMat);
        feltMesh.position.y = -0.15; feltMesh.receiveShadow = true; tableGroup.add(feltMesh);

        [[12.8, 0.72, 0.65, 0, 0.05, -4.62], [12.8, 0.72, 0.65, 0, 0.05, 4.62], [0.65, 0.72, 8.65, -6.12, 0.05, 0], [0.65, 0.72, 8.65, 6.12, 0.05, 0]]
            .forEach(([w, h, d, x, y, z]) => {
                const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), woodMat);
                m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; tableGroup.add(m);
            });
        [[-6.12, -4.62], [6.12, -4.62], [-6.12, 4.62], [6.12, 4.62]].forEach(([x, z]) => {
            const st = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 16), brassMat);
            st.position.set(x, 0.43, z); tableGroup.add(st);
        });

        CORNER_POS = {
            topLeft:     new THREE.Vector3(-4.75, 0.01, -3.35),
            topRight:    new THREE.Vector3( 4.75, 0.01, -3.35),
            bottomLeft:  new THREE.Vector3(-4.75, 0.01,  3.25),
            bottomRight: new THREE.Vector3( 4.75, 0.01,  3.25)
        };
        Object.entries(CORNER_POS).forEach(([k, pos]) => {
            const pad = new THREE.Mesh(
                new THREE.PlaneGeometry(1.15, 1.45),
                new THREE.MeshBasicMaterial({
                    color: k === 'bottomRight' ? '#f59e0b' : (k === 'bottomLeft' ? '#38bdf8' : '#94a3b8'),
                    transparent: true, opacity: (k === 'bottomLeft' || k === 'bottomRight') ? 0.24 : 0.14
                })
            );
            pad.rotation.x = -Math.PI / 2; pad.position.set(pos.x, 0.014, pos.z);
            tableGroup.add(pad);
            if (k === 'bottomRight') discardDropPlane = pad;
        });

        const mkRing = (pos, color) => {
            const m = new THREE.Mesh(
                new THREE.RingGeometry(0.56, 0.68, 28),
                new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
            );
            m.rotation.x = -Math.PI / 2; m.position.set(pos.x, 0.02, pos.z);
            tableGroup.add(m); return m;
        };
        sidePickupRing = mkRing(CORNER_POS.bottomLeft, '#38bdf8'); sidePickupRing.visible = false;
        discardGlowRing = mkRing(CORNER_POS.bottomRight, '#f59e0b'); discardGlowRing.visible = false;
        deckGlowRing = mkRing(new THREE.Vector3(0.46, 0.02, -0.05), '#facc15'); deckGlowRing.visible = false;

        // Çay bardakları + buhar
        const steamGeo = new THREE.PlaneGeometry(0.24, 0.38);
        [[5.6, -4.58], [-5.6, 4.58]].forEach(([x, z]) => {
            const g = new THREE.Group();
            const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.30, 0.05, 20), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.2 }));
            saucer.position.y = 0.03; saucer.castShadow = true; g.add(saucer);
            const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.18, 0.52, 16), new THREE.MeshStandardMaterial({ color: '#7c1d0b', roughness: 0.15, transparent: true, opacity: 0.88 }));
            tea.position.y = 0.32; tea.castShadow = true; g.add(tea);
            const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 0.68, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.28, roughness: 0.08, side: THREE.DoubleSide }));
            glass.position.y = 0.39; g.add(glass);
            g.position.set(x, 0.41, z); tableGroup.add(g);
            for (let s = 0; s < 3; s++) {
                const sm = new THREE.Mesh(steamGeo, new THREE.MeshBasicMaterial({ color: '#fff7ed', transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }));
                sm.position.set(x, 1.15, z); tableGroup.add(sm);
                steamWisps.push({ mesh: sm, baseX: x, baseZ: z, phase: s * 0.33 + Math.random() * 0.2 });
            }
        });

        // 28 Havuzlu 3D Altın Parçacık
        const confGeo = new THREE.BoxGeometry(0.11, 0.03, 0.11);
        const confMats = ['#facc15', '#34d399', '#38bdf8', '#fbbf24'].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 1 }));
        for (let i = 0; i < 28; i++) {
            const cm = new THREE.Mesh(confGeo, confMats[i % confMats.length]);
            cm.visible = false; tableGroup.add(cm);
            confettiPool.push({ mesh: cm, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
        }

        // 3D Rakip Istakaları
        [['top', 0, -4.15, 0], ['left', -5.55, 0, Math.PI / 2], ['right', 5.55, 0, -Math.PI / 2]].forEach(([key, x, z, rotY]) => {
            const g = new THREE.Group();
            const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.62, 0.55), woodMat);
            base.position.y = 0.31; base.castShadow = true; base.receiveShadow = true; g.add(base);
            const standGeo = new THREE.BoxGeometry(0.42, 0.58, 0.14);
            const meshes = [];
            for (let i = 0; i < 22; i++) {
                const row = i < 11 ? 0 : 1, col = row === 0 ? i : (i - 11);
                const t = new THREE.Mesh(standGeo, tileSideMat);
                t.position.set(-2.35 + col * 0.46, 0.44 + row * 0.32, 0.14 - row * 0.12);
                t.rotation.x = -0.18; t.castShadow = true; g.add(t); meshes.push(t);
            }
            g.position.set(x, 0, z); g.rotation.y = rotY; tableGroup.add(g);
            opponentRackMeshes[key] = meshes;
        });

        // 3D Sıra Süresi Işık Çubuğu
        timerBarBg = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 0.14), new THREE.MeshBasicMaterial({ color: '#0f172a', transparent: true, opacity: 0.72 }));
        timerBarFill = new THREE.Mesh(new THREE.BoxGeometry(4.32, 0.10, 0.10), new THREE.MeshBasicMaterial({ color: '#10b981', transparent: true, opacity: 1.0 }));
        tableGroup.add(timerBarBg); tableGroup.add(timerBarFill);

        ghostMesh = new THREE.Mesh(tileGeo, ghostMat); ghostMesh.visible = false; tableGroup.add(ghostMesh);

        // 120'lik Taş Havuzu + 28 Vurgu Çerçevesi
        for (let i = 0; i < 120; i++) {
            const m = new THREE.Mesh(tileGeo, tileBackMat);
            m.visible = false; m.castShadow = true; m.receiveShadow = true;
            tableGroup.add(m); tilePool.push(m);
        }
        const frameGeo = new THREE.PlaneGeometry(1, 1);
        for (let i = 0; i < 28; i++) {
            const fm = new THREE.Mesh(frameGeo, new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.28, side: THREE.DoubleSide }));
            fm.rotation.x = -Math.PI / 2; fm.visible = false; tableGroup.add(fm); highlightPool.push(fm);
        }
        initialPoolWarmed = true;

        raycaster = new THREE.Raycaster();
        pointer = new THREE.Vector2();
        bind3DCanvasEvents();
        applySavedPrefs();
        sceneReady = true;
        return true;
    }

    function spawnPeakConfetti(ox = 0, oz = 2.4, count = 26) {
        if (!THREE || !isVisible) return;
        let n = 0;
        for (let i = 0; i < confettiPool.length && n < count; i++) {
            const p = confettiPool[i];
            p.active = true; p.life = 0; p.maxLife = 0.75 + Math.random() * 0.45;
            const ang = Math.random() * Math.PI * 2, spd = 1.4 + Math.random() * 2.8;
            p.vx = Math.cos(ang) * spd; p.vz = Math.sin(ang) * spd * 0.7; p.vy = 3.2 + Math.random() * 2.6;
            p.mesh.position.set(ox + (Math.random() - 0.5) * 1.4, 0.22, oz + (Math.random() - 0.5) * 0.6);
            p.mesh.visible = true; n++;
        }
    }
    function spawnImpactRing(pos, color = '#facc15') {
        if (!THREE || !tableGroup) return;
        if (!sharedImpactRingGeo) sharedImpactRingGeo = new THREE.RingGeometry(0.18, 0.30, 24);
        const r = new THREE.Mesh(sharedImpactRingGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
        r.rotation.x = -Math.PI / 2; r.position.set(pos.x, 0.025, pos.z); tableGroup.add(r);
        impactRings.push({ mesh: r, t: 0 });
    }
    function spawnFlyingTile(tile, fromPos, toPos, opts = {}) {
        if (!THREE || !isVisible || !fromPos || !toPos) return;
        const m = new THREE.Mesh(tileGeo, getSharedTileMaterials(tile, true));
        m.castShadow = (userPrefs.quality === 'high'); m.receiveShadow = true;
        m.position.copy(fromPos);
        scene.add(m);
        flyingTiles.push({
            mesh: m, from: fromPos.clone(), to: toPos.clone(), t: 0,
            dur: opts.dur || 0.38, arcH: opts.arcH || 1.9, bounced: false, ringColor: opts.ringColor || '#facc15'
        });
    }
    function flushFlyingTiles() {
        while (flyingTiles.length) {
            const f = flyingTiles.shift();
            if (scene && f.mesh) scene.remove(f.mesh);
        }
    }

    // =========================================================================
    // CANLI OYUN VERİSİNDEN 3D MASA, KOLTUKLAR & ISTAKA RENDER
    // =========================================================================
    function getSeatMapping(data) {
        const players = data.players || [];
        const myPid = (typeof socket !== 'undefined' && socket.id) ? socket.id : players[0];
        let myIdx = players.indexOf(myPid);
        if (myIdx === -1) myIdx = 0;
        const n = Math.max(1, players.length);
        return {
            myPid: players[myIdx],
            rightPid: players[(myIdx + 1) % n],
            topPid: players[(myIdx + 2) % n],
            leftPid: players[(myIdx + 3) % n],
            myIdx
        };
    }

    function getSelectedIds() {
        return (typeof window.okey101GetSelectedIds === 'function') ? window.okey101GetSelectedIds() : [];
    }
    function setSelectedIds(ids) {
        if (typeof window.okey101SetSelectedIds === 'function') window.okey101SetSelectedIds(ids);
    }

    function getActiveTileFor3D() {
        if (!currentData || !currentData.hand) return null;
        if (draggingRackIdx >= 0 && window.okey101RackSlots && window.okey101RackSlots[draggingRackIdx]) {
            const tid = window.okey101RackSlots[draggingRackIdx];
            return currentData.hand.find(t => t.id === tid) || null;
        }
        const sel = getSelectedIds();
        if (sel.length === 1) return currentData.hand.find(t => t.id === sel[0]) || null;
        return null;
    }

    function canPlayerProcessNow() {
        if (!currentData || currentData.isSpectator || currentData.gameOver) return false;
        const myPid = (typeof socket !== 'undefined' && socket.id) ? socket.id : null;
        const myInfo = myPid && currentData.playerInfos ? currentData.playerInfos[myPid] : null;
        return !!(currentData.myTurn && currentData.drawnThisTurn && myInfo && myInfo.hasOpened);
    }

    function updateMeldHighlights() {
        if (!THREE || !sceneReady) return;
        highlightPool.forEach(h => { h.visible = false; });
        const activeTile = getActiveTileFor3D();
        const canDiscardNow = !!(currentData && currentData.myTurn && currentData.drawnThisTurn && !currentData.lastDiscardTaken && !currentData.isSpectator && !currentData.gameOver);
        if (discardGlowRing) discardGlowRing.visible = !!(activeTile && canDiscardNow);

        if (!activeTile || !canPlayerProcessNow()) {
            if (ghostMesh) ghostMesh.visible = false;
            ghostTarget = null;
            return;
        }
        let hIdx = 0;
        currentMeldMetas.forEach((meta) => {
            const fit = checkTileFitOnLivePer(activeTile, meta.perObj, currentData.okeyDef);
            if (!fit || hIdx >= highlightPool.length) return;
            const fm = highlightPool[hIdx++];
            fm.position.set(meta.centerX, 0.022, meta.centerZ);
            fm.scale.set(meta.width + 0.18, meta.depth + 0.16, 1);
            fm.material.color.set(fit === 'steal_okey' ? '#facc15' : '#34d399');
            fm.visible = true;
        });
    }

    function rebuild3DFromData(data) {
        if (!THREE || !sceneReady || !data) return;
        lastMoveAllocations = 0;
        releaseAllPooledTiles();
        deckHitMeshes = []; meldHitMeshes = []; sideDiscardHitMeshes = [];
        currentMeldMetas.clear();

        const seats = getSeatMapping(data);
        const infos = data.playerInfos || {};
        const myP = infos[seats.myPid] || {};
        const rightP = infos[seats.rightPid] || {};
        const topP = infos[seats.topPid] || {};
        const leftP = infos[seats.leftPid] || {};

        // 1) 3D Deste Kulesi
        const dCount = data.drawPileCount || 0;
        const stacks = dCount > 0 ? Math.max(1, Math.min(8, Math.ceil(dCount / 5))) : 0;
        const dummy = data.gosterge || { color: 'mavi', value: 1 };
        for (let i = 0; i < stacks; i++) {
            const m = acquirePooledTile(dummy, false);
            m.position.set(0.46, 0.08 + i * 0.162, -0.05);
            m.rotation.y = (i % 2 === 0 ? 0.03 : -0.025);
            m.userData = { kind: 'deck' };
            deckHitMeshes.push(m);
        }

        // 2) Gösterge Taşı
        if (data.gosterge) {
            const gost = acquirePooledTile(data.gosterge, true);
            gost.position.set(-0.46, 0.14, -0.05);
            gost.rotation.set(0.18, 0.07, 0);
        }

        // 3) 4 Köşe Atılan Taşlar
        const cornerMap = {
            topLeft: topP.lastDiscard || null,
            topRight: rightP.lastDiscard || null,
            bottomLeft: leftP.lastDiscard || null,
            bottomRight: myP.lastDiscard || null
        };
        Object.entries(cornerMap).forEach(([k, tile]) => {
            if (!tile) return;
            const base = CORNER_POS[k];
            const m = acquirePooledTile(tile, true);
            m.position.set(base.x, 0.085, base.z);
            m.rotation.y = tileJitter(tile.id);
            if (k === 'bottomLeft') {
                m.userData = { kind: 'sideDiscard' };
                sideDiscardHitMeshes.push(m);
            }
        });
        if (sidePickupRing) {
            sidePickupRing.visible = !!(data.canTakeDiscard && data.myTurn && !data.drawnThisTurn && !data.gameOver && dCount > 0 && leftP.lastDiscard);
        }

        // 4) 4 Oyuncu Bölgesi Auto-Fit Perler
        const allPers = (data.tableOpenedPers || []).map((per, originalIndex) => {
            const displayTiles = (per.type === 'cift' && typeof window.sortPairTiles === 'function')
                ? window.sortPairTiles(per.tiles, data.okeyDef, data.gosterge)
                : ((typeof window.sortPerTiles === 'function') ? window.sortPerTiles(per.tiles, per.type, data.okeyDef) : per.tiles);
            return { per, originalIndex, displayTiles };
        });

        const byZone = {
            top: allPers.filter(x => x.per.ownerId === seats.topPid),
            left: allPers.filter(x => x.per.ownerId === seats.leftPid),
            right: allPers.filter(x => x.per.ownerId === seats.rightPid),
            bottom: allPers.filter(x => x.per.ownerId === seats.myPid)
        };
        let totalTableTiles = 0;
        ['top', 'left', 'right', 'bottom'].forEach(zone => {
            const layout = computeZoneLayout(byZone[zone], ZONE_BOXES[zone]);
            layout.meldMetas.forEach(meta => currentMeldMetas.set(meta.originalIndex, meta));
            layout.items.forEach(it => {
                totalTableTiles++;
                const m = acquirePooledTile(it.tile, true);
                m.scale.set(it.scale, 1, it.scale);
                m.position.set(it.x, 0.08, it.z);
                m.rotation.y = tileJitter(it.tile.id);
                m.userData = { kind: 'meld', originalIndex: it.originalIndex, perObj: it.perObj };
                meldHitMeshes.push(m);
            });
        });

        // 5) Dinamik 3D Rakip Istakaları
        [['top', topP], ['left', leftP], ['right', rightP]].forEach(([key, p]) => {
            const list = opponentRackMeshes[key];
            const cnt = Math.min(22, Math.max(0, p.tileCount || 0));
            if (list) list.forEach((m, i) => { m.visible = i < cnt; });
        });

        // GPU/Havuz HUD
        const tEl = document.getElementById('ok3dPerfTiles'); if (tEl) tEl.textContent = totalTableTiles;
        const pEl = document.getElementById('ok3dPerfPool'); if (pEl) pEl.textContent = `${activePoolCount}/${tilePool.length}`;
        const mEl = document.getElementById('ok3dPerfMats'); if (mEl) mEl.textContent = tileMatCache.size;
        const lEl = document.getElementById('ok3dPerfLeak'); if (lEl) lEl.textContent = lastMoveAllocations;

        updateMeldHighlights();
    }

    function renderSeatsAndHeader(data) {
        const seats = getSeatMapping(data);
        const infos = data.playerInfos || {};
        const activeTurnPid = (data.players || [])[data.turnIndex];

        activeSeatKey = activeTurnPid === seats.topPid ? 'top'
            : (activeTurnPid === seats.leftPid ? 'left'
            : (activeTurnPid === seats.rightPid ? 'right' : 'bottom'));

        // Sol üst Okey görseli + el rozeti
        const miniOkey = document.getElementById('ok3dMiniOkey');
        if (miniOkey && data.okeyDef) {
            miniOkey.className = 'ok3d-mini-okey ' + (data.okeyDef.color || 'mavi');
            miniOkey.textContent = data.okeyDef.value;
            document.getElementById('ok3dOkeyBadge').title = `Bu elin Okey taşı: ${typeof window.getOkeyTileName === 'function' ? window.getOkeyTileName(data.okeyDef) : data.okeyDef.value}`;
        }
        const rPill = document.getElementById('ok3dRoundPill');
        if (rPill) rPill.textContent = `${data.roundNumber || 1}. El · ${data.mode === 'esli' ? 'Eşli' : 'Tekli'}`;

        // Sesli sohbet ikonu senkronizasyonu
        const srcDot = document.getElementById('okey101VoiceIndicator');
        const dstDot = document.getElementById('ok3dVoiceDot');
        if (srcDot && dstDot) dstDot.style.background = srcDot.style.background || '#64748b';

        // 3 Rakip Koltuk Kartı
        const fillSeat = (elId, pid, roleLabel) => {
            const el = document.getElementById(elId);
            if (!el) return;
            const p = infos[pid];
            if (!p) { el.style.display = 'none'; return; }
            el.style.display = 'flex';
            el.classList.toggle('turn', pid === activeTurnPid && !data.gameOver);
            const initLetter = (p.name || '?').trim().charAt(0).toUpperCase();
            const partnerTag = (data.mode === 'esli' && pid === data.partnerId) ? ' <span style="color:#38bdf8;font-size:9.5px;">(Ortak)</span>' : '';
            const openTag = p.hasOpened ? '<span style="color:#34d399;">Açtı</span>' : '<span style="color:#94a3b8;">Açmadı</span>';
            let extraBtn = '';
            if (data.disconnectedPlayers && data.disconnectedPlayers[pid]) {
                extraBtn = `<button class="ok3d-seat-act" onclick="okey101AssignBot('${pid}')">🤖 Bota Devret</button>`;
            } else if (data.isSpectator && p.isBot) {
                extraBtn = `<button class="ok3d-seat-act" onclick="takeoverSeat('${data.tableId}','${pid}')">🪑 Yerine Otur</button>`;
            }
            el.innerHTML = `
                <div class="ok3d-seat-av" style="border-color:${p.color || 'rgba(255,255,255,0.3)'}">${p.isBot ? '🤖' : initLetter}</div>
                <div class="ok3d-seat-meta">
                    <div class="ok3d-seat-name"><span>${p.name || roleLabel}</span>${partnerTag}</div>
                    <div class="ok3d-seat-sub">${p.tileCount || 0} Taş · ${openTag} · Ceza <b>${p.score || 0}</b></div>
                    ${extraBtn}
                </div>
            `;
        };
        fillSeat('ok3dSeatTop', seats.topPid, 'Karşı');
        fillSeat('ok3dSeatLeft', seats.leftPid, 'Sol');
        fillSeat('ok3dSeatRight', seats.rightPid, 'Sağ');

        // Bağlamsal uyarı şeritleri
        const retPill = document.getElementById('ok3dCtxReturn');
        if (retPill) retPill.classList.toggle('show', !!(data.lastDiscardTaken && data.myTurn && !data.gameOver));
        const gostPill = document.getElementById('ok3dCtxGosterge');
        if (gostPill) gostPill.classList.toggle('show', !!(data.canRevealGosterge && !data.isSpectator && !data.gameOver));

        // İzleyici vs Oyuncu ıstaka görünürlüğü
        const rackShell = document.getElementById('ok3dRackShell');
        const specBar = document.getElementById('ok3dSpectatorBar');
        if (rackShell) rackShell.style.display = data.isSpectator ? 'none' : 'flex';
        if (specBar) {
            specBar.classList.toggle('show', !!data.isSpectator);
            specBar.textContent = `👀 İzleyici Modu (Yancı) — Sıra: ${data.turnPlayerName || '-'}`;
        }

        const dock = document.getElementById('ok3dRackDock');
        if (dock) dock.classList.toggle('my-turn', !!(data.myTurn && !data.gameOver && !data.isSpectator));
        const myP = infos[seats.myPid] || {};
        const penEl = document.getElementById('ok3dMyPenalty');
        if (penEl) penEl.textContent = myP.score || 0;
        const dEl = document.getElementById('ok3dDeckCount');
        if (dEl) dEl.textContent = data.drawPileCount || 0;
        renderGoalPill();
    }

    function render3DRack(data) {
        if (!data || data.isSpectator) return;
        const topShelf = document.getElementById('ok3dRowTop');
        const botShelf = document.getElementById('ok3dRowBottom');
        if (!topShelf || !botShelf) return;

        const hand = data.hand || [];
        const handMap = {};
        hand.forEach(t => { handMap[t.id] = t; });

        if (!window.okey101RackSlots || window.okey101RackSlots.length !== RACK_TOTAL_SLOTS) {
            window.okey101RackSlots = new Array(RACK_TOTAL_SLOTS).fill(null);
            hand.forEach((t, i) => { if (i < RACK_TOTAL_SLOTS) window.okey101RackSlots[i] = t.id; });
        }

        // Canlı detectRackPers ile birebir per/çift hesapla
        const detected = (typeof window.detectRackPers === 'function')
            ? window.detectRackPers(data)
            : { pers: [], pairs: [], totalScore: 0, perTileIds: new Set(), pairTileIds: new Set() };
        window.okey101Detected = detected;

        // Slot başına per/çift blok metadata oluştur (3E üstten-tut blok sürükleme + 2B puan etiketi)
        const slotMeta = new Array(RACK_TOTAL_SLOTS).fill(null);
        (detected.pers || []).forEach(p => {
            const idxs = (p.slotIndices && p.slotIndices.length)
                ? [...p.slotIndices].sort((a, b) => a - b)
                : p.tiles.map(t => window.okey101RackSlots.indexOf(t.id)).filter(x => x >= 0).sort((a, b) => a - b);
            if (idxs.length < 3) return;
            const midIdx = idxs[Math.floor((idxs.length - 1) / 2)];
            idxs.forEach(idx => {
                slotMeta[idx] = { kind: 'per', badgeText: idx === midIdx ? `${p.score}p` : null, blockIndices: idxs, blockLabel: `${p.score}p` };
            });
        });
        (detected.pairs || []).forEach(p => {
            const idxs = (p.slotIndices && p.slotIndices.length)
                ? [...p.slotIndices].sort((a, b) => a - b)
                : p.tiles.map(t => window.okey101RackSlots.indexOf(t.id)).filter(x => x >= 0).sort((a, b) => a - b);
            if (idxs.length < 2) return;
            const midIdx = idxs[0];
            idxs.forEach(idx => {
                if (!slotMeta[idx]) {
                    slotMeta[idx] = { kind: 'pair', badgeText: idx === midIdx ? 'Çift' : null, blockIndices: idxs, blockLabel: 'Çift' };
                }
            });
        });

        const selectedIds = getSelectedIds();
        const okeyDef = data.okeyDef;
        const fakeLabel = okeyDef ? ((COLOR_SHORT[okeyDef.color] || '') + okeyDef.value) : '';
        const fakeColHex = okeyDef ? (COLOR_HEX[okeyDef.color] || '#0284c7') : '#0284c7';
        const myPid = (typeof socket !== 'undefined' && socket.id) ? socket.id : null;
        const revealedId = (data.revealedGosterge && myPid) ? data.revealedGosterge[myPid] : null;

        topShelf.innerHTML = '';
        botShelf.innerHTML = '';
        let cnt = 0;

        for (let i = 0; i < RACK_TOTAL_SLOTS; i++) {
            const tid = window.okey101RackSlots[i];
            const tile = tid ? handMap[tid] : null;
            const sl = document.createElement('div');
            sl.className = 'ok3d-slot' + (tile ? '' : ' empty');
            sl.dataset.slot = String(i);
            const meta = slotMeta[i];

            if (meta && meta.badgeText) {
                const tag = document.createElement('div');
                tag.className = 'ok3d-per-tag' + (meta.kind === 'pair' ? ' pair' : '');
                tag.textContent = meta.badgeText;
                tag.title = 'Tut ve sürükle: Tüm per birlikte taşınır';
                tag.addEventListener('pointerdown', (e) => startRackPointerDrag(e, meta.blockIndices, true, meta.blockLabel, -1));
                sl.appendChild(tag);
            }

            if (tile) {
                cnt++;
                const isOkey = isOkeyTile(tile, okeyDef);
                const isTaken = !!(data.takenDiscardTileId && tile.id === data.takenDiscardTileId);
                const isDrawn = !!(data.lastDrawnTileId && tile.id === data.lastDrawnTileId && !isTaken && data.myTurn);
                const isRevGost = !!(revealedId && tile.id === revealedId);
                const isSel = selectedIds.includes(tile.id);
                const hasBlock = !!(meta && meta.blockIndices && meta.blockIndices.length >= 2);
                const colCls = tile.isFakeOkey ? 'sahte' : tile.color;

                const el = document.createElement('div');
                el.className = [
                    'ok3d-tile', colCls,
                    isSel ? 'selected' : '',
                    isOkey ? 'okey' : '',
                    isTaken ? 'taken-tile' : '',
                    isDrawn ? 'drawn-tile' : '',
                    meta && meta.kind === 'per' ? 'in-per' : '',
                    meta && meta.kind === 'pair' ? 'in-pair' : '',
                    hasBlock ? 'has-block-grip' : ''
                ].filter(Boolean).join(' ');
                el.title = hasBlock
                    ? 'Üstten tut: Tüm per birlikte · Orta/Alttan tut: Tek taş sürükle'
                    : 'Sürükle: Istakada kaydır veya 3D masaya bırak';

                let badgeHtml = '';
                if (isRevGost) badgeHtml = '<div class="ok3d-tile-badge">⭐ GÖST</div>';
                else if (isTaken) badgeHtml = '<div class="ok3d-tile-badge yandan">YANDAN</div>';
                else if (isDrawn) badgeHtml = '<div class="ok3d-tile-badge">YENİ</div>';

                const subHtml = tile.isFakeOkey
                    ? `<div class="ok3d-fake-sub" style="color:${fakeColHex}">${fakeLabel}</div>`
                    : '<div class="ok3d-tile-dot"></div>';
                const markHtml = meta ? `<span class="ok3d-tile-mark">${meta.kind === 'per' ? '✓' : '👥'}</span>` : '';
                const valTxt = tile.isFakeOkey ? '★' : String(tile.value);
                el.innerHTML = `${badgeHtml}<span>${valTxt}</span>${subHtml}${markHtml}`;

                el.addEventListener('pointerdown', (e) => {
                    if (hasBlock) {
                        const rect = el.getBoundingClientRect();
                        if ((e.clientY - rect.top) / Math.max(1, rect.height) <= 0.34) {
                            startRackPointerDrag(e, meta.blockIndices, true, meta.blockLabel, i);
                            return;
                        }
                    }
                    startRackPointerDrag(e, [i], false, '', i);
                });
                sl.appendChild(el);
            }
            (i < RACK_ROW_SIZE ? topShelf : botShelf).appendChild(sl);
        }

        const cntEl = document.getElementById('ok3dMyCount'); if (cntEl) cntEl.textContent = cnt;

        // Canlı 101 Bar & Bağlamsal Sağ Kulakçık Butonları
        const myInfo = (myPid && data.playerInfos) ? data.playerInfos[myPid] : null;
        const alreadyOpened = !!(myInfo && myInfo.hasOpened);
        const openedType = myInfo?.openedType;
        const totalScore = detected.totalScore || 0;
        const pairCount = (detected.pairs || []).length;

        const sChip = document.getElementById('ok3dScore101Chip');
        const sFill = document.getElementById('ok3dScore101Fill');
        const sText = document.getElementById('ok3dScore101Text');
        const need = Math.max(0, 101 - totalScore);
        const canOpenScore = (!alreadyOpened && totalScore >= 101) || (alreadyOpened && openedType === 'seri' && (detected.pers || []).length > 0);
        const canOpenPairs = (!alreadyOpened && pairCount >= 5) || (alreadyOpened && openedType === 'cift' && pairCount > 0);
        const isNear = !alreadyOpened && totalScore >= 85 && totalScore < 101;

        if (sFill) sFill.style.width = Math.min(100, Math.round((totalScore / 101) * 100)) + '%';
        if (sChip) {
            sChip.classList.toggle('ready', canOpenScore);
            sChip.classList.toggle('near', isNear);
        }
        if (sText) {
            if (alreadyOpened) sText.textContent = totalScore > 0 ? `✅ Açtın · Elde ${totalScore}p` : `✅ El Açıldı`;
            else if (totalScore >= 180) sText.textContent = `👑 ${totalScore}/101 (2 Siler!)`;
            else if (totalScore >= 150) sText.textContent = `🌟 ${totalScore}/101 (1 Siler!)`;
            else if (totalScore >= 101) sText.textContent = `✅ ${totalScore}/101 · HAZIR!`;
            else if (isNear) sText.textContent = `🔥 ${totalScore}/101 · +${need}p kaldı!`;
            else sText.textContent = `📊 ${totalScore}/101 (+${need})`;
        }

        const pChip = document.getElementById('ok3dPairChip');
        if (pChip) {
            pChip.classList.toggle('visible', pairCount >= 1);
            pChip.classList.toggle('ready', canOpenPairs);
            pChip.textContent = canOpenPairs ? `✅ ${pairCount}/5 Çift` : `👥 ${pairCount}/5 Çift`;
        }

        const myTurnActive = !!(data.myTurn && !data.gameOver);
        const openBtn = document.getElementById('ok3dBtnOpenHand');
        const openLbl = document.getElementById('ok3dOpenLabel');
        if (openBtn) openBtn.classList.toggle('show', myTurnActive && data.drawnThisTurn && canOpenScore);
        if (openLbl) openLbl.textContent = alreadyOpened ? 'PER İNDİR' : `${totalScore}p AÇ!`;

        const pairBtn = document.getElementById('ok3dBtnOpenPairs');
        const pairLbl = document.getElementById('ok3dPairLabel');
        if (pairBtn) pairBtn.classList.toggle('show', myTurnActive && data.drawnThisTurn && canOpenPairs && !canOpenScore);
        if (pairLbl) pairLbl.textContent = alreadyOpened ? 'ÇİFT İNDİR' : `${pairCount} ÇİFT AÇ!`;

        const discBtn = document.getElementById('ok3dBtnDiscard');
        if (discBtn) discBtn.classList.toggle('show', myTurnActive && data.drawnThisTurn && !data.lastDiscardTaken && selectedIds.length === 1);

        const drawBtn = document.getElementById('ok3dBtnDraw');
        if (drawBtn) drawBtn.classList.toggle('disabled', !(myTurnActive && !data.drawnThisTurn && (data.drawPileCount || 0) > 0));
        const takeBtn = document.getElementById('ok3dBtnTakeSide');
        if (takeBtn) takeBtn.classList.toggle('disabled', !(myTurnActive && !data.drawnThisTurn && data.canTakeDiscard && (data.drawPileCount || 0) > 0));

        updateMeldHighlights();
    }

    // =========================================================================
    // POINTER EVENTS SÜRÜKLE-BIRAK (3A, 3B, 3C, Üstten-Tut 3E — PC & MOBİL)
    // =========================================================================
    function clearSlotDropIndicators() {
        document.querySelectorAll('#okey101_3dOverlay .ok3d-slot.drag-over, #okey101_3dOverlay .ok3d-slot.insert-left, #okey101_3dOverlay .ok3d-slot.insert-right, #okey101_3dOverlay .ok3d-slot.block-preview')
            .forEach(s => s.classList.remove('drag-over', 'insert-left', 'insert-right', 'block-preview'));
    }

    function showFloatingGhost(state, clientX, clientY) {
        const ghostEl = document.getElementById('ok3dDragGhost');
        if (!ghostEl || !currentData) return;
        const handMap = {}; (currentData.hand || []).forEach(t => { handMap[t.id] = t; });
        const okeyDef = currentData.okeyDef;
        const fakeLabel = okeyDef ? ((COLOR_SHORT[okeyDef.color] || '') + okeyDef.value) : '';
        const fakeColHex = okeyDef ? (COLOR_HEX[okeyDef.color] || '#0284c7') : '#0284c7';
        ghostEl.innerHTML = '';
        if (state.isBlock && state.label) {
            const tag = document.createElement('div');
            tag.className = 'ok3d-drag-ghost-tag';
            tag.textContent = `${state.indices.length} Taş · ${state.label}`;
            ghostEl.appendChild(tag);
        }
        state.indices.forEach(idx => {
            const tid = window.okey101RackSlots && window.okey101RackSlots[idx];
            const t = tid ? handMap[tid] : null;
            if (!t) return;
            const d = document.createElement('div');
            const colCls = t.isFakeOkey ? 'sahte' : t.color;
            d.className = `ok3d-tile ${colCls}${isOkeyTile(t, okeyDef) ? ' okey' : ''}`;
            const sub = t.isFakeOkey ? `<div class="ok3d-fake-sub" style="color:${fakeColHex}">${fakeLabel}</div>` : '<div class="ok3d-tile-dot"></div>';
            d.innerHTML = `<span>${t.isFakeOkey ? '★' : t.value}</span>${sub}`;
            ghostEl.appendChild(d);
        });
        ghostEl.classList.remove('over-3d-target');
        ghostEl.style.display = 'flex';
        positionFloatingGhost(clientX, clientY, 0);
    }

    function positionFloatingGhost(clientX, clientY, tiltDeg) {
        const ghostEl = document.getElementById('ok3dDragGhost');
        if (!ghostEl) return;
        const w = ghostEl.offsetWidth || 46, h = ghostEl.offsetHeight || 50;
        ghostEl.style.transform = `translate3d(${clientX - w * 0.5}px, ${clientY - h * 0.55}px, 0) scale(1.08) rotate(${tiltDeg.toFixed(1)}deg)`;
    }

    function startRackPointerDrag(e, indices, isBlock, label, clickedIdx) {
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault(); e.stopPropagation();
        pointerDrag = {
            pointerId: e.pointerId, indices: [...indices], isBlock: !!isBlock, label: label || '',
            clickedIdx, startX: e.clientX, startY: e.clientY, lastX: e.clientX, tilt: 0, active: false
        };
    }

    function cleanupPointerDrag() {
        clearSlotDropIndicators();
        document.querySelectorAll('#okey101_3dOverlay .ok3d-tile.dragging-source').forEach(el => el.classList.remove('dragging-source'));
        const gl = document.getElementById('ok3dGlWrap'); if (gl) gl.classList.remove('drag-active');
        const gEl = document.getElementById('ok3dDragGhost'); if (gEl) { gEl.style.display = 'none'; gEl.classList.remove('over-3d-target'); }
        draggingRackIdx = -1; pointerDrag = null;
        if (ghostMesh) ghostMesh.visible = false;
        ghostTarget = null;
        updateMeldHighlights();
    }

    function getPointerNDC(clientX, clientY) {
        pointer.x = (clientX / window.innerWidth) * 2 - 1;
        pointer.y = -(clientY / window.innerHeight) * 2 + 1;
        return pointer;
    }

    function updateGhostPreview(clientX, clientY) {
        if (!THREE || !sceneReady || !ghostMesh || !currentData) return;
        const activeTile = getActiveTileFor3D();
        if (!activeTile) { ghostMesh.visible = false; ghostTarget = null; return; }
        raycaster.setFromCamera(getPointerNDC(clientX, clientY), camera);

        if (canPlayerProcessNow()) {
            const hitMeld = raycaster.intersectObjects(meldHitMeshes);
            if (hitMeld.length) {
                const { originalIndex, perObj } = hitMeld[0].object.userData;
                const fit = checkTileFitOnLivePer(activeTile, perObj, currentData.okeyDef);
                const meta = currentMeldMetas.get(originalIndex);
                if (fit && meta) {
                    if (fit === 'steal_okey') {
                        ghostMesh.position.set(meta.centerX, 0.22, meta.centerZ);
                        ghostMesh.scale.set(meta.scale, 1, meta.scale);
                        ghostMesh.material.color.set('#facc15');
                        ghostMesh.visible = true;
                        ghostTarget = { kind: 'steal_okey', originalIndex };
                        renderer.domElement.style.cursor = 'pointer';
                        return;
                    }
                    let side = fit;
                    if (fit === 'both') side = hitMeld[0].point.x < meta.centerX ? 'left' : 'right';
                    const gx = side === 'left' ? meta.leftSlotX : meta.rightSlotX;
                    ghostMesh.position.set(gx, 0.10, meta.centerZ);
                    ghostMesh.scale.set(meta.scale, 1, meta.scale);
                    ghostMesh.material.color.set('#34d399');
                    ghostMesh.visible = true;
                    ghostTarget = { kind: 'meld', originalIndex, side };
                    renderer.domElement.style.cursor = 'pointer';
                    return;
                }
            }
        }

        const canDiscardNow = currentData.myTurn && currentData.drawnThisTurn && !currentData.lastDiscardTaken && !currentData.gameOver;
        if (draggingRackIdx >= 0 && canDiscardNow && discardDropPlane) {
            if (raycaster.intersectObject(discardDropPlane).length) {
                const p = CORNER_POS.bottomRight;
                ghostMesh.position.set(p.x, 0.24, p.z);
                ghostMesh.scale.set(1, 1, 1);
                ghostMesh.material.color.set('#f59e0b');
                ghostMesh.visible = true;
                ghostTarget = { kind: 'discard' };
                return;
            }
        }
        ghostMesh.visible = false; ghostTarget = null;
        if (renderer) renderer.domElement.style.cursor = 'default';
    }

    function executeLiveDraw() {
        if (!currentData || currentData.isSpectator || currentData.gameOver) return;
        if (!currentData.myTurn) { SFX.error(); showToast(`⏳ Sıra ${currentData.turnPlayerName || 'rakipte'}!`, true); return; }
        if (currentData.drawnThisTurn) { SFX.error(); showToast('⚠️ Bu tur zaten taş çektin — el aç, işle veya taş at!', true); return; }
        if ((currentData.drawPileCount || 0) <= 0) { SFX.error(); showToast('⚠️ Destede taş kalmadı!', true); return; }
        SFX.draw();
        if (typeof window.okey101DrawFromDeck === 'function') window.okey101DrawFromDeck();
    }

    function executeLivePickupSide() {
        if (!currentData || currentData.isSpectator || currentData.gameOver) return;
        if (!currentData.myTurn) { SFX.error(); showToast(`⏳ Sıra ${currentData.turnPlayerName || 'rakipte'}!`, true); return; }
        if (currentData.drawnThisTurn) { SFX.error(); showToast('⚠️ Bu tur zaten taş çektin!', true); return; }
        if (!currentData.canTakeDiscard) { SFX.error(); showToast('⚠️ Sol köşede alınabilecek taş yok!', true); return; }
        if ((currentData.drawPileCount || 0) <= 0) { SFX.error(); showToast('⚠️ Deste bittiği için yandan taş alınamaz!', true); return; }
        SFX.draw();
        if (typeof window.okey101TakeDiscard === 'function') window.okey101TakeDiscard();
    }

    function executeLiveDiscard(tileId) {
        if (!currentData || currentData.isSpectator || currentData.gameOver) return;
        if (!currentData.myTurn) { SFX.error(); showToast(`⏳ Sıra sende değil!`, true); return; }
        if (!currentData.drawnThisTurn) { SFX.error(); showToast('⚠️ Taş atmadan önce desteden veya yandan taş çek!', true); return; }
        if (currentData.lastDiscardTaken) { SFX.error(); showToast('⚠️ Yandan aldığın taşı açmadan veya işlemeden atamazsın!', true); return; }
        SFX.clack(1.0);
        if (typeof window.okey101DiscardTile === 'function') window.okey101DiscardTile(tileId);
    }

    function executeLiveProcess(tileId, originalIndex, side, isStealOkey = false) {
        if (!canPlayerProcessNow()) {
            SFX.error();
            showToast('⚠️ Taş işlemek için sıranın sende olması, taş çekmiş olman ve elini açmış olman gerekir!', true);
            return;
        }
        setSelectedIds([]);
        if (isStealOkey) {
            SFX.okey();
            spawnPeakConfetti(0, 0.5, 22);
            triggerPeakBanner('👑 OKEY ÇALINDI!', 'Rakibe +101 ceza!', true);
            if (typeof socket !== 'undefined') socket.emit('okey101TakeOkey', { perIndex: originalIndex, tileId });
        } else {
            SFX.success();
            sessionStats.processedCount++; saveStats();
            if (typeof socket !== 'undefined') {
                socket.emit('okey101AddTileToPer', {
                    tileIds: [tileId], tileId, targetPerIndex: originalIndex,
                    position: side === 'left' ? 'start' : 'end'
                });
            }
        }
    }

    function bind3DCanvasEvents() {
        // Masa sabit: fareyle sürükleyince kamera dönmez (sadece ⚙️ açı presetleri ve temiz 3D tıklamalar)
        let downPos = { x: 0, y: 0 };
        renderer.domElement.addEventListener('pointerdown', (e) => {
            if (!isVisible || pointerDrag) return;
            downPos = { x: e.clientX, y: e.clientY };
        });
        window.addEventListener('pointermove', (e) => {
            if (!isVisible || pointerDrag) return;
            updateGhostPreview(e.clientX, e.clientY);
        });
        renderer.domElement.addEventListener('pointerup', (e) => {
            if (!isVisible || pointerDrag) return;
            if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
            raycaster.setFromCamera(getPointerNDC(e.clientX, e.clientY), camera);
            if (raycaster.intersectObjects(deckHitMeshes).length) { executeLiveDraw(); return; }
            if (raycaster.intersectObjects(sideDiscardHitMeshes).length) { executeLivePickupSide(); return; }
            const sel = getSelectedIds();
            if (discardDropPlane && sel.length === 1 && raycaster.intersectObject(discardDropPlane).length) {
                executeLiveDiscard(sel[0]); return;
            }
            const hitMeld = raycaster.intersectObjects(meldHitMeshes);
            if (hitMeld.length) {
                if (sel.length !== 1) {
                    showToast('💡 Pere taş işlemek için ıstakadan 1 taş seç veya doğrudan pere sürükle!');
                    return;
                }
                const { originalIndex, perObj } = hitMeld[0].object.userData;
                const activeTile = getActiveTileFor3D();
                const fit = checkTileFitOnLivePer(activeTile, perObj, currentData && currentData.okeyDef);
                if (!fit) { SFX.error(); showToast('❌ Bu taş bu pere 101 kuralına göre işlenemez!', true); return; }
                const meta = currentMeldMetas.get(originalIndex);
                const side = (fit === 'both' && meta) ? (hitMeld[0].point.x < meta.centerX ? 'left' : 'right') : fit;
                executeLiveProcess(sel[0], originalIndex, side, fit === 'steal_okey');
            }
        });
    }

    function bindOverlayControls() {
        const $ = (id) => document.getElementById(id);

        $('ok3dBtnYazboz').onclick = () => { if (typeof window.toggleYazbozModal === 'function') window.toggleYazbozModal(); };
        $('ok3dBtnVoice').onclick = () => {
            if (typeof window.toggleTableVoiceChat === 'function') window.toggleTableVoiceChat();
            setTimeout(() => { if (currentData) renderSeatsAndHeader(currentData); }, 120);
        };
        $('ok3dBtnSound').onclick = () => {
            userPrefs.sound = !userPrefs.sound; savePrefs();
            $('ok3dBtnSound').textContent = userPrefs.sound ? '🔊' : '🔇';
            $('ok3dBtnSound').classList.toggle('active', userPrefs.sound);
            if (userPrefs.sound) SFX.slide();
        };
        $('ok3dBtnSettings').onclick = () => {
            const open = $('ok3dDrawer').classList.toggle('open');
            $('ok3dBtnSettings').classList.toggle('active', open);
            if (open) { $('ok3dHintBox').classList.remove('visible'); $('ok3dBtnHelp').classList.remove('active'); }
        };
        $('ok3dBtnHelp').onclick = () => {
            const open = $('ok3dHintBox').classList.toggle('visible');
            $('ok3dBtnHelp').classList.toggle('active', open);
            if (open) { $('ok3dDrawer').classList.remove('open'); $('ok3dBtnSettings').classList.remove('active'); }
        };
        $('ok3dBtnMin').onclick = () => {
            hide();
            if (typeof window.minimizeCurrentGame === 'function') window.minimizeCurrentGame();
        };
        $('ok3dBtnLeave').onclick = () => {
            if (typeof window.promptLeaveCurrentGame === 'function') window.promptLeaveCurrentGame();
        };
        $('ok3dBtnVoid').onclick = () => {
            $('ok3dDrawer').classList.remove('open'); $('ok3dBtnSettings').classList.remove('active');
            if (typeof window.requestVoidHand === 'function') window.requestVoidHand();
        };
        $('ok3dBtnChat').onclick = (e) => {
            $('ok3dDrawer').classList.remove('open'); $('ok3dBtnSettings').classList.remove('active');
            if (typeof window.toggleChatPanel === 'function') window.toggleChatPanel(e);
        };
        $('ok3dBtn2D').onclick = () => switchToClassic2D(false);
        $('ok3dBtnQuality').onclick = () => {
            userPrefs.quality = (userPrefs.quality === 'high') ? 'mobile' : 'high';
            savePrefs(); applySavedPrefs();
            showToast(userPrefs.quality === 'high' ? '⚙️ Yüksek Kalite (2048px gölge)' : '📱 Mobil Hafif Mod (Gölge kapalı)');
        };
        $('ok3dBtnPerf').onclick = () => {
            userPrefs.showPerf = !userPrefs.showPerf; savePrefs(); applySavedPrefs();
        };

        document.querySelectorAll('#ok3dDrawer [data-cam]').forEach(b => b.onclick = () => {
            userPrefs.cam = b.dataset.cam; savePrefs(); applySavedPrefs(); SFX.slide();
        });
        document.querySelectorAll('#ok3dDrawer [data-felt]').forEach(b => b.onclick = () => {
            userPrefs.felt = b.dataset.felt; savePrefs(); applySavedPrefs(); SFX.slide();
        });
        document.querySelectorAll('#ok3dDrawer [data-wood]').forEach(b => b.onclick = () => {
            userPrefs.rackWood = b.dataset.wood; savePrefs(); applySavedPrefs(); SFX.slide();
        });

        // Istaka Kulakçıkları
        $('ok3dBtnSeri').onclick = () => {
            if (pointerDrag) cleanupPointerDrag();
            SFX.slide();
            if (typeof window.okey101SortSeries === 'function') window.okey101SortSeries();
        };
        $('ok3dBtnCift').onclick = () => {
            if (pointerDrag) cleanupPointerDrag();
            SFX.slide();
            if (typeof window.okey101SortPairs === 'function') window.okey101SortPairs();
        };
        $('ok3dBtnDraw').onclick = () => executeLiveDraw();
        $('ok3dBtnTakeSide').onclick = () => executeLivePickupSide();
        $('ok3dBtnReturnSide').onclick = () => { SFX.slide(); if (typeof window.okey101ReturnDiscard === 'function') window.okey101ReturnDiscard(); };
        $('ok3dBtnRevealGost').onclick = () => { SFX.okey(); if (typeof window.okey101RevealGosterge === 'function') window.okey101RevealGosterge(); };
        $('ok3dBtnDiscard').onclick = () => {
            const sel = getSelectedIds();
            if (sel.length === 1) executeLiveDiscard(sel[0]);
            else { SFX.error(); showToast('⚠️ Atmak istediğin 1 taşı seç!', true); }
        };
        $('ok3dBtnOpenHand').onclick = () => {
            if (pointerDrag) cleanupPointerDrag();
            const sel = getSelectedIds();
            if (sel.length > 0 && sel.length < 3) setSelectedIds([]); // Tek taş seçiliyse tüm ıstaka perlerini aç
            if (typeof window.okey101SubmitOpenHand === 'function') window.okey101SubmitOpenHand();
        };
        $('ok3dBtnOpenPairs').onclick = () => {
            if (pointerDrag) cleanupPointerDrag();
            setSelectedIds([]);
            if (typeof window.okey101SubmitOpenPairs === 'function') window.okey101SubmitOpenPairs();
        };

        // Çekmece dış-tık kapanması
        window.addEventListener('pointerdown', (e) => {
            if (!isVisible) return;
            const t = e.target;
            if ($('ok3dDrawer').classList.contains('open') && (!t || !t.closest || (!t.closest('#ok3dDrawer') && !t.closest('#ok3dBtnSettings')))) {
                $('ok3dDrawer').classList.remove('open'); $('ok3dBtnSettings').classList.remove('active');
            }
            if ($('ok3dHintBox').classList.contains('visible') && (!t || !t.closest || (!t.closest('#ok3dHintBox') && !t.closest('#ok3dBtnHelp')))) {
                $('ok3dHintBox').classList.remove('visible'); $('ok3dBtnHelp').classList.remove('active');
            }
        });

        // Unified Pointer Events Sürükleme Dinleyicileri
        window.addEventListener('pointermove', (e) => {
            if (!isVisible || !pointerDrag || e.pointerId !== pointerDrag.pointerId) return;
            const dist = Math.hypot(e.clientX - pointerDrag.startX, e.clientY - pointerDrag.startY);
            if (!pointerDrag.active) {
                if (dist < 6) return;
                pointerDrag.active = true;
                if (!pointerDrag.isBlock) draggingRackIdx = pointerDrag.indices[0];
                pointerDrag.indices.forEach(idx => {
                    const el = document.querySelector(`#okey101_3dOverlay .ok3d-slot[data-slot="${idx}"] .ok3d-tile`);
                    if (el) el.classList.add('dragging-source');
                });
                if (!pointerDrag.isBlock) {
                    $('ok3dGlWrap').classList.add('drag-active');
                    updateMeldHighlights();
                }
                showFloatingGhost(pointerDrag, e.clientX, e.clientY);
            }
            const dx = e.clientX - pointerDrag.lastX; pointerDrag.lastX = e.clientX;
            pointerDrag.tilt += (Math.max(-8, Math.min(8, dx * 0.45)) - pointerDrag.tilt) * 0.35;
            positionFloatingGhost(e.clientX, e.clientY, pointerDrag.tilt);

            clearSlotDropIndicators();
            const under = document.elementFromPoint(e.clientX, e.clientY);
            const slotEl = under && under.closest ? under.closest('#okey101_3dOverlay .ok3d-slot[data-slot]') : null;
            if (slotEl) {
                const targetIdx = parseInt(slotEl.dataset.slot, 10);
                $('ok3dDragGhost').classList.remove('over-3d-target');
                if (ghostMesh) ghostMesh.visible = false;
                ghostTarget = null;
                if (pointerDrag.isBlock) {
                    const k = pointerDrag.indices.length;
                    const row = Math.floor(targetIdx / RACK_ROW_SIZE);
                    const rowStart = row * RACK_ROW_SIZE;
                    const destStart = Math.max(rowStart, Math.min(rowStart + RACK_ROW_SIZE - k, targetIdx - Math.floor(k / 2)));
                    for (let j = 0; j < k; j++) {
                        const s = document.querySelector(`#okey101_3dOverlay .ok3d-slot[data-slot="${destStart + j}"]`);
                        if (s) s.classList.add('block-preview');
                    }
                } else {
                    const rect = slotEl.getBoundingClientRect();
                    const side = (e.clientX < rect.left + rect.width * 0.5) ? 'left' : 'right';
                    if (!window.okey101RackSlots[targetIdx] || targetIdx === pointerDrag.indices[0]) slotEl.classList.add('drag-over');
                    else slotEl.classList.add(side === 'left' ? 'insert-left' : 'insert-right');
                }
                return;
            }
            if (!pointerDrag.isBlock) {
                updateGhostPreview(e.clientX, e.clientY);
                $('ok3dDragGhost').classList.toggle('over-3d-target', !!ghostTarget);
            }
        });

        const finishDrag = (e, cancelled) => {
            if (!isVisible || !pointerDrag || e.pointerId !== pointerDrag.pointerId) return;
            const st = pointerDrag;
            if (!st.active || cancelled) {
                cleanupPointerDrag();
                if (!cancelled && st.clickedIdx >= 0 && window.okey101RackSlots) {
                    const tid = window.okey101RackSlots[st.clickedIdx];
                    if (tid) {
                        const sel = getSelectedIds();
                        setSelectedIds(sel.length === 1 && sel[0] === tid ? [] : [tid]);
                        SFX.slide();
                        if (currentData) render3DRack(currentData);
                    }
                }
                return;
            }
            const under = document.elementFromPoint(e.clientX, e.clientY);
            const slotEl = under && under.closest ? under.closest('#okey101_3dOverlay .ok3d-slot[data-slot]') : null;
            if (slotEl) {
                const targetIdx = parseInt(slotEl.dataset.slot, 10);
                if (st.isBlock) {
                    const res = moveBlockIdsShift(window.okey101RackSlots, st.indices, targetIdx);
                    cleanupPointerDrag();
                    if (res) {
                        window.okey101RackSlots = res.slots;
                        SFX.clack(1.12, 0.26);
                        if (currentData) render3DRack(currentData);
                    } else {
                        SFX.error(); showToast(`⚠️ Bu rafta ${st.indices.length} taşlık per için yeterli boş yer yok!`, true);
                    }
                } else {
                    const fromIdx = st.indices[0];
                    const rect = slotEl.getBoundingClientRect();
                    const side = (e.clientX < rect.left + rect.width * 0.5) ? 'left' : 'right';
                    const res = moveSingleIdShift(window.okey101RackSlots, fromIdx, targetIdx, side);
                    cleanupPointerDrag();
                    if (res) {
                        window.okey101RackSlots = res.slots;
                        SFX.slide();
                        if (currentData) render3DRack(currentData);
                    }
                }
                return;
            }
            if (st.isBlock) {
                cleanupPointerDrag();
                showToast('💡 Blok taşımayı ıstakada kullan — masaya açmak için sağdaki AÇ butonuna bas!');
                return;
            }
            const fromIdx = st.indices[0];
            const tid = window.okey101RackSlots ? window.okey101RackSlots[fromIdx] : null;
            updateGhostPreview(e.clientX, e.clientY);
            const target = ghostTarget;
            cleanupPointerDrag();
            if (!tid) return;
            if (target && target.kind === 'discard') {
                executeLiveDiscard(tid);
            } else if (target && target.kind === 'steal_okey') {
                executeLiveProcess(tid, target.originalIndex, 'right', true);
            } else if (target && target.kind === 'meld') {
                executeLiveProcess(tid, target.originalIndex, target.side, false);
            } else if (THREE && raycaster && currentData) {
                raycaster.setFromCamera(getPointerNDC(e.clientX, e.clientY), camera);
                if (raycaster.intersectObjects(meldHitMeshes).length) {
                    SFX.error();
                    showToast(canPlayerProcessNow()
                        ? '❌ Bu taş bu pere kural gereği uymuyor! Yeşil/altın parlayan perlere bırak.'
                        : '⚠️ Taş işlemek için sıran sende olmalı, taş çekmiş ve elini açmış olmalısın!', true);
                }
            }
        };
        window.addEventListener('pointerup', (e) => finishDrag(e, false));
        window.addEventListener('pointercancel', (e) => finishDrag(e, true));

        // Klavye Kısayolları (A = Çift, S = Seri, D = Çek, Oklar = Kaydır, Esc = Temizle)
        window.addEventListener('keydown', (e) => {
            if (!isVisible) return;
            if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
            if (e.key === 'Escape') {
                if (pointerDrag) cleanupPointerDrag();
                $('ok3dDrawer').classList.remove('open'); $('ok3dBtnSettings').classList.remove('active');
                $('ok3dHintBox').classList.remove('visible'); $('ok3dBtnHelp').classList.remove('active');
                if (getSelectedIds().length) { setSelectedIds([]); if (currentData) render3DRack(currentData); }
                return;
            }
            if (pointerDrag && pointerDrag.active) return;
            const k = e.key.toLowerCase();
            if (k === 'a') { e.preventDefault(); $('ok3dBtnCift').click(); return; }
            if (k === 's') { e.preventDefault(); $('ok3dBtnSeri').click(); return; }
            if (k === 'd') { e.preventDefault(); executeLiveDraw(); return; }
            const sel = getSelectedIds();
            if (sel.length === 1 && window.okey101RackSlots) {
                const curIdx = window.okey101RackSlots.indexOf(sel[0]);
                if (curIdx < 0) return;
                let target = -1, side = 'left';
                if (e.key === 'ArrowLeft') { target = curIdx - 1; side = 'left'; }
                if (e.key === 'ArrowRight') { target = curIdx + 1; side = 'right'; }
                if (e.key === 'ArrowUp' && curIdx >= RACK_ROW_SIZE) { target = curIdx - RACK_ROW_SIZE; side = 'left'; }
                if (e.key === 'ArrowDown' && curIdx < RACK_ROW_SIZE) { target = curIdx + RACK_ROW_SIZE; side = 'left'; }
                if (target >= 0 && target < RACK_TOTAL_SLOTS) {
                    e.preventDefault();
                    const res = moveSingleIdShift(window.okey101RackSlots, curIdx, target, side);
                    if (res) { window.okey101RackSlots = res.slots; SFX.slide(); if (currentData) render3DRack(currentData); }
                }
            }
        });

        window.addEventListener('resize', () => {
            if (!THREE || !renderer || !camera || !isVisible) return;
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    function applySavedPrefs() {
        const $ = (id) => document.getElementById(id);
        const p = CAM_PRESETS[userPrefs.cam] || CAM_PRESETS.normal;
        camGoal.radius = p.radius; camGoal.pitch = p.pitch; camGoal.targetZ = p.targetZ; camGoal.yaw = 0;
        document.querySelectorAll('#ok3dDrawer [data-cam]').forEach(b => b.classList.toggle('active', b.dataset.cam === userPrefs.cam));

        if (THREE && feltMat) {
            const map = userPrefs.felt === 'wine' ? makeFeltTexture('#7f1d1d', '#581111', '#2c0707')
                : (userPrefs.felt === 'navy' ? makeFeltTexture('#1e3a8a', '#172554', '#0b132b')
                : makeFeltTexture('#0c7a59', '#06543d', '#022c20'));
            feltMat.map.dispose(); feltMat.map = map; feltMat.needsUpdate = true;
        }
        document.querySelectorAll('#ok3dDrawer [data-felt]').forEach(b => b.classList.toggle('active', b.dataset.felt === userPrefs.felt));

        const dock = $('ok3dRackDock');
        if (dock) {
            dock.classList.remove('wood-mahogany', 'wood-ebony');
            if (userPrefs.rackWood === 'mahogany') dock.classList.add('wood-mahogany');
            if (userPrefs.rackWood === 'ebony') dock.classList.add('wood-ebony');
        }
        document.querySelectorAll('#ok3dDrawer [data-wood]').forEach(b => b.classList.toggle('active', b.dataset.wood === userPrefs.rackWood));

        const sBtn = $('ok3dBtnSound');
        if (sBtn) { sBtn.textContent = userPrefs.sound ? '🔊' : '🔇'; sBtn.classList.toggle('active', userPrefs.sound); }

        const high = (userPrefs.quality === 'high');
        const qBtn = $('ok3dBtnQuality');
        if (qBtn) { qBtn.textContent = high ? '⚙️ Yüksek Kalite' : '📱 Mobil Hafif'; qBtn.classList.toggle('active', !high); }
        if (THREE && renderer) {
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, high ? 2 : 1.25));
            renderer.shadowMap.enabled = high;
            if (lamp) lamp.castShadow = high;
            tilePool.forEach(m => { m.castShadow = high; });
            renderer.shadowMap.needsUpdate = true;
        }

        const pPill = $('ok3dPerfPill'), pBtn = $('ok3dBtnPerf');
        if (pPill) pPill.classList.toggle('visible', !!userPrefs.showPerf);
        if (pBtn) { pBtn.textContent = userPrefs.showPerf ? '📊 GPU Havuz: AÇIK' : '📊 GPU Havuz: Gizli'; pBtn.classList.toggle('active', !!userPrefs.showPerf); }
    }

    // =========================================================================
    // CANLI DIFF ANİMASYONLARI & ANA RENDER DÖNGÜSÜ
    // =========================================================================
    function handleLiveStateDiffs(data) {
        const seats = getSeatMapping(data);
        const infos = data.playerInfos || {};
        const isSameRound = (prevSnap.round === data.roundNumber);

        const myPers = (data.tableOpenedPers || []).filter(p => p.ownerId === seats.myPid);
        if (isSameRound) {
            // 1) Yeni çekilen taş (desteden veya yandan)
            if (data.lastDrawnTileId && data.lastDrawnTileId !== prevSnap.lastDrawnId && data.myTurn) {
                const tile = (data.hand || []).find(t => t.id === data.lastDrawnTileId);
                if (tile && THREE) {
                    const from = data.lastDiscardTaken
                        ? CORNER_POS.bottomLeft.clone().add(new THREE.Vector3(0, 0.35, 0))
                        : new THREE.Vector3(0.46, 1.0, -0.05);
                    spawnFlyingTile(tile, from, new THREE.Vector3(0, 1.35, 4.9), { ringColor: '#38bdf8' });
                    if (isOkeyTile(tile, data.okeyDef)) {
                        SFX.okey();
                        spawnPeakConfetti(0, 1.8, 22);
                        triggerPeakBanner('★ OKEY GELDİ!', 'Joker elinde!', true);
                    }
                }
            }

            // 2) Rakiplerin veya senin köşeye yeni attığın taşlar
            const fromMap = {
                topLeft: [0, 0.9, -4.0],
                topRight: [5.3, 0.9, 0],
                bottomLeft: [-5.3, 0.9, 0],
                bottomRight: [1.5, 1.3, 4.8]
            };
            const curDisc = {
                topLeft: infos[seats.topPid]?.lastDiscard,
                topRight: infos[seats.rightPid]?.lastDiscard,
                bottomLeft: infos[seats.leftPid]?.lastDiscard,
                bottomRight: infos[seats.myPid]?.lastDiscard
            };
            Object.entries(curDisc).forEach(([k, t]) => {
                if (t && t.id && prevSnap.discards[k] !== t.id && THREE) {
                    spawnFlyingTile(t, new THREE.Vector3(...fromMap[k]), CORNER_POS[k].clone().add(new THREE.Vector3(0, 0.2, 0)), {
                        ringColor: k === 'bottomRight' ? '#f59e0b' : '#38bdf8'
                    });
                }
            });

            // 3) Kendi el açma doruğu (Peak-End + Oturum Hedefi!)
            if (myPers.length > prevSnap.myOpenedCount && prevSnap.myOpenedCount === 0) {
                const prevTarget = getGoalTarget(sessionStats.opensCount);
                sessionStats.opensCount++;
                const isCift = infos[seats.myPid]?.openedType === 'cift';
                const totalOpenedScore = myPers.reduce((s, p) => {
                    return s + (typeof window.getPerScore === 'function' ? window.getPerScore(p.tiles, data.okeyDef) : 0);
                }, 0);
                const isNewRecord = !isCift && totalOpenedScore > sessionStats.bestOpenScore;
                if (isNewRecord) sessionStats.bestOpenScore = totalOpenedScore;
                saveStats();
                renderGoalPill();

                SFX.fanfare();
                spawnPeakConfetti(0, 2.55, 28);
                camPunchOffset = -0.8;
                const hitGoal = sessionStats.opensCount === prevTarget;
                const title = isCift ? `👑 ${myPers.length} ÇİFTLE AÇTIN!` : `🔥 ${totalOpenedScore} PUANLA AÇTIN!`;
                const sub = hitGoal ? `🏆 Oturum Hedefi Tamamlandı (${sessionStats.opensCount}/${prevTarget})!`
                    : (isNewRecord ? `🏆 Yeni Kişisel Rekor: ${totalOpenedScore} Puan!` : 'Harika açılış!');
                triggerPeakBanner(title, sub, hitGoal || isNewRecord);
            }
        }

        prevSnap = {
            round: data.roundNumber,
            turnIndex: data.turnIndex,
            lastDrawnId: data.lastDrawnTileId || null,
            myOpenedCount: myPers.length,
            discards: {
                topLeft: infos[seats.topPid]?.lastDiscard?.id || null,
                topRight: infos[seats.rightPid]?.lastDiscard?.id || null,
                bottomLeft: infos[seats.leftPid]?.lastDiscard?.id || null,
                bottomRight: infos[seats.myPid]?.lastDiscard?.id || null
            }
        };
    }

    let lastT = 0, fpsFrames = 0, fpsLast = 0;
    function startLoop() {
        if (rafId !== null) return;
        lastT = performance.now(); fpsLast = lastT; fpsFrames = 0;
        const tick = (now) => {
            if (!isVisible) { rafId = null; return; }
            const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;

            fpsFrames++;
            if (now - fpsLast >= 500) {
                const fEl = document.getElementById('ok3dPerfFps');
                if (fEl) fEl.textContent = Math.round((fpsFrames * 1000) / (now - fpsLast));
                fpsFrames = 0; fpsLast = now;
            }

            if (currentData && !currentData.gameOver) {
                turnRemaining = Math.max(0, (turnDeadline - Date.now()) / 1000);
                const sec = Math.ceil(turnRemaining);
                if (sec <= 10 && sec > 0 && sec < lastTickSec && currentData.myTurn) {
                    lastTickSec = sec; SFX.tick(sec <= 5);
                }
                const nextChipText = `⏱️ ${currentData.myTurn ? 'Sende' : (currentData.turnPlayerName || '')} ${sec}s`;
                if (nextChipText !== tick._lastChipText) {
                    tick._lastChipText = nextChipText;
                    const tc = document.getElementById('ok3dTimerChip');
                    if (tc) {
                        tc.textContent = nextChipText;
                        tc.classList.toggle('urgent', sec <= 10);
                    }
                }
            }

            if (THREE && renderer && sceneReady) {
                // 3D Timer Bar
                if (timerBarBg && timerBarFill) {
                    const ratio = Math.max(0.001, turnRemaining / Math.max(1, turnDuration));
                    let px = 0, pz = 4.22, rotY = 0;
                    if (activeSeatKey === 'top') { px = 0; pz = -3.82; }
                    if (activeSeatKey === 'left') { px = -5.22; pz = 0; rotY = Math.PI / 2; }
                    if (activeSeatKey === 'right') { px = 5.22; pz = 0; rotY = Math.PI / 2; }
                    timerBarBg.position.set(px, 0.12, pz); timerBarBg.rotation.y = rotY;
                    timerBarFill.position.set(px, 0.13, pz); timerBarFill.rotation.y = rotY;
                    timerBarFill.scale.set(ratio, 1, 1);
                    timerBarFill.material.color.set(turnRemaining > 20 ? '#10b981' : (turnRemaining > 10 ? '#f59e0b' : '#ef4444'));
                    timerBarFill.material.opacity = turnRemaining <= 10 ? (0.55 + 0.45 * Math.sin(now * 0.015)) : 1.0;
                }

                // Kamera
                const k = 1 - Math.exp(-dt * 8);
                camPunchOffset += (0 - camPunchOffset) * (1 - Math.exp(-dt * 5.5));
                camCur.radius += ((camGoal.radius + camPunchOffset) - camCur.radius) * k;
                camCur.pitch += (camGoal.pitch - camCur.pitch) * k;
                camCur.yaw += (camGoal.yaw - camCur.yaw) * k;
                camCur.targetZ += (camGoal.targetZ - camCur.targetZ) * k;
                const hDist = Math.cos(camCur.pitch) * camCur.radius;
                camera.position.set(Math.sin(camCur.yaw) * hDist, Math.sin(camCur.pitch) * camCur.radius, Math.cos(camCur.yaw) * hDist + camCur.targetZ);
                camera.lookAt(0, 0, camCur.targetZ);

                // Vurgu & Diegetik Halkalar
                const pulse = 0.22 + 0.14 * Math.sin(now * 0.007);
                for (let i = 0; i < highlightPool.length; i++) if (highlightPool[i].visible) highlightPool[i].material.opacity = pulse;
                if (sidePickupRing && sidePickupRing.visible) { const s = 1 + 0.06 * Math.sin(now * 0.005); sidePickupRing.scale.set(s, s, 1); }
                if (discardGlowRing && discardGlowRing.visible) { const s = 1 + 0.09 * Math.sin(now * 0.008); discardGlowRing.scale.set(s, s, 1); }
                if (deckGlowRing && currentData) {
                    const showDeck = !!(currentData.myTurn && !currentData.drawnThisTurn && !currentData.gameOver && !currentData.isSpectator && (currentData.drawPileCount || 0) > 0);
                    deckGlowRing.visible = showDeck;
                    if (showDeck) {
                        const s = 0.84 + 0.06 * Math.sin(now * 0.0045);
                        deckGlowRing.scale.set(s, s, 1);
                        deckGlowRing.material.opacity = 0.35 + 0.22 * Math.sin(now * 0.0045);
                    }
                }

                // Çay Buharı
                for (let i = 0; i < steamWisps.length; i++) {
                    const w = steamWisps[i];
                    w.phase = (w.phase + dt * 0.28) % 1;
                    w.mesh.position.set(w.baseX + Math.sin(w.phase * Math.PI * 2 + i) * 0.08, 1.05 + w.phase * 0.85, w.baseZ + Math.cos(w.phase * Math.PI * 2 + i) * 0.06);
                    const sc = 0.65 + w.phase * 0.95; w.mesh.scale.set(sc, sc, 1);
                    w.mesh.lookAt(camera.position);
                    w.mesh.material.opacity = Math.sin(w.phase * Math.PI) * 0.17;
                }

                // Uçan 3D Taşlar
                for (let i = flyingTiles.length - 1; i >= 0; i--) {
                    const f = flyingTiles[i];
                    f.t += dt / f.dur;
                    const u = Math.min(1, f.t);
                    if (u < 0.80) {
                        const p = u / 0.80, ease = 1 - Math.pow(1 - p, 3);
                        f.mesh.position.lerpVectors(f.from, f.to, ease);
                        f.mesh.position.y += Math.sin(p * Math.PI) * f.arcH;
                        f.mesh.rotation.x = Math.sin(p * Math.PI) * 0.55;
                        f.mesh.rotation.y = p * Math.PI * 2;
                    } else {
                        if (!f.bounced) { f.bounced = true; SFX.clack(0.95 + Math.random() * 0.12); spawnImpactRing(f.to, f.ringColor); }
                        const bp = (u - 0.80) / 0.20;
                        f.mesh.position.copy(f.to);
                        f.mesh.position.y += Math.sin(bp * Math.PI) * 0.14;
                        f.mesh.rotation.set(0, 0, Math.sin(bp * Math.PI) * 0.07);
                    }
                    if (u >= 1) { scene.remove(f.mesh); flyingTiles.splice(i, 1); }
                }

                // İniş Halkaları
                for (let i = impactRings.length - 1; i >= 0; i--) {
                    const r = impactRings[i]; r.t += dt * 2.8;
                    const s = 1 + r.t * 2.2; r.mesh.scale.set(s, s, 1);
                    r.mesh.material.opacity = Math.max(0, 0.82 * (1 - r.t));
                    if (r.t >= 1) { tableGroup.remove(r.mesh); r.mesh.material.dispose(); impactRings.splice(i, 1); }
                }

                // Havuzlu Altın Parçacıklar
                for (let i = 0; i < confettiPool.length; i++) {
                    const p = confettiPool[i]; if (!p.active) continue;
                    p.life += dt;
                    if (p.life >= p.maxLife) { p.active = false; p.mesh.visible = false; continue; }
                    p.vy -= 9.5 * dt;
                    p.mesh.position.x += p.vx * dt; p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt); p.mesh.position.z += p.vz * dt;
                    p.mesh.rotation.x += 6.5 * dt; p.mesh.rotation.y += 5.0 * dt;
                    p.mesh.scale.setScalar(Math.max(0.1, 1 - (p.life / p.maxLife) * 0.75));
                }

                renderer.render(scene, camera);
            }
            rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
    }

    function switchToClassic2D(fromContextLoss = false) {
        userPrefs.viewMode = '2d'; savePrefs();
        hide();
        if (currentData && typeof window.renderPlayerHand === 'function') window.renderPlayerHand(currentData);
        if (fromContextLoss && typeof window.showFloatingToast === 'function') {
            window.showFloatingToast('🛡️ WebGL bağlamı kesildi — Klasik 2D 101 Okey moduna geçildi.');
        }
    }

    let showPromise = null;
    async function show() {
        if (showPromise) return showPromise;
        showPromise = (async () => {
            ensureCSS();
            buildOverlayDOM();
            const th = await ensureThree();
            if (!th || !initScene()) {
                switchToClassic2D(false);
                return false;
            }
            const ov = document.getElementById('okey101_3dOverlay');
            if (ov) ov.classList.add('active');
            isVisible = true;
            if (renderer && camera) {
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(window.innerWidth, window.innerHeight);
            }
            startLoop();
            if (currentData) {
                renderSeatsAndHeader(currentData);
                render3DRack(currentData);
                rebuild3DFromData(currentData);
            }
            return true;
        })().finally(() => { showPromise = null; });
        return showPromise;
    }

    function hide() {
        if (pointerDrag) cleanupPointerDrag();
        flushFlyingTiles();
        isVisible = false;
        if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
        const ov = document.getElementById('okey101_3dOverlay');
        if (ov) ov.classList.remove('active');
    }

    window.Okey101_3D = {
        isPreferred3D: () => userPrefs.viewMode !== '2d',
        isActive: () => isVisible,
        enable3D: async () => {
            userPrefs.viewMode = '3d'; savePrefs();
            await show();
        },
        switchTo2D: () => switchToClassic2D(false),
        update: async (data) => {
            if (!data) return;
            currentData = data;
            // Sunucu süreyi her güncellemede baştan başlatır; bitiş anı tutulur ki pencere gizliyken de işlesin
            turnDuration = data.turnTimeout || 40;
            turnDeadline = Date.now() + turnDuration * 1000;
            lastTickSec = 11;
            if (window.activeMinimizedGame) return; // Alta alınmış: "Büyüt" denince son durum çizilir
            if (userPrefs.viewMode === '2d') {
                if (isVisible) hide();
                return;
            }
            if (!isVisible) {
                const ok = await show();
                if (!ok) return;
            }
            handleLiveStateDiffs(data);
            renderSeatsAndHeader(data);
            render3DRack(data);
            rebuild3DFromData(data);
        },
        syncRackOnly: (data) => {
            if (!isVisible || !data) return;
            currentData = data;
            render3DRack(data);
        },
        hide,
        resetSession: () => {
            prevSnap = { round: -1, turnIndex: -1, lastDrawnId: null, myOpenedCount: 0, discards: {} };
            currentData = null;
            hide();
        }
    };

    // Paralel lazyLoader yarış koruması: okey101Update bu scriptten önce geldiyse hemen senkronla!
    if (typeof window.okey101GetLatestData === 'function') {
        const latest = window.okey101GetLatestData();
        const okeyArea = document.getElementById('okey101Area');
        if (latest && okeyArea && okeyArea.style.display !== 'none') {
            window.Okey101_3D.update(latest);
        }
    }
})();
