// src/routes/room.route.js
const express = require('express');
const router = express.Router();
const roomController = require('../controllers/room.controller');

/**
 * @openapi
 * /rooms/get-list-floor/{floorId}/room:
 *   get:
 *     summary: Get list room by floor
 *     tags: [Rooms]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: floorId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Id of the floor
 *     responses:
 *       "200":
 *         description: List of room by floor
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
 *                   example: List rooms fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Room'
 *       "401":
 *         $ref: '#/components/responses/Unauthorized'
 */
router.get('/get-list-floor/:floorId/room',roomController.getRoomsByFloor);

router.get('/get-list-room', roomController.getRoomsHasTask);

router.post('/generate-link', roomController.generateLink);

router.get('/get-rooms', roomController.getListRooms);

// router.get('/:roomId', (req, res) => { // Tạm thời bình luận route có param
//   res.send(`Response for room ${req.params.roomId}`);
// });

module.exports = router;