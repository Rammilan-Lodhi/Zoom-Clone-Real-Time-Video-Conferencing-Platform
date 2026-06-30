const Meeting = require('../models/Meeting');
const { success, error } = require('../utils/apiResponse');

// POST /api/meetings
const createMeeting = async (req, res, next) => {
  try {
    const { title } = req.body;
    const meeting = await Meeting.create({
      title,
      host: req.user._id,
      status: 'waiting',
      participants: [
        {
          user: req.user._id,
          name: req.user.name,
          role: 'host',
          isActive: true,
        },
      ],
    });
    await meeting.populate('host', 'name email');
    return success(res, 'Meeting created successfully.', { meeting }, 201);
  } catch (err) {
    next(err);
  }
};

// GET /api/meetings/:meetingId
const getMeeting = async (req, res, next) => {
  try {
    const { meetingId } = req.params;
    const meeting = await Meeting.findOne({ meetingId }).populate('host', 'name email');
    if (!meeting) {
      return error(res, 'Meeting not found. Please check the Meeting ID and try again.', 404);
    }
    if (meeting.status === 'ended') {
      return error(res, 'This meeting has ended.', 410);
    }
    return success(res, 'Meeting found.', { meeting });
  } catch (err) {
    next(err);
  }
};

// POST /api/meetings/:meetingId/join
const joinMeeting = async (req, res, next) => {
  try {
    const { meetingId } = req.params;
    const meeting = await Meeting.findOne({ meetingId }).populate('host', 'name email');

    if (!meeting) {
      return error(res, 'Meeting not found. Please check the Meeting ID.', 404);
    }
    if (meeting.status === 'ended') {
      return error(res, 'This meeting has ended.', 410);
    }

    // Check if already a participant
    const existingParticipant = meeting.participants.find(
      (p) => p.user.toString() === req.user._id.toString() && p.isActive
    );

    if (!existingParticipant) {
      const isHost = meeting.host._id.toString() === req.user._id.toString();
      meeting.participants.push({
        user: req.user._id,
        name: req.user.name,
        role: isHost ? 'host' : 'participant',
        isActive: true,
      });

      if (meeting.status === 'waiting') {
        meeting.status = 'active';
        meeting.startedAt = new Date();
      }

      await meeting.save();
    }

    return success(res, 'Joined meeting successfully.', { meeting });
  } catch (err) {
    next(err);
  }
};

// POST /api/meetings/:meetingId/leave
const leaveMeeting = async (req, res, next) => {
  try {
    const { meetingId } = req.params;
    const meeting = await Meeting.findOne({ meetingId });

    if (!meeting) {
      return error(res, 'Meeting not found.', 404);
    }

    const participant = meeting.participants.find(
      (p) => p.user.toString() === req.user._id.toString() && p.isActive
    );

    if (participant) {
      participant.isActive = false;
      participant.leftAt = new Date();
    }

    await meeting.save();
    return success(res, 'Left meeting successfully.');
  } catch (err) {
    next(err);
  }
};

// POST /api/meetings/:meetingId/end
const endMeeting = async (req, res, next) => {
  try {
    const { meetingId } = req.params;
    const meeting = await Meeting.findOne({ meetingId });

    if (!meeting) {
      return error(res, 'Meeting not found.', 404);
    }

    if (meeting.host.toString() !== req.user._id.toString()) {
      return error(res, 'Only the host can end the meeting.', 403);
    }

    meeting.status = 'ended';
    meeting.endedAt = new Date();
    meeting.participants.forEach((p) => {
      p.isActive = false;
      if (!p.leftAt) p.leftAt = new Date();
    });

    await meeting.save();
    return success(res, 'Meeting ended successfully.');
  } catch (err) {
    next(err);
  }
};

// GET /api/meetings
const getUserMeetings = async (req, res, next) => {
  try {
    const meetings = await Meeting.find({ host: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('host', 'name email');
    return success(res, 'Meetings retrieved.', { meetings });
  } catch (err) {
    next(err);
  }
};

// POST /api/meetings/:meetingId/chat
const sendChatMessage = async (req, res, next) => {
  try {
    const { meetingId } = req.params;
    const { message } = req.body;

    if (!message || !message.trim()) {
      return error(res, 'Message cannot be empty.', 400);
    }

    const meeting = await Meeting.findOne({ meetingId });
    if (!meeting) return error(res, 'Meeting not found.', 404);

    const chatMessage = {
      sender: req.user._id,
      senderName: req.user.name,
      message: message.trim(),
      timestamp: new Date(),
    };

    meeting.chatMessages.push(chatMessage);
    await meeting.save();

    return success(res, 'Message sent.', { message: chatMessage }, 201);
  } catch (err) {
    next(err);
  }
};

// GET /api/meetings/:meetingId/chat
const getChatMessages = async (req, res, next) => {
  try {
    const { meetingId } = req.params;
    const meeting = await Meeting.findOne({ meetingId }).select('chatMessages');
    if (!meeting) return error(res, 'Meeting not found.', 404);
    return success(res, 'Chat messages retrieved.', { messages: meeting.chatMessages });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createMeeting,
  getMeeting,
  joinMeeting,
  leaveMeeting,
  endMeeting,
  getUserMeetings,
  sendChatMessage,
  getChatMessages,
};
