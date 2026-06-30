import React, { useState, useEffect } from 'react';
import { Copy, Users, Clock, Shield } from 'lucide-react';
import toast from 'react-hot-toast';
import { copyToClipboard, formatDuration, generateInviteLink } from '../utils/helpers';

const MeetingHeader = ({ meeting, participantCount, isHost }) => {
  const [seconds, setSeconds] = useState(0);
  const [showCopied, setShowCopied] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleCopyId = async () => {
    await copyToClipboard(meeting?.meetingId || '');
    toast.success('Meeting ID copied.');
    setShowCopied(true);
    setTimeout(() => setShowCopied(false), 2000);
  };

  const handleCopyLink = async () => {
    await copyToClipboard(generateInviteLink(meeting?.meetingId));
    toast.success('Invite link copied.');
  };

  return (
    <div className="bg-dark-800 border-b border-white/5 px-4 py-3 flex items-center justify-between gap-4">
      {/* Left: title + ID */}
      <div className="flex items-center gap-4 min-w-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-semibold text-white truncate max-w-[180px]">
              {meeting?.title || 'Meeting'}
            </h1>
            {isHost && (
              <span className="flex items-center gap-1 text-xs text-yellow-400 bg-yellow-400/10 px-1.5 py-0.5 rounded-full flex-shrink-0">
                <Shield size={10} />
                Host
              </span>
            )}
          </div>
          <button
            onClick={handleCopyId}
            className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300 transition-colors mt-0.5"
          >
            <span className="font-mono">{meeting?.meetingId}</span>
            <Copy size={10} />
            {showCopied && <span className="text-green-400">Copied!</span>}
          </button>
        </div>
      </div>

      {/* Center: stats */}
      <div className="hidden sm:flex items-center gap-4">
        <span className="flex items-center gap-1.5 text-sm text-gray-400">
          <Users size={14} />
          {participantCount}
        </span>
        <span className="flex items-center gap-1.5 text-sm text-gray-400">
          <Clock size={14} />
          {formatDuration(seconds)}
        </span>
      </div>

      {/* Right: copy invite */}
      <button
        onClick={handleCopyLink}
        className="btn-secondary py-1.5 px-3 text-xs flex items-center gap-1.5 flex-shrink-0"
      >
        <Copy size={13} />
        Copy Invite
      </button>
    </div>
  );
};

export default MeetingHeader;
