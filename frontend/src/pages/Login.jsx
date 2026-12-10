import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import Message from '../components/Message.jsx';

export default function Login() {
  const { admin, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: '', password: '' });
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const next = location.state?.from || '/quan-tri';
  if (admin) return <Navigate to={next} replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await login(form.username.trim(), form.password); navigate(next, { replace: true }); }
    catch (err) { setMsg({ ok: false, text: err.message }); }
    finally { setBusy(false); }
  };

  return (
    <section className="panel login">
      <h2>Đăng nhập quản trị</h2>
      <form onSubmit={submit}>
        <label>Tên đăng nhập</label>
        <input value={form.username} onChange={set('username')} autoComplete="username" required autoFocus />
        <label>Mật khẩu</label>
        <input type="password" value={form.password} onChange={set('password')} autoComplete="current-password" required />
        <button type="submit" disabled={busy}>{busy ? 'Đang đăng nhập...' : 'Đăng nhập'}</button>
        <Message msg={msg} />
      </form>
    </section>
  );
}
