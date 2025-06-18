// src/routes/roomActions.route.js
const express = require('express');
const roomActionsController = require('../controllers/roomActions.controller');
const { protect } = require('../middlewares/auth');

const router = express.Router();

// Endpoint mà QR code sẽ gọi đến (ví dụ: bằng điện thoại)
// Sử dụng GET vì điện thoại quét QR thường dễ dàng mở một URL GET.
// Nếu bạn muốn dùng POST, QR code có thể cần mở một trang web nhỏ để thực hiện POST.
// Với GET, thông tin được truyền qua query params.

router.post('/staff-checked-in', protect, roomActionsController.handleStaffCheckIn);

module.exports = router;