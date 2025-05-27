const express = require('express');
const floorController = require('../controllers/floor.controller');

const router = express.Router();

/**
 * @openapi
 * /floors/get-list-floors:
 *   get:
 *     summary: Get list floor
 *     tags: [Floors]
 *     security:
 *       - bearerAuth: [] # Yêu cầu xác thực Bearer (JWT) qua access token
 *     responses:
 *       "200":
 *         description: Successful operation. Returns list floors.
 *         content:
 *           application/json:
 *             schema:
 *               type: object # Hoặc tham chiếu đến schema Floor nếu response data chỉ là floor object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: List floors fetched successfully
 *                 data:
 *                   $ref: '#/components/schemas/Floor' # Tham chiếu đến Floor schema đã định nghĩa
 *       "401":
 *         $ref: '#/components/responses/Unauthorized' # Tham chiếu đến response lỗi chung
 */

router.get('/get-list-floors', floorController.getAllFloor);

module.exports = router;