// src/config/swagger.config.js
const config = require('./index'); // File config chính của bạn (src/config/index.js)

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'Hotel Management API',
    version: '1.0.0',
    description:
      'API documentation for the Hotel Management System. This API allows managing rooms, tasks, users, and reports.',
    license: {
      name: 'MIT',
      url: 'https://choosealicense.com/licenses/mit/',
    },
    contact: {
      name: 'Your Name/Company',
      url: 'https://yourwebsite.com',
      email: 'info@yourwebsite.com',
    },
  },
  servers: [
    {
      url: `http://localhost:${config.port}/api/v1`,
      description: 'Development server (v1)',
    },
    // Bạn có thể thêm các server khác (staging, production) ở đây
    // {
    //   url: `https://your-production-api.com/api/v1`,
    //   description: 'Production server (v1)',
    // }
  ],
  // (Tùy chọn) Định nghĩa các components chung (schemas, securitySchemes)
  components: {
    securitySchemes: {
      bearerAuth: { // Tên của security scheme, bạn sẽ dùng nó trong JSDoc
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      // Định nghĩa các schema chung cho request body hoặc response ở đây
      // Ví dụ:
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          username: { type: 'string', example: 'johndoe' },
          full_name: { type: 'string', example: 'John Doe' },
          role: { type: 'string', enum: ['admin', 'manager', 'staff'], example: 'staff' },
          email: { type: 'string', format: 'email', example: 'john.doe@example.com' },
          phone_number: { type: 'string', example: '0987654321' },
          is_active: { type: 'boolean', example: true },
          // Không bao gồm password_hash
        },
      },
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string' },
          stack: { type: 'string', description: '(Only in development)' },
        },
      },
      // Thêm các schema khác: Room, Task, LoginPayload, AuthTokens, etc.
    },
  },
  // (Tùy chọn) Định nghĩa security global (nếu hầu hết API cần xác thực)
  // security: [
  //   {
  //     bearerAuth: []
  //   }
  // ],
};

const options = {
  swaggerDefinition,
  // Đường dẫn đến các file API mà swagger-jsdoc sẽ quét JSDoc comments
  // Thường là các file route của bạn
  apis: ['./src/routes/*.js', './src/validators/*.js'], // Điều chỉnh cho phù hợp với cấu trúc của bạn
};

module.exports = options;