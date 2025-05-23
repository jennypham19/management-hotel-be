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

/**
 * @openapi
 * /auth/logout:
 *   post:
 *     summary: Logout user
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: [] 
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AuthLogoutPayload'
 *     responses:
 *       "200":
 *         description: OK, logout successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Logout successful
 *       "400":
 *         $ref: '#/components/responses/BadRequest'
 *       "401":
 *         $ref: '#/components/responses/Unauthorized' 
 *       "404":
 *         description: Refresh token not found
 */

router.post('/logout', validate(authValidation.logout), authController.logout);


// JSDOC CHO ENDPOINT /auth/me
/**
 * @openapi
 * /auth/me:
 *   get:
 *     summary: Get current logged-in user's profile
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: [] # Yêu cầu xác thực Bearer (JWT) qua access token
 *     responses:
 *       "200":
 *         description: Successful operation. Returns user profile.
 *         content:
 *           application/json:
 *             schema:
 *               type: object # Hoặc tham chiếu đến schema User nếu response data chỉ là user object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: User profile fetched successfully
 *                 data:
 *                   $ref: '#/components/schemas/User' # Tham chiếu đến User schema đã định nghĩa
 *       "401":
 *         $ref: '#/components/responses/Unauthorized' # Tham chiếu đến response lỗi chung
 */
router.get('/me', protect, authController.getMe); 

/**
 * @openapi
 * /auth/refresh-tokens:
 *   post:
 *     summary: Refresh access and refresh tokens
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AuthRefreshTokensPayload'
 *     responses:
 *       "200":
 *         description: OK, tokens refreshed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Tokens refreshed successfully
 *                 data:
 *                   $ref: '#/components/schemas/AuthTokens'
 *       "400":
 *         $ref: '#/components/responses/BadRequest' 
 *       "401":
 *         description: Unauthorized, if refresh token is invalid, expired, or blacklisted
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/responses/Unauthorized' 
 */
router.post('/refresh-tokens', validate(authValidation.refreshTokens), authController.refreshTokens);

module.exports = router;


module.exports = router;