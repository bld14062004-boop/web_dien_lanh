// Mã hóa mật khẩu (scrypt) và token đăng nhập ký bằng HMAC-SHA256. Chỉ dùng module crypto có sẵn của Node.
const crypto = require('crypto');
const { authSecret, tokenTtlHours } = require('../config/env');

const KEY_LEN = 64;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, KEY_LEN).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password, stored) {
  const [algo, salt, hash] = String(stored).split('$');
  if (algo !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = crypto.scryptSync(password, salt, expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

const b64 = (buf) => Buffer.from(buf).toString('base64url');
const sign = (data) => crypto.createHmac('sha256', authSecret).update(data).digest('base64url');

// Token dạng <payload>.<chữ ký>; payload chứa id, username và thời điểm hết hạn.
function signToken(admin) {
  const payload = b64(JSON.stringify({
    id: admin.id, username: admin.username, exp: Date.now() + tokenTtlHours * 3600 * 1000,
  }));
  return `${payload}.${sign(payload)}`;
}

function verifyToken(token) {
  const [payload, sig] = String(token).split('.');
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.exp > Date.now() ? data : null;
  } catch {
    return null;
  }
}

module.exports = { hashPassword, verifyPassword, signToken, verifyToken };
