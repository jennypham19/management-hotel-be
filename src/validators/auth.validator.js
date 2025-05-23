// src/validators/auth.validator.js
const Joi = require('joi');

/**
 * @openapi
 * components:
 *   schemas:
 *     AuthRegisterPayload:
 *       type: object
 *       required:
 *         - username
 *         - password
 *         - fullName
 *       properties:
 *         username:
 *           type: string
 *           minLength: 3
 *           example: newuser
 *         password:
 *           type: string
 *           format: password
 *           minLength: 6
 *           example: Pa$$wOrd123
 *         fullName:
 *           type: string
 *           example: New User Name
 *         email:
 *           type: string
 *           format: email
 *           example: newuser@example.com
 *         phone_number:
 *           type: string
 *           example: "0912345678"
 *     AuthLoginPayload:
 *       type: object
 *       required:
 *         - identifier
 *         - password
 *       properties:
 *         identifier:
 *           type: string
 *           description: Can be username or phone number
 *           example: staff_cleaner_01
 *         password:
 *           type: string
 *           format: password
 *           example: staffPass123!
 *     AuthTokens:
 *       type: object
 *       properties:
 *         access:
 *           type: object
 *           properties:
 *             token:
 *               type: string
 *               example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *             expires:
 *               type: string
 *               format: date-time
 *               example: "2025-05-22T09:17:13.689Z"
 *         refresh:
 *           type: object
 *           properties:
 *             token:
 *               type: string
 *               example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *             expires:
 *               type: string
 *               format: date-time
 *               example: "2025-06-21T08:47:13.690Z"
 */

const register = {
  body: Joi.object().keys({
    username: Joi.string().required().min(3),
    password: Joi.string().required().min(6),
    fullName: Joi.string().required(),
    role: Joi.string().valid('manager', 'staff').default('staff'),
    phone_number: Joi.string().allow(null, '').pattern(/^[0-9]{10,15}$/), 
  }),
};

const registerWithPhone = {
  body: Joi.object().keys({
    phone_number: Joi.string().required().pattern(/^[0-9]{10,15}$/).messages({ 
      'string.pattern.base': 'Số điện thoại phải là 10-15 chữ số.',
      'string.empty': 'Số điện thoại là bắt buộc',
      'any.required': 'Số điện thoại là bắt buộc',
    }),
    password: Joi.string().required().min(6).messages({
      'string.min': 'Mật khẩu phải có ít nhất 6 ký tự',
      'string.empty': 'Mật khẩu là bắt buộc',
      'any.required': 'Mật khẩu là bắt buộc',
    }),
    fullName: Joi.string().required().messages({
      'string.empty': 'Họ và tên là bắt buộc',
      'any.required': 'Họ và tên là bắt buộc',
    }),
  }),
};

const login = {
    body: Joi.object().keys({
      identifier: Joi.string().required().messages({
        'string.empty': 'Phone number or username is required',
        'any.required': 'Phone number or username is required',
      }),
      password: Joi.string().required().messages({ /* ... */ }),
    }),
  };
  

const logout = {
  body: Joi.object().keys({
    refreshToken: Joi.string().required().messages({
      'string.empty': 'Refresh token is required',
      'any.required': 'Refresh token is required',
    }),
  }),
};

/**
 * @openapi
 * components:
 *   schemas:
 *     AuthRefreshTokensPayload:
 *       type: object
 *       required:
 *         - refreshToken
 *       properties:
 *         refreshToken:
 *           type: string
 *           example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjMsImlhdCI6MTY3ODg4NjQwMCwiZXhwIjoxNjc5NDkwODAwLCJ0eXBlIjoicmVmcmVzaCIsInJvbGUiOiJzdGFmZiJ9.abcdef..."
 *           description: The refresh token to be used for generating new tokens.
 *     AuthTokens:
 *       type: object
 *       properties:
 *         access:
 *           type: object
 *           properties:
 *             token:
 *               type: string
 *             expires:
 *               type: string
 *               format: date-time
 *         refresh:
 *           type: object
 *           properties:
 *             token:
 *               type: string
 *             expires:
 *               type: string
 *               format: date-time
 */
const refreshTokens = {
  body: Joi.object().keys({
    refreshToken: Joi.string().required().messages({
      'string.empty': 'Refresh token is required',
      'any.required': 'Refresh token is required',
    }),
  }),
};


module.exports = {
  register,
  registerWithPhone,
  login,
  logout,
  refreshTokens
};