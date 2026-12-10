-- Lược đồ PostgreSQL cho website dịch vụ điện lạnh
DROP TABLE IF EXISTS appointments, technicians, services, customers CASCADE;

CREATE TABLE customers (
  id         SERIAL PRIMARY KEY,
  full_name  TEXT NOT NULL,
  phone      TEXT NOT NULL UNIQUE,
  address    TEXT,
  district   TEXT
);

CREATE TABLE services (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  device_type TEXT NOT NULL,           -- may_lanh | tu_lanh | tu_dong | kho_lanh
  base_price  INTEGER NOT NULL CHECK (base_price >= 0),
  description TEXT
);

CREATE TABLE technicians (
  id        SERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone     TEXT NOT NULL UNIQUE,
  district  TEXT
);

CREATE TABLE appointments (
  id               SERIAL PRIMARY KEY,
  customer_id      INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  service_id       INTEGER NOT NULL REFERENCES services(id),
  technician_id    INTEGER REFERENCES technicians(id) ON DELETE SET NULL,
  scheduled_at     TIMESTAMP NOT NULL,
  district         TEXT NOT NULL,
  address          TEXT,
  issue_description TEXT,
  status           TEXT NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending','assigned','done','cancelled')),
  price            INTEGER,            -- giá thực tế khi hoàn thành
  created_at       TIMESTAMP NOT NULL DEFAULT now()
);

-- Index cơ bản. Chủ đề Indexing: thêm/bỏ index để đo trước-sau (xem scripts/ và README).
CREATE INDEX idx_appt_customer ON appointments(customer_id);

-- Tài khoản quản trị viên. Không nằm trong DROP ở đầu file nên db:init không xóa mất tài khoản.
-- Tạo/đổi mật khẩu: npm run admin:create -- <tên_đăng_nhập> <mật_khẩu>
CREATE TABLE IF NOT EXISTS admins (
  id            SERIAL PRIMARY KEY,
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,          -- scrypt$<salt>$<hash>, không lưu mật khẩu gốc
  created_at    TIMESTAMP NOT NULL DEFAULT now()
);
