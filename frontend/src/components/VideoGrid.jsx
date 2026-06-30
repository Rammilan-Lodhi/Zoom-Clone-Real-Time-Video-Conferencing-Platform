import React, { useState, useEffect, useRef, useCallback } from 'react';
import VideoTile from './VideoTile';

// ─────────────────────────────────────────────────────────────────────────────
// Active-speaker detection via Web Audio API
// Polls every 600 ms and returns the id of the loudest non-muted participant.
// ─────────────────────────────────────────────────────────────────────────────
const useActiveSpeaker = (tiles) => {
  const [activeSpeakerId, setActiveSpeakerId] = useState(null);
  const ctxRef      = useRef(null);
  const analysersRef = useRef({}); // id → { analyser, source }

  // Re-wire analysers whenever the tile list changes
  useEffect(() => {
    const currentIds = new Set(tiles.map((t) => t.id));

    // Tear down analysers for departed tiles
    Object.keys(analysersRef.current).forEach((id) => {
      if (!currentIds.has(id)) {
        try { analysersRef.current[id].source.disconnect(); } catch {}
        delete analysersRef.current[id];
      }
    });

    // Build analysers for new tiles that have an audio track
    tiles.forEach((tile) => {
      if (analysersRef.current[tile.id]) return;
      if (!tile.stream) return;
      const audioTracks = tile.stream.getAudioTracks();
      if (!audioTracks.length) return;

      try {
        if (!ctxRef.current || ctxRef.current.state === 'closed') {
          ctxRef.current = new (window.AudioContext || window.webkitAudioContext)();
        }
        const analyser = ctxRef.current.createAnalyser();
        analyser.fftSize = 256;
        const source = ctxRef.current.createMediaStreamSource(tile.stream);
        source.connect(analyser);
        // Do NOT connect to destination — we only analyse, don't re-play audio
        analysersRef.current[tile.id] = { analyser, source };
      } catch { /* AudioContext blocked before user gesture, silently skip */ }
    });
  }, [tiles]);

  // Poll audio levels
  useEffect(() => {
    const buf = new Uint8Array(128);
    const interval = setInterval(() => {
      let maxLevel = 4; // noise floor threshold (0-255 scale)
      let speakerId = null;

      Object.entries(analysersRef.current).forEach(([id, { analyser }]) => {
        analyser.getByteFrequencyData(buf);
        const avg = buf.reduce((a, b) => a + b, 0) / buf.length;
        if (avg > maxLevel) { maxLevel = avg; speakerId = id; }
      });

      setActiveSpeakerId((prev) => speakerId ?? prev);
    }, 600);

    return () => clearInterval(interval);
  }, []);

  // Cleanup AudioContext on unmount
  useEffect(() => {
    return () => {
      try { ctxRef.current?.close(); } catch {}
    };
  }, []);

  return activeSpeakerId;
};

