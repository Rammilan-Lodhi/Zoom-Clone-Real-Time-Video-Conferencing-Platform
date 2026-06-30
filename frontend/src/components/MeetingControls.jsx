import React from 'react';
import {
  Mic, MicOff,
  Video, VideoOff,
  Monitor, MonitorOff,
  MessageSquare,
  Users,
  PhoneOff,
} from 'lucide-react';
import { useMeeting } from '../contexts/MeetingContext';

const MeetingControls = ({
  isMuted,
  isCameraOff,
  isScreenSharing,
  onToggleMic,
  onToggleCamera,
  onToggleScreenShare,
  onLeave,
}) => {
  const { isChatOpen, setIsChatOpen, isParticipantsOpen, setIsParticipantsOpen, unreadCount, clearUnread } = useMeeting();

  const handleChatToggle = () => {
    setIsChatOpen((o) => !o);
    if (!isChatOpen) {
      clearUnread();
      setIsParticipantsOpen(false);
    }
  };

  const handleParticipantsToggle = () => {
    setIsParticipantsOpen((o) => !o);
    if (!isParticipantsOpen) {
      setIsChatOpen(false);
    }
  };

  return (
    <div className="bg-dark-800 border-t border-white/5 px-4 py-4 flex items-center justify-center gap-3">
      {/* Mic */}
      <button
        onClick={onToggleMic}
        className={`control-btn ${isMuted ? 'control-btn-inactive' : 'control-btn-active'}`}
        title={isMuted ? 'Unmute' : 'Mute'}
      >
        {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
      </button>

      {/* Camera */}
      <button
        onClick={onToggleCamera}
        className={`control-btn ${isCameraOff ? 'control-btn-inactive' : 'control-btn-active'}`}
        title={isCameraOff ? 'Turn on camera' : 'Turn off camera'}
      >
        {isCameraOff ? <VideoOff size={20} /> : <Video size={20} />}
      </button>

      {/* Screen Share */}
      <button
        onClick={onToggleScreenShare}
        className={`control-btn ${isScreenSharing ? 'bg-brand-600 text-white' : 'control-btn-active'}`}
        title={isScreenSharing ? 'Stop sharing' : 'Share screen'}
      >
        {isScreenSharing ? <MonitorOff size={20} /> : <Monitor size={20} />}
      </button>

      {/* Chat */}
      <button
        onClick={handleChatToggle}
        className={`control-btn relative ${isChatOpen ? 'bg-brand-600/30 text-brand-400' : 'control-btn-active'}`}
        title="Chat"
      >
        <MessageSquare size={20} />
        {unreadCount > 0 && !isChatOpen && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-brand-500 text-white text-xs rounded-full flex items-center justify-center font-bold">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Participants */}
      <button
        onClick={handleParticipantsToggle}
        className={`control-btn ${isParticipantsOpen ? 'bg-brand-600/30 text-brand-400' : 'control-btn-active'}`}
        title="Participants"
      >
        <Users size={20} />
      </button>

      {/* Leave */}
      <button
        onClick={onLeave}
        className="control-btn bg-red-600 hover:bg-red-700 text-white ml-4"
        title="Leave meeting"
      >
        <PhoneOff size={20} />
      </button>
    </div>
  );
};

export default MeetingControls;
