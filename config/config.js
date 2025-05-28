// config/config.js
require('dotenv').config(); // Nạp dotenv cho môi trường local development

module.exports = {
  // Cấu hình cho môi trường Development (chạy local)
  development: {
    username: process.env.DB_USER || 'postgres',         // User DB local, ví dụ 'postgres'
    password: process.env.DB_PASSWORD || '12345678', // Mật khẩu DB local của bạn
    database: process.env.DB_DATABASE || 'hotel_management_db ', // Tên database local
    host: process.env.DB_HOST || 'localhost',             // Host DB local
    port: parseInt(process.env.DB_PORT, 10) || 5432,      // Port DB local
    dialect: 'postgres',
    dialectOptions: {
      // SSL cho local dev thường là false, trừ khi bạn tự cấu hình DB local có SSL
      ssl: process.env.DB_SSL === 'true' ? { require: true, rejectUnauthorized: false } : false,
    },
    // Log SQL queries khi ở development để dễ debug
    logging: (msg) => console.log(`[SEQUELIZE_DEV_QUERY] ${msg}`),
  },

  test: {
    // Nên sử dụng biến môi trường riêng cho test để không ảnh hưởng DB dev/prod
    // Ví dụ: DATABASE_URL_TEST hoặc các biến DB_USER_TEST, ...
    use_env_variable: "DATABASE_URL_TEST", // Nếu bạn dùng một URL riêng cho test DB
    dialect: 'postgres',
    logging: false, // Thường tắt log khi chạy test để output gọn gàng
    dialectOptions: { // Nếu test DB của bạn cũng là cloud DB có SSL
      ssl: {
        require: true,
        rejectUnauthorized: false
      }
    }
    /* Hoặc nếu dùng các biến riêng:
    username: process.env.DB_USER_TEST,
    password: process.env.DB_PASSWORD_TEST,
    database: process.env.DB_DATABASE_TEST,
    host: process.env.DB_HOST_TEST,
    port: parseInt(process.env.DB_PORT_TEST, 10),
    */
  },

  // Cấu hình cho môi trường Production (chạy trên Render với Neon)
  production: {
    use_env_variable: "DATABASE_URL", // Rất quan trọng: Báo Sequelize dùng biến môi trường này
    dialect: 'postgres',
    protocol: 'postgres', // Giúp Sequelize phân tích Connection String URL đúng cách
    dialectOptions: {
      ssl: {
        require: true,                // Bắt buộc SSL cho Neon
        rejectUnauthorized: false     // QUAN TRỌNG: Cho phép kết nối với cert của Neon
      }
    },
    logging: false, // Tắt logging SQL query trên production để tối ưu hiệu năng
                    // Chỉ bật khi cần debug sự cố cụ thể trên production
    // (Tùy chọn) Thêm cấu hình connection pool cho production
    pool: {
      max: 10, // Số lượng kết nối tối đa trong pool
      min: 0,  // Số lượng kết nối tối thiểu
      acquire: 30000, // Thời gian tối đa (ms) để cố gắng lấy một kết nối trước khi báo lỗi
      idle: 10000     // Thời gian tối đa (ms) một kết nối có thể rảnh rỗi trước khi bị giải phóng
    }
  }
};