// src/handlers/economy/questsAndLeaderboardHandler.js - Liderlik Tablosu, Günlük Görevler & Hoş Geldin Rehberi
const dataManager = require('../../dataManager');
const { checkRateLimit } = require('../../utils/securityUtils');

function registerQuestsAndLeaderboardHandlers(io, socket, players) {
    // 4. LİDERLİK TABLOSU
    socket.on('getLeaderboard', () => {
        if (!checkRateLimit(socket, 'getLeaderboard', 6, 3000)) return;
        const isHuman = (name) => name && !name.startsWith('🤖') && !name.startsWith('bot_') && !name.includes('🤖') && !name.toLowerCase().includes('dayı') && !name.toLowerCase().includes('ismail') && !name.toLowerCase().includes('emmi');

        const lb = dataManager.persistentData.leaderboard || {};
        const topBy = (map, field) => Object.entries(map || {})
            .filter(([name]) => isHuman(name))
            .map(([name, val]) => ({ name, [field]: val }))
            .sort((a, b) => b[field] - a[field])
            .slice(0, 5);

        socket.emit('leaderboardData', {
            billiard: topBy(lb.billiard, 'wins'),
            batak: topBy(lb.batak, 'score'),
            tavla: topBy(lb.tavla, 'wins'),
            okey101: topBy(lb.okey101, 'wins'),
            chess: topBy(lb.chess, 'wins')
        });
    });

    // 6. GÜNLÜK GÖREVLER (DAILY QUESTS)
    socket.on('getDailyQuests', async () => {
        try {
            if (!players[socket.id]) return;
            const username = players[socket.id].name;
            const quests = await dataManager.getUserDailyQuests(username);
            socket.emit('dailyQuestsData', quests);
        } catch (err) {
            console.error('[Economy] getDailyQuests hatası:', err);
        }
    });

    socket.on('claimDailyQuest', async (questId) => {
        if (!players[socket.id] || !questId) return;
        if (!checkRateLimit(socket, 'claimDailyQuest', 5, 3000)) return;
        const username = players[socket.id].name;
        let res;
        try {
            res = await dataManager.claimQuestReward(username, questId);
        } catch (err) {
            console.error('[Economy] claimDailyQuest hatası:', err);
            return;
        }
        if (res.success) {
            if (players[socket.id]) players[socket.id].money = res.newMoney;
            socket.emit('moneyUpdate', res.newMoney);
            socket.emit('dailyQuestsData', res.quests);
            socket.emit('systemMessage', res.msg);
        } else {
            socket.emit('gameError', res.msg);
        }
    });

    // 6.5 HOŞ GELDİN REHBERİ (Tek Seferlik Sunucu Doğrulamalı +250 TL Ödül)
    socket.on('getOnboardingStatus', () => {
        if (!players[socket.id]) return;
        const status = dataManager.getOnboardingStatus(players[socket.id].name);
        socket.emit('onboardingStatusData', status);
    });

    socket.on('onboardingStyleOpened', () => {
        if (!players[socket.id]) return;
        if (!checkRateLimit(socket, 'onboardingStyleOpened', 5, 5000)) return;
        dataManager.markOnboardingStep(players[socket.id].name, 'style');
    });

    socket.on('claimOnboardingReward', async () => {
        if (!players[socket.id]) return;
        if (!checkRateLimit(socket, 'claimOnboardingReward', 3, 5000)) return;
        const username = players[socket.id].name;
        let res;
        try {
            res = await dataManager.claimOnboardingReward(username);
        } catch (err) {
            console.error('[Economy] claimOnboardingReward hatası:', err);
            return;
        }
        if (res.success) {
            if (players[socket.id]) players[socket.id].money = res.newMoney;
            socket.emit('moneyUpdate', res.newMoney);
            socket.emit('onboardingStatusData', { claimed: true, reward: res.reward });
            socket.emit('onboardingRewardResult', res);
        } else {
            socket.emit('onboardingRewardResult', res);
        }
    });
}

module.exports = { registerQuestsAndLeaderboardHandlers };
