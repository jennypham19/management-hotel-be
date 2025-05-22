// src/validators/auth.validator.js
const Joi = require('joi');
const { userRoles } = require('../config/constants');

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
 *         - role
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
 *         role:
 *           type: string
 *           enum: ['admin', 'manager', 'staff']
 *           example: staff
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
    role: Joi.string().required().valid('manager', 'staff', 'admin'), // Thêm admin nếu cần
    // Thêm các trường khác nếu cần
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
  

// Thêm validator cho refresh token, forgot password, v.v. nếu cần

module.exports = {
  register,
  login,
};