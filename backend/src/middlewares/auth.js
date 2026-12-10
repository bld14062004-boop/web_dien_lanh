const { verifyToken } = require('../utils/auth');
const { HttpError } = require('./errorHandler');

// Đọc header "Authorization: Bearer <token>". Trả về thông tin admin, hoặc null nếu không có/không hợp lệ.
function currentAdmin(req) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
  return m ? verifyToken(m[1]) : null;
}

// Chặn các API chỉ dành cho quản trị viên.
function requireAdmin(req, res, next) {
  const admin = currentAdmin(req);
  if (!admin) return next(new HttpError(401, 'Vui lòng đăng nhập quản trị'));
  req.admin = admin;
  next();
}

module.exports = { currentAdmin, requireAdmin };
