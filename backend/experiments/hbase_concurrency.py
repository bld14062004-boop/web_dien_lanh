#!/usr/bin/env python3
"""Chủ đề Concurrency control (HBase): HBase chỉ đảm bảo nguyên tử trên MỘT HÀNG.
Thí nghiệm: nhiều luồng cùng "đặt chỗ" một khung giờ của một thợ.
  naive  : đọc -> nếu trống thì ghi (hai bước, không nguyên tử)  -> có thể nhiều luồng cùng thắng
  atomic : dùng counter_inc (tăng nguyên tử trên 1 hàng); chỉ luồng nhận giá trị 1 mới thắng
Dùng: python hbase_concurrency.py [số_luồng] [số_lần]"""
import sys, threading, time
from common import hbase

THREADS = int(sys.argv[1]) if len(sys.argv) > 1 else 8
TRIALS = int(sys.argv[2]) if len(sys.argv) > 2 else 20

hb = hbase()
if b"slots" not in hb.tables():
    hb.create_table("slots", {"s": {}})

def naive(tbl, key, who, wins):
    if not tbl.row(key).get(b"s:owner"):
        time.sleep(0.005)               # thời gian xử lý giữa kiểm tra và ghi
        tbl.put(key, {b"s:owner": who})
        wins.append(who)

def atomic(tbl, key, who, wins):
    if tbl.counter_inc(key, b"s:claims", 1) == 1:   # chỉ một luồng nhận được 1
        tbl.put(key, {b"s:owner": who}); wins.append(who)

def run(fn, label):
    double = 0
    for t in range(TRIALS):
        key = f"tech1#{label}#{t}#{time.time_ns()}".encode()
        wins, ths = [], []
        for i in range(THREADS):
            conn = hbase()   # mỗi luồng một kết nối Thrift riêng
            ths.append(threading.Thread(target=fn, args=(conn.table("slots"), key, f"u{i}".encode(), wins)))
        [x.start() for x in ths]; [x.join() for x in ths]
        double += len(wins) > 1
    print(f"{label:>6}: {TRIALS} lần, {double} lần có nhiều hơn 1 luồng 'thắng' (đặt trùng)")

run(naive, "naive"); run(atomic, "atomic")
