import React, { useState, useRef, useEffect } from 'react';
import { Send, X } from 'lucide-react';
import { useMeeting } from '../contexts/MeetingContext';
import { useAuth } from '../contexts/AuthContext';
import { formatTime } from '../utils/helpers';

const ChatPanel = ({ onSendMessage }) => {
  const { chatMessages, setIsChatOpen } = useMeeting();
  const { user } = useAuth();
  const [text, setText] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSend = () => {
    const msg = text.trim();
    if (!msg) return;
    onSendMessage(msg);
    setText('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full bg-dark-800 border-l border-white/5 w-80 flex-shrink-0">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
        <h3 className="font-semibold text-white text-sm">Chat</h3>
        <button onClick={() => setIsChatOpen(false)} className="text-gray-500 hover:text-white">
          <X size={16} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {chatMessages.length === 0 ? (
          <div className="text-center text-gray-600 text-sm mt-8">
            <p>No messages yet.</p>
            <p className="text-xs mt-1">Say hello to everyone!</p>
          </div>
        ) : (
          chatMessages.map((msg, i) => {
            const isOwn = msg.userId === user?._id || msg.senderName === user?.name;
            return (
              <div key={i} className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
                {!isOwn && (
                  <p className="text-xs text-gray-500 mb-1 px-1">{msg.senderName}</p>
                )}
                <div
                  className={`max-w-[85%] px-3 py-2 rounded-xl text-sm break-words ${
                    isOwn
                      ? 'bg-brand-600 text-white rounded-br-none'
                      : 'bg-dark-600 text-gray-200 rounded-bl-none'
                  }`}
                >
                  {msg.message}
                </div>
                <p className="text-xs text-gray-600 mt-0.5 px-1">{formatTime(msg.timestamp)}</p>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-white/5">
        <div className="flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            maxLength={500}
            className="input-field text-sm py-2 flex-1"
          />
          <button
            onClick={handleSend}
            disabled={!text.trim()}
            className="w-9 h-9 flex items-center justify-center bg-brand-600 hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl transition-colors flex-shrink-0"
          >
            <Send size={15} className="text-white" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatPanel;
