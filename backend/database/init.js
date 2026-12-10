// Tạo lại toàn bộ lược đồ (XÓA dữ liệu cũ): npm run db:init
const fs = require('fs');
const path = require('path');
const db = require('../src/config/database');

(async () => {
  await db.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  console.log('Đã tạo lược đồ.');
  await db.pool.end();
})().catch((e) => { console.error(e); process.exit(1); });
