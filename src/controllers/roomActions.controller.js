// src/controllers/roomActions.controller.js
const { StatusCodes } = require('http-status-codes');
const catchAsync = require('../utils/catchAsync'); // Giả sử bạn có hàm tiện ích này
const { sendRefreshCommandToDevice } = require('../websocket'); // Import hàm từ websocket.js
const ApiError = require('../utils/ApiError');
const logger = require('../config/logger'); // Để log nếu cần

const triggerTaskRefreshController = catchAsync(async (req, res) => {
    // Lấy deviceId và roomId từ query parameters của URL
    // Ví dụ URL: /api/v1/room-actions/trigger-task-refresh?deviceId=TV_101&roomId=1
    const { deviceId, roomId } = req.query;

    logger.info(`[RoomActionsController] Received trigger to refresh tasks for device: ${deviceId}, room: ${roomId}`);

    if (!deviceId || !roomId) {
        throw new ApiError(StatusCodes.BAD_REQUEST, 'Cả deviceId và roomId là bắt buộc trong query parameters.');
    }

    // Gọi hàm để gửi lệnh qua WebSocket
    const commandSent = sendRefreshCommandToDevice(deviceId, roomId);

    if (commandSent) {
        res.status(StatusCodes.OK).send({
            success: true,
            message: `Lệnh làm mới danh sách công việc đã được gửi tới thiết bị ${deviceId} cho phòng ${roomId}.`
        });
    } else {
        // Điều này có thể xảy ra nếu deviceId không được tìm thấy trong danh sách client WebSocket
        // hoặc kết nối WebSocket không còn mở.
        // Trả về lỗi cho phía client quét QR (điện thoại) biết.
        throw new ApiError(StatusCodes.NOT_FOUND, `Không tìm thấy thiết bị ${deviceId} đang kết nối hoặc không thể gửi lệnh.`);
    }
});

module.exports = {
    triggerTaskRefreshController,
};