// src/utils/staticAssets.js - Metin dosyaları (js, css, html, svg, json) için sıkıştırma ve tarayıcı önbelleği.
// Ek bağımlılık yok (Node'un zlib'i). Kapsam dışındaki her istek next() ile express.static'e kalır.
//
// Sürüm kuralı: sayfadaki "?v=..." değerleri sunulurken dosya içeriğinin özetiyle değiştirilir. Adresteki özet
// dosyanınkiyle aynıysa tarayıcı onu bir yıl sormadan saklar; dosya değişince adres de değişir. Bu yüzden
// index.html'de ?v= yükseltmek unutulsa bile oyuncu eski dosyada kalmaz.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { promisify } = require('util');

const gzip = promisify(zlib.gzip);
const brotli = promisify(zlib.brotliCompress);

const TYPES = {
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.json': 'application/json; charset=utf-8'
};
const MIN_COMPRESS_BYTES = 1024;
const ONE_YEAR = 'public, max-age=31536000, immutable';
const REVALIDATE = 'public, max-age=0, must-revalidate';

const hashOf = (buf) => crypto.createHash('sha1').update(buf).digest('hex').slice(0, 12);

function pickEncoding(header) {
    const accepted = String(header || '').split(',').map(part => {
        const [name, ...params] = part.trim().toLowerCase().split(';').map(s => s.trim());
        const q = params.find(p => p.startsWith('q='));
        return { name, q: q ? Number(q.slice(2)) : 1 };
    }).filter(e => e.q > 0).map(e => e.name);
    if (accepted.includes('br')) return 'br';
    if (accepted.includes('gzip')) return 'gzip';
    return null;
}

/**
 * @param {string} publicDir - Sunulan klasör
 * @param {Object} [options]
 * @param {string[]} [options.versionSources] - Sayfa dışında "yol.js?v=" listesi taşıyan dosyalar (ör. lazyLoader)
 */
