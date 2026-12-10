const db = require('../config/database');

// h. Aggregate: doanh thu theo tháng và dịch vụ (lịch đã hoàn thành)
exports.revenue = async () => (await db.query(`
  SELECT to_char(a.scheduled_at, 'YYYY-MM') AS month, s.name AS service,
         COUNT(*)::int AS jobs, SUM(a.price)::bigint AS revenue, ROUND(AVG(a.price))::int AS avg_price
  FROM appointments a JOIN services s ON s.id = a.service_id
  WHERE a.status = 'done'
  GROUP BY month, s.name
  ORDER BY month DESC, revenue DESC
  LIMIT 100`)).rows;

// g. Subquery: khách đặt nhiều lịch hơn mức trung bình
exports.topCustomers = async () => (await db.query(`
  SELECT c.id, c.full_name, c.phone, COUNT(a.id)::int AS bookings
  FROM customers c JOIN appointments a ON a.customer_id = c.id
  GROUP BY c.id
  HAVING COUNT(a.id) > (
    SELECT AVG(cnt) FROM (SELECT COUNT(*) AS cnt FROM appointments GROUP BY customer_id) t)
  ORDER BY bookings DESC
  LIMIT 50`)).rows;

// g. Subquery: dịch vụ chưa từng được đặt
exports.unusedServices = async () => (await db.query(`
  SELECT id, name FROM services
  WHERE id NOT IN (SELECT DISTINCT service_id FROM appointments)`)).rows;
