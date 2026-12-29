// public/js/bazaar/bazaarItemArt.js — Kıyafet resimleri: parça, oyunun kendi çizicisiyle karaktere giydirilip ayrılır.
// Resimler sırayla, kareyi bekletmeden hazırlanır ve bellekte tutulur; hazır olana kadar parçanın simgesi görünür.
(function () {
    'use strict';

    const W = 360, H = 504, SCALE = 6;     // çalışma tuvali: 60×84 birimlik karakter alanı
    const PART = { hats: 'hat', faces: 'face', watches: 'watch', outfits: 'outfit', hair: 'hair', tshirts: 'shirt', pants: 'pants', shoes: 'shoes' };
    // Saç, sakal ve ayrılamayan parçalar için yakın çekim alanı: [sol, üst, genişlik]
    const CLOSEUP = { hats: [10, 3, 40], hair: [10, 4, 40], faces: [16, 14, 28], tshirts: [16, 35, 28], pants: [14, 46, 32], shoes: [19, 56, 22], outfits: [-5, 6, 70], watches: [38, 46, 16] };
    const BASE = {
        karakter_2: {
            male: { hair: 'hair_k2_fade_pompadour', tshirts: 'k2_cyber_street', pants: 'pants_k2_tactical_jogger', shoes: 'shoes_k2_chunky_sneaker' },
            female: { hair: 'hair_k2_wavy_shoulder', tshirts: 'top_k2_boxy_street_tee', pants: 'pants_k2_wide_leg_denim', shoes: 'shoes_k2_chunky_sneaker' }
        },
        classic_2: {
            male: { tshirts: '#3b82f6', pants: 'pants_classic_jeans', shoes: 'sneakers', hats: 'bere' },
            female: { hair: 'hair_long', tshirts: 'skirt_crop', pants: 'pants_classic_white_skirt', shoes: 'flats' }
        },
        k4c: {
            male: { hair: 'hair_fade_quiff', tshirts: 'tee_street_04', pants: 'pants_cargo', shoes: 'sneaker_street' },
            female: { hair: 'hair_long_waves', tshirts: 'shirt_classic', pants: 'skirt_pleated', shoes: 'boot_urban' }
        }
    };

    const cache = new Map();
    const queue = [];
    let running = false;

    const costumeOf = (av) => av.costume || (typeof av.outfit === 'string' && av.outfit.startsWith('costume_') ? av.outfit : null);

    // Oyuncuyu (30, 50) noktasına çizer; kostüm, görünmezlik ve üç karakter modeli
    function drawFigure(ctx, av, facing, cycle) {
        const costume = costumeOf(av);
        ctx.save();
        try {
            if (costume === 'costume_invisibility') {
                ctx.globalAlpha = 0.38;
                ctx.shadowColor = 'rgba(56, 189, 248, 0.85)';
                ctx.shadowBlur = 10;
            } else if (costume && typeof ZombieCostumeRenderer !== 'undefined' && ZombieCostumeRenderer.isCostume(costume)) {
                ZombieCostumeRenderer.draw(ctx, 30, 50, av, facing, false, false, cycle || 0, true);
                return;
            } else if (costume && typeof AnimalCostumeRenderer !== 'undefined' && AnimalCostumeRenderer.isCostume(costume)) {
                AnimalCostumeRenderer.draw(ctx, 30, 50, av, facing, false, false, cycle || 0, true);
                return;
            }
            if (av.model === 'k4c' && window.K4CAvatar && window.K4CAvatar.draw(ctx, 30, 50, av, facing, false, 0, cycle || 0, false, true)) {
                return;
            }
            const asK2 = av.model === 'karakter_2' || (av.model !== 'k4c' && av.outfit === 'outfit_k2_cat');
            if (asK2 && typeof Karakter2Renderer !== 'undefined') Karakter2Renderer.draw(ctx, 30, 50, av, facing, false, 0, cycle || 0, false, true);
            else if (typeof drawClassic2Avatar === 'function') drawClassic2Avatar(ctx, 30, 50, av, facing, false, 0, cycle || 0, false, true);
        } finally {
            ctx.restore();
        }
    }

    // Parça listesi (kategori → id) çizilebilir oyuncu nesnesine çevrilir
    function toAvatar(worn, look, colors, skin) {
        const g = (c, d) => worn[c] || d;
        const av = {
            id: 'bz-art', model: look.model, gender: look.gender, isFemale: look.gender === 'female', skinColor: skin || '#ffd1a4', heldItem: 'none',
            hat: g('hats', 'none'), hair: g('hair', 'none'), face: g('faces', 'none'), shoes: g('shoes', 'none'), watch: g('watches', 'none'),
            outfit: worn.outfits || null, shirt: worn.outfits ? null : worn.tshirts, pants: worn.outfits ? null : worn.pants
        };
        av.color = av.outfit || av.shirt;
        if (look.model === 'k4c') av.k4c = { hat: av.hat, hair: av.hair, shirt: worn.tshirts, pants: worn.pants, shoes: av.shoes };
        for (const c in colors) {
            av[PART[c] + 'Color'] = colors[c];
            if (c === 'outfits') av.costumeColor = colors[c];
        }
        return av;
    }

    function put(worn, cat, id, base) {
        const w = { ...worn, [cat]: id };
        if (cat === 'outfits') { delete w.tshirts; delete w.pants; }
        else if (cat === 'tshirts' || cat === 'pants') { delete w.outfits; w.tshirts = w.tshirts || base.tshirts; w.pants = w.pants || base.pants; }
        return w;
    }

    // Karşılaştırma için aynı kategoriden iki başka parça
    function others(cat, id, look) {
        const list = (window.WARDROBE_CATALOG && window.WARDROBE_CATALOG[cat]) || [];
        const storeIds = list.filter((i) => i.id !== id && i.id !== 'none' && i.cost > 0 && (!i.gender || i.gender === 'all' || i.gender === look.gender)
            && itemMatchesModel(i.model, look.model, i)).map((i) => i.id);
        if (look.model === 'k4c') {
            const k4cIds = (window.K4CAvatar && window.K4CAvatar.ITEMS && window.K4CAvatar.ITEMS[cat] || [])
                .map((i) => i[0]).filter((x) => x !== id);
            return [...new Set([...k4cIds, ...storeIds])].slice(0, 2);
        }
        return storeIds.slice(0, 2);
    }

    // Resim çekilirken karakter nefes alıp kıpırdamasın
    function frozen(fn) {
        const now = Date.now;
        const hadOwnPerf = Object.prototype.hasOwnProperty.call(performance, 'now');
        const oldPerf = performance.now;
        Date.now = () => 1000;
        try { performance.now = () => 1000; } catch (_) {}
        try {
            return fn();
        } finally {
            Date.now = now;
            try {
                if (hadOwnPerf) performance.now = oldPerf;
                else delete performance.now;
            } catch (_) {}
        }
    }

    function canvas(w, h) {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return c;
    }

    function closeup(job, worn) {
        const [l, t, w] = CLOSEUP[job.cat];
        const c = canvas(208, 208), x = c.getContext('2d');
        x.scale(208 / w, 208 / w);
        x.translate(-l, -t);
        drawFigure(x, toAvatar(worn, job.look, job.colors, job.skin), 'down');
        return c.toDataURL();
    }

    function wholeFigure(av) {
        const c = canvas(184, 256), x = c.getContext('2d');
        x.scale(4, 4);
        x.translate(-7, -1);
        drawFigure(x, av, 'down');
        return c.toDataURL();
    }

    function watchPicture(tone) {
        const c = canvas(208, 208), g = c.getContext('2d');
        const [strap, dark, rim, face] = tone;
        g.lineWidth = 5;
        g.strokeStyle = '#33200f';
        const box = (x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill(); g.stroke(); };
        const disc = (r, f) => { g.beginPath(); g.arc(104, 104, r, 0, 7); g.fillStyle = f; g.fill(); g.stroke(); };
        box(80, 14, 48, 180, 12, strap);
        box(74, 58, 60, 92, 14, dark);
        disc(48, rim);
        disc(35, face);
        g.strokeStyle = '#fff7e2';
        g.lineCap = 'round';
        g.beginPath(); g.moveTo(104, 82); g.lineTo(104, 104); g.lineTo(119, 111); g.stroke();
        return c.toDataURL();
    }
    const WATCH_TONES = {
        watch_gold_rolex: ['#d6a62c', '#a87a12', '#f0cc5c', '#14532d'], watch_leather_classic: ['#7c4a21', '#5a3416', '#cbd5e1', '#f1e4c8'],
        watch_cyber_sport: ['#18181b', '#0f172a', '#22d3ee', '#0b1220'], watch_k2_tourbillon_astral: ['#1e3a8a', '#152a63', '#e8c15a', '#1b2f7a']
    };

    let _workCanvas = null, _workCtx = null, _workImg = null, _outCanvas = null, _outCtx = null;
    function getScratchCanvases() {
        if (!_workCanvas) {
            _workCanvas = canvas(W, H);
            _workCtx = _workCanvas.getContext('2d', { willReadFrequently: true });
            _workImg = _workCtx.createImageData(W, H);
        }
        if (!_outCanvas) {
            _outCanvas = canvas(208, 208);
            _outCtx = _outCanvas.getContext('2d');
            _outCtx.imageSmoothingQuality = 'high';
        }
        return { work: _workCanvas, wx: _workCtx, img: _workImg, out: _outCanvas, g: _outCtx };
    }

    // Parçayı karakterden ayırır: parça değişince değişen noktalar parçadır, ten değişince değişenler tendir
    function cutOut(job, base) {
        const { cat, id, look, colors } = job;
        const classic = look.model === 'classic_2';
        const worn = put(base, cat, id, base);
        if (cat !== 'hats') delete worn.hair;
        if (cat === 'pants' && classic) worn.tshirts = '#ef4444';
        const { work, wx, img, out, g } = getScratchCanvases();
        const shot = (w, skin) => {
            wx.setTransform(1, 0, 0, 1, 0, 0);
            wx.clearRect(0, 0, W, H);
            wx.scale(SCALE, SCALE);
            drawFigure(wx, toAvatar(w, look, colors, skin), 'down');
            return wx.getImageData(0, 0, W, H).data;
        };
        const differ = (a, b, i) => Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) + Math.abs(a[i + 3] - b[i + 3]) > 14;

        const A = shot(worn), T = shot(worn, '#2255ff');
        const without = { ...worn };
        delete without[cat];
        const R = cat === 'outfits' ? [shot({ ...base, hair: undefined })] : [shot(without)].filter((q) => q.some((v, i) => v !== A[i]));
        for (const o of others(cat, id, look)) R.push(shot(put(worn, cat, o, base)));
        const D = [];
        for (const k of ['hair', 'tshirts', 'pants', 'shoes']) {
            if (k === cat || !worn[k]) continue;
            const o = others(k, worn[k], look)[0];
            if (o) D.push(shot({ ...worn, [k]: o }));
        }

        // 1) her değişimde farklılaşan satırlar parçanın yerini verir
        const rows = new Uint16Array(H);
        for (let k = 0, i = 0; k < W * H; k++, i += 4) if (A[i + 3] > 200 && R.every((q) => differ(A, q, i)) && !differ(A, T, i)) rows[k / W | 0]++;
        let top = H, bottom = 0;
        for (let v = 0; v < H; v++) if (rows[v] > 5) { if (v < top) top = v; bottom = v; }
        top -= 4;
        bottom += 5;
        // 2) o yerde ten ve başka parça olmayan her nokta alınır
        const m = new Uint8Array(W * H);
        for (let v = Math.max(0, top); v <= Math.min(H - 1, bottom); v++) {
            for (let h = 0; h < W; h++) {
                const k = v * W + h, i = k * 4;
                if (A[i + 3] > 200 && !differ(A, T, i) && (R.every((q) => differ(A, q, i)) || !D.some((q) => differ(A, q, i)))) m[k] = 1;
            }
        }
        // 3) ince çizgi artıkları ve küçük kopuk parçalar silinir
        const spread = (src, g, all) => {
            let q = src;
            for (const [dx, dy] of [[1, 0], [0, 1]]) {
                const p = new Uint8Array(q.length);
                for (let v = 0; v < H; v++) for (let h = 0; h < W; h++) {
                    let s = all ? 1 : 0;
                    for (let e = -g; e <= g; e++) {
                        const a = h + dx * e, b = v + dy * e, z = a >= 0 && b >= 0 && a < W && b < H ? q[b * W + a] : 0;
                        if (all) s &= z; else s |= z;
                    }
                    p[v * W + h] = s;
                }
                q = p;
            }
            return q;
        };
        const thin = cat === 'faces' ? 1 : 3;
        let core = spread(m, thin, true);
        const mark = new Int32Array(W * H), size = [0];
        for (let k = 0; k < core.length; k++) {
            if (!core[k] || mark[k]) continue;
            const no = size.length, stack = [k];
            let n = 0;
            mark[k] = no;
            while (stack.length) {
                const q = stack.pop();
                n++;
                for (const z of [q - 1, q + 1, q - W, q + W]) if (z >= 0 && z < core.length && core[z] && !mark[z]) { mark[z] = no; stack.push(z); }
            }
            size.push(n);
        }
        const big = Math.max(...size);
        for (let k = 0; k < core.length; k++) if (core[k] && size[mark[k]] < big * 0.05) core[k] = 0;
        core = spread(core, thin + 2, false);
        let x0 = W, x1 = 0, y0 = H, y1 = 0;
        for (let k = 0; k < m.length; k++) {
            m[k] &= core[k];
            if (!m[k]) continue;
            const a = k % W, b = k / W | 0;
            if (a < x0) x0 = a;
            if (a > x1) x1 = a;
            if (b < y0) y0 = b;
            if (b > y1) y1 = b;
        }
        if (x1 - x0 < 8) return closeup(job, put(base, cat, id, base));

        const dst = img.data;
        dst.fill(0);
        for (let k = 0, i = 0; k < m.length; k++, i += 4) if (m[k]) for (let j = 0; j < 4; j++) dst[i + j] = A[i + j];
        wx.setTransform(1, 0, 0, 1, 0, 0);
        wx.putImageData(img, 0, 0);
        const w = x1 - x0 + 1, h = y1 - y0 + 1, z = Math.min(184 / w, 184 / h);
        g.clearRect(0, 0, 208, 208);
        g.drawImage(work, x0, y0, w, h, 104 - w * z / 2, 104 - h * z / 2, w * z, h * z);
        return out.toDataURL();
    }

    function make(job) {
        if (job.avatar) return wholeFigure(job.avatar);
        const base = BASE[job.look.model][job.look.gender];
        if (job.cat === 'watches') return watchPicture(WATCH_TONES[job.id] || WATCH_TONES.watch_k2_tourbillon_astral);
        if (job.cat === 'outfits' && job.id.startsWith('costume_')) return wholeFigure({ ...toAvatar(base, job.look, {}, job.skin), outfit: job.id, costume: job.id });
        if (job.cat === 'hair' || (job.cat === 'faces' && !job.id.startsWith('sunglasses'))) return closeup(job, put(base, job.cat, job.id, base));
        return cutOut(job, base);
    }

    const MAX_CACHE = 80;
    function cacheSet(key, val) {
        if (cache.has(key)) cache.delete(key);
        cache.set(key, val);
        while (cache.size > MAX_CACHE) {
            const oldest = cache.keys().next().value;
            cache.delete(oldest);
        }
    }

    async function run() {
        running = true;
        try {
            while (queue.length) {
                const job = queue.shift();
                if (!document.querySelector(`[data-art="${CSS.escape(job.key)}"]`)) { cache.delete(job.key); continue; } // pencere kapanmış
                if (job.look && job.look.model === 'k4c') {
                    try { await window.K4CAvatar.load(); } catch (e) { console.warn('[ItemArt:K4C]', e); }
                }
                let url = '';
                try { url = frozen(() => make(job)); } catch (e) { console.warn('[ItemArt]', job.key, e); }
                cacheSet(job.key, url);
                if (url) document.querySelectorAll(`[data-art="${CSS.escape(job.key)}"]`).forEach((el) => {
                    const img = document.createElement('img');
                    img.src = url;
                    img.alt = '';
                    img.className = el.dataset.cls;
                    el.replaceWith(img);
                });
                await new Promise((r) => {
                    if (typeof requestIdleCallback === 'function') requestIdleCallback(() => r(), { timeout: 60 });
                    else setTimeout(r, 16);
                });
            }
        } finally {
            running = false;
        }
    }

    function html(job, cls, icon) {
        const url = cache.get(job.key);
        if (url) return `<img class="${cls}" src="${url}" alt="">`;
        if (url === undefined) {
            cache.set(job.key, null);
            queue.push(job);
            if (!running) { running = true; setTimeout(run, 0); }
        }
        return `<span class="bz-art ${cls}" data-art="${job.key}" data-cls="${cls}">${icon || ''}</span>`;
    }

    // Tek parçanın resmi. color: '#hex' ya da 'original'
    function item(cat, id, look, opts) {
        const { color, skin, cls = '', icon } = opts || {};
        const colors = color && color !== 'original' ? { [cat]: color } : {};
        const key = [look.model, look.gender, cat, id, colors[cat] || '', cat === 'hair' || cat === 'faces' ? skin || '' : ''].join('|').replace(/["\\]/g, '');
        return html({ key, cat, id, look, colors, skin }, cls, icon);
    }

    // Oyuncunun tamamı (kombin küçük resmi)
    function figure(av, key, cls) {
        return html({ key: 'fig|' + key.replace(/["\\]/g, ''), avatar: av, look: { model: av.model } }, cls, '');
    }

    window.BazaarItemArt = { item, figure, drawFigure };
})();
