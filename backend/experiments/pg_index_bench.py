#!/usr/bin/env python3
"""Chủ đề Indexing (PostgreSQL): đo thời gian truy vấn TRƯỚC và SAU khi tạo index.
Nạp dữ liệu lớn trước:  cd backend && npm run db:seed -- 1000000 100000
Dùng: python pg_index_bench.py [số_lần_lặp]"""
import statistics, sys, time
import psycopg2
from common import PG_URL

REPS = int(sys.argv[1]) if len(sys.argv) > 1 else 5
QUERIES = {
    "d. Tra theo SĐT khách": ("SELECT * FROM customers WHERE phone = %s", ("0900000500",)),
    "e. Quận + status + khoảng ngày": (
        "SELECT * FROM appointments WHERE district = %s AND status = %s AND scheduled_at >= %s AND scheduled_at < %s",
        ("Gò Vấp", "done", "2026-01-01", "2026-07-01")),
    "h. Doanh thu theo dịch vụ": (
        "SELECT service_id, SUM(price) FROM appointments WHERE status = 'done' AND scheduled_at >= %s GROUP BY service_id",
        ("2026-01-01",)),
}
INDEXES = ["CREATE INDEX idx_appt_dist_status_date ON appointments (district, status, scheduled_at)",
           "CREATE INDEX idx_appt_status_date ON appointments (status, scheduled_at)"]

def run(cur, label):
    print(f"\n== {label} ==")
    for name, (sql, params) in QUERIES.items():
        times = []
        for _ in range(REPS):
            t0 = time.perf_counter(); cur.execute(sql, params); cur.fetchall(); times.append((time.perf_counter() - t0) * 1000)
        cur.execute("EXPLAIN " + sql, params)
        plan = cur.fetchone()[0].split("(")[0].strip()
        print(f"{name:<34} median {statistics.median(times):9.2f} ms   plan: {plan}")

conn = psycopg2.connect(PG_URL); conn.autocommit = True; cur = conn.cursor()
cur.execute("SELECT count(*) FROM appointments"); print("Số lịch hẹn:", cur.fetchone()[0])
cur.execute("DROP INDEX IF EXISTS idx_appt_dist_status_date, idx_appt_status_date")
cur.execute("ANALYZE")
run(cur, "KHÔNG có index phụ trên appointments")
for ddl in INDEXES: cur.execute(ddl)
cur.execute("ANALYZE appointments")
run(cur, "CÓ index")
print("\nLưu ý: truy vấn SĐT dùng index UNIQUE(phone) có sẵn của schema, nên không đổi giữa hai lần đo.")
