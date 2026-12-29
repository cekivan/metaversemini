const dataManager = require('../dataManager');
const fatherPetManager = require('../fatherPetManager');
const { checkRateLimit } = require('../utils/securityUtils');
const { canTransferMoney, MIN_TRANSFER_LEVEL, TRANSFER_LEVEL_MESSAGE } = require('../utils/transferRules');
const { getPropDisplayName } = require('../config/catalogs/propNames');
const { registerFriendsAndRadarHandlers } = require('./social/friendsAndRadarHandler');
const { registerProfileAndReportsHandlers } = require('./social/profileAndReportsHandler');

function isZombiePlayer(player) {
    if (!player) return false;
    const costumeId = player.costume || (player.outfit && player.outfit.startsWith('costume_') ? player.outfit : null);
    return /^costume_zombie_[1-3]$/.test(costumeId || '');
}

function registerSocialHandlers(io, socket, players, helpers) {
    const { givePlayerTeaWithTimer, playerTeaTimers, getPlayerDetailedLocation } = helpers;

    // 1. SOHBET MESAJI (50 KARAKTER LİMİTİ & SPAM KORUMASI: 1 SN'DE 3 MESAJ -> 3 SN BEKLEME)
    socket.chatTimestamps = [];
    socket.chatCooldownUntil = 0;

    socket.on('chatMessage', (data) => {
        if (!players[socket.id] || !data) return;

        let rawMsg = typeof data === 'string' ? data : (typeof data.msg === 'string' ? data.msg : '');
        let targetChannel = (typeof data === 'object' && data.channel) ? data.channel : 'room';

        rawMsg = (rawMsg || '').trim();
        if (!rawMsg) return;

        // Slash command kısayolları: /all, /g, /genel => Evrensel Genel Chat; /oda, /o, /room => Oda Sohbeti
        if (rawMsg.startsWith('/all ') || rawMsg.startsWith('/g ') || rawMsg.startsWith('/genel ')) {
            targetChannel = 'all';
            rawMsg = rawMsg.replace(/^\/(all|g|genel)\s+/, '').trim();
        } else if (rawMsg.startsWith('/oda ') || rawMsg.startsWith('/o ') || rawMsg.startsWith('/room ')) {
            targetChannel = 'room';
            rawMsg = rawMsg.replace(/^\/(oda|o|room)\s+/, '').trim();
        }

        if (!rawMsg) return;

        let senderName = players[socket.id].name;
        let senderKey = (dataManager.findUserKey ? dataManager.findUserKey(senderName) : null) || senderName;
        let uData = dataManager.persistentData.users[senderKey];

        // Zeus Yıldırımı Kül Olma Susturma Kontrolü (30 sn hareket ve konuşma engeli)
        const ashedExp = (players[socket.id] && players[socket.id].ashedUntil) || 0;
        if (players[socket.id] && (players[socket.id].isAshed || players[socket.id].isElectrocuted) && ashedExp > Date.now()) {
            let remainingSec = Math.ceil((ashedExp - Date.now()) / 1000);
            socket.emit('chatSpamWarning', {
                message: "⚡💀 Zeus'un Yıldırımıyla çarpılıp kül oldun! Küllerinden doğana kadar konuşamazsın (" + remainingSec + " sn).",
                cooldownRemaining: Math.min(remainingSec, 5)
            });
            return;
        }

        // Jammer (Sinyal Kesici) Susturma Kontrolü (1 dakika boyunca konuşamaz)
        const jammerExp = (players[socket.id] && players[socket.id].jammerExpiresAt) || (uData && uData.jammerExpiresAt) || 0;
        if (jammerExp > Date.now()) {
            let remainingSec = Math.ceil((jammerExp - Date.now()) / 1000);
            let remMin = Math.floor(remainingSec / 60);
            let remSec = remainingSec % 60;
            let timeStr = remMin > 0 ? `${remMin} dk ${remSec} sn` : `${remSec} sn`;
            socket.emit('chatSpamWarning', {
                message: `📡❌ Sinyaliniz kesildi! Jammer etkisi altındasınız, konuşamazsınız (${timeStr}).`,
                cooldownRemaining: Math.min(remainingSec, 5)
            });
            return;
        }

        if (uData && uData.muteExpiresAt) {
            if (Date.now() < uData.muteExpiresAt) {
                let remainingSec = Math.ceil((uData.muteExpiresAt - Date.now()) / 1000);
                let remMin = Math.floor(remainingSec / 60);
                let remSec = remainingSec % 60;
                let timeStr = remMin > 0 ? `${remMin} dakika ${remSec} saniye` : `${remSec} saniye`;
                socket.emit('chatSpamWarning', {
                    message: `🔇 Susturuldunuz! Sebep: ${uData.muteReason || 'Yönetici'}. Kalan süre: ${timeStr}`,
                    cooldownRemaining: Math.min(remMin * 60 + remSec, 5)
                });
                return;
            } else {
                uData.muteExpiresAt = null;
                uData.muteReason = null;
                uData.mutedBy = null;
                dataManager.savePersistentData();
                players[socket.id].isMuted = false;
            }
        }

        const now = Date.now();
        if (socket.chatCooldownUntil && now < socket.chatCooldownUntil) {
            let remain = Math.ceil((socket.chatCooldownUntil - now) / 1000);
            socket.emit('chatSpamWarning', { waitSeconds: remain });
            return;
        }

        socket.chatTimestamps = (socket.chatTimestamps || []).filter(t => now - t < 1000);
        if (socket.chatTimestamps.length >= 3) {
            socket.chatCooldownUntil = now + 3000;
            socket.emit('chatSpamWarning', { waitSeconds: 3 });
            socket.emit('systemMessage', "⚠️ Çok hızlı mesaj gönderiyorsunuz! Lütfen 3 saniye bekleyin.");
            return;
        }
        socket.chatTimestamps.push(now);
        dataManager.markOnboardingStep(senderName, 'greet');

        let cleanMsg = dataManager.sanitizeString(rawMsg, 50); // Maksimum 50 karakter
        let senderRoom = players[socket.id].room;

        // Fısıltı / Özel Mesaj Desteği: /w <nick> <mesaj>, /pm <nick> <mesaj>, /fisilda <nick> <mesaj>
        let whisperMatch = cleanMsg.match(/^\/(?:w|pm|fisilda|msg)\s+([^\s]+)\s+(.+)$/i);
        if (whisperMatch) {
            let targetNick = whisperMatch[1].trim();
            let privText = whisperMatch[2].trim();
            if (privText) {
                let targetSid = null;
                // 1. @sid veya direkt sid ile fısıldama desteği
                let cleanSid = targetNick.startsWith('@') ? targetNick.slice(1) : targetNick;
                if (getOwn(players, cleanSid)) {
                    targetSid = cleanSid;
                }
                // 2. '???' veya 'maskeli' yazılmışsa odadaki maskeli oyuncuyu hedef al
                if (!targetSid && (targetNick === '???' || targetNick.toLowerCase() === 'maskeli')) {
                    for (let sid in players) {
                        if (sid !== socket.id && players[sid]?.room === senderRoom) {
                            let pMasked = !!(players[sid].anonMaskExpiresAt && players[sid].anonMaskExpiresAt > Date.now());
                            if (pMasked) {
                                targetSid = sid;
                                break;
                            }
                        }
                    }
                }
                // 3. Normal kullanıcı adı eşleşmesi
                if (!targetSid) {
                    for (let sid in players) {
                        if (players[sid]?.name && players[sid].name.toLowerCase() === targetNick.toLowerCase()) {
                            targetSid = sid;
                            break;
                        }
                    }
                }
                if (targetSid) {
                    let targetRealName = players[targetSid].name;
                    const senderIsAnon = !!((players[socket.id] && players[socket.id].anonMaskExpiresAt && players[socket.id].anonMaskExpiresAt > Date.now()) || (uData && uData.anonMaskExpiresAt && uData.anonMaskExpiresAt > Date.now()));
                    const targetUKey = (dataManager.findUserKey ? dataManager.findUserKey(targetRealName) : null) || targetRealName;
                    const targetUData = dataManager.persistentData.users[targetUKey];
                    const targetIsAnon = !!((players[targetSid] && players[targetSid].anonMaskExpiresAt && players[targetSid].anonMaskExpiresAt > Date.now()) || (targetUData && targetUData.anonMaskExpiresAt && targetUData.anonMaskExpiresAt > Date.now()));

                    const senderDisplayName = senderIsAnon ? "???" : senderName;
                    const targetDisplayNameForSender = targetIsAnon ? "Kimliği belirsiz şahıs" : targetRealName;

                    // Gönderene göster
                    socket.emit('chatUpdate', {
                        id: socket.id,
                        name: `🔒 [Fısıltı -> ${targetDisplayNameForSender}]`,
                        room: senderRoom,
                        msg: privText,
                        channel: 'whisper'
                    });
                    // Alıcıya ilet
                    if (targetSid !== socket.id) {
                        io.to(targetSid).emit('chatUpdate', {
                            id: socket.id,
                            name: `🔒 [${senderDisplayName} fısıldadı]`,
                            room: players[targetSid].room,
                            msg: privText,
                            channel: 'whisper'
                        });
                    }

                    // Odadaki diğer herkes (ve gönderen) için konuşma baloncuğu göstergesi:
                    // Kullanıcı talebi:
                    // "bu arada x kişisi y kişisine fısıldarken diğerleri oyunda y kişisine fısıldıyor olarak görsün konuşma balonlarını.
                    // aynı şekilde maskeli şahısa fısıldarken kimliği belirsiz şahısa fısıldıyor desin o baloncuk normal gözüksün
                    // maskeli x e fısıldarken X'e fısıldıyor yazsın ve o baloncuk aynı az önce de dediğin gibi hafif koyu bi aurada olsun."
                    function getTurkishDativeSuffix(name) {
                        if (!name) return "'e";
                        const vowels = "aeıioöuüAEIİOÖUÜ";
                        const backVowels = "aıouAIOU";
                        let lastVowel = 'e';
                        for (let i = name.length - 1; i >= 0; i--) {
                            if (vowels.includes(name[i])) {
                                lastVowel = name[i];
                                break;
                            }
                        }
                        return backVowels.includes(lastVowel) ? "'a" : "'e";
                    }

                    const bubbleTargetLabel = targetIsAnon ? "kimliği belirsiz şahısa" : `${targetRealName}${getTurkishDativeSuffix(targetRealName)}`;
                    const whisperBubbleText = `🤫 ${bubbleTargetLabel} fısıldıyor...`;

                    io.to(senderRoom).emit('chatWhisperIndicator', {
                        id: socket.id,
                        senderName: senderDisplayName,
                        targetName: targetDisplayNameForSender,
                        bubbleText: whisperBubbleText,
                        isAnon: senderIsAnon
                    });
                    return;
                } else {
                    socket.emit('systemMessage', `⚠️ ${targetNick} adlı oyuncu şu anda oyunda bulunamadı.`);
                    return;
                }
            }
        }

        // 🧔‍♂️ /baba Komutu: TÜM KULLANICILAR İÇİN "Babayı Tuttu" (Baba Yoldaş Çağırma)
        if (cleanMsg.toLowerCase() === '/baba') {
            fatherPetManager.spawnFatherPet(socket.id);
            socket.emit('systemMessage', "✨ Baban yanında belirdi! 'Babayı tuttun!' 🧔‍♂️");
            return;
        }

        // Geliştirici / Test Kısayolu: /testbaba (Yalnızca Admin - DB rolü doğrulamalı)
        if (cleanMsg === '/testbaba' && players[socket.id] && dataManager.isUserAdmin(players[socket.id].name)) {
            players[socket.id].pendingFatherChoice = true;
            socket.emit('fatherCaughtPrompt', {
                title: "Denizden Baban Çıktı!",
                proverb: "Denizden babam çıksa yerim...",
                description: "Oltana takılan şey bir balık değil... Baban! Ne yapmak istersin?",
                eatReward: 300,
                playerGender: players[socket.id].gender || 'male'
            });
            return;
        }

        players[socket.id].msg = cleanMsg;

        const isAnon = !!((players[socket.id] && players[socket.id].anonMaskExpiresAt && players[socket.id].anonMaskExpiresAt > Date.now()) || (uData && uData.anonMaskExpiresAt && uData.anonMaskExpiresAt > Date.now()));
        const isNeonRed = !!((players[socket.id] && players[socket.id].neonRedNickExpiresAt && players[socket.id].neonRedNickExpiresAt > Date.now()) || (uData && uData.neonRedNickExpiresAt && uData.neonRedNickExpiresAt > Date.now()));
        const chatDisplayName = isAnon ? "???" : senderName;

        if (targetChannel === 'all' || targetChannel === 'global') {
            // TÜM EVRENE (ALL CHAT / GLOBAL) YAYINLA
            io.emit('chatUpdate', {
                id: socket.id,
                name: chatDisplayName,
                room: senderRoom,
                msg: cleanMsg,
                channel: 'all',
                isAnon: isAnon,
                isNeonRed: isNeonRed
            });
        } else {
            // YALNIZCA ODAYA (ROOM CHAT) YAYINLA
            io.to(senderRoom).emit('chatUpdate', {
                id: socket.id,
                name: chatDisplayName,
                room: senderRoom,
                msg: cleanMsg,
                channel: 'room',
                isAnon: isAnon,
                isNeonRed: isNeonRed
            });
        }

        setTimeout(() => {
            if (players[socket.id] && players[socket.id].msg === cleanMsg) {
                players[socket.id].msg = "";
            }
        }, 5000);
    });

    // 1.1 HIZLI EMOJİ BALONCUĞU TEPKİSİ
    socket.on('playerEmoji', (emoji) => {
        if (!players[socket.id] || !emoji) return;
        if (players[socket.id].isAshed || players[socket.id].isElectrocuted) return;
        if (!checkRateLimit(socket, 'playerEmoji', 5, 2000)) return;
        const validEmojis = ['😂', '😡', '❤️', '👋', '🎉', '😎', '☕', '🔥'];
        if (!validEmojis.includes(emoji)) return;
        dataManager.markOnboardingStep(players[socket.id].name, 'greet');
        io.to(players[socket.id].room).emit('playerEmojiUpdate', {
            id: socket.id,
            emoji: emoji
        });
    });

    // 2. SOSYAL EYLEMLER (EL SALLAMA, DANS, ALKIŞ, ÇAY İÇME, OTURMA)
    socket.on('playerAction', (actionData) => {
        if (!players[socket.id]) return;
        if (players[socket.id].isAshed || players[socket.id].isElectrocuted) return;
        if (!checkRateLimit(socket, 'playerAction', 8, 2000)) return;

        if (!actionData || !actionData.action || actionData.action === 'stand') {
            players[socket.id].action = null;
            io.to(players[socket.id].room).emit('playerActionUpdate', {
                id: socket.id,
                action: null,
                hasTea: players[socket.id].hasTea
            });
            return;
        }

        // Eylem adı herkese yayınlanır: yalnızca kısa ve düz adlar kabul edilir
        if (typeof actionData.action !== 'string' || !/^[a-z0-9_]{1,24}$/i.test(actionData.action)) return;

        if (actionData.action === 'tea') {
            let username = players[socket.id].name;
            let userData = dataManager.persistentData.users[dataManager.findUserKey(username) || username];
            if (userData) {
                if (!(userData.money >= 10)) {
                    socket.emit('gameError', "Çay 10 TL! Yetersiz bakiye.");
                    return;
                }
                userData.money -= 10;
                players[socket.id].money = userData.money;
                dataManager.savePersistentData();
                socket.emit('moneyUpdate', userData.money);
            }
            players[socket.id].action = 'tea';
            givePlayerTeaWithTimer(socket.id, username, 300000);
            socket.emit('systemMessage', "☕ Çay Ocağı'ndan taze tavşan kanı çay aldın (-10 TL). Afiyet olsun! (5 dakika elinde)");
            return;
        }

        players[socket.id].action = actionData.action;
        io.to(players[socket.id].room).emit('playerActionUpdate', {
            id: socket.id,
            action: actionData.action,
            hasTea: players[socket.id].hasTea
        });

        // 'tea', 'sitting', 'sit_floor' ve 'afk' dışındaki eylemler (dans, el sallama, alkış) 3.5 sn sonra normale döner
        if (actionData.action !== 'tea' && actionData.action !== 'sitting' && actionData.action !== 'sit_floor' && actionData.action !== 'afk') {
            setTimeout(() => {
                if (players[socket.id] && players[socket.id].action === actionData.action) {
                    players[socket.id].action = null;
                    io.to(players[socket.id].room).emit('playerActionUpdate', { id: socket.id, action: null, hasTea: players[socket.id].hasTea });
                }
            }, 3500);
        }
    });

    socket.on('zombieAttack', () => {
        const attacker = players[socket.id];
        const now = Date.now();
        if (!attacker || !isZombiePlayer(attacker) || attacker.zombieStunnedUntil > now) return;
        if (now - (attacker.lastZombieAttackAt || 0) < 650) return;
        attacker.lastZombieAttackAt = now;
        attacker.zombieAnimation = 'attack';
        attacker.zombieAnimationStartedAt = now;
        attacker.zombieAnimationUntil = now + 700;

        let targetId = null;
        let nearestDistance = 58;
        for (const [candidateId, candidate] of Object.entries(players)) {
            if (candidateId === socket.id || !candidate || candidate.room !== attacker.room || !isZombiePlayer(candidate)) continue;
            if (candidate.zombieStunnedUntil > now) continue;
            const distance = Math.hypot((candidate.x || 0) - (attacker.x || 0), (candidate.y || 0) - (attacker.y || 0));
            if (distance <= nearestDistance) {
                nearestDistance = distance;
                targetId = candidateId;
            }
        }

        if (targetId) {
            const target = players[targetId];
            if (target.zombieStunnedUntil && target.zombieStunnedUntil <= now) target.zombieHits = 0;
            target.zombieHits = (target.zombieHits || 0) + 1;
            target.zombieAnimation = 'hurt';
            target.zombieAnimationStartedAt = now;
            target.zombieAnimationUntil = now + 675;
            if (target.zombieHits >= 5) {
                target.zombieStunnedUntil = now + 15000;
                target.isMoving = false;
                target.isSprinting = false;
                target.vx = 0;
                target.vy = 0;
            }
            io.to(attacker.room).emit('zombieAnimationUpdate', {
                id: targetId,
                animation: target.zombieAnimation,
                animationStartedAt: target.zombieAnimationStartedAt,
                animationUntil: target.zombieAnimationUntil,
                stunnedUntil: target.zombieStunnedUntil || 0,
                hits: target.zombieHits
            });
            if (target.zombieStunnedUntil > now) {
                io.to(attacker.room).emit('playerMoved', {
                    id: targetId,
                    x: target.x,
                    y: target.y,
                    isMoving: false,
                    isSprinting: false,
                    facing: target.facing || 'down'
                });
            }
        }

        io.to(attacker.room).emit('zombieAnimationUpdate', {
            id: socket.id,
            animation: 'attack',
            animationStartedAt: attacker.zombieAnimationStartedAt,
            animationUntil: attacker.zombieAnimationUntil,
            stunnedUntil: attacker.zombieStunnedUntil || 0,
            hits: attacker.zombieHits || 0
        });
    });

    // 3. ÇAY ISMARLAMA
    socket.on('buyTeaForPlayer', (data) => {
        if (!players[socket.id] || !data || !data.targetId) return;
        if (!checkRateLimit(socket, 'buyTea', 3, 2000)) return;
        let sender = players[socket.id];
        let target = getOwn(players, data.targetId);
        if (!target) return;

        let senderKey = (dataManager.findUserKey ? dataManager.findUserKey(sender.name) : null) || sender.name;
        let senderData = dataManager.persistentData.users[senderKey];
        if (!senderData || !(senderData.money >= 10)) {
            socket.emit('gameError', "Çay ısmarlamak için en az 10 TL gerekiyor! Bakiyeniz yetersiz.");
            return;
        }

        senderData.money -= 10;
        sender.money = senderData.money;
        dataManager.savePersistentData();

        socket.emit('moneyUpdate', senderData.money);
        givePlayerTeaWithTimer(data.targetId, target.name, 300000);

        io.to(data.targetId).emit('teaGiftReceived', { from: sender.name });
        io.to(data.targetId).emit('systemMessage', `☕ ${sender.name} sana sıcacık tavşan kanı bir çay ısmarladı! (5 dakika elinde).`);
        socket.emit('systemMessage', `☕ ${target.name} oyuncusuna çay ısmarladın (-10 TL).`);
    });

    // 4. PARA TRANSFERİ
    socket.on('sendMoney', (data) => {
        if (!players[socket.id] || !data || !data.targetUsername) return;
        if (!checkRateLimit(socket, 'sendMoney', 3, 2000)) return;
        let sender = players[socket.id];
        let senderKey = (dataManager.findUserKey ? dataManager.findUserKey(sender.name) : null) || sender.name;
        let senderData = dataManager.persistentData.users[senderKey];
        if (typeof data.targetUsername !== 'string') return;
        let targetUser = dataManager.sanitizeString(data.targetUsername, 30);
        let amount = dataManager.sanitizeAmount(data.amount, 1, 100000000);

        if (amount === null) {
            socket.emit('gameError', "Geçerli bir para miktarı giriniz!");
            return;
        }
        if (sender.name.toLowerCase() === targetUser.toLowerCase()) {
            socket.emit('gameError', "Kendinize para gönderemezsiniz!");
            return;
        }

        // Bot / Multi-Hesap Sifon Engeli: en az 3. seviye (hesap yaşına bakılmaz)
        if (!canTransferMoney(senderData)) {
            socket.emit('gameError', `💸 ${TRANSFER_LEVEL_MESSAGE}`);
            return;
        }

        const senderMoney = Number.isFinite(Number(senderData?.money)) ? Number(senderData.money) : 0;
        if (!senderData || senderMoney < amount) {
            socket.emit('gameError', `Yetersiz bakiye! Bakiyeniz: ${senderMoney} TL.`);
            return;
        }

        let targetKey = dataManager.findUserKey(targetUser);
        if (!targetKey || !dataManager.persistentData.users[targetKey]) {
            socket.emit('gameError', "Böyle bir oyuncu bulunamadı!");
            return;
        }

        senderData.money = senderMoney - amount;
        sender.money = senderData.money;
        const targetCurMoney = Number.isFinite(Number(dataManager.persistentData.users[targetKey].money)) ? Number(dataManager.persistentData.users[targetKey].money) : 0;
        dataManager.persistentData.users[targetKey].money = targetCurMoney + amount;
        dataManager.savePersistentData();

        socket.emit('moneyUpdate', senderData.money);
        socket.emit('systemMessage', `💸 ${targetKey} kullanıcısına ${amount} TL gönderdin.`);

        for (let sid in players) {
            if (players[sid]?.name && players[sid].name.toLowerCase() === targetKey.toLowerCase()) {
                players[sid].money = dataManager.persistentData.users[targetKey].money;
                io.to(sid).emit('moneyUpdate', players[sid].money);
                io.to(sid).emit('moneyGiftReceived', { from: sender.name, amount: amount });
                io.to(sid).emit('systemMessage', `💸 ${sender.name} sana ${amount} TL gönderdi! (Yeni Bakiyen: ${players[sid].money} TL)`);
            }
        }
    });

    // 5. EŞYA KUŞANMA (EQUIP PROP)
    socket.on('equipPropItem', (data) => {
        if (!players[socket.id] || !data) return;
        let itemKey = data.itemKey || data.propId || data.propKey || '';
        if (!itemKey || typeof itemKey !== 'string') return;
        let username = players[socket.id].name;
        let uKey = (dataManager.findUserKey ? dataManager.findUserKey(username) : null) || username;
        let userData = dataManager.persistentData.users[uKey];
        if (!userData) return;
        let propId = itemKey.replace('props_', '');

        if (propId === 'izbandut' || propId === 'pet_izbandut') {
            socket.emit('gameError', 'İzbandut koruma el aksesuarı değildir, çantanızdan veya Tekin\'den çağırabilirsiniz!');
            return;
        }
        if (propId === 'doberman' || propId === 'pet_doberman') {
            socket.emit('gameError', 'Doberman el aksesuarı değildir, çantanızdan veya Tekin\'den çağırabilirsiniz!');
            return;
        }
        if (propId === 'anon_mask') {
            socket.emit('gameError', 'Maskeyi takıp çıkarmak için çantadaki maske ikonuna tıklayın!');
            return;
        }

        if (itemKey === 'props_none' || propId === 'none') {
            userData.avatar.heldItem = 'none';
            players[socket.id].heldItem = 'none';
            if (players[socket.id].hasTea) players[socket.id].hasTea = false;
            if (playerTeaTimers && playerTeaTimers[socket.id]) {
                clearTimeout(playerTeaTimers[socket.id]);
                delete playerTeaTimers[socket.id];
            }
            userData.teaExpiresAt = null;
            socket.emit('systemMessage', "✋ Elindeki eşyayı bıraktın.");
        } else {
            // Eğer oyuncu zaten bu eşyayı elinde tutuyorsa, doğrudan elden bırakılır
            if (userData.avatar.heldItem === propId) {
                userData.avatar.heldItem = 'none';
                players[socket.id].heldItem = 'none';
                if (players[socket.id].hasTea) players[socket.id].hasTea = false;
                if (playerTeaTimers && playerTeaTimers[socket.id]) {
                    clearTimeout(playerTeaTimers[socket.id]);
                    delete playerTeaTimers[socket.id];
                }
                userData.teaExpiresAt = null;
                socket.emit('systemMessage', `✋ ${getPropDisplayName(propId)} eşyasını çantana kaldırdın.`);
            } else {
                if (!userData.propInventory || !(getOwn(userData.propInventory, itemKey) > 0)) {
                    socket.emit('gameError', "Bu eşyaya çantanızda sahip değilsiniz!");
                    return;
                }
                if (propId === 'cay') {
                    givePlayerTeaWithTimer(socket.id, username, 300000);
                    socket.emit('systemMessage', "☕ Çayını eline aldın! (5 dakika süreli)");
                    return;
                }
                userData.avatar.heldItem = propId;
                players[socket.id].heldItem = propId;
                socket.emit('systemMessage', `🖐️ ${getPropDisplayName(propId)} eşyasını eline aldın.`);
            }
        }
        dataManager.savePersistentData();
        socket.emit('wardrobeUpdate', { avatar: userData.avatar, inventory: userData.inventory });
        socket.emit('propInventoryUpdate', userData.propInventory || {});
        io.to(players[socket.id].room).emit('playerAvatarChange', {
            id: socket.id,
            avatar: userData.avatar,
            heldItem: players[socket.id].heldItem
        });
    });

    // 6. EŞYA HEDİYE ETME (GIFT PROP)
    socket.on('giftPropItem', (data) => {
        if (!players[socket.id] || !data || !data.targetUsername || !data.itemKey) return;
        if (!checkRateLimit(socket, 'giftProp', 3, 2000)) return;
        let sender = players[socket.id];
        let senderKey = (dataManager.findUserKey ? dataManager.findUserKey(sender.name) : null) || sender.name;
        let senderData = dataManager.persistentData.users[senderKey];
        if (!senderData || typeof data.targetUsername !== 'string' || typeof data.itemKey !== 'string') return;
        let targetUser = dataManager.sanitizeString(data.targetUsername, 30);
        let itemKey = data.itemKey;
        let propId = itemKey.replace('props_', '');
        let propDisplayName = getPropDisplayName(propId);

        if (sender.name.toLowerCase() === targetUser.toLowerCase()) {
            socket.emit('gameError', "Kendinize eşya hediye edemezsiniz!");
            return;
        }

        // Eşya hediyesi de değer aktarımıdır: para transferiyle aynı seviye kuralı
        if (!canTransferMoney(senderData)) {
            socket.emit('gameError', `🎁 Eşya hediye etmek için en az ${MIN_TRANSFER_LEVEL}. seviye olmalısın.`);
            return;
        }

        if (!itemKey.startsWith('props_') || itemKey === 'props_none') {
            socket.emit('gameError', "Sadece elde taşınabilen aksesuarlar hediye edilebilir!");
            return;
        }

        const NON_GIFTABLE_ITEMS = [
            'props_pet_izbandut', 'props_izbandut', 'izbandut',
            'props_pet_doberman', 'props_doberman', 'doberman',
            'props_jammer', 'jammer',
            'props_mug_knife', 'props_gasp_bicagi', 'mug_knife',
            'props_zeus_yildirimi', 'zeus_yildirimi',
            'props_anon_mask', 'anon_mask'
        ];
        if (NON_GIFTABLE_ITEMS.includes(itemKey) || NON_GIFTABLE_ITEMS.includes(propId)) {
            socket.emit('gameError', "Özel VIP ve Karaborsa eşyaları (Koruma, Doberman, Jammer, Bıçak, Yıldırım, Maske) hediye edilemez!");
            return;
        }
        if (!senderData.propInventory || !senderData.propInventory[itemKey] || senderData.propInventory[itemKey] <= 0) {
            socket.emit('gameError', "Bu eşyaya çantanızda sahip değilsiniz!");
            return;
        }
        let targetKey = dataManager.findUserKey(targetUser);
        if (!targetKey || !dataManager.persistentData.users[targetKey]) {
            socket.emit('gameError', "Kullanıcı bulunamadı!");
            return;
        }

        senderData.propInventory[itemKey] -= 1;
        let remaining = senderData.propInventory[itemKey];
        if (remaining <= 0) {
            delete senderData.propInventory[itemKey];
            senderData.inventory = senderData.inventory.filter(k => k !== itemKey);
            if (senderData.avatar.heldItem === propId) {
                senderData.avatar.heldItem = 'none';
                sender.heldItem = 'none';
            }
        }

        let targetData = dataManager.persistentData.users[targetKey];
        if (!targetData.propInventory) targetData.propInventory = {};
        targetData.propInventory[itemKey] = (targetData.propInventory[itemKey] || 0) + 1;
        if (!targetData.inventory) targetData.inventory = [];
        if (!targetData.inventory.includes(itemKey)) targetData.inventory.push(itemKey);

        dataManager.savePersistentData();

        socket.emit('propInventoryUpdate', senderData.propInventory);
        socket.emit('wardrobeUpdate', { avatar: senderData.avatar, inventory: senderData.inventory });
        io.to(sender.room).emit('playerAvatarChange', { id: socket.id, avatar: senderData.avatar, heldItem: sender.heldItem });
        socket.emit('systemMessage', `🎁 ${targetKey} oyuncusuna 1 adet ${propDisplayName} hediye ettiniz!`);

        for (let sid in players) {
            if (players[sid]?.name && players[sid].name.toLowerCase() === targetKey.toLowerCase()) {
                io.to(sid).emit('propInventoryUpdate', targetData.propInventory);
                io.to(sid).emit('wardrobeUpdate', { avatar: targetData.avatar, inventory: targetData.inventory });
                io.to(sid).emit('propGiftReceived', { from: sender.name, itemKey: itemKey });
                io.to(sid).emit('systemMessage', `🎁 ${sender.name} sana 1 adet ${propDisplayName} hediye etti!`);
            }
        }
    });

    // 7–11.5: Arkadaşlık, Çevrimiçi Oyuncular & Canlı Dünya Radarı (Modüler Alt-Handler)
    registerFriendsAndRadarHandlers(io, socket, players, helpers);

    // 12–14: Profil Detayları, Motto, Ruh Hali, Panel, Beğeni & Şikayet (Modüler Alt-Handler)
    registerProfileAndReportsHandlers(io, socket, players);
}

module.exports = { registerSocialHandlers };
