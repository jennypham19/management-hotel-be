// src/server.js
const http = require('http');
const app = require('./app');
const config = require('./config');
const logger = require('./config/logger');
const { sequelize } = require('../models');
const { initializeWebSocketServer } = require('./websocket');

let server;
let httpServer;

const startServer = async () => {
  try {
    await sequelize.authenticate(); 
    logger.info('Database connection successful.');
    httpServer = http.createServer(app);
    initializeWebSocketServer(httpServer);
    httpServer.listen(config.port, () => {
      logger.info(`Server (HTTP & WebSocket) listening on port ${config.port} in ${config.env || 'development'} mode`);
    });
  } catch (error) {
    logger.error('Failed to start server or connect to the database:', error);
    process.exit(1);
  }
};

startServer();

const exitHandler = () => {
  if (httpServer) {
    httpServer.close(() => {
      logger.info('Server closed');
      process.exit(0); 
    });
  } else {
    process.exit(1); 
  }
};

const unexpectedErrorHandler = (error,origin) => {
  logger.error(`UNHANDLED ${origin}! Shutting down...`);
  logger.error('UNHANDLED ERROR:', error);
  exitHandler();
};

process.on('uncaughtException', (error) => {
  unexpectedErrorHandler(error, 'UNCAUGHT EXCEPTION');
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('UNHANDLED REJECTION!');
  logger.error('Reason:', reason);
  unexpectedErrorHandler(reason instanceof Error ? reason : new Error(`Unhandled Rejection: ${reason}`), 'UNHANDLED REJECTION');
});

process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  exitHandler();
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received: closing HTTP server (Ctrl+C)');
  exitHandler();
});