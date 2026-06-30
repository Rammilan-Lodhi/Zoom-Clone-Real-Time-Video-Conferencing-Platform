const User = require('../models/User');
const PasswordResetToken = require('../models/PasswordResetToken');
const { generateToken } = require('../utils/generateToken');
const { sendPasswordResetEmail } = require('../services/emailService');
const { success, error } = require('../utils/apiResponse');

// POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return error(res, 'Email already exists. Please use a different email.', 409);
    }

    const user = await User.create({ name, email, password });
    const token = generateToken(user._id);

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return success(res, 'Registration successful. Welcome to ZoomClone!', { user, token }, 201);
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return error(res, 'Incorrect email or password.', 401);
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return error(res, 'Incorrect email or password.', 401);
    }

    const token = generateToken(user._id);

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const userObj = user.toJSON();
    return success(res, 'Login successful.', { user: userObj, token });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/logout
const logout = async (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  });
  return success(res, 'Logout successful.');
};

// GET /api/auth/me
const getMe = async (req, res) => {
  return success(res, 'User retrieved.', { user: req.user });
};

// POST /api/auth/forgot-password
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return error(res, 'No account found with this email address.', 404);
    }

    // Invalidate existing tokens
    await PasswordResetToken.deleteMany({ user: user._id });

    const rawToken = PasswordResetToken.generateToken();
    await PasswordResetToken.create({
      user: user._id,
      token: rawToken,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${rawToken}`;

    try {
      await sendPasswordResetEmail(user.email, user.name, resetUrl);
    } catch (emailError) {
      await PasswordResetToken.deleteMany({ user: user._id });
      return error(res, 'Failed to send reset email. Please try again later.', 500);
    }

    return success(res, 'Password reset email sent. Please check your inbox.');
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/reset-password/:token
const resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    const resetToken = await PasswordResetToken.findOne({ token, used: false });

    if (!resetToken) {
      return error(res, 'Invalid or expired reset token.', 400);
    }

    if (resetToken.isExpired()) {
      await resetToken.deleteOne();
      return error(res, 'Reset token has expired. Please request a new one.', 400);
    }

    const user = await User.findById(resetToken.user);
    if (!user) {
      return error(res, 'User not found.', 404);
    }

    user.password = password;
    await user.save();

    resetToken.used = true;
    await resetToken.save();

    // Invalidate all other reset tokens for this user
    await PasswordResetToken.deleteMany({ user: user._id });

    return success(res, 'Password updated successfully. You can now log in with your new password.');
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/verify-reset-token/:token
const verifyResetToken = async (req, res, next) => {
  try {
    const { token } = req.params;
    const resetToken = await PasswordResetToken.findOne({ token, used: false });

    if (!resetToken || resetToken.isExpired()) {
      return error(res, 'Invalid or expired reset token.', 400);
    }

    return success(res, 'Token is valid.');
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, logout, getMe, forgotPassword, resetPassword, verifyResetToken };
