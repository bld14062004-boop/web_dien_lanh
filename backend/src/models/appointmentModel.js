const db = require('../config/database');
const { HttpError } = require('../middlewares/errorHandler');

// Câu SELECT chung: JOIN 4 bảng (f. Query with a join)
const LIST_SQL = `
  SELECT a.id, a.scheduled_at, a.district, a.address, a.status, a.price,
         a.issue_description, a.created_at,
         c.full_name AS customer_name, c.phone AS customer_phone,
         s.name AS service_name, s.device_type,
         t.full_name AS technician_name
  FROM appointments a
  JOIN customers c ON c.id = a.customer_id
  JOIN services  s ON s.id = a.service_id
  LEFT JOIN technicians t ON t.id = a.technician_id`;

// d. điều kiện đơn: { phone }   e. điều kiện kết hợp: { district, status, from, to }
exports.search = async ({ phone, district, status, from, to }) => {
  const where = [];
  const params = [];
  const add = (cond, val) => { params.push(val); where.push(cond.replace('?', '$' + params.length)); };
  if (phone)    add('c.phone = ?', phone);
  if (district) add('a.district = ?', district);
  if (status)   add('a.status = ?', status);
  if (from)     add('a.scheduled_at >= ?', from);
  if (to)       add('a.scheduled_at < (?::date + 1)', to);
  const sql = LIST_SQL + (where.length ? ' WHERE ' + where.join(' AND ') : '') +
              ' ORDER BY a.scheduled_at DESC LIMIT 200';
  return (await db.query(sql, params)).rows;
};

// a. INSERT: tạo/cập nhật khách theo SĐT + tạo lịch hẹn trong một transaction
exports.create = async (d) => {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const cust = await client.query(
      `INSERT INTO customers (full_name, phone, address, district)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (phone) DO UPDATE SET full_name = EXCLUDED.full_name,
         address = EXCLUDED.address, district = EXCLUDED.district
       RETURNING id`,
      [d.full_name, d.phone, d.address || null, d.district]);
    const appt = await client.query(
      `INSERT INTO appointments (customer_id, service_id, scheduled_at, district, address, issue_description)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, status`,
      [cust.rows[0].id, d.service_id, d.scheduled_at, d.district, d.address || null, d.issue_description || null]);
    await client.query('COMMIT');
    return appt.rows[0];
  } catch (e) {
    await client.query('ROLLBACK');
    if (e.code === '23503') throw new HttpError(400, 'Dịch vụ không tồn tại');
    throw e;
  } finally {
    client.release();
  }
};

const CLASH_SQL = `
  SELECT 1 FROM appointments
  WHERE technician_id = $1 AND id <> $2 AND status = 'assigned'
    AND scheduled_at BETWEEN $3::timestamp - interval '2 hours' AND $3::timestamp + interval '2 hours'
  LIMIT 1`;

// c. UPDATE: phân công thợ.
// mode 'safe'  : transaction + khóa hàng (FOR UPDATE) -> không thể trùng giờ khi nhiều request đồng thời
// mode 'unsafe': kiểm tra rồi ghi, KHÔNG khóa, có độ trễ cố ý -> tái hiện race condition (chỉ khi EXPERIMENT_MODE)
exports.assign = async (id, technicianId, mode = 'safe') => {
  if (mode === 'unsafe') {
    const appt = await db.query('SELECT scheduled_at, status FROM appointments WHERE id = $1', [id]);
    if (!appt.rowCount) throw new HttpError(404, 'Không tìm thấy lịch');
    const clash = await db.query(CLASH_SQL, [technicianId, id, appt.rows[0].scheduled_at]);
    if (clash.rowCount) throw new HttpError(409, 'Thợ đã có lịch trùng giờ');
    await new Promise((r) => setTimeout(r, 200)); // mở rộng "cửa sổ" race condition
    await db.query(`UPDATE appointments SET technician_id = $1, status = 'assigned' WHERE id = $2`, [technicianId, id]);
    return;
  }
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    await client.query('SELECT id FROM technicians WHERE id = $1 FOR UPDATE', [technicianId]);
    const appt = await client.query('SELECT scheduled_at, status FROM appointments WHERE id = $1 FOR UPDATE', [id]);
    if (!appt.rowCount) throw new HttpError(404, 'Không tìm thấy lịch');
    if (['done', 'cancelled'].includes(appt.rows[0].status)) throw new HttpError(409, 'Lịch đã kết thúc/hủy, không thể phân công');
    const clash = await client.query(CLASH_SQL, [technicianId, id, appt.rows[0].scheduled_at]);
    if (clash.rowCount) throw new HttpError(409, 'Thợ đã có lịch trùng giờ');
    await client.query(`UPDATE appointments SET technician_id = $1, status = 'assigned' WHERE id = $2`, [technicianId, id]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
};

// c. UPDATE: đổi trạng thái (hoàn thành kèm giá, hoặc hủy)
exports.setStatus = async (id, status, price) => {
  const r = await db.query(
    'UPDATE appointments SET status = $1, price = COALESCE($2, price) WHERE id = $3 RETURNING id',
    [status, price ?? null, id]);
  if (!r.rowCount) throw new HttpError(404, 'Không tìm thấy lịch');
};

// c. UPDATE: khách tự hủy. Chỉ hủy được lịch của chính SĐT đó và khi lịch chưa kết thúc.
exports.cancelByCustomer = async (id, phone) => {
  const r = await db.query(
    `UPDATE appointments a SET status = 'cancelled'
     FROM customers c
     WHERE a.id = $1 AND c.id = a.customer_id AND c.phone = $2
       AND a.status IN ('pending', 'assigned')
     RETURNING a.id`,
    [id, phone]);
  if (!r.rowCount) throw new HttpError(404, 'Không tìm thấy lịch có thể hủy với số điện thoại này');
};

// b. DELETE
exports.remove = async (id) => {
  const r = await db.query('DELETE FROM appointments WHERE id = $1', [id]);
  if (!r.rowCount) throw new HttpError(404, 'Không tìm thấy lịch');
};
