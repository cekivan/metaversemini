// src/engines/batakCommon.js - Parametreli Ortak Batak Motoru (3 Kişilik Gömmeli & 4 Kişilik Normal)

const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = {
    '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8,
    '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14
};
const SUIT_ORDER = { '♠': 1, '♥': 2, '♦': 3, '♣': 4 };

function createAndShuffleDeck() {
    const deck = [];
    for (const s of SUITS) {
        for (const v in RANKS) {
            deck.push({ suit: s, value: v });
        }
    }
    // Fisher-Yates karıştırma (eşit olasılıklı dağılım)
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
}

function sortHand(hand) {
    return hand.sort((a, b) => {
        if (SUIT_ORDER[a.suit] !== SUIT_ORDER[b.suit]) {
            return SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit];
        }
        return RANKS[b.value] - RANKS[a.value];
    });
}

function isValidMove(gameData, hand, playedCard, tableCards) {
    const trump = gameData.trump;

    if (tableCards.length === 0) {
        if (playedCard.suit === trump && !gameData.trumpBroken) {
            const hasNonTrump = hand.some(c => c.suit !== trump);
            if (hasNonTrump) return { valid: false, msg: "Koz çıkmadan eli kozla açamazsın!" };
        }
        return { valid: true };
    }

    const ledSuit = tableCards[0].card.suit;
    const highestLedValue = Math.max(...tableCards.filter(tc => tc.card.suit === ledSuit).map(tc => RANKS[tc.card.value]));
    const sameSuitCards = hand.filter(c => c.suit === ledSuit);
    const isTrumped = tableCards.some(tc => tc.card.suit === trump && ledSuit !== trump);

    // 1. Dönen renkten elde varsa
    if (sameSuitCards.length > 0) {
        if (playedCard.suit !== ledSuit) {
            return { valid: false, msg: `Elinde ${ledSuit} varken başka renk atamazsın!` };
        }
        if (!isTrumped) {
            const higherCards = sameSuitCards.filter(c => RANKS[c.value] > highestLedValue);
            if (higherCards.length > 0 && RANKS[playedCard.value] < highestLedValue) {
                return { valid: false, msg: `Elinde daha yüksek bir ${ledSuit} varken küçüğünü atamazsın!` };
            }
        }
        return { valid: true };
    }

    // 2. Dönen renkten elde yoksa
    const hasTrump = hand.some(c => c.suit === trump);
    if (hasTrump) {
        const trumpsOnTable = tableCards.filter(tc => tc.card.suit === trump);
        if (trumpsOnTable.length > 0) {
            const highestTrumpValue = Math.max(...trumpsOnTable.map(tc => RANKS[tc.card.value]));
            const higherTrumpsInHand = hand.filter(c => c.suit === trump && RANKS[c.value] > highestTrumpValue);
            if (higherTrumpsInHand.length > 0) {
                if (playedCard.suit !== trump || RANKS[playedCard.value] < highestTrumpValue) {
                    return { valid: false, msg: "Yerdeki kozdan daha büyük bir koz atmak zorundasın!" };
                }
            }
        } else if (playedCard.suit !== trump) {
            return { valid: false, msg: `Dönen renkten elinde yok. Koz (${trump}) çakmak zorundasın!` };
        }
    }
    return { valid: true };
}

function getTrickWinner(tableCards, trump) {
    let winningCard = tableCards[0];
    for (let i = 1; i < tableCards.length; i++) {
        const card = tableCards[i].card;
        const currentWinner = winningCard.card;
        if (card.suit === trump && currentWinner.suit !== trump) {
            winningCard = tableCards[i];
        } else if (card.suit === currentWinner.suit) {
            if (RANKS[card.value] > RANKS[currentWinner.value]) {
                winningCard = tableCards[i];
            }
        }
    }
    return winningCard.playerId;
}

