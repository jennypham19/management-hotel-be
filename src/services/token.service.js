// src/services/token.service.js
const jwt = require('jsonwebtoken');
const moment = require('moment');
const { StatusCodes } = require('http-status-codes');
const appConfig = require('../config/appConfig');
const { Token, User } = require('../../models');
const ApiError = require('../utils/ApiError');
const { tokenTypes } = require('../config/tokens');

/**
 * Generate token
 * @param {ObjectId} userId
 * @param {Moment} expires
 * @param {string} type
 * @param {string} [secret=appConfig.jwt.secret]
 * @returns {string}
 */
const generateToken = (userId, expires, type, role, username, secret = appConfig.jwt.secret) => {
  const payload = {
    sub: userId,
    iat: moment().unix(),
    exp: expires.unix(),
    type,
    role,
    username,
  };
  return jwt.sign(payload, secret);
};

/**
 * Save a token
 * @param {string} token
 * @param {ObjectId} userId
 * @param {Moment} expires
 * @param {string} type
 * @param {boolean} [blacklisted=false]
 * @returns {Promise<Token>}
 */
const saveToken = async (token, userId, expires, type, blacklisted = false) => {
  const tokenDoc = await Token.create({
    token,
    user_id: userId,
    expires: expires.toDate(),
    type,
    blacklisted,
  });
  return tokenDoc;
};

/**
 * Verify token and return token doc (or throw an error if it is not valid)
 * @param {string} token
 * @param {string} type
 * @returns {Promise<Token>}
 */
const verifyToken = async (token, type) => {
  const payload = jwt.verify(token, appConfig.jwt.secret);
  if (payload.type !== type) {
    throw new Error('Invalid token type');
  }
  const tokenDoc = await Token.findOne({ where: { token, type, user_id: payload.sub, blacklisted: false } });
  if (!tokenDoc) {
    throw new Error('Token not found or blacklisted');
  }
  return tokenDoc; // Trả về token document (nếu cần thông tin user từ đây) hoặc payload
};


/**
 * Generate auth tokens
 * @param {User} user - Đối tượng user (có thể là JSON hoặc instance)
 * @returns {Promise<Object>}
 */
const generateAuthTokens = async (user) => {
  const userId = user.id;
  const userRole = user.role;
  const userName = user.username;

  if (!userId || !userRole || !userName) {
    throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, 'User information for token generation is incomplete.');
  }

  const accessTokenExpires = moment().add(appConfig.jwt.accessExpirationMinutes, 'minutes');
  const accessToken = generateToken(userId, accessTokenExpires, tokenTypes.ACCESS, userRole, userName);

  const refreshTokenExpires = moment().add(appConfig.jwt.refreshExpirationDays, 'days');
  const refreshToken = generateToken(userId, refreshTokenExpires, tokenTypes.REFRESH, userRole, userName);
  await saveToken(refreshToken, userId, refreshTokenExpires, tokenTypes.REFRESH);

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

/**
 * Xóa (blacklist) một refresh token khỏi DB
 * @param {string} refreshToken
 * @returns {Promise}
 */
const blacklistRefreshToken = async (refreshToken) => {
  console.log("refreshToken: ",refreshToken);
  
  const tokenDoc = await Token.findOne({
    where: {
      token: refreshToken,
      type: tokenTypes.REFRESH 
    }
  });
  if (!tokenDoc) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Refresh token not found');
  }
  tokenDoc.blacklisted = true;
  await tokenDoc.save();
  return tokenDoc; 
};


module.exports = {
  generateToken,
  saveToken,
  verifyToken,
  generateAuthTokens,
  blacklistRefreshToken,
};