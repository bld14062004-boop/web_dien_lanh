const adminModel = require('../models/adminModel');
const { verifyPassword, signToken } = require('../utils/auth');
const { HttpError } = require('../middlewares/errorHandler');

exports.login = async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) throw new HttpError(400, 'Nhập tên đăng nhập và mật khẩu');
  const admin = await adminModel.findByUsername(String(username).trim());
  // Cùng một thông báo cho cả hai trường hợp, để không lộ tên đăng nhập nào tồn tại.
  if (!admin || !verifyPassword(String(password), admin.password_hash))
    throw new HttpError(401, 'Sai tên đăng nhập hoặc mật khẩu');
  res.json({ token: signToken(admin), username: admin.username });
};

// Kiểm tra token còn hiệu lực (frontend gọi khi tải trang).
exports.me = async (req, res) => res.json({ username: req.admin.username });
