// src/middlewares/auth.js
const jwt = require('jsonwebtoken');
const { StatusCodes } = require('http-status-codes');
const config = require('../config');
const ApiError = require('../utils/ApiError');
const { User } = require('../../models'); // Sequelize User model

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new ApiError(StatusCodes.UNAUTHORIZED, 'Please authenticate'));
  }

  try {
    const payload = jwt.verify(token, config.jwt.secret);
    // Kiểm tra xem user có tồn tại không (quan trọng nếu user bị xóa)
    const user = await User.findByPk(payload.sub); // sub là user id trong token
    if (!user) {
      return next(new ApiError(StatusCodes.UNAUTHORIZED, 'User not found'));
    }
    req.user = user.toJSON(); // Gán user object (Sequelize instance) vào req, loại bỏ các hàm của Sequelize
    delete req.user.password_hash; // Xóa password hash
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
        return next(new ApiError(StatusCodes.UNAUTHORIZED, 'Token expired, please log in again'));
    }
    return next(new ApiError(StatusCodes.UNAUTHORIZED, 'Authentication Failed'));
  }
};

// roles là một mảng các role được phép, ví dụ: ['admin', 'manager']
const authorize = (roles) => (req, res, next) => {
  if (!req.user || (roles.length && !roles.includes(req.user.role))) {
    return next(new ApiError(StatusCodes.FORBIDDEN, 'Forbidden: You do not have access rights'));
  }
  next();
};

module.exports = {
  protect,
  authorize,
};