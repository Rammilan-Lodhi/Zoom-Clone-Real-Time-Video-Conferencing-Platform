const express = require('express');
const router = express.Router();
const {
  register,
  login,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  verifyResetToken,
} = require('../controllers/authController');
const { authenticate } = require('../middlewares/authenticate');
const { validate } = require('../middlewares/validate');
const { authLimiter, passwordResetLimiter } = require('../middlewares/rateLimiter');
const {
  registerValidators,
  loginValidators,
  forgotPasswordValidators,
  resetPasswordValidators,
} = require('../validators/authValidators');

router.post('/register', authLimiter, registerValidators, validate, register);
router.post('/login', authLimiter, loginValidators, validate, login);
router.post('/logout', logout);
router.get('/me', authenticate, getMe);
router.post('/forgot-password', passwordResetLimiter, forgotPasswordValidators, validate, forgotPassword);
router.get('/verify-reset-token/:token', verifyResetToken);
router.post('/reset-password/:token', passwordResetLimiter, resetPasswordValidators, validate, resetPassword);

module.exports = router;
