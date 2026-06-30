const { body, param } = require('express-validator');

const createMeetingValidators = [
  body('title')
    .trim()
    .notEmpty().withMessage('Meeting title is required.')
    .isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters.'),
];

const joinMeetingValidators = [
  param('meetingId')
    .trim()
    .notEmpty().withMessage('Meeting ID is required.'),
];

module.exports = { createMeetingValidators, joinMeetingValidators };
