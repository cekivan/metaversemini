// batak4.js - 4 Kişilik Normal Batak Motoru (Ortak batakCommon.js tabanlı)
const { createBatakEngine } = require('./batakCommon');

module.exports = createBatakEngine({
    playerCount: 4,
    cardsPerPlayer: 13,
    hiddenCardCount: 0,
    defaultBid: 4,
    minOpeningBid: 4,
    maxBid: 13,
    nonBidderMinTricks: 1,
    hasDiscardPhase: false
});
