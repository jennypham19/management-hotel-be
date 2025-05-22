// src/routes/room.route.js
const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.send('Response from /rooms (test)');
});

// router.get('/:roomId', (req, res) => { // Tạm thời bình luận route có param
//   res.send(`Response for room ${req.params.roomId}`);
// });

module.exports = router;