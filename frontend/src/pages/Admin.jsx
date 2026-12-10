import { useCallback, useEffect, useState } from 'react';
import { api, DISTRICTS, fmtDate, money } from '../services/api.js';
import StatusTag, {STATUS_LABEL} from '../components/StatusTag.jsx';
import Message from '../components/Message.jsx';

function AppointmentRow({ r, technicians, onAction }) {
  const [tech, setTech] = useState(technicians[0]?.id ?? '');
  const open = ['pending', 'assigned'].includes(r.status);
  return (
    <tr>
      <td>#{r.id}</td><td>{fmtDate(r.scheduled_at)}</td>
      <td>{r.customer_name}<br /><small>{r.customer_phone}</small></td>
      <td>{r.service_name}</td><td>{r.district}</td><td>{r.technician_name || '—'}</td>
      <td><StatusTag status={r.status} /></td><td>{money(r.price)}</td>
      <td className="actions">
        {open && (<>
          <select value={tech} onChange={(e) => setTech(e.target.value)}>
            {technicians.map((t) => <option key={t.id} value={t.id}>{t.full_name} ({t.district})</option>)}
          </select>
          <button className="small" onClick={() => onAction(() => api.assign(r.id, Number(tech)))}>Phân công</button>
          <button className="small" onClick={() => {
            const p = window.prompt('Giá thực tế (VNĐ):');
            if (p) onAction(() => api.setStatus(r.id, 'done', Number(p)));
          }}>Hoàn thành</button>
        </>)}
        <button className="small danger" onClick={() => window.confirm(`Xóa lịch #${r.id}?`) && onAction(() => api.remove(r.id))}>Xóa</button>
      </td>
    </tr>
  );
}

function Appointments() {
  const [filters, setFilters] = useState({ district: '', status: '', from: '', to: '' });
  const [rows, setRows] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [msg, setMsg] = useState(null);

  const load = useCallback(async () => {
    try { setRows(await api.searchAppointments(filters)); } catch (e) { setMsg({ ok: false, text: e.message }); }
  }, [filters]);
  useEffect(() => { api.technicians().then(setTechnicians); load(); }, []); // eslint-disable-line

  const act = async (fn) => {
    try { await fn(); setMsg({ ok: true, text: 'Thành công' }); await load(); }
    catch (e) { setMsg({ ok: false, text: e.message }); }
  };
  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  return (
    <>
      <div className="row">
        <div><label>Quận</label><select value={filters.district} onChange={set('district')}><option value="">Tất cả</option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></div>
        <div><label>Trạng thái</label><select value={filters.status} onChange={set('status')}><option value="">Tất cả</option>{Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        <div><label>Từ ngày</label><input type="date" value={filters.from} onChange={set('from')} /></div>
        <div><label>Đến ngày</label><input type="date" value={filters.to} onChange={set('to')} /></div>
      </div>
      <button onClick={load}>Lọc</button>
      <Message msg={msg} />
      <div className="table-wrap">
        <table>
          <thead><tr><th>Mã</th><th>Giờ hẹn</th><th>Khách</th><th>Dịch vụ</th><th>Quận</th><th>Thợ</th><th>Trạng thái</th><th>Giá</th><th>Thao tác</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan="9">Không có dữ liệu</td></tr>}
            {rows.map((r) => <AppointmentRow key={r.id} r={r} technicians={technicians} onAction={act} />)}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Simple({ title, load, cols }) {
  const [rows, setRows] = useState([]);
  useEffect(() => { load().then(setRows); }, [load]);
  return (
    <>
      <h3>{title}</h3>
      <div className="table-wrap"><table>
        <thead><tr>{cols.map((c) => <th key={c.h}>{c.h}</th>)}</tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={cols.length}>Không có dữ liệu</td></tr>}
          {rows.map((r, i) => <tr key={i}>{cols.map((c) => <td key={c.h}>{c.v(r)}</td>)}</tr>)}
        </tbody>
      </table></div>
    </>
  );
}

function Reports() {
  return (
    <>
      <Simple title="Doanh thu theo tháng và dịch vụ (Aggregate)" load={api.revenue} cols={[
        { h: 'Tháng', v: (r) => r.month }, { h: 'Dịch vụ', v: (r) => r.service }, { h: 'Số việc', v: (r) => r.jobs },
        { h: 'Doanh thu', v: (r) => money(r.revenue) }, { h: 'TB/việc', v: (r) => money(r.avg_price) }]} />
      <Simple title="Khách đặt nhiều hơn mức trung bình (Subquery)" load={api.topCustomers} cols={[
        { h: 'Khách', v: (r) => r.full_name }, { h: 'SĐT', v: (r) => r.phone }, { h: 'Số lịch', v: (r) => r.bookings }]} />
      <Simple title="Dịch vụ chưa từng được đặt (Subquery)" load={api.unusedServices} cols={[
        { h: 'Mã', v: (r) => r.id }, { h: 'Dịch vụ', v: (r) => r.name }]} />
    </>
  );
}

export default function Admin() {
  const [tab, setTab] = useState('appointments');
  return (
    <section className="panel">
      <h2>Quản trị</h2>
      <div className="tabs">
        <button className={tab === 'appointments' ? 'active' : ''} onClick={() => setTab('appointments')}>Lịch hẹn</button>
        <button className={tab === 'reports' ? 'active' : ''} onClick={() => setTab('reports')}>Báo cáo</button>
      </div>
      {tab === 'appointments' ? <Appointments /> : <Reports />}
    </section>
  );
}
