import { useRef, useCallback } from 'react';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

const useWebRTC = ({ socket, localStream, onRemoteStream, onRemoteStreamRemoved }) => {
  const peers = useRef({});           // socketId -> RTCPeerConnection
  const pendingCandidates = useRef({}); // socketId -> ICECandidate[]

  // ── Sender registry ────────────────────────────────────────────────
  // socketId -> { audio: RTCRtpSender, video: RTCRtpSender }
  //
  // WHY: replaceTrack() must find the right RTCRtpSender by track kind.
  // After camera-off we call sender.replaceTrack(null), setting sender.track
  // to null. A subsequent camera-on then searches by s.track?.kind === 'video'
  // which evaluates to undefined === 'video' → false — the sender is never
  // found and remote peers never receive the new video track.
  //
  // Storing senders at addTrack() time (when kind is still known) lets us
  // look them up reliably even when their current track is null.
  const senders = useRef({});

  const createPeer = useCallback(
    (targetSocketId) => {
      if (peers.current[targetSocketId]) {
        peers.current[targetSocketId].close();
      }

      const pc = new RTCPeerConnection(ICE_SERVERS);
      senders.current[targetSocketId] = {};

      // Add local tracks and record each sender by kind
      if (localStream.current) {
        localStream.current.getTracks().forEach((track) => {
          const sender = pc.addTrack(track, localStream.current);
          senders.current[targetSocketId][track.kind] = sender;
        });
      }

      // ICE candidate
      pc.onicecandidate = ({ candidate }) => {
        if (candidate && socket) {
          socket.emit('ice-candidate', { targetSocketId, candidate });
        }
      };

      // Remote track
      pc.ontrack = ({ streams }) => {
        if (streams[0]) {
          onRemoteStream(targetSocketId, streams[0]);
        }
      };

      // Connection state — restart ICE on failure / prolonged disconnect
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed') {
          pc.restartIce();
        }
        if (pc.connectionState === 'disconnected') {
          setTimeout(() => {
            if (pc.connectionState === 'disconnected') pc.restartIce();
          }, 3000);
        }
      };

      pc.oniceconnectionstatechange = () => {
        if (pc.iceConnectionState === 'failed') pc.restartIce();
      };

      peers.current[targetSocketId] = pc;
      return pc;
    },
    [socket, localStream, onRemoteStream]
  );

  // ── Create and send offer ──────────────────────────────────────────
  const callPeer = useCallback(
    async (targetSocketId) => {
      try {
        const pc = createPeer(targetSocketId);
        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: true,
        });
        await pc.setLocalDescription(offer);
        socket?.emit('offer', { targetSocketId, offer });
      } catch (err) {
        console.error('Error creating offer:', err);
      }
    },
    [createPeer, socket]
  );

  // ── Handle incoming offer ──────────────────────────────────────────
  const handleOffer = useCallback(
    async (fromSocketId, offer) => {
      try {
        const pc = createPeer(fromSocketId);
        await pc.setRemoteDescription(new RTCSessionDescription(offer));

        // Flush pending ICE candidates
        const pending = pendingCandidates.current[fromSocketId] || [];
        for (const c of pending) {
          await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
        }
        delete pendingCandidates.current[fromSocketId];

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket?.emit('answer', { targetSocketId: fromSocketId, answer });
      } catch (err) {
        console.error('Error handling offer:', err);
      }
    },
    [createPeer, socket]
  );

  // ── Handle incoming answer ─────────────────────────────────────────
  const handleAnswer = useCallback(async (fromSocketId, answer) => {
    try {
      const pc = peers.current[fromSocketId];
      if (!pc) return;
      if (pc.signalingState === 'stable') return;
      await pc.setRemoteDescription(new RTCSessionDescription(answer));

      // Flush pending ICE candidates
      const pending = pendingCandidates.current[fromSocketId] || [];
      for (const c of pending) {
        await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
      }
      delete pendingCandidates.current[fromSocketId];
    } catch (err) {
      console.error('Error handling answer:', err);
    }
  }, []);

  // ── Handle ICE candidate ───────────────────────────────────────────
  const handleIceCandidate = useCallback(async (fromSocketId, candidate) => {
    const pc = peers.current[fromSocketId];
    if (!pc || !pc.remoteDescription) {
      if (!pendingCandidates.current[fromSocketId]) {
        pendingCandidates.current[fromSocketId] = [];
      }
      pendingCandidates.current[fromSocketId].push(candidate);
      return;
    }
    try {
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (err) {
      console.warn('ICE candidate error:', err.message);
    }
  }, []);

  // ── Replace track across all peer connections ──────────────────────
  // newTrack: MediaStreamTrack | null
  // kind:     'audio' | 'video'
  //
  // Uses the senders registry (not s.track?.kind) so the correct sender is
  // always found even when its current track has been set to null by a
  // previous camera-off call.
  const replaceTrack = useCallback(async (newTrack, kind) => {
    for (const [socketId, kindMap] of Object.entries(senders.current)) {
      const sender = kindMap[kind];
      if (!sender) continue;
      try {
        await sender.replaceTrack(newTrack); // null is valid — releases camera on remote end
      } catch (err) {
        console.warn(`replaceTrack(${kind}) error for ${socketId}:`, err.message);
      }
    }
  }, []);

  // ── Remove one peer ────────────────────────────────────────────────
  const removePeer = useCallback(
    (socketId) => {
      const pc = peers.current[socketId];
      if (pc) {
        pc.close();
        delete peers.current[socketId];
      }
      delete pendingCandidates.current[socketId];
      delete senders.current[socketId];
      onRemoteStreamRemoved(socketId);
    },
    [onRemoteStreamRemoved]
  );

  // ── Clean up all peers ─────────────────────────────────────────────
  const cleanupAll = useCallback(() => {
    Object.values(peers.current).forEach((pc) => pc.close());
    peers.current = {};
    pendingCandidates.current = {};
    senders.current = {};
  }, []);

  return {
    peers,
    callPeer,
    handleOffer,
    handleAnswer,
    handleIceCandidate,
    replaceTrack,
    removePeer,
    cleanupAll,
  };
};

export default useWebRTC;
