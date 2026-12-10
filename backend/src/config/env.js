require('dotenv').config();
const crypto = require('crypto');

let authSecret = process.env.AUTH_SECRET;
if (!authSecret) {
  // Không có AUTH_SECRET: tạo khóa tạm, mỗi lần khởi động lại backend thì admin phải đăng nhập lại.
  authSecret = crypto.randomBytes(32).toString('hex');
  console.warn('Chưa đặt AUTH_SECRET trong .env: dùng khóa tạm, token sẽ mất hiệu lực khi khởi động lại.');
}

module.exports = {
  port: process.env.PORT || 3000,
  databaseUrl: process.env.DATABASE_URL || 'postgres://dienlanh:dienlanh@localhost:5432/dienlanh',
  experimentMode: process.env.EXPERIMENT_MODE === 'true',
  authSecret,
  tokenTtlHours: Number(process.env.TOKEN_TTL_HOURS) || 8,
};
