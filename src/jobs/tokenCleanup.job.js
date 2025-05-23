// src/jobs/tokenCleanup.job.js
const cron = require('node-cron');
const { Op } = require('sequelize'); // Sequelize operators
const moment = require('moment');
const { Token } = require('../../models'); // Đường dẫn đến models của bạn
const logger = require('../config/logger'); // Logger của bạn (tùy chọn)

/**
 * Hàm xóa các token đã bị blacklisted và "cũ".
 * "Cũ" ở đây có nghĩa là token đã bị blacklisted một khoảng thời gian nhất định trước đó.
 * Điều này cho phép giữ lại token blacklisted một thời gian cho mục đích audit.
 */
const cleanupBlacklistedTokens = async () => {
  try {
    // Xác định ngưỡng thời gian, ví dụ: xóa các token đã bị blacklisted hơn 30 ngày trước.
    // Để làm điều này hiệu quả, bảng Tokens của bạn nên có trường `updatedAt`
    // được Sequelize tự động cập nhật khi bạn `tokenDoc.save()` sau khi set `blacklisted = true`.
    // Hoặc bạn có thể thêm một trường `blacklistedAt` riêng.
    // Ở đây, chúng ta giả sử `updatedAt` được cập nhật khi token bị blacklist.

    const retentionDays = 30; // Giữ lại token blacklisted trong 30 ngày
    const cutoffDate = moment().subtract(retentionDays, 'days').toDate();

    logger.info(`[TokenCleanupJob] Starting cleanup of blacklisted tokens older than ${retentionDays} days (before ${cutoffDate.toISOString()})...`);

    const result = await Token.destroy({
      where: {
        blacklisted: true,
        updatedAt: { [Op.lt]: cutoffDate }, // Chỉ xóa nếu updatedAt (thời điểm blacklist) đã cũ
      },
    });

    if (result > 0) {
      logger.info(`[TokenCleanupJob] Successfully deleted ${result} old blacklisted token(s).`);
    } else {
      logger.info('[TokenCleanupJob] No old blacklisted tokens found to delete.');
    }
  } catch (error) {
    logger.error('[TokenCleanupJob] Error during blacklisted token cleanup:', error);
  }
};

/**
 * Hàm xóa các token đã hết hạn (bất kể trạng thái blacklisted).
 */
const cleanupExpiredTokens = async () => {
  try {
    const now = moment().toDate();
    logger.info(`[TokenCleanupJob] Starting cleanup of expired tokens (expired before ${now.toISOString()})...`);

    const result = await Token.destroy({
      where: {
        expires: { [Op.lt]: now }, // expires < current time
      },
    });

    if (result > 0) {
      logger.info(`[TokenCleanupJob] Successfully deleted ${result} expired token(s).`);
    } else {
      logger.info('[TokenCleanupJob] No expired tokens found to delete.');
    }
  } catch (error) {
    logger.error('[TokenCleanupJob] Error during expired token cleanup:', error);
  }
};


/**
 * Lên lịch cho cron job.
 * Ví dụ: chạy vào lúc 2 giờ sáng mỗi ngày.
 * Cú pháp cron: 'phút giờ ngày tháng ngày_trong_tuần'
 * '*' có nghĩa là "bất kỳ giá trị nào"
 * '0 2 * * *' -> 0 phút, 2 giờ, bất kỳ ngày nào, bất kỳ tháng nào, bất kỳ ngày nào trong tuần.
 */
const scheduleTokenCleanup = () => {
  // Chạy cleanupBlacklistedTokens vào 2:00 AM mỗi ngày
  cron.schedule('0 2 * * *', () => {
    logger.info('[TokenCleanupJob] Cron job for blacklisted tokens triggered.');
    cleanupBlacklistedTokens();
  }, {
    scheduled: true,
    timezone: "Asia/Ho_Chi_Minh" // Đặt múi giờ phù hợp, ví dụ: "America/New_York", "Etc/UTC"
  });

  // Chạy cleanupExpiredTokens vào 2:30 AM mỗi ngày
  cron.schedule('30 2 * * *', () => {
    logger.info('[TokenCleanupJob] Cron job for expired tokens triggered.');
    cleanupExpiredTokens();
  }, {
    scheduled: true,
    timezone: "Asia/Ho_Chi_Minh"
  });

  logger.info('[TokenCleanupJob] Token cleanup jobs scheduled.');
};

module.exports = {
  scheduleTokenCleanup,
  cleanupBlacklistedTokens,
  cleanupExpiredTokens,
};