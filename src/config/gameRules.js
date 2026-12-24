// src/config/gameRules.js - Değiştirilebilir oyun kuralları (tek yerden ayarlanır)

const okey101 = {
    // Bir maçın kaç el süreceği
    totalRounds: 11,

    // Bahisli masada potu kim alır?
    //   'match_champion' : son elin ardından en az cezalı oyuncu / takım
    //   'first_hand'     : bir eli ilk bitiren oyuncu (22.12.2026 öncesi kural)
    potWinner: 'match_champion',

    // Şampiyon taraf tamamen botsa pot ne olur?
    //   'lost'       : pot kimseye ödenmez
    //   'best_human' : en az cezalı gerçek oyuncuya ödenir
    botChampion: 'best_human',

    // Bir eli bitirene verilen sabit ödül (TL)
    handPrize: 25
};

module.exports = { okey101 };
