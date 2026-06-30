import React from 'react';
import { X, Mic, MicOff, Video, VideoOff, Shield, Crown } from 'lucide-react';
import { useMeeting } from '../contexts/MeetingContext';
import { useAuth } from '../contexts/AuthContext';
import { getInitials } from '../utils/helpers';

const ParticipantPanel = ({ participants, localUser, meeting, isHost, onMuteAll, onRemove, onTransferHost }) => {
  const { setIsParticipantsOpen } = useMeeting();
  const { user } = useAuth();

  const allParticipants = [
    {
      socketId: 'local',
      userId: localUser?._id,
      name: localUser?.name || 'You',
      isMuted: false,
      isCameraOff: false,
      isLocal: true,
      isHost: localUser?._id?.toString() === meeting?.host?._id?.toString() || meeting?.host === localUser?._id,
    },
    ...participants.map((p) => ({
      ...p,
      isHost: p.userId?.toString() === (meeting?.host?._id?.toString() || meeting?.host?.toString()),
    })),
  ];

  return (
    <div className="flex flex-col h-full bg-dark-800 border-l border-white/5 w-72 flex-shrink-0">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
        <h3 className="font-semibold text-white text-sm">
          Participants ({allParticipants.length})
        </h3>
        <button onClick={() => setIsParticipantsOpen(false)} className="text-gray-500 hover:text-white">
          <X size={16} />
        </button>
      </div>

      {/* Host controls */}
      {isHost && (
        <div className="px-3 py-2 border-b border-white/5">
          <button onClick={onMuteAll} className="btn-secondary w-full text-sm py-2 text-xs">
            Mute All
          </button>
        </div>
      )}

      {/* List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {allParticipants.map((p) => (
          <div
            key={p.socketId}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition-colors"
          >
            <div className="w-9 h-9 bg-brand-700/60 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
              {getInitials(p.name)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-sm text-white font-medium truncate">
                  {p.name}{p.isLocal ? ' (You)' : ''}
                </p>
                {p.isHost && <Shield size={12} className="text-yellow-400 flex-shrink-0" />}
              </div>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              {p.isMuted ? (
                <MicOff size={14} className="text-red-400" />
              ) : (
                <Mic size={14} className="text-gray-500" />
              )}
              {p.isCameraOff ? (
                <VideoOff size={14} className="text-red-400" />
              ) : (
                <Video size={14} className="text-gray-500" />
              )}
            </div>

            {/* Host controls for non-local, non-host participants */}
            {isHost && !p.isLocal && !p.isHost && (
              <div className="flex gap-1">
                <button
                  onClick={() => onTransferHost(p)}
                  className="text-yellow-500 hover:text-yellow-300 p-1 rounded transition-colors"
                  title="Make host"
                >
                  <Crown size={13} />
                </button>
                <button
                  onClick={() => onRemove(p)}
                  className="text-red-400 hover:text-red-300 p-1 rounded transition-colors text-xs font-medium"
                  title="Remove"
                >
                  ✕
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default ParticipantPanel;
