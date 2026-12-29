// src/rooms/roomTransition.js - Merkezi oda geçiş servisi (changeRoom, enterVipClub, adminTeleport/Summon)
const dataManager = require('../dataManager');
const fatherPetManager = require('../fatherPetManager');
const petManager = require('../petManager');
const { getRoomSpawn } = require('../config/roomSpawns');
const { syncHouseRoomOnEnter } = require('./roomRegistry');

/**
 * Oyuncuyu bir odadan diğerine tüm yan etkileriyle birlikte tutarlı şekilde taşır:
 * çıkış temizliği, bekleyen hareket paketlerinin silinmesi, oda üyeliği, pet transferi,
 * ev senkronizasyonu ve oda içi/dışı yayınlar.
 */
function movePlayerToRoom({
    io,
    socket,
    players,
    newRoom,
    spawn = null,
    emitRoomChanged = false,
    extraRoomChangedPayload = null,
    markExplore = false,
    syncHouse = true,
    cleanupRoomBeforeLeave = null,
    getPlayersInRoom = null,
    broadcastRoomCounts = null,
    pendingMoves = null
}) {
    const pObj = socket && players ? players[socket.id] : null;
    if (!pObj || !newRoom || typeof newRoom !== 'string') return false;

    const oldRoom = pObj.room;
    const targetSpawn = spawn || getRoomSpawn(newRoom, oldRoom);

    if (oldRoom !== newRoom) {
        if (typeof cleanupRoomBeforeLeave === 'function') {
            cleanupRoomBeforeLeave(oldRoom, newRoom, socket);
        }
        if (pendingMoves && typeof pendingMoves.delete === 'function') {
            pendingMoves.delete(socket.id);
        }
        socket.leave(oldRoom);
        socket.to(oldRoom).emit('playerDisconnected', socket.id);
        socket.join(newRoom);
        pObj.room = newRoom;
        if (markExplore && pObj.name) {
            dataManager.markOnboardingStep(pObj.name, 'explore');
        }
    }

    pObj.x = targetSpawn.x;
    pObj.y = targetSpawn.y;

    if (oldRoom !== newRoom) {
        if (syncHouse) {
            syncHouseRoomOnEnter(newRoom, socket, dataManager);
        }
        if (emitRoomChanged) {
            socket.emit('roomChanged', {
                room: newRoom,
                spawn: { x: targetSpawn.x, y: targetSpawn.y },
                ...(extraRoomChangedPayload || {})
            });
        }
        if (typeof fatherPetManager.handleRoomChange === 'function') {
            fatherPetManager.handleRoomChange(socket.id, oldRoom, newRoom);
        }
        if (typeof petManager.handleRoomChange === 'function') {
            petManager.handleRoomChange(socket.id, oldRoom, newRoom);
        }

        const roomPlayers = typeof getPlayersInRoom === 'function'
            ? getPlayersInRoom(newRoom)
            : (() => {
                const rp = {};
                for (const sid in players) {
                    if (players[sid] && players[sid].room === newRoom) rp[sid] = players[sid];
                }
                return rp;
            })();

        socket.emit('currentPlayers', roomPlayers);
        if (typeof fatherPetManager.getPetsInRoom === 'function') {
            socket.emit('activeFatherPets', fatherPetManager.getPetsInRoom(newRoom));
        }
        if (typeof petManager.getPetsInRoom === 'function') {
            socket.emit('activeCompanionPets', petManager.getPetsInRoom(newRoom));
        }
        socket.to(newRoom).emit('newPlayer', { id: socket.id, player: pObj });
        if (typeof broadcastRoomCounts === 'function') {
            broadcastRoomCounts();
        }
    } else if (io) {
        io.to(newRoom).emit('playerMoved', { id: socket.id, x: targetSpawn.x, y: targetSpawn.y });
    }

    return true;
}

module.exports = { movePlayerToRoom };
