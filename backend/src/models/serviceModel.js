const db = require('../config/database');

// d. Query với điều kiện đơn: lọc theo loại thiết bị
exports.findAll = async (deviceType) => {
  const r = deviceType
    ? await db.query('SELECT * FROM services WHERE device_type = $1 ORDER BY id', [deviceType])
    : await db.query('SELECT * FROM services ORDER BY id');
  return r.rows;
};
