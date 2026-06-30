import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { useMeeting } from '../contexts/MeetingContext';
import useWebRTC from '../hooks/useWebRTC';
import { joinMeeting, leaveMeeting, endMeeting as endMeetingApi } from '../services/meetingService';
import MeetingHeader from '../components/MeetingHeader';
import VideoGrid from '../components/VideoGrid';
import MeetingControls from '../components/MeetingControls';
import ChatPanel from '../components/ChatPanel';
import ParticipantPanel from '../components/ParticipantPanel';
import EndMeetingConfirm from '../components/HostControls';
import LoadingSpinner from '../components/LoadingSpinner';
import { getErrorMessage } from '../utils/helpers';

const MeetingRoom = () => {
  const { meetingId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket } = useSocket();

  const {
    meeting, setMeeting,
    participants, addParticipant, removeParticipant, updateParticipant,
    chatMessages, addChatMessage,
    isMuted, setIsMuted,
    isCameraOff, setIsCameraOff,
    isScreenSharing, setIsScreenSharing,
    isChatOpen, isParticipantsOpen,
    resetMeeting,
  } = useMeeting();

  const localStream = useRef(null);
  const screenStream = useRef(null);
  const [remoteStreams, setRemoteStreams] = useState([]); // [{socketId, stream, name, isMuted, isCameraOff}]
  const [loading, setLoading] = useState(true);
  const [loadingError, setLoadingError] = useState(null);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [isHost, setIsHost] = useState(false);
  const [localVideoKey, setLocalVideoKey] = useState(0);
  // Screen share tracking — 'local' | remoteSocketId | null
  const [screenSharerId, setScreenSharerId] = useState(null);
  // Stateful copy of the local screen share stream so VideoGrid re-renders
  const [localScreenStream, setLocalScreenStream] = useState(null);

  const localVideoRef = useRef(null);

  // ── Remote stream callbacks for useWebRTC ──────────────────────────
  const onRemoteStream = useCallback((socketId, stream) => {
    setRemoteStreams((prev) => {
      const existing = prev.find((r) => r.socketId === socketId);
      if (existing) return prev.map((r) => r.socketId === socketId ? { ...r, stream } : r);
      const participant = participants.find((p) => p.socketId === socketId);
      return [...prev, { socketId, stream, name: participant?.name || 'Participant', isMuted: false, isCameraOff: false }];
    });
  }, [participants]);

  const onRemoteStreamRemoved = useCallback((socketId) => {
    setRemoteStreams((prev) => prev.filter((r) => r.socketId !== socketId));
  }, []);

  const { callPeer, handleOffer, handleAnswer, handleIceCandidate, replaceTrack, removePeer, cleanupAll } =
    useWebRTC({ socket, localStream, onRemoteStream, onRemoteStreamRemoved });

  // ── Get user media ─────────────────────────────────────────────────
  const getMedia = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStream.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      return stream;
    } catch (err) {
      // Camera busy (another tab/app) or not found → fall back to audio-only
      const cameraUnavailable =
        err.name === 'NotReadableError' ||
        err.name === 'NotFoundError' ||
        err.name === 'OverconstrainedError' ||
        err.name === 'AbortError';

      if (err.name === 'NotAllowedError') {
        toast.error('Camera / microphone permission denied. Please allow access and rejoin.');
        return null;
      }

      if (cameraUnavailable) {
        toast('Camera unavailable — joining with audio only.', { icon: '📷' });
      }

      // Try audio-only fallback for any camera-related failure
      try {
        const audioStream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
        localStream.current = audioStream;
        setIsCameraOff(true);
        if (localVideoRef.current) localVideoRef.current.srcObject = audioStream;
        return audioStream;
      } catch {
        toast.error('Could not access microphone. Please check your browser permissions.');
        return null;
      }
    }
  };

  // ── Join meeting ───────────────────────────────────────────────────
  useEffect(() => {
    let mounted = true;

    const init = async () => {
      try {
        setLoading(true);
        await getMedia();
        const res = await joinMeeting(meetingId);
        if (!mounted) return;
        const mtg = res.data.meeting;
        setMeeting(mtg);
        const hostId = mtg.host?._id || mtg.host;
        setIsHost(user?._id?.toString() === hostId?.toString());
      } catch (err) {
        if (mounted) setLoadingError(getErrorMessage(err));
      } finally {
        if (mounted) setLoading(false);
      }
    };

    init();
    return () => { mounted = false; };
  }, [meetingId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Socket events ──────────────────────────────────────────────────
  useEffect(() => {
    if (!socket || !meeting || loading) return;

    // Tell others we joined
    socket.emit('join-meeting', { meetingId, userId: user?._id, userName: user?.name });

    // ── Existing participants (sent only to us) ──────────────────────
    socket.on('existing-participants', (list) => {
      list.forEach((p) => {
        addParticipant({ socketId: p.socketId, userId: p.userId, name: p.name });
        // Pre-populate remoteStreams with the correct name NOW (before WebRTC
        // negotiation completes). This ensures onRemoteStream always finds
        // the entry — avoiding the stale-closure name-lookup race condition.
        setRemoteStreams((prev) => {
          if (prev.find((r) => r.socketId === p.socketId)) return prev;
          return [...prev, { socketId: p.socketId, stream: null, name: p.name, isMuted: false, isCameraOff: false }];
        });
        callPeer(p.socketId);
      });
    });

    // ── New participant joined ───────────────────────────────────────
    socket.on('participant-joined', ({ socketId, userId, name }) => {
      addParticipant({ socketId, userId, name });
      setRemoteStreams((prev) => {
        if (!prev.find((r) => r.socketId === socketId)) {
          return [...prev, { socketId, stream: null, name, isMuted: false, isCameraOff: false }];
        }
        return prev;
      });
    });

    // ── Participant left ─────────────────────────────────────────────
    socket.on('participant-left', ({ socketId, name }) => {
      removeParticipant(socketId);
      removePeer(socketId);
      toast(`${name} left the meeting.`, { icon: '👋' });
    });

    // ── WebRTC signaling ─────────────────────────────────────────────
    socket.on('offer', ({ fromSocketId, offer }) => {
      handleOffer(fromSocketId, offer);
    });

    socket.on('answer', ({ fromSocketId, answer }) => {
      handleAnswer(fromSocketId, answer);
    });

    socket.on('ice-candidate', ({ fromSocketId, candidate }) => {
      handleIceCandidate(fromSocketId, candidate);
    });

    // ── Camera/mic state ─────────────────────────────────────────────
    socket.on('participant-camera-toggle', ({ socketId, isCameraOff: off }) => {
      updateParticipant(socketId, { isCameraOff: off });
      setRemoteStreams((prev) => prev.map((r) => r.socketId === socketId ? { ...r, isCameraOff: off } : r));
    });

    socket.on('participant-mic-toggle', ({ socketId, isMuted: muted }) => {
      updateParticipant(socketId, { isMuted: muted });
      setRemoteStreams((prev) => prev.map((r) => r.socketId === socketId ? { ...r, isMuted: muted } : r));
    });

    // ── Chat ─────────────────────────────────────────────────────────
    socket.on('receive-message', (msg) => {
      addChatMessage(msg);
    });

    // ── Screen share ─────────────────────────────────────────────────
    socket.on('participant-screen-share-start', ({ socketId, name }) => {
      setScreenSharerId(socketId);
      toast(`${name} is sharing their screen.`, { icon: '🖥️' });
    });

    socket.on('participant-screen-share-stop', ({ socketId }) => {
      setScreenSharerId((prev) => (prev === socketId ? null : prev));
      toast('Screen sharing stopped.', { icon: '🖥️' });
    });

    // ── Host controls ─────────────────────────────────────────────────
    socket.on('force-mute', () => {
      handleMuteLocal(true);
      toast('You were muted by the host.');
    });

    socket.on('removed-from-meeting', () => {
      toast.error('You were removed from the meeting.');
      cleanup();
      navigate('/dashboard');
    });

    socket.on('meeting-ended', () => {
      toast('The meeting has ended.');
      cleanup();
      navigate('/dashboard');
    });

    socket.on('host-transferred', ({ newHostSocketId, newHostUserId }) => {
      setIsHost(newHostUserId === user?._id?.toString());
      if (newHostUserId === user?._id?.toString()) toast.success('You are now the host.');
    });

    return () => {
      socket.off('existing-participants');
      socket.off('participant-joined');
      socket.off('participant-left');
      socket.off('offer');
      socket.off('answer');
      socket.off('ice-candidate');
      socket.off('participant-camera-toggle');
      socket.off('participant-mic-toggle');
      socket.off('receive-message');
      socket.off('participant-screen-share-start');
      socket.off('participant-screen-share-stop');
      socket.off('force-mute');
      socket.off('removed-from-meeting');
      socket.off('meeting-ended');
      socket.off('host-transferred');
    };
  }, [socket, meeting, loading]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Cleanup ────────────────────────────────────────────────────────
  const cleanup = useCallback(() => {
    // Stop local tracks
    localStream.current?.getTracks().forEach((t) => t.stop());
    localStream.current = null;
    screenStream.current?.getTracks().forEach((t) => t.stop());
    screenStream.current = null;
    cleanupAll();
    resetMeeting();
    setRemoteStreams([]);
  }, [cleanupAll, resetMeeting]);

  // Notify socket we're leaving
  const leaveSocket = useCallback(() => {
    if (socket) {
      socket.emit('leave-meeting');
    }
  }, [socket]);

  // ── Mute / unmute ──────────────────────────────────────────────────
  const handleMuteLocal = useCallback((forceMute) => {
    const newMuted = forceMute !== undefined ? forceMute : !isMuted;
    if (localStream.current) {
      localStream.current.getAudioTracks().forEach((t) => { t.enabled = !newMuted; });
    }
    setIsMuted(newMuted);
    socket?.emit('mic-toggle', { meetingId, isMuted: newMuted });
  }, [isMuted, meetingId, socket, setIsMuted]);

  // ── Camera toggle ──────────────────────────────────────────────────
  const handleCameraToggle = useCallback(async () => {
    if (!isCameraOff) {
      // Turn off: stop video tracks, replace with null track
      if (localStream.current) {
        localStream.current.getVideoTracks().forEach((t) => { t.stop(); });
        const audioTracks = localStream.current.getAudioTracks();
        const newStream = new MediaStream(audioTracks);
        localStream.current = newStream;
      }
      await replaceTrack(null, 'video');
      setIsCameraOff(true);
      socket?.emit('camera-toggle', { meetingId, isCameraOff: true });
      setLocalVideoKey((k) => k + 1);
    } else {
      // Turn on: get fresh video stream
      try {
        const videoStream = await navigator.mediaDevices.getUserMedia({ video: true });
        const videoTrack = videoStream.getVideoTracks()[0];
        const audioTracks = localStream.current?.getAudioTracks() || [];
        const newStream = new MediaStream([...audioTracks, videoTrack]);
        localStream.current = newStream;
        if (localVideoRef.current) localVideoRef.current.srcObject = newStream;
        await replaceTrack(videoTrack, 'video');
        setIsCameraOff(false);
        socket?.emit('camera-toggle', { meetingId, isCameraOff: false });
        setLocalVideoKey((k) => k + 1);
      } catch {
        toast.error('Could not access camera.');
      }
    }
  }, [isCameraOff, meetingId, socket, replaceTrack, setIsCameraOff]);

  // ── Screen share ───────────────────────────────────────────────────
  const handleScreenShare = useCallback(async () => {
    if (!isScreenSharing) {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
        screenStream.current = stream;
        const screenTrack = stream.getVideoTracks()[0];

        await replaceTrack(screenTrack, 'video');
        socket?.emit('screen-share-start', { meetingId });
        setIsScreenSharing(true);
        setScreenSharerId('local');
        setLocalScreenStream(stream);      // triggers VideoGrid re-render

        screenTrack.onended = async () => {
          await stopScreenShare();
        };
      } catch (err) {
        if (err.name !== 'NotAllowedError') toast.error('Screen sharing failed.');
      }
    } else {
      await stopScreenShare();
    }
  }, [isScreenSharing, meetingId, socket, replaceTrack, setIsScreenSharing]);

  const stopScreenShare = useCallback(async () => {
    screenStream.current?.getTracks().forEach((t) => t.stop());
    screenStream.current = null;
    setLocalScreenStream(null);
    setScreenSharerId(null);
    socket?.emit('screen-share-stop', { meetingId });
    setIsScreenSharing(false);

    // Restore camera
    if (!isCameraOff) {
      try {
        const camStream = await navigator.mediaDevices.getUserMedia({ video: true });
        const camTrack = camStream.getVideoTracks()[0];
        const audioTracks = localStream.current?.getAudioTracks() || [];
        localStream.current = new MediaStream([...audioTracks, camTrack]);
        if (localVideoRef.current) localVideoRef.current.srcObject = localStream.current;
        await replaceTrack(camTrack, 'video');
      } catch {
        setIsCameraOff(true);
      }
    }
  }, [socket, meetingId, isCameraOff, replaceTrack, setIsScreenSharing, setIsCameraOff]);

  // ── Chat ───────────────────────────────────────────────────────────
  const handleSendMessage = useCallback((text) => {
    if (!socket || !text.trim()) return;
    const msg = {
      meetingId,
      message: text,
      senderName: user?.name,
      timestamp: new Date().toISOString(),
    };
    socket.emit('send-message', msg);
    addChatMessage({ ...msg, userId: user?._id });
  }, [socket, meetingId, user, addChatMessage]);

  // ── Leave ──────────────────────────────────────────────────────────
  const handleLeave = useCallback(async () => {
    if (isHost) {
      setShowLeaveConfirm(true);
    } else {
      leaveSocket();
      try { await leaveMeeting(meetingId); } catch {}
      cleanup();
      navigate('/dashboard');
    }
  }, [isHost, leaveSocket, meetingId, cleanup, navigate]);

  const handleEndForAll = useCallback(async () => {
    socket?.emit('end-meeting', { meetingId });
    try { await endMeetingApi(meetingId); } catch {}
    leaveSocket();
    cleanup();
    navigate('/dashboard');
    toast.success('Meeting ended for everyone.');
  }, [socket, meetingId, leaveSocket, cleanup, navigate]);

  const handleLeaveAsHost = useCallback(async () => {
    leaveSocket();
    try { await leaveMeeting(meetingId); } catch {}
    cleanup();
    navigate('/dashboard');
  }, [leaveSocket, meetingId, cleanup, navigate]);

  // ── Host controls ──────────────────────────────────────────────────
  const handleMuteAll = () => socket?.emit('mute-all', { meetingId });
  const handleRemove = (p) => socket?.emit('remove-participant', { meetingId, targetSocketId: p.socketId });
  const handleTransferHost = (p) => {
    socket?.emit('transfer-host', { meetingId, targetSocketId: p.socketId, targetUserId: p.userId });
    setIsHost(false);
  };

  // ── Cleanup on unmount ─────────────────────────────────────────────
  useEffect(() => {
    return () => {
      leaveSocket();
      cleanup();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ─────────────────────────────────────────────────────────────────
  if (loading) return <LoadingSpinner fullScreen text="Joining meeting..." />;

  if (loadingError) {
    return (
      <div className="min-h-screen bg-dark-900 flex flex-col items-center justify-center text-center px-4">
        <p className="text-red-400 text-lg font-semibold mb-4">{loadingError}</p>
        <button onClick={() => navigate('/dashboard')} className="btn-primary">Back to Dashboard</button>
      </div>
    );
  }

  const allParticipantCount = 1 + participants.length;

  return (
    <div className="h-screen bg-dark-900 flex flex-col overflow-hidden">
      {/* Header */}
      <MeetingHeader
        meeting={meeting}
        participantCount={allParticipantCount}
        isHost={isHost}
      />

      {/* Main area */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* Video area */}
        <div className="flex-1 overflow-hidden">
          <VideoGrid
            localStream={localStream.current}
            localUser={user}
            localMuted={isMuted}
            localCameraOff={isCameraOff}
            remoteStreams={remoteStreams}
            participants={participants}
            hostId={meeting?.host?._id || meeting?.host}
            isScreenSharing={isScreenSharing}
            screenSharerId={screenSharerId}
            localScreenStream={localScreenStream}
          />
        </div>

        {/* Chat panel */}
        {isChatOpen && (
          <ChatPanel onSendMessage={handleSendMessage} />
        )}

        {/* Participants panel */}
        {isParticipantsOpen && (
          <ParticipantPanel
            participants={participants}
            localUser={user}
            meeting={meeting}
            isHost={isHost}
            onMuteAll={handleMuteAll}
            onRemove={handleRemove}
            onTransferHost={handleTransferHost}
          />
        )}
      </div>

      {/* Controls */}
      <MeetingControls
        isMuted={isMuted}
        isCameraOff={isCameraOff}
        isScreenSharing={isScreenSharing}
        onToggleMic={() => handleMuteLocal()}
        onToggleCamera={handleCameraToggle}
        onToggleScreenShare={handleScreenShare}
        onLeave={handleLeave}
      />

      {/* Leave / end confirmation (host only) */}
      {showLeaveConfirm && (
        <EndMeetingConfirm
          onEnd={handleEndForAll}
          onLeave={handleLeaveAsHost}
          onCancel={() => setShowLeaveConfirm(false)}
        />
      )}
    </div>
  );
};

export default MeetingRoom;
