// Kết nối PostgreSQL (connection pool) dùng chung cho toàn bộ backend.
const { Pool } = require('pg');
const { databaseUrl } = require('./env');

const pool = new Pool({ connectionString: databaseUrl });

module.exports = {
  query: (text, params) => pool.query(text, params),
  getClient: () => pool.connect(), // dùng cho transaction
  pool,
};
