// src/utils/securityUtils.js - Güvenlik, Hız Sınırlaması (Rate Limiting) ve XSS Koruması
const dataManager = require('../dataManager');

// Yalnızca bu kritik auth eylemleri IP bazlı hız sınırına tabi tutulur!
// Oyun içi 50+ eylem (rulet, slot, oda değiştirme, sohbet vb.) oyuncuların kendi soketine özel kalır.
const IP_LIMITED_ACTIONS = new Set(['auth_login', 'auth_register', 'auth_changePass', 'auth_guest', 'auth_claimGuest']);

// Global IP tabanlı hız sınırlayıcı (Bağlantı kopsa/yenilense bile şifre deneme ve auth floodunu engeller)
const ipRateLimits = new Map();
setInterval(() => {
    const now = Date.now();
    for (const [key, timestamps] of ipRateLimits.entries()) {
        const valid = timestamps.filter(t => (now - t) < 60000);
        if (valid.length === 0) ipRateLimits.delete(key);
        else ipRateLimits.set(key, valid);
    }
}, 30000).unref();

function getTrustedProxyHops() {
    const n = parseInt(process.env.TRUST_PROXY_HOPS, 10);
    return Number.isInteger(n) && n >= 1 ? n : 1;
}

let clientIpDebugLogged = false;

/**
 * İstemci IP'si (yalnızca bellek içi hız limiti için; kalıcı kaydedilmez).
 *
 * x-forwarded-for başlığını istemci kendisi yazabilir. Bu yüzden başlık yalnızca
 * TRUST_PROXY=true iken okunur ve listenin BAŞINDAN değil SONUNDAN seçilir:
 * her güvenilir proxy kendi gördüğü adresi listenin sonuna ekler, istemcinin
 * uydurduğu adresler başta kalır. TRUST_PROXY_HOPS (varsayılan 1) önümüzdeki
 * güvenilir proxy sayısıdır.
 *
 * UYARI: Render gibi proxy arkasında TRUST_PROXY=true ayarlanmazsa tüm oyuncular
 * proxy'nin tek adresinden gelmiş görünür ve ortak limite takılır.
 */
function getClientIp(socket) {
    if (!socket) return '127.0.0.1';
    const direct = (socket.handshake && socket.handshake.address) ||
                   (socket.conn && socket.conn.remoteAddress) ||
                   '127.0.0.1';
    if (process.env.TRUST_PROXY !== 'true') return direct;

    const header = socket.handshake?.headers?.['x-forwarded-for'];
    const raw = Array.isArray(header) ? header.join(',') : header;
    let picked = direct;
    if (typeof raw === 'string' && raw) {
        const list = raw.split(',').map(s => s.trim()).filter(Boolean);
        if (list.length > 0) {
            picked = list[Math.max(0, list.length - getTrustedProxyHops())];
        }
    }

    // Render'ın başlığı nasıl doldurduğunu bir kez doğrulamak için (DEBUG_CLIENT_IP=true iken tek satır)
    if (process.env.DEBUG_CLIENT_IP === 'true' && !clientIpDebugLogged) {
        clientIpDebugLogged = true;
        console.log(`[IP TEŞHİS]: x-forwarded-for="${raw || ''}" handshake.address="${direct}" seçilen="${picked}"`);
    }
    return picked;
}

/**
 * Soket ve IP bazlı eylem hız sınırlayıcısı (Token / Sliding Window Rate Limiter)
 * İstemcinin döngüsel isteklerle sunucuyu yormasını veya mükerrer işlem yapmasını engeller.
 * 
 * @param {object} socket - Socket.io socket nesnesi
 * @param {string} actionKey - Eylem türü ('transaction', 'chat', 'movement', vb.)
 * @param {number} maxPerWindow - Zaman penceresindeki maksimum istek adedi (varsayılan: 5)
 * @param {number} windowMs - Zaman penceresi süresi milisaniye (varsayılan: 1000 ms)
 * @returns {boolean} - İstek izinliyse true, limit aşıldıysa false döner
 */
function checkRateLimit(socket, actionKey = 'default', maxPerWindow = 5, windowMs = 1000) {
    if (!socket) return true;
    const now = Date.now();

    // 1. IP bazlı koruma YALNIZCA kritik auth eylemleri için çalışır
    if (IP_LIMITED_ACTIONS.has(actionKey)) {
        const ip = getClientIp(socket);
        const ipKey = `${ip}:${actionKey}`;
        let ipHistory = ipRateLimits.get(ipKey) || [];
        ipHistory = ipHistory.filter(t => (now - t) < windowMs);
        if (ipHistory.length >= maxPerWindow) {
            if (typeof socket.emit === 'function') {
                socket.emit('gameError', "⚠️ Çok hızlı işlem yapıyorsunuz! Lütfen biraz bekleyin.");
            }
            return false;
        }
        ipHistory.push(now);
        ipRateLimits.set(ipKey, ipHistory);
    }

    // 2. Soket bazlı koruma (Her soketin/oyuncunun kendi bağlantısına özel)
    if (!socket._rateLimits) socket._rateLimits = {};
    if (!socket._rateLimits[actionKey]) {
        socket._rateLimits[actionKey] = [];
    }
    socket._rateLimits[actionKey] = socket._rateLimits[actionKey].filter(t => (now - t) < windowMs);

    if (socket._rateLimits[actionKey].length >= maxPerWindow) {
        if (typeof socket.emit === 'function') {
            socket.emit('gameError', "⚠️ Çok hızlı işlem yapıyorsunuz! Lütfen bir saniye bekleyin.");
        }
        return false;
    }

    socket._rateLimits[actionKey].push(now);
    return true;
}

function hasOwn(obj, key) {
    return !!(obj && typeof key === 'string' && Object.prototype.hasOwnProperty.call(obj, key));
}

function getOwn(obj, key) {
    return hasOwn(obj, key) ? obj[key] : undefined;
}

function safeMoney(val, fallback = 0) {
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
}

module.exports = {
    checkRateLimit,
    getClientIp,
    IP_LIMITED_ACTIONS,
    hasOwn,
    getOwn,
    safeMoney,
    escapeHtml: dataManager.escapeHtml,
    sanitizeString: dataManager.sanitizeString,
    sanitizeAmount: dataManager.sanitizeAmount
};
