#!/usr/bin/env python3
"""Các truy vấn HBase thuần tương ứng loại truy vấn của đề, kèm thời gian.
Dùng: python hbase_queries.py ["Quận 1" 20260101 20260630 0900000001]"""
import sys, time
from common import hbase

district, d_from, d_to, phone = sys.argv[1:5] if len(sys.argv) >= 5 else ("Quận 1", "20250101", "20261231", "0900000001")
hb = hbase()
appt, by_phone = hb.table("appointments"), hb.table("appt_by_phone")
rng = dict(row_start=f"{district}#{d_from}".encode(), row_stop=f"{district}#{d_to}9999".encode())

def timed(label, fn):
    t0 = time.time(); r = fn()
    print(f"{label:<48} {len(r):>7} dòng  {(time.time() - t0) * 1000:>9.1f} ms")

# d. điều kiện đơn - qua bảng chỉ mục thủ công, rồi Get từng dòng
timed("d. Tra theo SĐT (bảng chỉ mục thủ công)",
      lambda: [appt.row(v[b"ref:key"]) for _, v in by_phone.scan(row_prefix=f"{phone}#".encode())])
# e. điều kiện kết hợp - range scan trên row key
timed("e. Quận + khoảng ngày (range scan row key)", lambda: list(appt.scan(**rng)))
timed("e. Quận + ngày + status=done (server-side filter)",
      lambda: list(appt.scan(filter=b"SingleColumnValueFilter('info','status',=,'binary:done')", **rng)))
# e. điều kiện không nằm trong row key -> quét toàn bảng
timed("e. Chỉ theo status=done (full scan)",
      lambda: list(appt.scan(columns=[b"info:status"], filter=b"SingleColumnValueFilter('info','status',=,'binary:done')")))

# h. aggregate: không có GROUP BY -> tính ở tầng ứng dụng
def agg():
    tot = {}
    for _, v in appt.scan(columns=[b"info:status", b"info:price", b"svc:name"],
                          filter=b"SingleColumnValueFilter('info','status',=,'binary:done')"):
        if v.get(b"info:price"):
            tot[v[b"svc:name"]] = tot.get(v[b"svc:name"], 0) + int(v[b"info:price"])
    return list(tot.items())
timed("h. Doanh thu theo dịch vụ (full scan + tính ở app)", agg)
print("f. Join / g. Subquery: không hỗ trợ gốc - join được thay bằng dữ liệu nhúng sẵn, subquery viết thành 2 lượt scan ở app.")
