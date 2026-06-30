const express = require('express');
const router = express.Router();
const {
  createMeeting,
  getMeeting,
  joinMeeting,
  leaveMeeting,
  endMeeting,
  getUserMeetings,
  sendChatMessage,
  getChatMessages,
} = require('../controllers/meetingController');
const { authenticate } = require('../middlewares/authenticate');
const { validate } = require('../middlewares/validate');
const { createMeetingValidators } = require('../validators/meetingValidators');

router.use(authenticate);

router.get('/', getUserMeetings);
router.post('/', createMeetingValidators, validate, createMeeting);
router.get('/:meetingId', getMeeting);
router.post('/:meetingId/join', joinMeeting);
router.post('/:meetingId/leave', leaveMeeting);
router.post('/:meetingId/end', endMeeting);
router.post('/:meetingId/chat', sendChatMessage);
router.get('/:meetingId/chat', getChatMessages);

module.exports = router;
