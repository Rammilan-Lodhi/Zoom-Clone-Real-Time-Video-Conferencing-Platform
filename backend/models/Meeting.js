const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const participantSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    joinedAt: { type: Date, default: Date.now },
    leftAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
    isMuted: { type: Boolean, default: false },
    isCameraOff: { type: Boolean, default: false },
    role: { type: String, enum: ['host', 'participant'], default: 'participant' },
  },
  { _id: true }
);

const meetingSchema = new mongoose.Schema(
  {
    meetingId: {
      type: String,
      unique: true,
      default: () => uuidv4().replace(/-/g, '').substring(0, 12).toUpperCase(),
    },
    title: {
      type: String,
      required: [true, 'Meeting title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    participants: [participantSchema],
    status: {
      type: String,
      enum: ['waiting', 'active', 'ended'],
      default: 'waiting',
    },
    startedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
    maxParticipants: { type: Number, default: 100 },
    isPasswordProtected: { type: Boolean, default: false },
    password: { type: String, select: false, default: null },
    chatMessages: [
      {
        sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        senderName: String,
        message: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

meetingSchema.index({ host: 1 });
meetingSchema.index({ status: 1 });

module.exports = mongoose.model('Meeting', meetingSchema);
