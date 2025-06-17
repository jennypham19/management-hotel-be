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

    const commandSent = sendRefreshCommandToDevice(deviceId, roomId);

    if (commandSent) {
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
            return res.status(400).send({ message: 'Room ID and staff info are required.' });
        }
        
        const wss = getWebSocketServer();
        if (wss) {
            wss.clients.forEach(client => {
                if (client.roomId === roomId && client.readyState === WebSocket.OPEN) {
                    
                    const message = {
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

                    client.send(JSON.stringify(message));
                    console.log(`Sent STAFF_INFO_UPDATE to device in room ${roomId}`);
                }
            });
        }
        
        // Đồng thời, có thể gửi cả tin nhắn refresh task như cũ
        wss.clients.forEach(client => {
            if (client.roomId === roomId && client.readyState === WebSocket.OPEN) {
                client.send(JSON.stringify({ action: 'REFRESH_DETAILED_TASKS', targetRoomId: roomId }));
            }
        });
        
        res.status(200).send({ message: 'Check-in processed and signals sent.' });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    triggerTaskRefreshController,
    handleStaffCheckIn
};