// public/js/bazaar/bazaarProfile.js — Profil penceresi: masaüstünde taşıma, yan telefonda iki sütun ve panel (renk) seçimi
// Pencerenin eski açık renkleri satır içinde yazılıdır; koyu panellerde bu renkler hesaplanıp çevrilir.
// Panel listesi ve fiyatlar sunucudaki src/config/profilePanels.js ile aynı olmalı.
(function () {
    'use strict';

    const svg = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
    const SUNSET_WAVES = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120" preserveAspectRatio="none"><circle cx="300" cy="66" r="40" fill="#ffb45e" fill-opacity=".38"/><path fill="#ff8a5c" fill-opacity=".2" d="M0 74q50-16 100 0t100 0 100 0 100 0v46H0z"/><path fill="#2a0f33" fill-opacity=".55" d="M0 94q50-14 100 0t100 0 100 0 100 0v26H0z"/></svg>';
    const SUNSET_STAGE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 118" preserveAspectRatio="none"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#4c1d5c"/><stop offset=".5" stop-color="#e0527a"/><stop offset=".72" stop-color="#fdb35b"/></linearGradient></defs><path fill="url(#g)" d="M0 0h88v118H0z"/><circle cx="44" cy="70" r="20" fill="#ffe08a"/><path fill="#7a2a5e" d="M0 84h88v34H0z"/><path stroke="#ffd27a" stroke-width="2" stroke-linecap="round" d="M34 89h20M29 95h30M37 101h14"/></svg>';
    const PALACE_TILES = '<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72"><g fill="none" stroke="#f5cf6b" stroke-opacity=".12" stroke-width="1.3"><path d="M22 22h28v28H22zM36 16.2 55.8 36 36 55.800 16.200 36z"/><circle cx="36" cy="36" r="6"/><path d="M36 16.200V0M36 55.800V72M16.200 36H0M55.800 36H72"/></g></svg>';
    const PALACE_STAGE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 118" preserveAspectRatio="none"><path fill="#04291f" d="M0 0h88v118H0z"/><path fill="#0f7a5a" stroke="#e8bf57" stroke-width="2.500" d="M12 118V50q0-24 32-40 32 16 32 40v68z"/><path fill="none" stroke="#e8bf57" stroke-opacity=".6" d="M18 118V52q0-19 26-33 26 14 26 33v66"/></svg>';

    // base: yazı kontrastının hesaplandığı zemin; tint: kutuların [ton, doygunluk]'u; accent: mavi-morların yerine geçen [ton, doygunluk]
    const PANELS = {
        beyaz: { name: 'Beyaz', price: 0, base: ['#ffffff'], body: '#fff', bar: 'linear-gradient(180deg,#6366f1,#4f46e5)', edge: '#6366f1', stage: '#eef2ff', card: '#f1f5f9' },
        koyu: { name: 'Koyu', price: 0, base: ['#1e293b'], body: '#1e293b', bar: 'linear-gradient(180deg,#4338ca,#3730a3)', edge: '#6366f1', stage: '#0f172a', card: '#334155', tint: [217, .33], accent: [243, .58] },
        gun: { name: 'Gün Batımı', price: 10, base: ['#3b1746', '#7a2b4f'], body: svg(SUNSET_WAVES) + ' 0 100%/100% 120px no-repeat,linear-gradient(180deg,#3b1746,#7a2b4f)', bar: 'linear-gradient(90deg,#c2410c,#be185d)', edge: '#fb923c', stage: svg(SUNSET_STAGE) + ' 0 0/100% 100%', card: '#5c2350', tint: [312, .4], accent: [24, .82] },
        zumrut: { name: 'Zümrüt Saray', price: 10, base: ['#053b2c', '#04291f'], body: svg(PALACE_TILES) + ' 0 0/72px 72px,linear-gradient(180deg,#053b2c,#04291f)', bar: 'linear-gradient(90deg,#f7dc83,#d9a62e)', edge: '#e8bf57', stage: svg(PALACE_STAGE) + ' 0 0/100% 100%', card: '#0a5a43', tint: [160, .55], accent: [43, .72] }
    };
    const $ = (id) => document.getElementById(id);
    const valid = (id) => (Object.prototype.hasOwnProperty.call(PANELS, id) ? id : 'beyaz');

    // --- Renk hesabı ---
    const RGB = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/g;
    const parse = (s) => [...s.matchAll(RGB)].map((m) => [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]]);
    const css = (c) => `rgba(${c.join(',')})`;
    const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
    const chroma = (c) => Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);
    const isIndigo = (h) => h > 225 && h < 262;
    function toHsl(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, c = max - min;
        if (!c) return [0, 0, l];
        const h = max === r ? ((g - b) / c + 6) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
        return [60 * h, c / (1 - Math.abs(2 * l - 1)), l];
    }
    function fromHsl(h, s, l) {
        const f = (n) => {
            const k = (n + h / 30) % 12;
            return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
        };
        return [f(0), f(8), f(4)];
    }
    function luminance(c) {
        const x = c.slice(0, 3).map((v) => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
        return .2126 * x[0] + .7152 * x[1] + .0722 * x[2];
    }
    function contrast(a, b) {
        const x = luminance(a), y = luminance(b);
        return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
    }
    // Zemin rengi: açık kutular panelin tonuna koyulaşır, mavi-mor düğmeler vurgu rengine döner, ötekiler aynı kalır
    function fillFor(c, p) {
        const [h, s, l] = toHsl(...c), k = chroma(c), a = c[3];
        if (l < .7) {
            if (k > 60 && isIndigo(h)) return [...fromHsl(p.accent[0], p.accent[1], p === PANELS.koyu ? .46 : .5), a];
            if (k > 60 && h > 195 && h < 320 && l > .46) return [...fromHsl(h, Math.min(s, .58), .46), a];
            return c;
        }
        const plain = k < 26;
        const rgb = plain || isIndigo(h) ? fromHsl(p.tint[0], p.tint[1], .15 + (1 - l) * .5) : fromHsl(h, Math.min(s, .55), .21);
        return [...rgb, plain && p.price ? a * .62 : a];
    }
    function edgeFor(c, p) {
        const [h, , l] = toHsl(...c);
        if (l < .6) return c;
        return [...(chroma(c) < 40 || isIndigo(h) ? fromHsl(p.tint[0], p.tint[1] * .8, .4) : fromHsl(h, .55, .42)), c[3]];
    }
    // Yazı: zeminin en kötü yerinde bile okunana kadar açılır
    function textFor(c, grounds, p) {
        const worst = (f) => Math.min(...grounds.map((g) => contrast(f, g)));
        let [h, s, l] = toHsl(...c);
        const indigo = isIndigo(h) && s > .3;
        if (worst(c) >= 4.6 && !indigo) return null;
        const strong = l < .3;
        if (indigo) h = p.accent[0];
        else if (s < .4 || strong) h = p.tint[0];
        let best = c.slice(0, 3);
        for (let t = strong ? .93 : s < .4 ? .76 : .62; t <= .98; t += .04) {
            best = s < .4 || strong ? fromHsl(h, .25, t) : fromHsl(h, Math.min(s, .85), t);
            if (worst(best) >= 4.6) break;
        }
        const ink = [15, 23, 42];
        return worst(best) < 4.6 && worst(ink) > worst(best) ? ink : best;
    }

    // --- Boyama: yazdığımız her değer kayıtlı; yeniden boyamadan önce eskisine döner ---
    let written = [];
    function put(el, prop, value) {
        const st = el.style, old = st.getPropertyValue(prop), pri = st.getPropertyPriority(prop);
        st.setProperty(prop, value, 'important');
        written.push([el, prop, old, pri, st.getPropertyValue(prop)]);
    }
    function restore() {
        for (let i = written.length - 1; i >= 0; i--) {
            const [el, prop, old, pri, ours] = written[i];
            if (el.style.getPropertyValue(prop) !== ours) continue; // oyun bu arada değiştirmiş, onunki kalır
            if (old) el.style.setProperty(prop, old, pri);
            else el.style.removeProperty(prop);
        }
        written = [];
    }

    function snapshot(modal) {
        const list = [];
        for (const el of modal.querySelectorAll('*')) {
            if (el.closest('svg') && el.tagName !== 'svg') continue;
            const s = getComputedStyle(el);
            list.push({
                el, bg: s.backgroundColor, image: s.backgroundImage, color: s.color, shadow: s.boxShadow, outline: s.outlineColor,
                edges: ['top', 'right', 'bottom', 'left'].filter((k) => s.getPropertyValue(`border-${k}-width`) !== '0px').map((k) => [`border-${k}-color`, s.getPropertyValue(`border-${k}-color`)]),
                hasText: [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim())
            });
        }
        return list;
    }

    function paintWith(p, modal) {
        const base = p.base.map(hex), grounds = new Map();
        const groundOf = (el) => { for (let e = el; e; e = e.parentElement) if (grounds.has(e)) return grounds.get(e); return base; };
        const box = $('playerInteractionModalBox'), body = $('playerInteractionScrollBody'), header = $('playerInteractionHeader');
        const avCv = $('interactionAvatarCanvas');
        const stage = avCv ? avCv.parentElement : null;
        for (const { el, bg, image, color, shadow, outline, edges, hasText } of snapshot(modal)) {
            if (el === box) {
                put(el, 'box-shadow', `0 24px 60px #0009, 0 0 0 2px ${p.edge}`);
                put(el, 'background', p.base[p.base.length - 1]);
                grounds.set(el, base);
                continue;
            }
            if (el === body) { put(el, 'background', p.body); grounds.set(el, base); continue; }
            if (el === header) {
                put(el, 'background', p.bar);
                const matches = (p.bar && p.bar.match(/#[0-9a-f]{6}/gi)) || [];
                grounds.set(el, matches.length ? matches.map(hex) : base);
                continue;
            }
            if (stage && el === stage) { put(el, 'background', p.stage); put(el, 'border-color', p.edge); continue; }
            if (shadow.includes('99, 102, 241') || shadow.includes('rgb(255, 255, 255)')) {
                put(el, 'box-shadow', shadow.replace(/99, 102, 241/g, hex(p.edge).join(', ')).replace(/rgb\(255, 255, 255\)/g, 'rgba(255,255,255,.07)'));
            }
            if (outline.includes('99, 102, 241')) put(el, 'outline-color', p.edge);
            if (el.parentElement === body) {
                put(el, 'background', 'transparent');
                for (const [k] of edges) put(el, k, p.edge + '55');
                continue;
            }
            let fill = null;
            const flat = parse(bg)[0], stops = image.includes('gradient') ? parse(image) : [];
            if (flat && flat[3] > .02) {
                const c = fillFor(flat, p);
                if (c !== flat) put(el, 'background-color', css(c));
                fill = [c];
            }
            if (stops.some((c) => c[3] > .02)) {
                const next = stops.map((c) => fillFor(c, p));
                if (next.some((c, i) => c !== stops[i])) { let i = 0; put(el, 'background-image', image.replace(RGB, () => css(next[i++]))); }
                fill = next;
            }
            if (fill) {
                const under = el.parentElement ? groundOf(el.parentElement) : base;
                grounds.set(el, fill.map((c) => c[3] >= .99 ? c.slice(0, 3) : c.slice(0, 3).map((v, i) => v * c[3] + under[0][i] * (1 - c[3]))));
            }
            for (const [k, v] of edges) {
                const c = parse(v)[0];
                if (!c || c[3] <= .05) continue;
                const next = edgeFor(c, p);
                if (next !== c) put(el, k, css(next));
            }
            const ink = hasText ? parse(color)[0] : null;
            const next = ink && textFor(ink, groundOf(el), p);
            if (next) put(el, 'color', css([...next, 1]));
        }
    }

    let current = 'beyaz';
    let paintRaf = 0;
    function schedulePaint() {
        if (paintRaf) return;
        paintRaf = requestAnimationFrame(() => {
            paintRaf = 0;
            paint();
        });
    }
    const watcher = new MutationObserver(schedulePaint);
    // Pencerenin içi sunucudan geldikçe değişir (rozet, beğeni, söz); arka arkaya gelen değişiklikler tek karede birleştirilir
    function paint() {
        if (paintRaf) {
            cancelAnimationFrame(paintRaf);
            paintRaf = 0;
        }
        const modal = $('playerInteractionModal');
        if (!modal) return;
        watcher.disconnect();
        restore();
        const p = PANELS[current], open = modal.style.display !== 'none', dark = !!p.tint;
        modal.classList.toggle('is-painted', dark && open);
        if (!dark || !open) return;
        paintWith(p, modal);
        watcher.observe(modal, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['style', 'class'] });
    }
    // Başkasının paneli de görünür; seçim yoksa beyaz
    function show(panelId) { current = valid(panelId); paint(); }

    // --- Yerleşim ---
    function layout() {
        const modal = $('playerInteractionModal');
        if (modal) modal.classList.toggle('is-two', document.body.classList.contains('bz-side') && window.innerHeight < 480);
    }
    window.addEventListener('bazaar:layout', layout);
    window.addEventListener('resize', layout);

    // --- Panel seçme penceresi ---
    let mine = 'beyaz', owned = [], asking = '';
    const owns = (id) => !PANELS[id].price || owned.includes(id);
    const gems = () => {
        if (window.EconomyManager && typeof window.EconomyManager.getDiamonds === 'function') {
            return Number(window.EconomyManager.getDiamonds()) || 0;
        }
        if (typeof window.myDiamonds === 'number' && Number.isFinite(window.myDiamonds)) return window.myDiamonds;
        const el = $('myDiamonds');
        return el ? (parseInt(String(el.textContent || '0').replace(/[^\d-]/g, ''), 10) || 0) : 0;
    };
    const gemIcon = () => { const s = document.querySelector('#diamondBadgeContainer svg'); return s ? s.outerHTML : '💎'; };

    function pickerHtml() {
        const cards = Object.entries(PANELS).map(([id, p]) => {
            const on = mine === id, have = owns(id);
            return `<button type="button" class="bz-pcard${asking === id ? ' is-asking' : ''}" data-panel-id="${id}" aria-pressed="${on}" aria-label="${p.name}: ${on ? 'kullanılıyor' : have ? 'kullan' : p.price + ' elmas'}">`
                + `<span class="bz-pview" style='background:${p.body}'><i class="b" style="background:${p.bar}"></i><i class="r" style='background:${p.stage};border-color:${p.edge}'></i>`
                + [20, 34, 48].map((y) => `<i class="c" style="top:${y}px;background:${p.card};border-color:${p.edge}88"></i>`).join('')
                + `</span><span class="bz-pname">${p.name}<small>${on ? 'Seçili' : have ? 'Senin' : gemIcon() + p.price}</small></span></button>`;
        }).join('');
        let ask = '';
        if (asking) {
            const p = PANELS[asking], missing = p.price - gems();
            ask = `<div class="bz-pask" role="alert"><p>${missing > 0 ? `${p.name} ${p.price} elmas. ${missing} elmas daha lazım.` : `${p.name} paneli ${p.price} elmasa alınsın mı?`}</p>`
                + `<div><button type="button" data-act="no">${missing > 0 ? 'Tamam' : 'Vazgeç'}</button>${missing > 0 ? '' : `<button type="button" class="al" data-act="buy">${p.price} elmasla al</button>`}</div></div>`;
        }
        return `<div class="bz-pbox"><div class="bz-phead"><h4>Profil panelin</h4><span class="el" aria-label="${gems()} elmasın var">${gemIcon()}${gems().toLocaleString('tr-TR')}</span>`
            + `<button type="button" class="kap" data-act="close" aria-label="Kapat">✕</button></div><div class="bz-pgrid">${cards}</div>${ask}</div>`;
    }
    function renderPicker() {
        const el = $('profilePanelModal');
        if (el && el.style.display === 'flex') el.innerHTML = pickerHtml();
    }
    function onPick(e) {
        if (e.target === e.currentTarget) return closeProfilePanelModal();
        const btn = e.target.closest('button');
        if (!btn) return;
        const id = btn.dataset.panelId, act = btn.dataset.act;
        if (act === 'close') return closeProfilePanelModal();
        if (act === 'buy' && asking) window.socket.emit('buyProfilePanel', { panel: asking });
        if (act === 'no') asking = '';
        if (id) {
            asking = owns(id) ? '' : id;
            if (!asking && id !== mine) window.socket.emit('selectProfilePanel', { panel: id });
        }
        renderPicker();
    }
    function openProfilePanelModal() {
        let el = $('profilePanelModal');
        if (!el) {
            el = document.createElement('div');
            el.id = 'profilePanelModal';
            el.className = 'bz-win bz-panels';
            el.setAttribute('role', 'dialog');
            el.setAttribute('aria-label', 'Profil paneli');
            el.addEventListener('click', onPick);
            document.body.appendChild(el);
        }
        asking = '';
        el.style.display = 'flex';
        renderPicker();
    }
    function closeProfilePanelModal() {
        const el = $('profilePanelModal');
        if (el) el.style.display = 'none';
    }

    function setMine(data) {
        if (!data) return;
        mine = valid(data.panel);
        owned = Array.isArray(data.owned) ? data.owned : [];
    }
    window.addEventListener('diamondsChanged', renderPicker);

    function bindSocket() {
        const s = window.socket;
        if (!s) return;
        s.on('loginSuccess', (d) => setMine({ panel: d.profilePanel, owned: d.profilePanels }));
        s.on('profilePanelUpdate', (d) => {
            setMine(d);
            asking = '';
            if (typeof players !== 'undefined' && typeof myId !== 'undefined' && players[myId]) players[myId].profilePanel = mine;
            renderPicker();
            if (window.isMyProfileOpen && window.isMyProfileOpen()) show(mine);
            if (d.note && typeof window.showFloatingToast === 'function') window.showFloatingToast(d.note);
        });
        s.on('playerProfilePanel', (d) => {
            if (d && typeof players !== 'undefined' && players[d.id]) players[d.id].profilePanel = d.panel;
        });
    }
    bindSocket();

    window.BazaarProfile = { PANELS, show, repaint: paint, layout, mine: () => mine };
    window.openProfilePanelModal = openProfilePanelModal;
    window.closeProfilePanelModal = closeProfilePanelModal;
})();
