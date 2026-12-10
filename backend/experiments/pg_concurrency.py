#!/usr/bin/env python3
"""Chủ đề Concurrency control (PostgreSQL, qua API): hai quản trị viên cùng phân công MỘT thợ
cho hai lịch hẹn CÙNG GIỜ. Đo ở hai chế độ:
  unsafe : kiểm tra rồi ghi, không khóa  -> cả hai thành công = đặt trùng (lỗi)
  safe   : transaction + SELECT ... FOR UPDATE -> một thành công, một bị 409
Cần backend chạy với EXPERIMENT_MODE=true, và tài khoản quản trị (npm run admin:create -- ...).
Dùng: ADMIN_USERNAME=... ADMIN_PASSWORD=... python pg_concurrency.py [số_lần_thử]"""
import json, os, sys, threading, urllib.request, urllib.error
from common import API

TRIALS = int(sys.argv[1]) if len(sys.argv) > 1 else 5
TOKEN = None

def call(method, path, body=None):
    headers = {"Content-Type": "application/json"}
    if TOKEN: headers["Authorization"] = f"Bearer {TOKEN}"
    req = urllib.request.Request(API + path, method=method, data=json.dumps(body).encode() if body else None,
                                 headers=headers)
    try:
        with urllib.request.urlopen(req) as r: return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b"{}")

# Phân công thợ và xóa lịch là API của quản trị viên -> đăng nhập lấy token trước.
user, pwd = os.environ.get("ADMIN_USERNAME"), os.environ.get("ADMIN_PASSWORD")
if not user or not pwd:
    sys.exit("Đặt biến môi trường ADMIN_USERNAME và ADMIN_PASSWORD (tài khoản tạo bằng npm run admin:create).")
s, d = call("POST", "/auth/login", {"username": user, "password": pwd})
if s != 200: sys.exit(f"Đăng nhập thất bại ({s}): {d.get('error')}")
TOKEN = d["token"]

def new_appt(i, when):
    s, d = call("POST", "/appointments", {"full_name": "Test đồng thời", "phone": f"09777{i:05d}", "district": "Quận 1",
                                          "service_id": 1, "scheduled_at": when})
    assert s == 201, d
    return d["id"]

def trial(mode, n):
    when = f"2030-01-{(n % 27) + 1:02d}T09:00"
    a, b = new_appt(n * 2, when), new_appt(n * 2 + 1, when)
    results = []
    def worker(aid): results.append(call("PATCH", f"/appointments/{aid}/assign?mode={mode}", {"technician_id": 1})[0])
    ts = [threading.Thread(target=worker, args=(x,)) for x in (a, b)]
    [t.start() for t in ts]; [t.join() for t in ts]
    for x in (a, b): call("DELETE", f"/appointments/{x}")  # dọn dẹp
    return sorted(results)

for mode in ("unsafe", "safe"):
    outcomes = [trial(mode, 100 + i + (50 if mode == "safe" else 0)) for i in range(TRIALS)]
    double = sum(1 for o in outcomes if o == [200, 200])
    print(f"{mode:>6}: {TRIALS} lần thử, đặt trùng giờ {double} lần  (kết quả mỗi lần: {outcomes})")
