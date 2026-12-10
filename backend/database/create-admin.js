// Tạo tài khoản quản trị (hoặc đổi mật khẩu nếu đã có): npm run admin:create -- <tên_đăng_nhập> <mật_khẩu>
const db = require('../src/config/database');
const { hashPassword } = require('../src/utils/auth');

const [username, password] = process.argv.slice(2);

(async () => {
  if (!username || !password) {
    console.error('Cách dùng: npm run admin:create -- <tên_đăng_nhập> <mật_khẩu>');
    process.exit(1);
  }
  if (password.length < 6) {
    console.error('Mật khẩu cần ít nhất 6 ký tự.');
    process.exit(1);
  }
  // Tự tạo bảng nếu DB được khởi tạo từ trước khi có tính năng đăng nhập.
  await db.query(`CREATE TABLE IF NOT EXISTS admins (
    id SERIAL PRIMARY KEY, username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT now())`);
  const r = await db.query(
    `INSERT INTO admins (username, password_hash) VALUES ($1, $2)
     ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash
     RETURNING (xmax = 0) AS created`,
    [username, hashPassword(password)]);
  console.log(r.rows[0].created ? `Đã tạo tài khoản quản trị "${username}".` : `Đã đổi mật khẩu cho "${username}".`);
  await db.pool.end();
})().catch((e) => { console.error(e); process.exit(1); });
