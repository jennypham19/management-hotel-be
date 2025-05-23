// src/server.js
const app = require('./app');
const config = require('./config');
const logger = require('./config/logger');
const { sequelize } = require('../models');
const { scheduleTokenCleanup } = require('./jobs/tokenCleanup.job');

let server;

const startServer = async () => {
  try {
    await sequelize.authenticate(); 
    logger.info('Database connection successful.');

    server = app.listen(config.port, () => {
      logger.info(`Server listening on port ${config.port} in ${config.env} mode`);

      if (config.env !== 'test') {
        try {
            scheduleTokenCleanup(); 
        } catch (scheduleError) {
            logger.error('Failed to schedule token cleanup job:', scheduleError);
        }
      }
    });
  } catch (error) {
    logger.error('Failed to start server or connect to the database:', error);
    process.exit(1);
  }
};

startServer();

const exitHandler = () => {
  if (server) {
    server.close(() => {
      logger.info('Server closed');
      process.exit(0); 
    });
  } else {
    process.exit(1); 
  }
};

const unexpectedErrorHandler = (error) => {
  logger.error('UNHANDLED ERROR:', error); // Log lỗi ra trước
  // Không nên gọi exitHandler() trực tiếp ở đây nếu bạn muốn server có cơ hội phục hồi
  // Hoặc nếu bạn muốn thực hiện các hành động dọn dẹp khác.
  // Trong trường hợp lỗi nghiêm trọng không thể phục hồi, exitHandler là phù hợp.
  // Đối với unhandledRejection, không phải lúc nào cũng cần thoát ứng dụng ngay.
  // Cân nhắc việc chỉ log lỗi và để ứng dụng tiếp tục nếu có thể.
  // Tuy nhiên, nếu đây là lỗi nghiêm trọng, việc thoát là an toàn nhất.
  if (server) { // Chỉ cố gắng đóng server nếu nó đã khởi động
    exitHandler();
  } else {
    process.exit(1); // Thoát ngay nếu server chưa khởi động
  }
};

process.on('uncaughtException', (error) => {
  logger.error('UNCAUGHT EXCEPTION! Shutting down...');
  logger.error(error);
  unexpectedErrorHandler(error); 
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('UNHANDLED REJECTION! Shutting down...');
  logger.error('Reason:', reason);
  logger.error('Promise:', promise);

  unexpectedErrorHandler(reason);
});

process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  exitHandler();
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received: closing HTTP server (Ctrl+C)');
  exitHandler();
});