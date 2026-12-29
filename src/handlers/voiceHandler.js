// src/handlers/voiceHandler.js - WebRTC Tabanlı Masa İçi Sesli Sohbet (Peer-to-Peer Voice Chat) Sinyal Yöneticisi
const { checkRateLimit } = require('../utils/securityUtils');

const voiceRooms = Object.create(null); // tableId -> Set of socketId

function isValidVoiceTableId(tableId) {
    return typeof tableId === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(tableId);
}

function shareVoiceRoom(sidA, sidB) {
    for (const tid in voiceRooms) {
        if (voiceRooms[tid].has(sidA) && voiceRooms[tid].has(sidB)) return true;
    }
    return false;
}

function registerVoiceHandlers(io, socket, players) {

    // 1. Masanın Sesli Sohbet Kanalına Katılma
    socket.on('voiceJoinRoom', (data) => {
        if (!players[socket.id] || !data || !isValidVoiceTableId(data.tableId)) return;
        if (!checkRateLimit(socket, 'voiceJoinRoom', 5, 3000)) return;

        // Jammer Sinyal Kesici Kontrolü
        if (players[socket.id]?.jammerExpiresAt && players[socket.id].jammerExpiresAt > Date.now()) {
            let remain = Math.ceil((players[socket.id].jammerExpiresAt - Date.now()) / 1000);
            socket.emit('systemMessage', "📡❌ Sinyaliniz kesildi! Jammer etkisi altındayken sesli sohbete katılamazsınız (" + remain + " sn).");
            return;
        }

        let tableId = data.tableId;
        let roomKey = `voice_${tableId}`;

        if (!voiceRooms[tableId]) {
            voiceRooms[tableId] = new Set();
        }

        let existingPeers = Array.from(voiceRooms[tableId]).filter(id => id !== socket.id);

        voiceRooms[tableId].add(socket.id);
        socket.join(roomKey);

        let myName = players[socket.id]?.name || "Oyuncu";

        // Mevcut odadaki kişilerin listesini yeni bağlanana gönder
        socket.emit('voicePeersList', {
            tableId: tableId,
            peers: existingPeers.map(pid => ({
                socketId: pid,
                username: players[pid]?.name || "Oyuncu"
            }))
        });

        // Diğer odadaki kişilere yeni oyuncunun bağlandığını bildir
        socket.to(roomKey).emit('voiceUserJoined', {
            socketId: socket.id,
            username: myName
        });

        console.log(`[VoiceChat] ${myName} (${socket.id}) ${tableId} masasının sesli sohbetine katıldı.`);
    });

    // 2. WebRTC Sinyal İletimi (Offer / Answer / ICE Candidate)
    socket.on('voiceSignal', (data) => {
        if (!players[socket.id] || !data || typeof data.to !== 'string' || !data.signal || typeof data.signal !== 'object') return;
        if (!checkRateLimit(socket, 'voiceSignal', 40, 2000)) return;
        if (players[socket.id]?.jammerExpiresAt && players[socket.id].jammerExpiresAt > Date.now()) return;
        try {
            if (JSON.stringify(data.signal).length > 65536) return;
        } catch (_) {
            return;
        }
        let targetSocketId = data.to;
        if (!players[targetSocketId] || !shareVoiceRoom(socket.id, targetSocketId)) return;

        io.to(targetSocketId).emit('voiceSignal', {
            from: socket.id,
            username: players[socket.id]?.name || "Oyuncu",
            signal: data.signal
        });
    });

    // 3. Konuşma Durumu (Ses Dalgası Göstergesi - Speaking Indicator)
    socket.on('voiceSpeaking', (data) => {
        if (!players[socket.id] || !data || !isValidVoiceTableId(data.tableId)) return;
        if (!voiceRooms[data.tableId] || !voiceRooms[data.tableId].has(socket.id)) return;
        if (!checkRateLimit(socket, 'voiceSpeaking', 20, 2000)) return;
        let roomKey = `voice_${data.tableId}`;
        socket.to(roomKey).emit('voiceUserSpeaking', {
            socketId: socket.id,
            username: players[socket.id]?.name || "Oyuncu",
            isSpeaking: !!data.isSpeaking
        });
    });

    // 4. Masanın Sesli Sohbet Kanalından Ayrılma
    socket.on('voiceLeaveRoom', (data) => {
        if (!players[socket.id] || !data || !isValidVoiceTableId(data.tableId)) return;
        leaveVoiceRoom(socket, data.tableId);
    });
}

function leaveVoiceRoom(socket, tableId) {
    if (!isValidVoiceTableId(tableId) || !voiceRooms[tableId]) return;
    if (voiceRooms[tableId].has(socket.id)) {
        voiceRooms[tableId].delete(socket.id);
        if (typeof socket.leave === 'function') socket.leave(`voice_${tableId}`);
        if (typeof socket.to === 'function') {
            socket.to(`voice_${tableId}`).emit('voiceUserLeft', {
                socketId: socket.id
            });
        }
        if (voiceRooms[tableId].size === 0) {
            delete voiceRooms[tableId];
        }
    }
}

function cleanupSocketVoice(socket) {
    for (let tableId in voiceRooms) {
        if (voiceRooms[tableId].has(socket.id)) {
            leaveVoiceRoom(socket, tableId);
        }
    }
}

module.exports = {
    registerVoiceHandlers,
    cleanupSocketVoice,
    voiceRooms
};