function createStaticAssets(publicDir, { versionSources = [] } = {}) {
    const root = path.resolve(publicDir);
    const files = new Map();   // yol -> { mtimeMs, size, body, hash, encoded: {br, gzip} }

    // İstek yolunu klasör içindeki gerçek dosyaya çevirir; dışarı taşan ya da gizli yollar null döner
    function resolveFile(urlPath) {
        let decoded;
        try { decoded = decodeURIComponent(urlPath); } catch (_) { return null; }
        if (decoded.includes('\0')) return null;
        if (decoded === '/') decoded = '/index.html';
        const full = path.resolve(root, '.' + path.sep + decoded);
        if (!full.startsWith(root + path.sep)) return null;
        if (full.slice(root.length).split(path.sep).some(seg => seg.startsWith('.'))) return null;
        return TYPES[path.extname(full).toLowerCase()] ? full : null;
    }

    async function load(full) {
        const st = await fs.promises.stat(full);
        if (!st.isFile()) return null;
        const cached = files.get(full);
        if (cached && cached.mtimeMs === st.mtimeMs && cached.size === st.size) return cached;
        const body = await fs.promises.readFile(full);
        const entry = { mtimeMs: st.mtimeMs, size: st.size, body, hash: hashOf(body), encoded: {} };
        files.set(full, entry);
        return entry;
    }

    // Aynı dosyayı aynı anda isteyenler tek sıkıştırmayı paylaşır
    function encode(entry, encoding) {
        if (!entry.encoded[encoding]) {
            entry.encoded[encoding] = encoding === 'br'
                ? brotli(entry.body, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: entry.body.length } })
                : gzip(entry.body);
            entry.encoded[encoding].catch(() => { delete entry.encoded[encoding]; });
        }
        return entry.encoded[encoding];
    }

    const LOCAL_REF = /((?:src|href)=")(?!https?:|\/\/)([^"?#]+\.(?:js|css))(?:\?[^"]*)?"/g;
    const LISTED_REF = /['"]([\w./-]+\.(?:js|css))\?v=[^'"]*['"]/g;

    async function versionOf(ref) {
        const full = resolveFile(ref.startsWith('/') ? ref : '/' + ref);
        if (!full) return null;
        try { return (await load(full))?.hash || null; } catch (_) { return null; }
    }

    async function collect(refs) {
        const unique = [...new Set(refs)];
        const versions = await Promise.all(unique.map(versionOf));
        return Object.fromEntries(unique.map((ref, i) => [ref, versions[i]]).filter(([, v]) => v));
    }

    let page = null; // son hazırlanan sayfa
    let pageBuiltAt = 0;
    let pageInFlight = null;
    const isProd = process.env.NODE_ENV === 'production';

    async function buildPageInner(full) {
        const source = await load(full);
        if (!source) return null;
        const html = source.body.toString('utf8');
        const lists = await Promise.all(versionSources.map(async f => {
            try { return (await load(path.join(root, f))).body.toString('utf8'); } catch (_) { return ''; }
        }));
        const [inPage, listed] = await Promise.all([
            collect([...html.matchAll(LOCAL_REF)].map(m => m[2])),
            collect(lists.flatMap(text => [...text.matchAll(LISTED_REF)].map(m => m[1])))
        ]);
        const key = source.hash + JSON.stringify([inPage, listed]);
        if (page && page.key === key) {
            pageBuiltAt = Date.now();
            return page;
        }
        const map = `<script>window.__ASSET_V=${JSON.stringify(listed)};</script>`;
        const body = Buffer.from(html
            .replace(LOCAL_REF, (all, attr, ref) => (inPage[ref] ? `${attr}${ref}?v=${inPage[ref]}"` : all))
            .replace(/<head[^>]*>/i, tag => tag + map));
        page = { key, body, size: body.length, hash: hashOf(body), encoded: {} };
        pageBuiltAt = Date.now();
        return page;
    }

    async function buildPage(full) {
        // Üretimde 5 sn TTL + eşzamanlı reconnect fırtınasında tek paylaşımlı promise (60×N fs.stat engel)
        if (isProd && page && (Date.now() - pageBuiltAt) < 5000) return page;
        if (!pageInFlight) {
            pageInFlight = buildPageInner(full).finally(() => { pageInFlight = null; });
        }
        return pageInFlight;
    }

    return async function staticAssets(req, res, next) {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();
        const full = resolveFile(req.path);
        if (!full) return next();
        try {
            const isPage = full === path.join(root, 'index.html');
            const entry = isPage ? await buildPage(full) : await load(full);
            if (!entry) return next();

            const encoding = entry.size >= MIN_COMPRESS_BYTES ? pickEncoding(req.headers['accept-encoding']) : null;
            const etag = `"${entry.hash}${encoding ? '-' + encoding : ''}"`;
            res.setHeader('Vary', 'Accept-Encoding');
            res.setHeader('ETag', etag);
            res.setHeader('Cache-Control', !isPage && req.query.v === entry.hash ? ONE_YEAR : REVALIDATE);
            const known = String(req.headers['if-none-match'] || '').split(',').map(s => s.trim().replace(/^W\//, ''));
            if (known.includes(etag)) return res.status(304).end();

            const body = encoding ? await encode(entry, encoding) : entry.body;
            if (encoding) res.setHeader('Content-Encoding', encoding);
            res.setHeader('Content-Type', TYPES[path.extname(full).toLowerCase()]);
            res.setHeader('Content-Length', body.length);
            return res.end(req.method === 'HEAD' ? undefined : body);
        } catch (err) {
            if (res.headersSent) return res.destroy();
            for (const h of ['Vary', 'ETag', 'Cache-Control', 'Content-Encoding', 'Content-Type', 'Content-Length']) res.removeHeader(h);
            return next();
        }
    };
}

module.exports = { createStaticAssets, pickEncoding };
