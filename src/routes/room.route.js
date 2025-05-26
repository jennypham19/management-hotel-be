// src/routes/room.route.js
const express = require('express');
const router = express.Router();
const roomController = require('../controllers/room.controller');

router.get('/get-list-floor/:floorId/room',roomController.getRoomsByFloor);

// router.get('/:roomId', (req, res) => { // Tạm thời bình luận route có param
//   res.send(`Response for room ${req.params.roomId}`);
// });

module.exports = router;