function createBatakEngine(opts) {
    const {
        playerCount,
        cardsPerPlayer,
        hiddenCardCount = 0,
        defaultBid,
        minOpeningBid,
        maxBid,
        nonBidderMinTricks,
        hasDiscardPhase = false
    } = opts;

    function startBatakGame(players, existingScores = null, roundNumber = 1) {
        const deck = createAndShuffleDeck();
        const numRounds = Math.max(1, Number(roundNumber) || 1);
        const startTurn = (players && players.length > 0) ? (numRounds - 1) % players.length : 0;
        const gameData = {
            phase: 'ihale',
            players: [...players],
            hands: {},
            tableCards: [],
            turnIndex: startTurn,
            forcedPlayerIndex: startTurn,
            bid: { current: defaultBid, highestBidder: null },
            passedPlayers: [],
            trump: null,
            tricksTaken: {},
            starterIndex: startTurn,
            trumpBroken: false,
            scores: existingScores || {},
            roundNumber: numRounds
        };
        if (hiddenCardCount > 0) {
            gameData.hiddenCards = deck.splice(0, hiddenCardCount);
        }

        players.forEach((pid) => {
            gameData.hands[pid] = sortHand(deck.splice(0, cardsPerPlayer));
            gameData.tricksTaken[pid] = 0;
            if (!Number.isFinite(gameData.scores[pid])) gameData.scores[pid] = 0;
        });

        return gameData;
    }

    function handleBid(gameData, playerId, bidValue) {
        if (
            gameData.phase !== 'ihale' ||
            gameData.players[gameData.turnIndex] !== playerId ||
            gameData.passedPlayers.includes(playerId)
        ) {
            return false;
        }

        if (bidValue === 'pas') {
            if (!gameData.passedPlayers.includes(playerId)) {
                gameData.passedPlayers.push(playerId);
            }
        } else {
            if (typeof bidValue === 'string' && /^\d{1,2}$/.test(bidValue)) bidValue = Number(bidValue);
            if (!Number.isInteger(bidValue) || bidValue > maxBid) return false;
            const minAllowedBid = (gameData.bid.highestBidder === null) ? minOpeningBid : gameData.bid.current + 1;
            if (bidValue >= minAllowedBid) {
                gameData.bid.current = bidValue;
                gameData.bid.highestBidder = playerId;
                if (bidValue >= 13) {
                    gameData.phase = 'koz_secimi';
                    gameData.turnIndex = gameData.players.indexOf(playerId);
                    return true;
                }
            } else {
                return false;
            }
        }

        const activePlayers = gameData.players.filter(p => !gameData.passedPlayers.includes(p));

        if (gameData.bid.highestBidder !== null && activePlayers.length <= 1) {
            gameData.phase = 'koz_secimi';
            gameData.turnIndex = gameData.players.indexOf(gameData.bid.highestBidder);
            return true;
        }

        if (gameData.passedPlayers.length >= gameData.players.length) {
            gameData.bid.highestBidder = gameData.players[gameData.forcedPlayerIndex];
            gameData.bid.current = defaultBid;
            gameData.phase = 'koz_secimi';
            gameData.turnIndex = gameData.players.indexOf(gameData.bid.highestBidder);
            return true;
        }

        do {
            gameData.turnIndex = (gameData.turnIndex + 1) % gameData.players.length;
        } while (gameData.passedPlayers.includes(gameData.players[gameData.turnIndex]));

        return true;
    }

    function setTrump(gameData, playerId, suit) {
        if (gameData.phase !== 'koz_secimi' || gameData.bid.highestBidder !== playerId) return false;
        if (!SUITS.includes(suit)) return false;

        gameData.trump = suit;
        if (hasDiscardPhase) {
            gameData.phase = 'gomme';
        } else {
            gameData.phase = 'oyun';
            gameData.starterIndex = gameData.turnIndex;
        }
        return true;
    }

    function discardCards(gameData, playerId, cardIndices) {
        if (!hasDiscardPhase) return false;
        if (gameData.phase !== 'gomme' || gameData.bid.highestBidder !== playerId) return false;
        if (!Array.isArray(cardIndices) || cardIndices.length !== hiddenCardCount) return false;

        const hand = gameData.hands[playerId];
        if (!Array.isArray(hand)) return false;
        const uniqueIdx = new Set(cardIndices.map(i => parseInt(i, 10)));
        if (uniqueIdx.size !== hiddenCardCount) return false;
        for (const idx of uniqueIdx) {
            if (!Number.isInteger(idx) || idx < 0 || idx >= hand.length) return false;
        }

        Array.from(uniqueIdx).sort((a, b) => b - a).forEach(index => {
            hand.splice(index, 1);
        });

        gameData.hands[playerId] = sortHand(hand.concat(gameData.hiddenCards));
        gameData.hiddenCards = [];

        gameData.phase = 'oyun';
        gameData.starterIndex = gameData.turnIndex;
        return true;
    }

    function playCard(gameData, playerId, cardIndex, playerColor) {
        if (
            gameData.phase !== 'oyun' ||
            gameData.players[gameData.turnIndex] !== playerId ||
            gameData.waitingTrickClear ||
            (gameData.tableCards && gameData.tableCards.length >= playerCount)
        ) {
            return { success: false, msg: "Sıra sende değil!" };
        }

        const hand = gameData.hands[playerId];
        const idx = parseInt(cardIndex, 10);
        if (!Array.isArray(hand) || !Number.isInteger(idx) || idx < 0 || idx >= hand.length) {
            return { success: false, msg: "Geçersiz kart seçimi!" };
        }
        const cardToPlay = hand[idx];

        const moveCheck = isValidMove(gameData, hand, cardToPlay, gameData.tableCards);
        if (!moveCheck.valid) return { success: false, msg: moveCheck.msg };

        if (cardToPlay.suit === gameData.trump) gameData.trumpBroken = true;

        hand.splice(idx, 1);
        gameData.tableCards.push({ playerId, playerColor, card: cardToPlay });
        gameData.turnIndex = (gameData.turnIndex + 1) % gameData.players.length;

        let trickWinner = null;
        let roundEnded = false;

        if (gameData.tableCards.length === playerCount) {
            trickWinner = getTrickWinner(gameData.tableCards, gameData.trump);
            gameData.tricksTaken[trickWinner] += 1;
            gameData.turnIndex = gameData.players.indexOf(trickWinner);

            let totalCardsLeft = 0;
            for (const p in gameData.hands) {
                totalCardsLeft += gameData.hands[p].length;
            }

            if (totalCardsLeft === 0) {
                roundEnded = true;
                const bid = gameData.bid.current;
                const bidder = gameData.bid.highestBidder;

                gameData.players.forEach(pid => {
                    const tricks = gameData.tricksTaken[pid];
                    if (pid === bidder) {
                        if (tricks < bid) gameData.scores[pid] -= bid;
                        else gameData.scores[pid] += tricks;
                    } else {
                        if (tricks < nonBidderMinTricks) gameData.scores[pid] -= bid;
                        else gameData.scores[pid] += tricks;
                    }
                });
            }
        }

        return { success: true, trickWinner, roundEnded };
    }

    return { startBatakGame, handleBid, setTrump, discardCards, playCard };
}

module.exports = {
    createBatakEngine,
    createAndShuffleDeck,
    sortHand,
    isValidMove,
    getTrickWinner,
    SUITS,
    RANKS
};
