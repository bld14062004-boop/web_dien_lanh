import { useEffect, useState } from 'react';
import { api, DISTRICTS, money } from '../services/api.js';
import Message from '../components/Message.jsx';

const EMPTY = { full_name: '', phone: '', district: DISTRICTS[0], address: '', service_id: '', scheduled_at: '', issue_description: '' };

export default function Booking() {
  const [services, setServices] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState(null);
  useEffect(() => { api.services().then((s) => { setServices(s); setForm((f) => ({ ...f, service_id: s[0]?.id ?? '' })); }); }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    try {
      const r = await api.createAppointment(form);
      setMsg({ ok: true, text: `Đã gửi yêu cầu (mã #${r.id}). Bạn có thể tra cứu bằng số điện thoại.` });
      setForm({ ...EMPTY, service_id: services[0]?.id ?? '' });
    } catch (err) { setMsg({ ok: false, text: err.message }); }
  };

  return (
    <section className="panel">
      <h2>Đặt lịch / yêu cầu báo giá</h2>
      <form onSubmit={submit}>
        <div className="row">
          <div><label>Họ tên *</label><input value={form.full_name} onChange={set('full_name')} required /></div>
          <div><label>Số điện thoại *</label><input value={form.phone} onChange={set('phone')} required pattern="0[0-9]{9,10}" placeholder="0901234567" /></div>
        </div>
        <div className="row">
          <div><label>Quận/huyện *</label>
            <select value={form.district} onChange={set('district')}>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></div>
          <div><label>Địa chỉ</label><input value={form.address} onChange={set('address')} /></div>
        </div>
        <div className="row">
          <div><label>Dịch vụ *</label>
            <select value={form.service_id} onChange={set('service_id')} required>
              {services.map((s) => <option key={s.id} value={s.id}>{s.name} (từ {money(s.base_price)})</option>)}
            </select></div>
          <div><label>Giờ mong muốn *</label><input type="datetime-local" value={form.scheduled_at} onChange={set('scheduled_at')} required /></div>
        </div>
        <label>Mô tả sự cố</label>
        <textarea rows="3" value={form.issue_description} onChange={set('issue_description')} />
        <button type="submit">Gửi yêu cầu</button>
        <Message msg={msg} />
      </form>
    </section>
  );
}
