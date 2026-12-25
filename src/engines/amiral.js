// src/engines/amiral.js - Sunucu Tarafı Amiral Battı (Battleship / Deniz Muharebesi) Motoru
// Çok Oyunculu Eşzamanlı PVP & Taktiksel Radar Yapay Zeka Botu

const GRID_SIZE = 8;
const SHIPS_CONFIG = [
    { id: 'carrier', name: '🛳️ Amiral Gemisi', size: 4, color: '#38bdf8' },
    { id: 'cruiser', name: '🚢 Kruvazör', size: 3, color: '#4ade80' },
    { id: 'destroyer', name: '🚤 Muhrip', size: 2, color: '#fbbf24' },
    { id: 'patrol', name: '🛶 Hücumbot', size: 2, color: '#f43f5e' }
];

function createEmptyGrid() {
    return Array(GRID_SIZE).fill(null).map(() => 
        Array(GRID_SIZE).fill(null).map(() => ({ ship: null, hit: false, miss: false, fired: false }))
    );
}

function generateRandomFleet() {
    let grid = createEmptyGrid();
    let ships = [];

    SHIPS_CONFIG.forEach(cfg => {
        let placed = false;
        let attempts = 0;

        while (!placed && attempts < 200) {
            attempts++;
            let isHoriz = Math.random() < 0.5;
            let r = Math.floor(Math.random() * (isHoriz ? GRID_SIZE : (GRID_SIZE - cfg.size + 1)));
            let c = Math.floor(Math.random() * (isHoriz ? (GRID_SIZE - cfg.size + 1) : GRID_SIZE));

            let canPlace = true;
            let coords = [];

            for (let i = 0; i < cfg.size; i++) {
                let cr = isHoriz ? r : r + i;
                let cc = isHoriz ? c + i : c;

                if (cr < 0 || cr >= GRID_SIZE || cc < 0 || cc >= GRID_SIZE) {
                    canPlace = false;
                    break;
                }

                // Gemiler üst üste gelmesin ve en az 1 kare boşluk bıraksın
                for (let dr = -1; dr <= 1; dr++) {
                    for (let dc = -1; dc <= 1; dc++) {
                        let nr = cr + dr;
                        let nc = cc + dc;
                        if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
                            if (grid[nr][nc].ship !== null) {
                                canPlace = false;
                                break;
                            }
                        }
                    }
                    if (!canPlace) break;
                }
                if (!canPlace) break;

                coords.push({ r: cr, c: cc });
            }

            if (canPlace) {
                coords.forEach(coord => {
                    grid[coord.r][coord.c].ship = cfg.id;
                });
                ships.push({
                    id: cfg.id,
                    name: cfg.name,
                    size: cfg.size,
                    color: cfg.color,
                    coords: coords,
                    hits: 0,
                    sunk: false
                });
                placed = true;
            }
        }
    });

    return { ships, grid };
}

function startAmiralGame(players) {
    const p1 = players[0];
    const p2 = players[1];

    const gameData = {
        tableId: null,
        players: [p1, p2],
        phase: 'SETUP', // 'SETUP' -> 'BATTLE' -> 'GAMEOVER'
        ready: {
            [p1]: false,
            [p2]: false
        },
        ships: {
            [p1]: [],
            [p2]: []
        },
        grids: {
            [p1]: createEmptyGrid(),
            [p2]: createEmptyGrid()
        },
        shots: {
            [p1]: createEmptyGrid(), // p1'in p2'nin alanına yaptığı atışlar
            [p2]: createEmptyGrid()  // p2'nin p1'in alanına yaptığı atışlar
        },
        turnIndex: 0,
        turnTimeout: 30,
        turnStartTime: Date.now(),
        shotSeq: 0,
        lastShotResult: null,
        winner: null,
        gameOver: false,
        spectators: [],
        disconnectedPlayers: {},
        playerProfiles: {},
        stats: {
            [p1]: { shots: 0, hits: 0 },
            [p2]: { shots: 0, hits: 0 }
        }
    };

    // Eğer oyunculardan biri botsa, botun donanmasını otomatik hazırla
    [p1, p2].forEach(pid => {
        if (pid.startsWith('bot_')) {
            const fleet = generateRandomFleet();
            gameData.ships[pid] = fleet.ships;
            gameData.grids[pid] = fleet.grid;
            gameData.ready[pid] = true;
        }
    });

    return gameData;
}

