// Nạp dữ liệu mẫu: npm run db:seed -- [số_lịch_hẹn] [số_khách]
// Ví dụ: npm run db:seed -- 1000000 50000   (dùng cho thí nghiệm Indexing)
const db = require('../src/config/database');

const N_APPT = parseInt(process.argv[2] || '5000', 10);
const N_CUST = parseInt(process.argv[3] || String(Math.max(200, Math.floor(N_APPT / 10))), 10);

const DISTRICTS = ['Quận 1', 'Quận 3', 'Quận 7', 'Quận 10', 'Bình Thạnh', 'Gò Vấp', 'Tân Bình', 'Thủ Đức'];
const SERVICES = [
  ['Vệ sinh máy lạnh', 'may_lanh', 150000, 'Vệ sinh dàn nóng/dàn lạnh, kiểm tra gas'],
  ['Sửa máy lạnh', 'may_lanh', 300000, 'Chẩn đoán và sửa lỗi máy lạnh'],
  ['Lắp đặt máy lạnh', 'may_lanh', 500000, 'Lắp mới, đi ống đồng, hút chân không'],
  ['Bơm gas máy lạnh', 'may_lanh', 350000, 'Bơm gas R32/R410A'],
  ['Sửa tủ lạnh', 'tu_lanh', 250000, 'Sửa tủ lạnh không lạnh, đóng tuyết, kêu to'],
  ['Sửa tủ đông', 'tu_dong', 300000, 'Sửa tủ đông, tủ mát cho cửa hàng'],
  ['Thi công kho lạnh', 'kho_lanh', 5000000, 'Khảo sát, thiết kế, thi công kho lạnh nhỏ'],
  ['Bảo trì định kỳ', 'may_lanh', 200000, 'Hợp đồng bảo trì theo quý (dịch vụ mẫu chưa ai đặt)'],
];
const HO = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng'];
const TEN = ['An', 'Bình', 'Chi', 'Dũng', 'Hà', 'Hùng', 'Lan', 'Minh', 'Nam', 'Phúc', 'Quang', 'Thảo', 'Trang', 'Việt'];

(async () => {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    await client.query('TRUNCATE appointments, technicians, services, customers RESTART IDENTITY CASCADE');

    for (const s of SERVICES) {
      await client.query('INSERT INTO services (name, device_type, base_price, description) VALUES ($1,$2,$3,$4)', s);
    }
    // 12 thợ, chia đều theo quận
    for (let i = 0; i < 12; i++) {
      await client.query('INSERT INTO technicians (full_name, phone, district) VALUES ($1,$2,$3)',
        [`${HO[i % HO.length]} ${TEN[(i * 3) % TEN.length]}`, '09010000' + String(i).padStart(2, '0'), DISTRICTS[i % DISTRICTS.length]]);
    }

    // Khách hàng: phân bố lệch (một số khách đặt nhiều) bằng cách dùng hàm mũ khi chọn customer_id ở bước lịch hẹn
    await client.query(`
      INSERT INTO customers (full_name, phone, address, district)
      SELECT ($1::text[])[1 + floor(random()*$2)::int] || ' ' || ($3::text[])[1 + floor(random()*$4)::int],
             '0' || (900000000 + g)::text,
             (1 + floor(random()*200))::int || ' đường số ' || (1 + floor(random()*40))::int,
             ($5::text[])[1 + floor(random()*$6)::int]
      FROM generate_series(1, $7) g`,
      [HO, HO.length, TEN, TEN.length, DISTRICTS, DISTRICTS.length, N_CUST]);

    // Lịch hẹn: 90% rơi vào 7 dịch vụ đầu (dịch vụ cuối chưa ai đặt), trạng thái và giá hợp lý
    await client.query(`
      WITH base AS (
        SELECT g,
               1 + floor(power(random(), 2) * $1)::int AS cid,         -- lệch: id nhỏ được chọn nhiều hơn
               1 + floor(random() * 7)::int AS sid,
               now() - (random() * interval '730 days') + (random() * interval '14 hours') AS ts,
               random() AS r
        FROM generate_series(1, $2) g
      )
      INSERT INTO appointments (customer_id, service_id, technician_id, scheduled_at, district, address,
                                issue_description, status, price, created_at)
      SELECT b.cid, b.sid,
             CASE WHEN b.r < 0.85 THEN 1 + floor(random()*12)::int END,
             b.ts, c.district, c.address,
             'Thiết bị gặp sự cố, cần kiểm tra #' || b.g,
             CASE WHEN b.ts > now() THEN 'pending'
                  WHEN b.r < 0.80 THEN 'done'
                  WHEN b.r < 0.90 THEN 'cancelled'
                  ELSE 'pending' END,
             CASE WHEN b.r < 0.80 AND b.ts <= now()
                  THEN s.base_price + (floor(random()*10)::int * 10000) END,
             LEAST(b.ts, now()) - interval '1 day'
      FROM base b
      JOIN customers c ON c.id = b.cid
      JOIN services  s ON s.id = b.sid`,
      [N_CUST, N_APPT]);

    // Đồng bộ trạng thái với technician_id: chưa có thợ -> pending; có thợ và chưa xong -> assigned
    await client.query(`UPDATE appointments SET technician_id = NULL WHERE status IN ('cancelled')`);
    await client.query(`UPDATE appointments SET status = 'assigned' WHERE status = 'pending' AND technician_id IS NOT NULL`);
    await client.query(`UPDATE appointments SET technician_id = 1 + (id % 12) WHERE status = 'done' AND technician_id IS NULL`);

    await client.query('COMMIT');
    await client.query('ANALYZE');
    const c = await client.query('SELECT (SELECT count(*) FROM customers) c, (SELECT count(*) FROM appointments) a');
    console.log(`Đã nạp ${c.rows[0].c} khách, ${c.rows[0].a} lịch hẹn.`);
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
    await db.pool.end();
  }
})().catch(e => { console.error(e); process.exit(1); });
