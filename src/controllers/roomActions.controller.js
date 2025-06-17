// src/controllers/roomActions.controller.js
const { StatusCodes } = require('http-status-codes');
const catchAsync = require('../utils/catchAsync'); // Giả sử bạn có hàm tiện ích này
const { sendMessageToRoom } = require('../websocket'); // Import hàm từ websocket.js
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

    const refreshMessage = {
        action: 'REFRESH_DETAILED_TASKS',
        targetRoomId: roomId
    };

    // Gọi "người đưa thư"
    const sent = sendMessageToRoom(roomId, refreshMessage);

    if (sent) {
        res.status(StatusCodes.OK).send({
            success: true,
            message: `Lệnh làm mới danh sách công việc đã được gửi tới thiết bị ${deviceId} cho phòng ${roomId}.`
        });
    } else {
        throw new ApiError(StatusCodes.NOT_FOUND, `Không tìm thấy thiết bị ${deviceId} đang kết nối hoặc không thể gửi lệnh.`);
    }
});

const handleStaffCheckIn = (req, res, next) => {
    try {
        const { roomId } = req.body;
        const staffProfile = req.user;

        if (!roomId || !staffProfile) {
            return res.status(StatusCodes.BAD_REQUEST).send({ success: false, message: 'Room ID and staff info are required.' });
        }

        logger.info(`[handleStaffCheckIn] Processing check-in for room ${roomId} by ${staffProfile.email}`);

        // 1. Chuẩn bị tin nhắn cập nhật thông tin nhân viên
        const staffInfoMessage = {
            action: 'STAFF_INFO_UPDATE',
            targetRoomId: roomId,
            payload: {
                id: staffProfile.id,
                full_name: staffProfile.full_name,
                email: staffProfile.email,
                avatar_url: staffProfile.avatar_url,
                role: staffProfile.role,
            }
        };

        // 3. Gửi cả hai tin nhắn đến phòng
        sendMessageToRoom(roomId, staffInfoMessage);

        res.status(StatusCodes.OK).send({ success: true, message: 'Check-in processed. Real-time signals sent if any client was connected.' });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    triggerTaskRefreshController,
    handleStaffCheckIn
};