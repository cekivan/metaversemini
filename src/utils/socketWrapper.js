// src/utils/socketWrapper.js - Merkezi Soket Güvenlik, Oda Kontrolü, Rate-Limit ve Hata Yakalama Sarmalayıcısı
const { checkRateLimit } = require('./securityUtils');

/**
 * Soket olaylarını güvenli bir şekilde sarmalar:
 * - Otomatik oturum (`players[socket.id]`) kontrolü (`requireAuth !== false`)
 * - Otomatik rate-limit (`rateLimit: [maxRequests, windowMs]`)
 * - Otomatik oda doğrulaması (`requireRoom: 'mine_cave'` veya `['kafe', 'dostlar_kiraathanesi']`)
 * - Senkron ve Asenkron (`Promise`) hataları yakalayan `try/catch` kalkanı
 */
function safeOn(socket, players, eventName, optionsOrHandler, maybeHandler) {
    const hasOptions = typeof optionsOrHandler === 'object' && optionsOrHandler !== null;
    const opts = hasOptions ? optionsOrHandler : {};
    const handler = hasOptions ? maybeHandler : optionsOrHandler;

    if (typeof handler !== 'function') return;

    const requireAuth = opts.requireAuth !== false;
    const rateLimit = Array.isArray(opts.rateLimit) ? opts.rateLimit : null;
    const requireRoom = opts.requireRoom || null;

    socket.on(eventName, async (data, ack) => {
        try {
            const player = players ? players[socket.id] : null;
            if (requireAuth && !player) return;

            if (requireRoom && player) {
                const allowedRooms = Array.isArray(requireRoom) ? requireRoom : [requireRoom];
                if (!allowedRooms.includes(player.room)) return;
            }

            if (rateLimit) {
                const [maxReq, windowMs] = rateLimit;
                if (!checkRateLimit(socket, eventName, maxReq, windowMs)) {
                    if (opts.rateLimitMessage) {
                        socket.emit('gameError', opts.rateLimitMessage);
                    }
                    return;
                }
            }

            await handler(data, player, ack);
        } catch (err) {
            console.error(`⚠️ [SocketWrapper] '${eventName}' işlenirken hata oluştu:`, err);
        }
    });
}

module.exports = { safeOn };
