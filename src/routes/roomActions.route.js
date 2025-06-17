// src/routes/roomActions.route.js
const express = require('express');
const roomActionsController = require('../controllers/roomActions.controller');
// const auth = require('../middlewares/auth'); // Bạn có thể muốn thêm xác thực cho API này

const router = express.Router();

// Endpoint mà QR code sẽ gọi đến (ví dụ: bằng điện thoại)
// Sử dụng GET vì điện thoại quét QR thường dễ dàng mở một URL GET.
// Nếu bạn muốn dùng POST, QR code có thể cần mở một trang web nhỏ để thực hiện POST.
// Với GET, thông tin được truyền qua query params.
router.post(
    '/trigger-task-refresh',
    // auth(), // CÂN NHẮC BẢO MẬT: Ai được phép trigger? Có thể cần một API key đơn giản hoặc giới hạn IP.
    roomActionsController.triggerTaskRefreshController
);
router.post('/staff-checked-in', auth(), roomActionsController.handleStaffCheckIn);

module.exports = router;