import React, { useEffect, useRef } from 'react';
import { MicOff, VideoOff, Shield, Monitor } from 'lucide-react';
import { getInitials } from '../utils/helpers';

/**
 * VideoTile — renders one participant's video (or avatar fallback).
 *
 * variant:
 *   'solo'  — single full-screen tile (no sidebar), avatar is large
 *   'main'  — featured / main view tile, fills container, object-contain for screen share
 *   'thumb' — compact sidebar thumbnail, fixed aspect-video
 */
const VideoTile = ({
  stream,
  name,
  isMuted,
  isCameraOff,
  isHost,
  isLocal,
  isSpeaking = false,
  isScreenShare = false,   // true when this tile is displaying a screen share
  variant = 'main',        // 'solo' | 'main' | 'thumb'
  onClick,                 // thumb tiles can be clicked to feature
}) => {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream || null;
    }
  }, [stream]);

  const hasVideo = !!stream && !isCameraOff;

  // ── Avatar sizes per variant ─────────────────────────────────────
  const avatarSize =
    variant === 'solo' ? 'w-28 h-28 text-3xl' :
    variant === 'main' ? 'w-24 h-24 text-2xl' :
    'w-10 h-10 text-sm';

  const labelSize  = variant === 'thumb' ? 'text-[10px]' : 'text-xs';
  const iconSize   = variant === 'thumb' ? 9 : 11;

  // ── Container styles per variant ────────────────────────────────
  const containerBase =
    variant === 'thumb'
      ? 'aspect-video cursor-pointer'
      : 'w-full h-full';

  // Speaking ring — only show on thumb; on main it's handled by outer wrapper
  const speakingRing =
    variant === 'thumb' && isSpeaking
      ? 'ring-2 ring-brand-500'
      : 'ring-1 ring-white/5';

  return (
    <div
      className={`relative bg-dark-700 rounded-xl overflow-hidden flex items-center justify-center
        ${containerBase} ${speakingRing} select-none`}
      onClick={onClick}
    >
      {/* Video element */}
      {hasVideo ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          className={`w-full h-full ${isScreenShare ? 'object-contain bg-black' : 'object-cover'}`}
        />
      ) : (
        /* Avatar fallback */
        <div className="flex flex-col items-center gap-2">
          <div
            className={`${avatarSize} bg-brand-700 rounded-full flex items-center justify-center font-bold text-white flex-shrink-0`}
          >
            {getInitials(name)}
          </div>
          {variant !== 'thumb' && (
            <p className="text-xs text-gray-400 mt-1">{name}</p>
          )}
        </div>
      )}

      {/* Screen-share watermark label */}
      {isScreenShare && (
        <div className="absolute top-2 left-2 flex items-center gap-1 bg-brand-600/80 backdrop-blur-sm rounded-lg px-2 py-1">
          <Monitor size={11} className="text-white" />
          <span className="text-white text-[10px] font-medium">Screen share</span>
        </div>
      )}

      {/* Bottom overlay: name tag + status icons */}
      <div className="absolute bottom-0 left-0 right-0 px-2 pb-2 flex items-end justify-between">
        {/* Name tag */}
        <div
          className={`flex items-center gap-1 bg-black/60 backdrop-blur-sm rounded-lg px-1.5 py-0.5 max-w-[70%]`}
        >
          {isHost && <Shield size={iconSize - 1} className="text-yellow-400 flex-shrink-0" />}
          <span className={`text-white ${labelSize} font-medium truncate`}>
            {isLocal ? `${name} (You)` : name}
          </span>
        </div>

        {/* Status icons */}
        <div className="flex items-center gap-1">
          {isMuted && (
            <div className="bg-red-500/80 backdrop-blur-sm rounded-md p-0.5">
              <MicOff size={iconSize} className="text-white" />
            </div>
          )}
          {isCameraOff && !isScreenShare && (
            <div className="bg-red-500/80 backdrop-blur-sm rounded-md p-0.5">
              <VideoOff size={iconSize} className="text-white" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VideoTile;
