// src/utils/transferRules.js - Oyuncular arası para/eşya aktarımı ve bahisli masa kuralları
// Kullanıcı kararı (24.11.2026): para/eşya aktarımı için en az 3. seviye gerekir; hesap yaşına bakılmaz.
// Kullanıcı kararı (03.12.2026): bahisli masa oyunları (bet > 0) için en az 2. seviye gerekir.
// Kullanıldığı yerler: sendMoney, giftPropItem (socialHandler), sendStageTip (kulturMerkeziHandler),
// createNewTable, joinTable, takeoverSeat (gameActionHandler).
const { calculateLevel } = require('./levelSystem');

const MIN_TRANSFER_LEVEL = 3;
const TRANSFER_LEVEL_MESSAGE = `Para transferi için en az ${MIN_TRANSFER_LEVEL}. seviye olmalısın.`;

const MIN_BET_GAME_LEVEL = 2;
const BET_GAME_LEVEL_MESSAGE = `Bahisli masa oyunu oynamak için en az ${MIN_BET_GAME_LEVEL}. seviye olmalısın.`;

// Seviye veritabanı kaydından okunur (oyuncu oturum nesnesinden değil); alan yoksa toplam XP'den hesaplanır
function getUserLevel(userData) {
    if (!userData) return 1;
    const lvl = Number(userData.level);
    if (userData.level !== undefined && userData.level !== null && Number.isFinite(lvl)) return lvl;
    return calculateLevel(userData.totalXP || 0);
}

function canTransferMoney(userData) {
    return !!userData && getUserLevel(userData) >= MIN_TRANSFER_LEVEL;
}

function canPlayBetGame(userData) {
    return !!userData && getUserLevel(userData) >= MIN_BET_GAME_LEVEL;
}

module.exports = {
    MIN_TRANSFER_LEVEL,
    TRANSFER_LEVEL_MESSAGE,
    MIN_BET_GAME_LEVEL,
    BET_GAME_LEVEL_MESSAGE,
    getUserLevel,
    canTransferMoney,
    canPlayBetGame
};
