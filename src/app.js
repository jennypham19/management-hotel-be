// src/app.js
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan'); // Bạn có thể bỏ comment dòng morgan ở dưới nếu muốn dùng

const config = require('./config'); // Từ src/config/index.js
const logger = require('./config/logger'); // Từ src/config/logger.js
const { StatusCodes } = require('http-status-codes');
const ApiError = require('./utils/ApiError'); // Từ src/utils/ApiError.js
const errorHandler = require('./middlewares/errorHandler'); // Từ src/middlewares/errorHandler.js
const apiRoutes = require('./routes'); // Từ src/routes/index.js

// Swagger / OpenAPI Documentation imports
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const swaggerOptions = require('./config/swagger.config'); // Từ src/config/swagger.config.js

const app = express();

// Set security HTTP headers
app.use(helmet());

// Parse json request body
app.use(express.json());

// Parse urlencoded request body
app.use(express.urlencoded({ extended: true }));

// CORS Configuration
const corsOptions = {
    origin: 'http://localhost:3000', // CHỈ CHO PHÉP ORIGIN CỦA FRONTEND
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'timezone'],
    credentials: true,
    optionsSuccessStatus: 200 // Mặc định là 204, một số trình duyệt cũ không thích
};
app.use(cors(corsOptions));

// HTTP request logger (morgan) - Bỏ comment nếu muốn dùng trong development
if (config.env === 'development') { // Chỉ log trong development
  app.use(morgan('dev'));
}

// Swagger / OpenAPI Documentation Route
// Đảm bảo swaggerOptions đã được định nghĩa chính xác trong swagger.config.js
try {
    const specs = swaggerJsdoc(swaggerOptions);
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, { explorer: true }));
    logger.info('Swagger UI available at /api-docs');
} catch (error) {
    logger.error('Failed to initialize Swagger JSDoc:', error);
}


// API routes v1
app.use('/api/v1', apiRoutes);
logger.info('API routes mounted under /api/v1');


// Send back a 404 error for any unknown API request
app.use((req, res, next) => {
  next(new ApiError(StatusCodes.NOT_FOUND, 'API Route Not Found'));
});

// Global error handler (phải là middleware cuối cùng)
app.use(errorHandler);

module.exports = app;