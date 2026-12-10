// Mọi lời gọi tới backend nằm ở đây.

// Token đăng nhập quản trị, lưu ở localStorage để tải lại trang vẫn còn đăng nhập.
const TOKEN_KEY = 'adminToken';
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

async function request(url, options = {}) {
  const headers = { ...(options.body ? { 'Content-Type': 'application/json' } : {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) {
    // Token hết hạn/không hợp lệ: đăng xuất, báo cho AuthProvider cập nhật giao diện.
    setToken(null);
    window.dispatchEvent(new Event('auth:logout'));
  }
  if (!res.ok) throw new Error(data.error || `Lỗi ${res.status}`);
  return data;
}
const json = (method, body) => ({ method, body: JSON.stringify(body) });
const qs = (obj) => {
  const p = new URLSearchParams();
  Object.entries(obj).forEach(([k, v]) => v && p.set(k, v));
  return p.toString();
};

export const api = {
  login: (username, password) => request('/api/auth/login', json('POST', { username, password })),
  me: () => request('/api/auth/me'),
  cancel: (id, phone) => request(`/api/appointments/${id}/cancel`, json('PATCH', { phone })),
  services: () => request('/api/services'),
  technicians: () => request('/api/technicians'),
  createAppointment: (body) => request('/api/appointments', json('POST', body)),
  searchAppointments: (filters) => request('/api/appointments?' + qs(filters)),
  assign: (id, technician_id) => request(`/api/appointments/${id}/assign`, json('PATCH', { technician_id })),
  setStatus: (id, status, price) => request(`/api/appointments/${id}/status`, json('PATCH', { status, price })),
  remove: (id) => request(`/api/appointments/${id}`, { method: 'DELETE' }),
  revenue: () => request('/api/reports/revenue'),
  topCustomers: () => request('/api/reports/top-customers'),
  unusedServices: () => request('/api/reports/unused-services'),
};

export const DISTRICTS = ['Quận 1', 'Quận 3', 'Quận 7', 'Quận 10', 'Bình Thạnh', 'Gò Vấp', 'Tân Bình', 'Thủ Đức'];
export const money = (n) => (n == null || n === '' ? '' : Number(n).toLocaleString('vi-VN') + 'đ');
export const fmtDate = (d) => new Date(d).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
