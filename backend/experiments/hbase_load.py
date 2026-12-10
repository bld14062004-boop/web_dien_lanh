#!/usr/bin/env python3
"""Chép lịch hẹn từ PostgreSQL sang HBase (dữ liệu được phi chuẩn hóa vì HBase không có join).

Bảng HBase:
  appointments   row key = <quận>#<yyyymmddHHMM>#<id 9 chữ số>
                 families: info, cust, svc, tech   -> range scan theo quận + khoảng ngày (truy vấn e)
  appt_by_phone  row key = <sđt>#<id 9 chữ số>, cột ref:key trỏ về row key ở trên
                 -> "chỉ mục phụ" tự xây (truy vấn d), vì HBase không có chỉ mục phụ gốc

Dùng:  python hbase_load.py [--limit N] [--batch 1000]
"""
import argparse, time
import happybase, psycopg2
from common import PG_URL, hbase

SQL = """
SELECT a.id, a.scheduled_at, a.district, a.address, a.status, a.price, a.issue_description,
       c.id, c.full_name, c.phone, s.id, s.name, s.device_type, t.id, t.full_name
FROM appointments a
JOIN customers c ON c.id = a.customer_id
JOIN services  s ON s.id = a.service_id
LEFT JOIN technicians t ON t.id = a.technician_id
ORDER BY a.id"""

def b(v): return b"" if v is None else str(v).encode("utf-8")

def recreate(conn, name, families):
    if name.encode() in conn.tables():
        conn.delete_table(name, disable=True)
    conn.create_table(name, families)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int)
    ap.add_argument("--batch", type=int, default=1000)
    args = ap.parse_args()

    hb = hbase()
    recreate(hb, "appointments", {"info": {}, "cust": {}, "svc": {}, "tech": {}})
    recreate(hb, "appt_by_phone", {"ref": {}})
    ta, tp = hb.table("appointments"), hb.table("appt_by_phone")

    pg = psycopg2.connect(PG_URL)
    cur = pg.cursor(name="stream")  # server-side cursor: không nạp hết vào RAM
    cur.execute(SQL + (f" LIMIT {args.limit}" if args.limit else ""))

    n, t0 = 0, time.time()
    ba, bp = ta.batch(batch_size=args.batch), tp.batch(batch_size=args.batch)
    for (aid, ts, dist, addr, status, price, issue, cid, cname, phone, sid, sname, dtype, tid, tname) in cur:
        key = f"{dist}#{ts:%Y%m%d%H%M}#{aid:09d}".encode()
        ba.put(key, {
            b"info:id": b(aid), b"info:scheduled_at": b(ts.isoformat()), b"info:address": b(addr),
            b"info:status": b(status), b"info:price": b(price), b"info:issue": b(issue),
            b"cust:id": b(cid), b"cust:name": b(cname), b"cust:phone": b(phone),
            b"svc:id": b(sid), b"svc:name": b(sname), b"svc:device_type": b(dtype),
            b"tech:id": b(tid), b"tech:name": b(tname)})
        bp.put(f"{phone}#{aid:09d}".encode(), {b"ref:key": key})
        n += 1
    ba.send(); bp.send()
    dt = time.time() - t0
    print(f"Đã nạp {n} dòng sang HBase trong {dt:.1f}s ({n / max(dt, 1e-9):.0f} dòng/s)")

if __name__ == "__main__":
    main()
