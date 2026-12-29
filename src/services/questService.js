// src/services/questService.js - Günlük Görevler & Hoş Geldin Rehberi Servisi
const mongoose = require('mongoose');
const config = require('../config');
const User = require('../models/User');

function getTodayDateString() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const DEFAULT_DAILY_QUESTS_DEF = [
    { id: 'okey101_play', title: '🀄 101 Okey Partisi', desc: "101 Okey masasında 1 el tamamla", target: 1, reward: config.DAILY_QUEST_REWARDS.okey101_play },
    { id: 'batak_play', title: '🃏 Koz Batak Ustası', desc: "Batak masasında 1 el tamamla", target: 1, reward: config.DAILY_QUEST_REWARDS.batak_play },
    { id: 'tavla_play', title: '🎲 Tavla Mücadelesi', desc: "Tavla masasında 1 oyun tamamla", target: 1, reward: config.DAILY_QUEST_REWARDS.tavla_play },
    { id: 'drink_tea', title: '☕ Tavşan Kanlı Çay', desc: "Kıraathane çay ocağından taze çay iç", target: 1, reward: config.DAILY_QUEST_REWARDS.drink_tea },
    { id: 'go_fishing', title: '🎣 Göl Kenarı Balıkçısı', desc: "Göl kenarında 1 kez olta atıp balık tut", target: 1, reward: config.DAILY_QUEST_REWARDS.go_fishing }
];

const ONBOARDING_REWARD_TL = 250;
const ONBOARDING_STEP_KEYS = ['greet', 'style', 'explore'];

function readOnboardingSteps(uData) {
    const saved = (uData && uData.onboardingSteps) || {};
    return Object.fromEntries(ONBOARDING_STEP_KEYS.map(k => [k, saved[k] === true]));
}

