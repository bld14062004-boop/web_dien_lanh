import { useState } from 'react';
import { api, fmtDate, money } from '../services/api.js';
import StatusTag from '../components/StatusTag.jsx';
import Message from '../components/Message.jsx';

export default function Lookup() {
  const [phone, setPhone] = useState('');
  const [searched, setSearched] = useState(''); // SĐT của kết quả đang hiển thị (dùng để xác minh khi hủy)
  const [rows, setRows] = useState(null);
  const [msg, setMsg] = useState(null);

  const load = async (p) => {
    try { setRows(await api.searchAppointments({ phone: p })); setSearched(p); setMsg(null); }
    catch (err) { setMsg({ ok: false, text: err.message }); }
  };
  const search = (e) => { e.preventDefault(); load(phone.trim()); };
  const cancel = async (id) => {
    if (!window.confirm('Hủy lịch hẹn này?')) return;
    try { await api.cancel(id, searched); await load(searched); } catch (err) { setMsg({ ok: false, text: err.message }); }
  };

  return (
    <section className="panel">
      <h2>Tra cứu lịch hẹn</h2>
      <form className="inline" onSubmit={search}>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Nhập số điện thoại đã đặt lịch" required />
        <button type="submit">Tra cứu</button>
      </form>
      <Message msg={msg} />
      {rows && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Mã</th><th>Giờ hẹn</th><th>Dịch vụ</th><th>Thợ</th><th>Trạng thái</th><th>Giá</th><th /></tr></thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan="7">Không tìm thấy lịch hẹn.</td></tr>}
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>#{r.id}</td><td>{fmtDate(r.scheduled_at)}</td><td>{r.service_name}</td>
                  <td>{r.technician_name || 'Chưa phân công'}</td><td><StatusTag status={r.status} /></td><td>{money(r.price)}</td>
                  <td>{['pending', 'assigned'].includes(r.status) && <button className="small danger" onClick={() => cancel(r.id)}>Hủy</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
