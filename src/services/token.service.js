// src/services/token.service.js
const jwt = require('jsonwebtoken');
const { StatusCodes } = require('http-status-codes');
const moment = require('moment'); // Cần cài đặt: npm install moment
const config = require('../config');
const ApiError = require('../utils/ApiError');
const { User } = require('../../models'); // Giả sử bạn sẽ có model Token để lưu refresh token

const generateToken = (userId, expires, type, secret = config.jwt.secret) => {
  const payload = {
    sub: userId,
    iat: moment().unix(),
    exp: expires.unix(),
    type,
  };
  return jwt.sign(payload, secret);
};

const verifyToken = async (token, type) => {
  try {
    const payload = jwt.verify(token, config.jwt.secret);
    if (payload.type !== type) {
      throw new Error('Invalid token type');
    }
    // Bạn có thể kiểm tra token trong DB ở đây nếu cần (ví dụ, cho refresh token)
    // const tokenDoc = await Token.findOne({ token, type, user: payload.sub, blacklisted: false });
    // if (!tokenDoc) {
    //   throw new Error('Token not found');
    // }
    return payload;
  } catch (error) {
    throw new ApiError(StatusCodes.UNAUTHORIZED, 'Token is invalid or expired');
  }
};

const generateAuthTokens = async (user) => {
  const accessTokenExpires = moment().add(config.jwt.accessExpirationMinutes, 'minutes');
  const accessToken = generateToken(user.id, accessTokenExpires, 'access');

  const refreshTokenExpires = moment().add(config.jwt.refreshExpirationDays, 'days');
  const refreshToken = generateToken(user.id, refreshTokenExpires, 'refresh');
  // Lưu refresh token vào DB (cần tạo model Token)
  // await saveToken(refreshToken, user.id, refreshTokenExpires, 'refresh');

  return {
    access: {
      token: accessToken,
      expires: accessTokenExpires.toDate(),
    },
    refresh: {
      token: refreshToken,
      expires: refreshTokenExpires.toDate(),
    },
  };
};

module.exports = {
  generateToken,
  verifyToken,
  generateAuthTokens,
};