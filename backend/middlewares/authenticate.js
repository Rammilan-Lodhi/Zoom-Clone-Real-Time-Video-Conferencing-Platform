const { verifyToken } = require('../utils/generateToken');
const User = require('../models/User');
const { error } = require('../utils/apiResponse');

const authenticate = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return error(res, 'Authentication required. Please log in.', 401);
    }

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return error(res, 'User not found. Please log in again.', 401);
    }

    if (!user.isActive) {
      return error(res, 'Your account has been deactivated.', 403);
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError') {
      return error(res, 'Invalid token. Please log in again.', 401);
    }
    if (err.name === 'TokenExpiredError') {
      return error(res, 'Token expired. Please log in again.', 401);
    }
    return error(res, 'Authentication failed.', 401);
  }
};

module.exports = { authenticate };