function createQuestService({ persistentData, findUserKey, saveUserData, serverContext }) {
    const claimLocks = new Set();

    async function getUserDailyQuests(username) {
        const uKey = findUserKey(username) || username;
        let uData = persistentData.users[uKey];

        if (!uData && mongoose.connection.readyState === 1) {
            const dbU = await User.findByUsername(username);
            if (dbU) {
                uData = dbU.toObject ? dbU.toObject() : dbU;
                persistentData.users[uData.username] = uData;
            }
        }

        if (!uData) return [];
        const today = getTodayDateString();

        if (!uData.dailyQuests || uData.dailyQuests.date !== today) {
            uData.dailyQuests = {
                date: today,
                quests: DEFAULT_DAILY_QUESTS_DEF.map(q => ({
                    id: q.id,
                    title: q.title,
                    desc: q.desc,
                    target: q.target,
                    reward: q.reward,
                    current: 0,
                    claimed: false
                }))
            };
            await saveUserData(uKey, { dailyQuests: uData.dailyQuests });
        } else {
            let rewardsUpdated = false;
            for (const quest of uData.dailyQuests.quests) {
                const definition = DEFAULT_DAILY_QUESTS_DEF.find(q => q.id === quest.id);
                if (definition && quest.reward !== definition.reward) {
                    quest.reward = definition.reward;
                    rewardsUpdated = true;
                }
            }
            if (rewardsUpdated) {
                await saveUserData(uKey, { dailyQuests: uData.dailyQuests });
            }
        }

        return uData.dailyQuests.quests;
    }

    async function recordQuestProgress(username, questId, amount = 1) {
        try {
            const uKey = findUserKey(username) || username;
            let uData = persistentData.users[uKey];
            if (!uData) return null;
            const quests = await getUserDailyQuests(uKey);
            const quest = quests.find(q => q.id === questId);
            if (!quest) return null;

            if (quest.current < quest.target) {
                quest.current = Math.min(quest.target, quest.current + amount);
                await saveUserData(uKey, { dailyQuests: uData.dailyQuests });

                // Paket C2: Görev ilerlediği an oyuncunun ekranındaki Aktif Görev Hapını anında güncelle!
                try {
                    if (serverContext.players && serverContext.io && serverContext.io.sockets && serverContext.io.sockets.sockets) {
                        for (const sId in serverContext.players) {
                            const p = serverContext.players[sId];
                            if (p && p.name && p.name.toLowerCase() === uKey.toLowerCase()) {
                                const sock = serverContext.io.sockets.sockets.get(sId);
                                if (sock) sock.emit('dailyQuestsData', uData.dailyQuests.quests);
                                break;
                            }
                        }
                    }
                } catch (_) {}

                return quest;
            }
            return null;
        } catch (err) {
            console.error('[QUEST PROGRESS ERROR]:', err && err.message ? err.message : err);
            return null;
        }
    }

    // Rehber adımını sunucuda işaretler. greet ve explore gerçek sohbet/oda olaylarından,
    // style istemcinin dolabı açtığını bildirmesinden gelir (dolap sunucuya istek göndermez).
    function markOnboardingStep(username, step) {
        if (!ONBOARDING_STEP_KEYS.includes(step)) return false;
        const uKey = findUserKey(username);
        const uData = uKey ? persistentData.users[uKey] : null;
        if (!uData || uData.onboardingClaimed) return false;
        const steps = readOnboardingSteps(uData);
        if (steps[step]) return false;
        steps[step] = true;
        uData.onboardingSteps = steps;
        return true;
    }

    function getOnboardingStatus(username) {
        const uKey = findUserKey(username) || username;
        const uData = persistentData.users[uKey];
        return {
            claimed: !!(uData && uData.onboardingClaimed),
            reward: ONBOARDING_REWARD_TL,
            steps: readOnboardingSteps(uData)
        };
    }

    async function claimOnboardingReward(username) {
        const uKey = findUserKey(username) || username;
        const lockKey = `onb:${String(uKey).toLowerCase()}`;
        if (claimLocks.has(lockKey)) {
            return { success: false, msg: "İşlem zaten sürüyor, lütfen bekleyin." };
        }
        claimLocks.add(lockKey);
        try {
            const uData = persistentData.users[uKey];
            if (!uData) return { success: false, msg: "Kullanıcı bulunamadı!" };
            if (uData.onboardingClaimed) {
                return { success: false, alreadyClaimed: true, msg: "Hoş geldin ödülünü zaten aldın!" };
            }
            const steps = readOnboardingSteps(uData);
            if (!ONBOARDING_STEP_KEYS.every(k => steps[k])) {
                return { success: false, steps, msg: "Önce hoş geldin adımlarını tamamlamalısın!" };
            }
            uData.onboardingClaimed = true;
            const curMoney = Number.isFinite(Number(uData.money)) ? Number(uData.money) : 0;
            uData.money = curMoney + ONBOARDING_REWARD_TL;
            await saveUserData(uKey, { money: uData.money, onboardingClaimed: true });
            return {
                success: true,
                reward: ONBOARDING_REWARD_TL,
                newMoney: uData.money,
                msg: `🎉 Hoş geldin rehberi tamamlandı! +${ONBOARDING_REWARD_TL} TL hesabına eklendi!`
            };
        } finally {
            claimLocks.delete(lockKey);
        }
    }

    async function claimQuestReward(username, questId) {
        const uKey = findUserKey(username) || username;
        const lockKey = `q:${String(uKey).toLowerCase()}:${questId}`;
        if (claimLocks.has(lockKey)) {
            return { success: false, msg: "İşlem zaten sürüyor, lütfen bekleyin." };
        }
        claimLocks.add(lockKey);
        try {
            let uData = persistentData.users[uKey];
            if (!uData) return { success: false, msg: "Kullanıcı bulunamadı!" };
            const quests = await getUserDailyQuests(uKey);
            const quest = quests.find(q => q.id === questId);

            if (!quest) return { success: false, msg: "Görev bulunamadı!" };
            if (quest.current < quest.target) return { success: false, msg: "Bu görevi henüz tamamlamadınız!" };
            if (quest.claimed) return { success: false, msg: "Bu görevin ödülünü zaten aldınız!" };

            quest.claimed = true;
            const curMoney = Number.isFinite(Number(uData.money)) ? Number(uData.money) : 0;
            uData.money = curMoney + quest.reward;
            await saveUserData(uKey, { money: uData.money, dailyQuests: uData.dailyQuests });

            return {
                success: true,
                reward: quest.reward,
                newMoney: uData.money,
                quests: uData.dailyQuests.quests,
                msg: `🎉 Tebrikler! "${quest.title}" görevinden ${quest.reward} TL kazandınız!`
            };
        } finally {
            claimLocks.delete(lockKey);
        }
    }

    return {
        getUserDailyQuests,
        recordQuestProgress,
        claimQuestReward,
        getOnboardingStatus,
        markOnboardingStep,
        claimOnboardingReward
    };
}

module.exports = {
    createQuestService,
    DEFAULT_DAILY_QUESTS_DEF,
    ONBOARDING_REWARD_TL,
    ONBOARDING_STEP_KEYS
};
