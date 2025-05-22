// src/server.js
const app = require('./app');
const config = require('./config');
const logger = require('./config/logger');
const { sequelize } = require('../models'); // Import sequelize instance từ models/index.js

let server;

const startServer = async () => {
  try {
    await sequelize.authenticate(); // Kiểm tra kết nối DB
    logger.info('Database connection successful.');

    server = app.listen(config.port, () => {
      logger.info(`Server listening on port ${config.port} in ${config.env} mode`);
    });
  } catch (error) {
    logger.error('Failed to connect to the database:', error);
    process.exit(1);
  }
};

startServer();

const exitHandler = () => {
  if (server) {
    server.close(() => {
      logger.info('Server closed');
      process.exit(1);
    });
  } else {
    process.exit(1);
  }
};

const unexpectedErrorHandler = (error) => {
  logger.error('UNHANDLED ERROR:', error);
  exitHandler();
};

process.on('uncaughtException', unexpectedErrorHandler);
process.on('unhandledRejection', unexpectedErrorHandler);

process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  exitHandler();
});