function validateClientFleet(ships) {
    if (!Array.isArray(ships) || ships.length !== SHIPS_CONFIG.length) return null;
    const expectedSizes = SHIPS_CONFIG.map(s => s.size).sort((a, b) => b - a);
    const occupied = new Set();
    const normalizedShips = [];
    const normalizedGrid = createEmptyGrid();
    const freeConfigs = [...SHIPS_CONFIG];

    const sortedInput = [...ships].sort((a, b) => (Array.isArray(b?.coords) ? b.coords.length : 0) - (Array.isArray(a?.coords) ? a.coords.length : 0));

    for (let i = 0; i < SHIPS_CONFIG.length; i++) {
        const s = sortedInput[i];
        const expectedSize = expectedSizes[i];
        if (!s || !Array.isArray(s.coords) || s.coords.length !== expectedSize) return null;

        const coords = [];
        for (const pt of s.coords) {
            if (!pt || !Number.isInteger(pt.r) || !Number.isInteger(pt.c)) return null;
            if (pt.r < 0 || pt.r >= GRID_SIZE || pt.c < 0 || pt.c >= GRID_SIZE) return null;
            const key = `${pt.r},${pt.c}`;
            if (occupied.has(key)) return null;
            occupied.add(key);
            coords.push({ r: pt.r, c: pt.c });
        }

        // Gemi yatay veya dikey bitişik bir çizgi olmalı
        const sameRow = coords.every(p => p.r === coords[0].r);
        const sameCol = coords.every(p => p.c === coords[0].c);
        if (!sameRow && !sameCol) return null;
        const axisVals = coords.map(p => sameRow ? p.c : p.r).sort((a, b) => a - b);
        for (let k = 1; k < axisVals.length; k++) {
            if (axisVals[k] !== axisVals[k - 1] + 1) return null;
        }

        // Kimlik yalnızca bilinen gemilerden ve her biri bir kez: aynı kimlikli iki gemi batırılamaz hale geliyordu
        const sameSize = freeConfigs.filter(c => c.size === expectedSize);
        const cfg = sameSize.find(c => c.id === s.id) || sameSize[0];
        freeConfigs.splice(freeConfigs.indexOf(cfg), 1);
        const shipId = cfg.id;
        normalizedShips.push({
            id: shipId,
            name: cfg.name,
            size: expectedSize,
            color: cfg.color,
            coords,
            hits: 0,
            sunk: false
        });
        for (const pt of coords) {
            normalizedGrid[pt.r][pt.c].ship = shipId;
        }
    }

    return { ships: normalizedShips, grid: normalizedGrid };
}

function setPlayerFleet(gameData, playerId, ships, grid) {
    if (!gameData || gameData.phase !== 'SETUP') return false;

    const validated = validateClientFleet(ships);
    if (validated) {
        gameData.ships[playerId] = validated.ships;
        gameData.grids[playerId] = validated.grid;
    } else {
        const fleet = generateRandomFleet();
        gameData.ships[playerId] = fleet.ships;
        gameData.grids[playerId] = fleet.grid;
    }

    gameData.ready[playerId] = true;

    // Her iki oyuncu da hazırsa doğrudan SAVAŞ evresine geç
    const allReady = gameData.players.every(p => gameData.ready[p] === true);
    if (allReady) {
        gameData.phase = 'BATTLE';
        gameData.turnIndex = (gameData.startingTurnIndex !== undefined) ? gameData.startingTurnIndex : 0;
        gameData.turnStartTime = Date.now();
    }

    return true;
}