// ─────────────────────────────────────────────────────────────────────────────
// VideoGrid — Zoom-style layout
//
// Props:
//   localStream        MediaStream | null
//   localUser          { _id, name }
//   localMuted         bool
//   localCameraOff     bool
//   remoteStreams       [{ socketId, stream, name, isMuted, isCameraOff }]
//   participants       [{ socketId, userId, name, isMuted, isCameraOff }]
//   hostId             string
//   isScreenSharing    bool   — local user is sharing their screen
//   screenSharerId     string | null — 'local' or a remote socketId
//   localScreenStream  MediaStream | null — the local screen share stream
// ─────────────────────────────────────────────────────────────────────────────
const VideoGrid = ({
  localStream,
  localUser,
  localMuted,
  localCameraOff,
  remoteStreams,
  participants,
  hostId,
  isScreenSharing   = false,
  screenSharerId    = null,
  localScreenStream = null,
}) => {
  // ── Build a unified tile list ──────────────────────────────────────
  const localId = 'local';

  const allTiles = [
    {
      id:          localId,
      stream:      localStream,
      name:        localUser?.name || 'You',
      isMuted:     localMuted,
      isCameraOff: localCameraOff,
      isHost:      localUser?._id === hostId,
      isLocal:     true,
    },
    ...remoteStreams.map(({ socketId, stream, name, isMuted, isCameraOff }) => {
      const p = participants.find((x) => x.socketId === socketId);
      return {
        id:          socketId,
        stream,
        name:        name || p?.name || 'Participant',
        isMuted:     isMuted  ?? p?.isMuted  ?? false,
        isCameraOff: isCameraOff ?? p?.isCameraOff ?? false,
        isHost:      p?.userId === hostId,
        isLocal:     false,
      };
    }),
  ];

  // ── Active speaker ─────────────────────────────────────────────────
  const activeSpeakerId = useActiveSpeaker(allTiles);

  // ── Pin state — user can click a thumbnail to pin it as main ──────
  const [pinnedId, setPinnedId] = useState(null);

  // Clear pin if that participant leaves
  useEffect(() => {
    if (pinnedId && !allTiles.find((t) => t.id === pinnedId)) {
      setPinnedId(null);
    }
  }, [allTiles, pinnedId]);

  // ── Decide which tile is "main" ────────────────────────────────────
  const getFeaturedId = useCallback(() => {
    // 1. Screen share always wins
    if (screenSharerId) return screenSharerId;

    // 2. User-pinned tile
    if (pinnedId && allTiles.find((t) => t.id === pinnedId)) return pinnedId;

    // 3. Active speaker (with video on)
    if (activeSpeakerId) {
      const speaker = allTiles.find((t) => t.id === activeSpeakerId && !t.isCameraOff);
      if (speaker) return speaker.id;
    }

    // 4. First remote participant with video on
    const remoteWithVideo = allTiles.find((t) => !t.isLocal && !t.isCameraOff);
    if (remoteWithVideo) return remoteWithVideo.id;

    // 5. First remote participant (even if camera off)
    const firstRemote = allTiles.find((t) => !t.isLocal);
    if (firstRemote) return firstRemote.id;

    // 6. Fallback — local
    return localId;
  }, [screenSharerId, pinnedId, activeSpeakerId, allTiles]);

  const featuredId = getFeaturedId();

  // ── Derive main tile and thumbnail strip ───────────────────────────
  const isLocalScreenShare = screenSharerId === 'local';
  const mainTileData = isLocalScreenShare
    ? null // handled separately — show localScreenStream
    : allTiles.find((t) => t.id === featuredId) || allTiles[0];

  const thumbnailTiles = allTiles.filter((t) => t.id !== featuredId);

  // ── Solo view (only local user) ────────────────────────────────────
  if (allTiles.length === 1) {
    return (
      <div className="w-full h-full p-3 flex items-center justify-center">
        <div className="w-full h-full max-w-4xl mx-auto">
          <VideoTile
            stream={localStream}
            name={localUser?.name || 'You'}
            isMuted={localMuted}
            isCameraOff={localCameraOff}
            isHost={localUser?._id === hostId}
            isLocal={true}
            variant="solo"
          />
        </div>
      </div>
    );
  }

  // ── Zoom-style: main view + right thumbnail strip ──────────────────
  return (
    <div className="flex w-full h-full overflow-hidden gap-2 p-2">

      {/* ── Main / featured tile ──────────────────────────────────── */}
      <div
        className={`relative flex-1 min-w-0 rounded-xl overflow-hidden
          ${activeSpeakerId === featuredId && !screenSharerId
            ? 'ring-2 ring-brand-500'
            : 'ring-1 ring-white/5'}`}
      >
        {isLocalScreenShare ? (
          /* Local screen share stream as main */
          <VideoTile
            stream={localScreenStream}
            name={localUser?.name || 'You'}
            isMuted={localMuted}
            isCameraOff={false}
            isHost={localUser?._id === hostId}
            isLocal={true}
            isScreenShare={true}
            variant="main"
          />
        ) : mainTileData ? (
          <VideoTile
            stream={mainTileData.id === 'local' ? localStream : mainTileData.stream}
            name={mainTileData.name}
            isMuted={mainTileData.isMuted}
            isCameraOff={mainTileData.isCameraOff}
            isHost={mainTileData.isHost}
            isLocal={mainTileData.isLocal}
            isScreenShare={screenSharerId === mainTileData.id}
            variant="main"
          />
        ) : null}
      </div>

      {/* ── Thumbnail sidebar ─────────────────────────────────────── */}
      <div
        className="flex flex-col gap-2 overflow-y-auto overflow-x-hidden flex-shrink-0"
        style={{ width: '192px' }}
      >
        {thumbnailTiles.map((tile) => {
          const isSpeaking   = activeSpeakerId === tile.id;
          return (
            <div
              key={tile.id}
              className={`relative rounded-xl overflow-hidden flex-shrink-0 cursor-pointer
                transition-all duration-200
                ${isSpeaking ? 'ring-2 ring-brand-500' : 'ring-1 ring-white/5'}
                ${pinnedId === tile.id ? 'ring-2 ring-yellow-400' : ''}
              `}
              style={{ aspectRatio: '16/9' }}
              onClick={() => setPinnedId((prev) => (prev === tile.id ? null : tile.id))}
              title={pinnedId === tile.id ? 'Click to unpin' : 'Click to pin as main view'}
            >
              <VideoTile
                stream={tile.isLocal ? localStream : tile.stream}
                name={tile.name}
                isMuted={tile.isMuted}
                isCameraOff={tile.isLocal ? localCameraOff : tile.isCameraOff}
                isHost={tile.isHost}
                isLocal={tile.isLocal}
                isSpeaking={isSpeaking}
                variant="thumb"
              />

              {/* Pin indicator */}
              {pinnedId === tile.id && (
                <div className="absolute top-1 right-1 bg-yellow-400/90 rounded-md px-1 py-0.5">
                  <span className="text-black text-[9px] font-bold">PINNED</span>
                </div>
              )}

              {/* Speaking label */}
              {isSpeaking && !screenSharerId && (
                <div className="absolute top-1 left-1 bg-brand-600/80 rounded-md px-1 py-0.5">
                  <span className="text-white text-[9px] font-semibold">Speaking</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default VideoGrid;
