# Website dịch vụ điện lạnh – Bài tập lớn CSDL (PostgreSQL vs HBase)

Ứng dụng đặt lịch sửa chữa điện lạnh. **Ứng dụng chạy trên PostgreSQL**; **HBase** dùng cho phần thí nghiệm so sánh.

```
dien-lanh/
├── frontend/                React + Vite
│   └── src/ pages/ (Home, Booking, Lookup, Admin) · components/ · services/api.js
├── backend/                 Node.js + Express (MVC)
│   ├── src/
│   │   ├── config/          env.js, database.js (kết nối PostgreSQL)
│   │   ├── routes/          index.js
│   │   ├── controllers/     appointment, catalog, report
│   │   ├── models/          appointmentModel, serviceModel, technicianModel, reportModel (SQL)
│   │   ├── middlewares/     errorHandler.js, auth.js (chặn API quản trị)
│   │   ├── utils/           auth.js (mã hóa mật khẩu, token đăng nhập)
│   │   └── app.js, server.js
│   ├── database/            schema.sql, init.js, seed.js
│   └── experiments/         Python: so sánh PostgreSQL vs HBase
└── docker-compose.yml       PostgreSQL + HBase
```

## 1. Cài đặt và chạy
Yêu cầu: Node.js ≥ 18, Docker (hoặc PostgreSQL có sẵn), Python ≥ 3.9 (cho thí nghiệm).

```bash
docker compose up -d postgres            # PostgreSQL ở cổng 5432

cd backend
npm install
cp .env.example .env                     # sửa DATABASE_URL nếu cần
npm run db:init                          # tạo bảng (XÓA dữ liệu cũ)
npm run db:seed -- 5000 500              # 5.000 lịch hẹn, 500 khách
npm run admin:create -- admin matkhau123 # tạo tài khoản quản trị (chạy lại để đổi mật khẩu)
npm run dev                              # API: http://localhost:3000

# Terminal khác
cd frontend
npm install
npm run dev                              # Web: http://localhost:5173  (tự chuyển /api sang cổng 3000)
```
Chạy một cổng duy nhất: `cd frontend && npm run build`, rồi chạy backend → mở http://localhost:3000.
## 2. Kịch bản demo (khoảng 10 phút)
**A. Ứng dụng**
1. `/` – trang chủ liệt kê dịch vụ (query).
2. `/dat-lich` – điền form, gửi → nhận mã lịch. *(a. Insert, trong một transaction tạo khách + lịch)*
3. `/tra-cuu` – nhập đúng số điện thoại vừa đặt → thấy lịch, bấm **Hủy**. *(d. điều kiện đơn, c. Update)*
4. `/dang-nhap` → đăng nhập quản trị (chưa đăng nhập thì `/quan-tri` tự chuyển về đây).
   `/quan-tri` → tab **Lịch hẹn**: lọc theo quận + trạng thái + khoảng ngày *(e. điều kiện kết hợp, f. Join 4 bảng)*;
   chọn thợ → **Phân công** *(c. Update trong transaction)*; **Hoàn thành** nhập giá; **Xóa** *(b. Delete)*.
5. Tab **Báo cáo**: doanh thu theo tháng/dịch vụ *(h. Aggregate)*; khách đặt nhiều hơn mức trung bình và
   dịch vụ chưa từng được đặt *(g. Subquery)*.
6. Thử phân công cùng một thợ cho hai lịch cùng giờ → báo "Thợ đã có lịch trùng giờ".

**B. Thí nghiệm** (xem mục 3). Nên chiếu kết quả `pg_concurrency.py` – thấy rõ nhất.

## 3. Thí nghiệm PostgreSQL vs HBase
```bash
cd backend/experiments
pip install -r requirements.txt
```
| Chủ đề | Script | PostgreSQL | HBase |
|---|---|---|---|
| Concurrency control | `pg_concurrency.py` | Chạy backend với `EXPERIMENT_MODE=true`; đặt biến môi trường `ADMIN_USERNAME`, `ADMIN_PASSWORD` (tài khoản quản trị). Chế độ `unsafe` (không khóa) bị đặt trùng giờ, `safe` (transaction + `FOR UPDATE`) thì không | `hbase_concurrency.py`: kiểm tra-rồi-ghi bị trùng; `counter_inc` (nguyên tử trên 1 hàng) thì không |
| Indexing + Query processing | `pg_index_bench.py` | Đo trước/sau khi tạo index (nên nạp 1.000.000 dòng: `npm run db:seed -- 1000000 100000`) | `hbase_load.py` rồi `hbase_queries.py`: range scan theo row key nhanh, lọc theo cột ngoài row key phải quét toàn bảng |

Chạy HBase:
```bash
docker compose up -d hbase                      # đợi ~1 phút cho Thrift sẵn sàng
python hbase_load.py --limit 100000
python hbase_queries.py "Quận 1" 20260101 20260630 0900000001
python hbase_concurrency.py 8 20
```
Gợi ý nội dung báo cáo:
- HBase không có join/subquery/group-by gốc, không có chỉ mục phụ; nguyên tử chỉ ở mức một hàng → phải phi chuẩn hóa và tự xây bảng chỉ mục.
- PostgreSQL có ràng buộc, transaction đầy đủ → hợp với nghiệp vụ đặt lịch.
- HBase mạnh khi dữ liệu rất lớn và truy cập theo khóa/khoảng khóa. Kết luận cuối cùng phải dựa trên số liệu nhóm đo được.

## 4. API
API đánh dấu 🔒 cần đăng nhập quản trị: gửi header `Authorization: Bearer <token>` (token lấy từ `/api/auth/login`).

| Method | Endpoint | Quyền | Loại truy vấn |
|---|---|---|---|
| POST | `/api/auth/login` `{username, password}` · GET `/api/auth/me` 🔒 | | đăng nhập |
| GET | `/api/services` | công khai | d |
| GET | `/api/technicians` | 🔒 | d |
| POST | `/api/appointments` | công khai | a. Insert |
| GET | `/api/appointments?phone=` | công khai (bắt buộc `phone`) | d |
| GET | `/api/appointments?district=&status=&from=&to=` | 🔒 | e (+ f. Join) |
| PATCH | `/api/appointments/:id/cancel` `{phone}` | công khai (đúng SĐT đã đặt) | c. Update |
| PATCH | `/api/appointments/:id/assign` · `/:id/status` | 🔒 | c. Update |
| DELETE | `/api/appointments/:id` | 🔒 | b. Delete |
| GET | `/api/reports/revenue` | 🔒 | h. Aggregate |
| GET | `/api/reports/top-customers`, `/unused-services` | 🔒 | g. Subquery |

Lưu ý: đặt `AUTH_SECRET` (chuỗi ngẫu nhiên) trong `.env` để token không mất hiệu lực mỗi khi khởi động lại backend. Đặt `EXPERIMENT_MODE=false` khi không làm thí nghiệm.
