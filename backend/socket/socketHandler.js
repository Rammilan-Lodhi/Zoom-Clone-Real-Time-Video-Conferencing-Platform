const Meeting = require('../models/Meeting');

// Map: socketId -> { userId, meetingId, name }
const socketUserMap = new Map();
// Map: meetingId -> Set of socketIds
const meetingRooms = new Map();

const socketHandler = (io) => {
  io.on('connection', (socket) => {
    // ── JOIN MEETING ──────────────────────────────────────────────────
    socket.on('join-meeting', async ({ meetingId, userId, userName }) => {
      try {
        socketUserMap.set(socket.id, { userId, meetingId, name: userName });

        if (!meetingRooms.has(meetingId)) meetingRooms.set(meetingId, new Set());
        meetingRooms.get(meetingId).add(socket.id);

        socket.join(meetingId);

        // Notify others
        socket.to(meetingId).emit('participant-joined', {
          socketId: socket.id,
          userId,
          name: userName,
        });

        // Send existing participants to the new joiner
        const existingSockets = [];
        meetingRooms.get(meetingId).forEach((sid) => {
          if (sid !== socket.id) {
            const info = socketUserMap.get(sid);
            if (info) existingSockets.push({ socketId: sid, userId: info.userId, name: info.name });
          }
        });
        socket.emit('existing-participants', existingSockets);

      } catch (err) {
        socket.emit('error', { message: 'Failed to join meeting.' });
      }
    });

    // ── WEBRTC SIGNALING ──────────────────────────────────────────────
    socket.on('offer', ({ targetSocketId, offer }) => {
      io.to(targetSocketId).emit('offer', { fromSocketId: socket.id, offer });
    });

    socket.on('answer', ({ targetSocketId, answer }) => {
      io.to(targetSocketId).emit('answer', { fromSocketId: socket.id, answer });
    });

    socket.on('ice-candidate', ({ targetSocketId, candidate }) => {
      io.to(targetSocketId).emit('ice-candidate', { fromSocketId: socket.id, candidate });
    });

    // ── CAMERA / MIC TOGGLES ─────────────────────────────────────────
    socket.on('camera-toggle', ({ meetingId, isCameraOff }) => {
      const info = socketUserMap.get(socket.id);
      socket.to(meetingId).emit('participant-camera-toggle', {
        socketId: socket.id,
        userId: info?.userId,
        isCameraOff,
      });
    });

    socket.on('mic-toggle', ({ meetingId, isMuted }) => {
      const info = socketUserMap.get(socket.id);
      socket.to(meetingId).emit('participant-mic-toggle', {
        socketId: socket.id,
        userId: info?.userId,
        isMuted,
      });
    });

    // ── CHAT ──────────────────────────────────────────────────────────
    socket.on('send-message', ({ meetingId, message, senderName, timestamp }) => {
      const info = socketUserMap.get(socket.id);
      const payload = {
        socketId: socket.id,
        userId: info?.userId,
        senderName,
        message,
        timestamp: timestamp || new Date().toISOString(),
      };
      // Use socket.to() — excludes the sender, who already added the message locally
      socket.to(meetingId).emit('receive-message', payload);
    });

    // ── SCREEN SHARE ──────────────────────────────────────────────────
    socket.on('screen-share-start', ({ meetingId }) => {
      const info = socketUserMap.get(socket.id);
      socket.to(meetingId).emit('participant-screen-share-start', {
        socketId: socket.id,
        userId: info?.userId,
        name: info?.name,
      });
    });

    socket.on('screen-share-stop', ({ meetingId }) => {
      const info = socketUserMap.get(socket.id);
      socket.to(meetingId).emit('participant-screen-share-stop', {
        socketId: socket.id,
        userId: info?.userId,
      });
    });

    // ── HOST CONTROLS ─────────────────────────────────────────────────
    socket.on('mute-all', ({ meetingId }) => {
      socket.to(meetingId).emit('force-mute');
    });

    socket.on('remove-participant', ({ meetingId, targetSocketId }) => {
      io.to(targetSocketId).emit('removed-from-meeting');
    });

    socket.on('end-meeting', ({ meetingId }) => {
      socket.to(meetingId).emit('meeting-ended');
    });

    socket.on('transfer-host', ({ meetingId, targetSocketId, targetUserId }) => {
      io.to(meetingId).emit('host-transferred', {
        newHostSocketId: targetSocketId,
        newHostUserId: targetUserId,
      });
    });

    // ── LEAVE / DISCONNECT ────────────────────────────────────────────
    const handleLeave = (socketId) => {
      const info = socketUserMap.get(socketId);
      if (!info) return;

      const { meetingId, userId, name } = info;

      if (meetingRooms.has(meetingId)) {
        meetingRooms.get(meetingId).delete(socketId);
        if (meetingRooms.get(meetingId).size === 0) meetingRooms.delete(meetingId);
      }

      io.to(meetingId).emit('participant-left', { socketId, userId, name });
      socketUserMap.delete(socketId);
    };

    socket.on('leave-meeting', () => {
      handleLeave(socket.id);
    });

    socket.on('disconnect', () => {
      handleLeave(socket.id);
    });

    // ── RECONNECT ─────────────────────────────────────────────────────
    socket.on('reconnect-meeting', ({ meetingId, userId, userName }) => {
      socketUserMap.set(socket.id, { userId, meetingId, name: userName });
      if (!meetingRooms.has(meetingId)) meetingRooms.set(meetingId, new Set());
      meetingRooms.get(meetingId).add(socket.id);
      socket.join(meetingId);

      const existingSockets = [];
      meetingRooms.get(meetingId).forEach((sid) => {
        if (sid !== socket.id) {
          const info = socketUserMap.get(sid);
          if (info) existingSockets.push({ socketId: sid, userId: info.userId, name: info.name });
        }
      });

      socket.emit('existing-participants', existingSockets);
      socket.to(meetingId).emit('participant-joined', {
        socketId: socket.id,
        userId,
        name: userName,
      });
    });
  });
};

module.exports = socketHandler;
