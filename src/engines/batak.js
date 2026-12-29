// batak.js - 3 Kişilik Gömmeli Batak Motoru (Ortak batakCommon.js tabanlı)
const { createBatakEngine } = require('./batakCommon');

module.exports = createBatakEngine({
    playerCount: 3,
    cardsPerPlayer: 16,
    hiddenCardCount: 4,
    defaultBid: 7,
    minOpeningBid: 8,
    maxBid: 16,
    nonBidderMinTricks: 2,
    hasDiscardPhase: true
});
