// src/routes/auth.route.js
const express = require('express');
const validate = require('../middlewares/validate');
const authValidation = require('../validators/auth.validator');
const authController = require('../controllers/auth.controller');
const { protect } = require('../middlewares/auth');

const router = express.Router();
/**
 * @openapi
 * tags:
 *   name: Auth
 *   description: Authentication, user registration, and profile management
 */

// JSDOC CHO ENDPOINT /auth/register
/**
 * @openapi
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AuthRegisterPayload'
 *     responses:
 *       "201":
 *         description: User registered successfully. Returns user object and auth tokens.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 tokens:
 *                   $ref: '#/components/schemas/AuthTokens'
 *       "400":
 *         description: Bad Request (e.g., validation error, username/email taken)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/register', validate(authValidation.register), authController.register);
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