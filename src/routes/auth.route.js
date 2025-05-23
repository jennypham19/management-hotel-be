// src/routes/auth.route.js
const express = require('express');
const validate = require('../middlewares/validate');
const authValidation = require('../validators/auth.validator');
const authController = require('../controllers/auth.controller');
const { protect } = require('../middlewares/auth');

const router = express.Router();
/**
 * @openapi
 * /auth/register:
 *   post:
 *     summary: Register as user with username
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AuthRegisterPayload'
 *     responses:
 *       "201":
 *         description: Created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User' # Bạn cần định nghĩa schema User (không có password_hash)
 *                 tokens:
 *                   $ref: '#/components/schemas/AuthTokens'
 *       "400":
 *         $ref: '#/components/responses/BadRequest' # Định nghĩa response lỗi chung
 */
router.post('/register', validate(authValidation.register), authController.register);

/**
 * @openapi
 * /auth/phone-register:
 *   post:
 *     summary: Register as user with phone number
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AuthRegisterWithPhonePayload'
 *     responses:
 *       "201":
 *         description: Created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     user:
 *                       $ref: '#/components/schemas/User'
 *                     tokens:
 *                       $ref: '#/components/schemas/AuthTokens'
 *       "400":
 *         $ref: '#/components/responses/BadRequest'
 *       "409":
 *         description: Conflict, e.g., phone number already taken or username generation issue.
 */
router.post('/phone-register', validate(authValidation.registerWithPhone), authController.registerWithPhoneNumber);


/**
 * @openapi
 * /auth/login:
 *   post:
 *     summary: User Login Minimal
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               identifier:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       "200":
 *         description: OK
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Login test OK
 */
router.post('/login', validate(authValidation.login), authController.login);
// JSDOC CHO ENDPOINT /auth/me
/**
 * @openapi
 * /auth/me:
 *   get:
 *     summary: Get current logged-in user's profile
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: [] # Yêu cầu xác thực Bearer (JWT)
 *     responses:
 *       "200":
 *         description: Successful operation. Returns user profile.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       "401":
 *         description: Unauthorized (token missing or invalid)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/me', protect, authController.getMe);
// Thêm các route khác: /logout, /refresh-tokens, ...

module.exports = router;