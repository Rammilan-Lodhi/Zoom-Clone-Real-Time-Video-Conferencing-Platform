import React, { createContext, useContext, useState, useCallback } from 'react';

const MeetingContext = createContext(null);

export const MeetingProvider = ({ children }) => {
  const [meeting, setMeeting] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isParticipantsOpen, setIsParticipantsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const addChatMessage = useCallback((msg) => {
    setChatMessages((prev) => [...prev, msg]);
    if (!document.hasFocus()) {
      setUnreadCount((c) => c + 1);
    }
  }, []);

  const clearUnread = useCallback(() => setUnreadCount(0), []);

  const updateParticipant = useCallback((socketId, updates) => {
    setParticipants((prev) =>
      prev.map((p) => (p.socketId === socketId ? { ...p, ...updates } : p))
    );
  }, []);

  const addParticipant = useCallback((participant) => {
    setParticipants((prev) => {
      const exists = prev.find((p) => p.socketId === participant.socketId);
      if (exists) return prev;
      return [...prev, participant];
    });
  }, []);

  const removeParticipant = useCallback((socketId) => {
    setParticipants((prev) => prev.filter((p) => p.socketId !== socketId));
  }, []);

  const resetMeeting = useCallback(() => {
    setMeeting(null);
    setParticipants([]);
    setChatMessages([]);
    setIsMuted(false);
    setIsCameraOff(false);
    setIsScreenSharing(false);
    setIsChatOpen(false);
    setIsParticipantsOpen(false);
    setUnreadCount(0);
  }, []);

  return (
    <MeetingContext.Provider
      value={{
        meeting, setMeeting,
        participants, setParticipants, addParticipant, removeParticipant, updateParticipant,
        chatMessages, setChatMessages, addChatMessage,
        isMuted, setIsMuted,
        isCameraOff, setIsCameraOff,
        isScreenSharing, setIsScreenSharing,
        isChatOpen, setIsChatOpen,
        isParticipantsOpen, setIsParticipantsOpen,
        unreadCount, clearUnread,
        resetMeeting,
      }}
    >
      {children}
    </MeetingContext.Provider>
  );
};

export const useMeeting = () => {
  const ctx = useContext(MeetingContext);
  if (!ctx) throw new Error('useMeeting must be used within MeetingProvider');
  return ctx;
};
