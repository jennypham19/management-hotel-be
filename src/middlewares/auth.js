// src/middlewares/auth.js
const jwt = require('jsonwebtoken');
const { StatusCodes } = require('http-status-codes');
const appConfig = require('../config/appConfig'); 
const ApiError = require('../utils/ApiError');
const { User } = require('../../models'); 
const { tokenTypes } = require('../config/tokens'); 
const logger = require('../config/logger');

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new ApiError(StatusCodes.UNAUTHORIZED, 'You are not logged in! Please log in to get access.'));
  }

  try {
    const decoded = jwt.verify(token, appConfig.jwt.secret);

    // Kiểm tra xem token có phải là ACCESS token không
    if (decoded.type !== tokenTypes.ACCESS) { // Sử dụng hằng số tokenTypes.ACCESS
        return next(new ApiError(StatusCodes.UNAUTHORIZED, 'Invalid token type. Access token required.'));
    }

    // Kiểm tra xem user còn tồn tại không
    const currentUser = await User.findByPk(decoded.sub, {
      attributes: { exclude: ['password_hash'] }, // Loại bỏ password_hash
    });

    if (!currentUser) {
      return next(new ApiError(StatusCodes.UNAUTHORIZED, 'The user belonging to this token no longer exists.'));
    }


    // GẮN USER VÀO REQUEST
    req.user = currentUser.toJSON();
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new ApiError(StatusCodes.UNAUTHORIZED, 'Your access token has expired! Please refresh your token or log in again.'));
    }
    if (err.name === 'JsonWebTokenError') {
      return next(new ApiError(StatusCodes.UNAUTHORIZED, 'Invalid access token. Please log in again!'));
    }
    // Các lỗi không mong muốn khác
    logger.error('Unexpected error in protect middleware:', err); // Log lỗi để debug
    next(new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, 'Authentication failed due to an internal error.'));
  }
};

module.exports = { protect };