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
const swaggerSpec = require('./config/swagger.config'); 

const path = require('path');
const { initializeDailyJobs } = require('./jobs/dailyTasks.job.js');
const { initializeTokenCleanupJobs } = require('./jobs/tokenCleanup.job.js');

const app = express();

// Set security HTTP headers
if (config.env === 'development') {
  app.use(morgan('dev'));
}

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// Parse json request body
app.use(express.json());

// Parse urlencoded request body
app.use(express.urlencoded({ extended: true }));

// CORS Configuration

const allowedOrigins = [];
if (config.env === 'development') {
  allowedOrigins.push('http://localhost:3000'); // Cho phép local dev

}
if (config.corsOriginFe) { // corsOriginFe là biến bạn định nghĩa trong config.js, lấy từ process.env.CORS_ORIGIN_FE
  // Cho phép nhiều origin nếu CORS_ORIGIN_FE chứa nhiều URL cách nhau bằng dấu phẩy
  config.corsOriginFe.split(',').forEach(origin => allowedOrigins.push(origin.trim()));
}

const corsOptions = {
  origin: function (origin, callback) {
    // Cho phép requests không có origin (ví dụ: mobile apps, curl) HOẶC origin nằm trong danh sách cho phép
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      logger.error(`CORS: Blocked origin - ${origin}. Allowed: ${allowedOrigins.join(', ')}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'timezone'],
    credentials: true,
    optionsSuccessStatus: 200 // Mặc định là 204, một số trình duyệt cũ không thích
};
app.use(cors(corsOptions));

const uploadsPath = path.resolve(__dirname, '..', 'uploads');
app.use('/api/v1/uploads', express.static(uploadsPath));

// HTTP request logger (morgan) - Bỏ comment nếu muốn dùng trong development
if (config.env === 'development') { // Chỉ log trong development
  app.use(morgan('dev'));
}

// Swagger / OpenAPI Documentation Route
// Đảm bảo swaggerOptions đã được định nghĩa chính xác trong swagger.config.js
try {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));
  logger.info('Swagger UI available at /api-docs');
} catch (error) {
  logger.error('Failed to initialize Swagger UI setup:', error);
}


// API routes v1
app.use('/api/v1', apiRoutes);
logger.info('API routes mounted under /api/v1');

if (process.env.NODE_ENV !== 'test') {
  try {
    Promise.all([ 
        initializeDailyJobs(),
        initializeTokenCleanupJobs()
    ]).then(() => {
        logger.info('All cron jobs initialization process started.');
    }).catch(error => {
        logger.error('Failed during cron jobs initialization:', error);
    });
  } catch (error) {
    logger.error('Synchronous error initializing cron jobs:', error);
  }
}

app.use('/api/v1/uploads', express.static(path.join(__dirname,'..', 'uploads'),{
  setHeaders: (res, path) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    }
}));


// Send back a 404 error for any unknown API request
app.use((req, res, next) => {
  next(new ApiError(StatusCodes.NOT_FOUND, 'API Route Not Found'));
});

// Global error handler (phải là middleware cuối cùng)
app.use(errorHandler);

module.exports = app;