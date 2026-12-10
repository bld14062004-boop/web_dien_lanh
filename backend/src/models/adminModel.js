const db = require('../config/database');

exports.findByUsername = async (username) =>
  (await db.query('SELECT id, username, password_hash FROM admins WHERE username = $1', [username])).rows[0];
