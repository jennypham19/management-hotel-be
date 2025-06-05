// src/websocket.js
const WebSocket = require('ws');
const url = require('url');
const logger = require('./config/logger');

// Map để lưu trữ các client WebSocket đang kết nối: deviceId -> WebSocket_instance
const clients = new Map();

function initializeWebSocketServer(httpServer) {
  const wss = new WebSocket.Server({ server: httpServer, path: '/ws' }); // path cho WebSocket, ví dụ /ws

  wss.on('connection', (ws, req) => {
    const parameters = url.parse(req.url, true).query;
    const deviceId = parameters.deviceId;
    const roomId = parameters.roomId;

    if (!deviceId || !roomId) {
      logger.warn('[WebSocket] Connection attempt without deviceId or roomId. Closing.');
      ws.terminate();
      return;
    }

    // Lưu trữ client
    clients.set(deviceId, { ws, roomId });
    logger.info(`[WebSocket] Client connected: ${deviceId} for room ${roomId}. Total clients: ${clients.size}`);

    ws.on('message', (message) => {
      // Xử lý message từ client nếu cần (ví dụ: client gửi ping)
      logger.info(`[WebSocket] Received message from ${deviceId}: ${message}`);
      // Hiện tại chúng ta không mong đợi message từ client TV này
    });

    ws.on('close', () => {
      clients.delete(deviceId);
      logger.info(`[WebSocket] Client disconnected: ${deviceId}. Total clients: ${clients.size}`);
    });

    ws.on('error', (error) => {
      logger.error(`[WebSocket] Error on connection ${deviceId}:`, error);
      clients.delete(deviceId); // Xóa client nếu có lỗi
    });

    // Gửi message chào mừng hoặc xác nhận kết nối (tùy chọn)
    // ws.send(JSON.stringify({ type: 'connection_ack', message: `Connected as ${deviceId}` }));
  });

  logger.info('[WebSocket] Server is listening for WebSocket connections on /ws');
  return wss; // Trả về instance wss nếu cần dùng ở nơi khác
}

// Hàm để gửi lệnh refresh đến một deviceId cụ thể
function sendRefreshCommandToDevice(deviceId, targetRoomId) {
  const clientInfo = clients.get(deviceId);
  if (clientInfo && clientInfo.ws.readyState === WebSocket.OPEN) {
    // Chỉ gửi lệnh nếu TV đó đang hiển thị đúng phòng (hoặc bạn bỏ qua kiểm tra này)
    // if (clientInfo.roomId === targetRoomId) { // Quan trọng: đảm bảo clientInfo.roomId được cập nhật nếu TV đổi phòng
        const command = {
            action: 'REFRESH_DETAILED_TASKS',
            targetRoomId: targetRoomId // Phòng mà điện thoại đã quét QR
        };
        clientInfo.ws.send(JSON.stringify(command));
        logger.info(`[WebSocket] Sent REFRESH_DETAILED_TASKS command to ${deviceId} for room ${targetRoomId}`);
        return true;
    // } else {
        // logger.warn(`[WebSocket] Device ${deviceId} is connected for room ${clientInfo.roomId}, but trigger was for ${targetRoomId}. Command not sent.`);
        // return false;
    // }
  } else {
    logger.warn(`[WebSocket] Device ${deviceId} not found or connection not open. Command not sent.`);
    return false;
  }
}

module.exports = {
  initializeWebSocketServer,
  sendRefreshCommandToDevice,
};