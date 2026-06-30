import React from 'react';
import { PhoneOff, AlertTriangle } from 'lucide-react';

const EndMeetingConfirm = ({ onEnd, onLeave, onCancel }) => (
  <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
    <div className="glass-card w-full max-w-sm p-6 animate-slide-up">
      <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
        <AlertTriangle size={24} className="text-red-400" />
      </div>
      <h2 className="text-lg font-semibold text-white text-center mb-2">Leave meeting?</h2>
      <p className="text-sm text-gray-400 text-center mb-6">
        As the host, you can end the meeting for everyone or just leave.
      </p>
      <div className="space-y-2">
        <button onClick={onEnd} className="btn-danger w-full">End Meeting for Everyone</button>
        <button onClick={onLeave} className="btn-secondary w-full">Leave Meeting</button>
        <button onClick={onCancel} className="w-full py-2.5 text-gray-400 hover:text-white text-sm transition-colors">
          Cancel
        </button>
      </div>
    </div>
  </div>
);

export default EndMeetingConfirm;