function makeAmiralShot(gameData, playerId, r, c) {
    if (gameData.gameOver || gameData.phase !== 'BATTLE') {
        return { success: false, message: "Savaş henüz başlamadı veya bitti." };
    }

    const currentTurnPid = gameData.players[gameData.turnIndex];
    if (playerId !== currentTurnPid) {
        return { success: false, message: "Sıra sizde değil." };
    }

    if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) {
        return { success: false, message: "Geçersiz radar koordinatı." };
    }

    const oppId = gameData.players[1 - gameData.turnIndex];
    const playerShotGrid = gameData.shots[playerId];

    if (playerShotGrid[r][c].fired) {
        return { success: false, message: "Bu kareye zaten daha önce atış yaptınız." };
    }

    playerShotGrid[r][c].fired = true;
    gameData.stats[playerId].shots++;

    const rawShip = gameData.grids[oppId][r][c].ship;
    const oppShipId = (typeof rawShip === 'object' && rawShip !== null) ? rawShip.id : rawShip;
    let hit = false;
    let sunkShip = null;

    if (oppShipId) {
        hit = true;
        playerShotGrid[r][c].hit = true;
        gameData.grids[oppId][r][c].hit = true;
        gameData.stats[playerId].hits++;

        // İlgili geminin hasar durumunu güncelle
        const hitShip = gameData.ships[oppId].find(s => s.id === oppShipId);
        if (hitShip) {
            hitShip.hits = (hitShip.hits || 0) + 1;
            if (hitShip.hits >= hitShip.size) {
                hitShip.sunk = true;
                sunkShip = hitShip;
                if (Array.isArray(hitShip.coords)) {
                    hitShip.coords.forEach(coord => {
                        if (playerShotGrid[coord.r] && playerShotGrid[coord.r][coord.c]) {
                            playerShotGrid[coord.r][coord.c].sunk = true;
                        }
                    });
                } else {
                    playerShotGrid[r][c].sunk = true;
                }
            }
        }

        // Tüm gemiler battı mı kontrol et (4 gemi)
        const allSunk = gameData.ships[oppId].every(s => s.sunk === true);
        if (allSunk) {
            gameData.gameOver = true;
            gameData.winner = playerId;
            gameData.phase = 'GAMEOVER';
        }
    } else {
        playerShotGrid[r][c].miss = true;
        gameData.grids[oppId][r][c].miss = true;
    }

    gameData.shotSeq = (gameData.shotSeq || 0) + 1;
    gameData.lastShotResult = {
        playerId,
        r,
        c,
        hit,
        sunkShip: sunkShip ? { id: sunkShip.id, name: sunkShip.name } : null,
        extraShot: hit && !gameData.gameOver,
        seq: gameData.shotSeq
    };

    if (!gameData.gameOver) {
        // Normal Amiral Battı kuralı: İsabetli atış yapan oyuncu bir atış hakkı daha kazanır (sıra onda kalır).
        // Sıra yalnızca ıska (karavana) durumunda diğer oyuncuya geçer.
        if (!hit) {
            gameData.turnIndex = 1 - gameData.turnIndex;
        }
        gameData.turnStartTime = Date.now();
    }

    return {
        success: true,
        hit,
        sunkShip: sunkShip ? { id: sunkShip.id, name: sunkShip.name } : null,
        extraShot: hit && !gameData.gameOver,
        gameOver: gameData.gameOver,
        winner: gameData.winner
    };
}

function makeAmiralBotMove(gameData, botId) {
    if (gameData.gameOver || gameData.phase !== 'BATTLE') return null;

    const botShots = gameData.shots[botId];
    let target = null;

    // 1. Hedef Avlama Modu: Vurulmuş ama henüz batmamış bir gemi hücresi varsa etrafına ateş et
    const hitCoords = [];
    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            if (botShots[r][c].hit) {
                // Bu koordinat batmış bir gemiye mi ait?
                const oppId = gameData.players.find(p => p !== botId);
                const shipId = gameData.grids[oppId]?.[r]?.[c]?.ship;
                const isSunk = gameData.ships[oppId]?.find(s => s.id === shipId)?.sunk;
                if (!isSunk) {
                    hitCoords.push({ r, c });
                }
            }
        }
    }

    if (hitCoords.length > 0) {
        // Vurulan hücrelerin komşularını kontrol et (Yukarı, Aşağı, Sol, Sağ)
        const deltas = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (let hc of hitCoords) {
            for (let [dr, dc] of deltas) {
                let nr = hc.r + dr;
                let nc = hc.c + dc;
                if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
                    if (!botShots[nr][nc].fired) {
                        target = { r: nr, c: nc };
                        break;
                    }
                }
            }
            if (target) break;
        }
    }

    // 2. Rastgele Tarama Modu: Henüz atış yapılmamış bir kare seç (Dama tahtası paritesi)
    if (!target) {
        const unfired = [];
        for (let r = 0; r < GRID_SIZE; r++) {
            for (let c = 0; c < GRID_SIZE; c++) {
                if (!botShots[r][c].fired) {
                    unfired.push({ r, c });
                }
            }
        }
        if (unfired.length > 0) {
            // Pariteye uygun olanları öncelikle dene (r + c çift olanlar)
            const parity = unfired.filter(u => (u.r + u.c) % 2 === 0);
            const pool = parity.length > 0 ? parity : unfired;
            target = pool[Math.floor(Math.random() * pool.length)];
        }
    }

    if (target) {
        return makeAmiralShot(gameData, botId, target.r, target.c);
    }
    return null;
}

function passTurn(gameData) {
    if (gameData.gameOver || gameData.phase !== 'BATTLE') return;
    const currentTurnPid = gameData.players[gameData.turnIndex];
    makeAmiralBotMove(gameData, currentTurnPid);
}

module.exports = {
    GRID_SIZE,
    SHIPS_CONFIG,
    createEmptyGrid,
    startAmiralGame,
    generateRandomFleet,
    setPlayerFleet,
    makeAmiralShot,
    makeAmiralBotMove,
    passTurn
};
