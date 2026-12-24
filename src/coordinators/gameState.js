// src/coordinators/gameState.js - Aktif Oyun Oturumları Havuzu (Tek Doğruluk Kaynağı)
const activeGames = {};

function getActiveGames() {
    return activeGames;
}

function getActiveGame(tableId) {
    // Yalnızca gerçek masa kimlikleri: 'constructor' / '__proto__' gibi adlar ya da metin olmayan değerler oyun sayılmaz
    if (typeof tableId !== 'string' || !Object.prototype.hasOwnProperty.call(activeGames, tableId)) return null;
    return activeGames[tableId] || null;
}

module.exports = {
    activeGames,
    getActiveGames,
    getActiveGame
};
