// src/guestSessions.js - Bağlantısı kopan misafirin hesabı 5 dakika bellekte tutulur.
// Misafirin şifresi olmadığı için kimliği, girişte yalnız kendi sekmesine verilen rastgele anahtarla doğrulanır.
// Hiçbir şey veritabanına ya da dosyaya yazılmaz; sunucu yeniden başlarsa oturumlar biter.
const crypto = require('crypto');

const KEEP_MS = 5 * 60 * 1000;
const MAX_KEPT = 300; // Bağlan-kop yapan birinin belleği doldurmaması için üst sınır

const byToken = new Map(); // anahtar -> { name, timer, expire }

function findByName(name) {
    for (const [token, s] of byToken) if (s.name === name) return token;
    return null;
}

function close(name) {
    const token = findByName(name);
    if (!token) return;
    clearTimeout(byToken.get(token).timer);
    byToken.delete(token);
}

function open(name) {
    close(name);
    const token = crypto.randomBytes(24).toString('hex');
    byToken.set(token, { name, timer: null, expire: null });
    return token;
}

// Bağlantı koptu: süre dolunca onExpire (hesabı silme) çalışır
function hold(name, onExpire) {
    const token = findByName(name);
    if (!token) { onExpire(); return; }
    const session = byToken.get(token);
    clearTimeout(session.timer);
    session.expire = () => { close(name); onExpire(); };
    session.timer = setTimeout(session.expire, KEEP_MS);
    if (session.timer.unref) session.timer.unref();

    byToken.delete(token);      // Sıranın sonuna al: üst sınır aşılırsa en eski bekleyen silinir
    byToken.set(token, session);
    const kept = [...byToken.values()].filter(s => s.timer);
    if (kept.length > MAX_KEPT) kept[0].expire();
}

function nameOf(token) {
    const session = typeof token === 'string' ? byToken.get(token) : null;
    return session ? session.name : null;
}

// Misafir döndü: silme zamanlayıcısı durur
function resume(token) {
    const session = byToken.get(token);
    if (!session) return;
    clearTimeout(session.timer);
    session.timer = null;
    session.expire = null;
}

module.exports = { KEEP_MS, MAX_KEPT, open, close, hold, resume, nameOf };
