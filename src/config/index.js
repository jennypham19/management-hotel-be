// src/config/index.js
const dotenv = require('dotenv');
const path = require('path');

// Tải biến môi trường từ file .env
// Nếu bạn muốn có các file .env khác nhau cho từng môi trường (ví dụ: .env.production, .env.development)
// bạn có thể dùng logic phức tạp hơn ở đây, ví dụ:
// const envPath = path.join(__dirname, `../../.env.${process.env.NODE_ENV || 'development'}`);
// dotenv.config({ path: envPath });
// Hiện tại, chúng ta dùng .env chung:
dotenv.config({ path: path.join(__dirname, '../../.env') });

module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 3000,
  jwt: {
    secret: process.env.JWT_SECRET,
    accessExpirationMinutes: parseInt(process.env.JWT_ACCESS_EXPIRATION_MINUTES, 10) || 30,
    refreshExpirationDays: parseInt(process.env.JWT_REFRESH_EXPIRATION_DAYS, 10) || 30,
    // Có thể thêm các tùy chọn khác như issuer, audience nếu cần
  },
  logLevel: process.env.LOG_LEVEL || 'info',
  // Bạn có thể thêm các cấu hình khác ở đây
};