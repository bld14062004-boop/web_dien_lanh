const router = require('express').Router();
const { asyncHandler: h } = require('../middlewares/errorHandler');
const catalog = require('../controllers/catalogController');
const appt = require('../controllers/appointmentController');
const report = require('../controllers/reportController');
const auth = require('../controllers/authController');
const { requireAdmin: admin } = require('../middlewares/auth');

router.post('/auth/login', h(auth.login));
router.get('/auth/me', admin, h(auth.me));

// Công khai: khách xem dịch vụ, đặt lịch, tra cứu theo SĐT, tự hủy lịch của mình
router.get('/services', h(catalog.listServices));
router.post('/appointments', h(appt.create));
router.get('/appointments', h(appt.list));               // không đăng nhập: bắt buộc ?phone=
router.patch('/appointments/:id/cancel', h(appt.cancel)); // khách hủy, phải gửi đúng SĐT

// Chỉ quản trị viên
router.get('/technicians', admin, h(catalog.listTechnicians));
router.patch('/appointments/:id/assign', admin, h(appt.assign));
router.patch('/appointments/:id/status', admin, h(appt.setStatus));
router.delete('/appointments/:id', admin, h(appt.remove));

router.get('/reports/revenue', admin, h(report.revenue));
router.get('/reports/top-customers', admin, h(report.topCustomers));
router.get('/reports/unused-services', admin, h(report.unusedServices));

module.exports = router;
