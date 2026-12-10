const db = require('../config/database');

exports.findAll = async (district) => {
  const r = district
    ? await db.query('SELECT * FROM technicians WHERE district = $1 ORDER BY id', [district])
    : await db.query('SELECT * FROM technicians ORDER BY id');
  return r.rows;
};
