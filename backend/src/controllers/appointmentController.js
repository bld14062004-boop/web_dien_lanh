const model = require('../models/appointmentModel');
const { HttpError } = require('../middlewares/errorHandler');
const { experimentMode } = require('../config/env');
const { currentAdmin } = require('../middlewares/auth');

const STATUSES = ['pending', 'assigned', 'done', 'cancelled'];

exports.create = async (req, res) => {
  const b = req.body;
  if (!b.full_name || !b.phone || !b.district || !b.service_id || !b.scheduled_at)
    throw new HttpError(400, 'Thiếu thông tin bắt buộc');
  if (!/^0\d{9,10}$/.test(b.phone)) throw new HttpError(400, 'Số điện thoại không hợp lệ');
  res.status(201).json(await model.create(b));
};

exports.list = async (req, res) => {
  // Khách (chưa đăng nhập) chỉ được tra cứu theo SĐT, không được xem/lọc toàn bộ lịch hẹn.
  if (!currentAdmin(req)) {
    const phone = String(req.query.phone || '').trim();
    if (!phone) throw new HttpError(401, 'Vui lòng nhập số điện thoại để tra cứu');
    return res.json(await model.search({ phone }));
  }
  if (req.query.status && !STATUSES.includes(req.query.status))
    throw new HttpError(400, 'Trạng thái không hợp lệ');
  res.json(await model.search(req.query));
};

// Khách tự hủy lịch: phải gửi đúng SĐT đã đặt, và lịch còn đang chờ xử lý/đã phân công.
exports.cancel = async (req, res) => {
  const phone = String(req.body?.phone || '').trim();
  if (!phone) throw new HttpError(400, 'Thiếu số điện thoại');
  await model.cancelByCustomer(req.params.id, phone);
  res.json({ ok: true });
};

exports.assign = async (req, res) => {
  const { technician_id } = req.body;
  if (!technician_id) throw new HttpError(400, 'Thiếu technician_id');
  const mode = experimentMode && req.query.mode === 'unsafe' ? 'unsafe' : 'safe';
  await model.assign(req.params.id, technician_id, mode);
  res.json({ ok: true });
};

exports.setStatus = async (req, res) => {
  const { status, price } = req.body;
  if (!STATUSES.includes(status)) throw new HttpError(400, 'Trạng thái không hợp lệ');
  await model.setStatus(req.params.id, status, price);
  res.json({ ok: true });
};

exports.remove = async (req, res) => { await model.remove(req.params.id); res.json({ ok: true }); };
