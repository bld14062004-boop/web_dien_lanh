import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money } from '../services/api.js';

export default function Home() {
  const [services, setServices] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => { api.services().then(setServices).catch((e) => setError(e.message)); }, []);

  return (
    <>
      <section className="hero">
        <h1>Sửa chữa – vệ sinh – lắp đặt điện lạnh</h1>
        <p>Máy lạnh, tủ lạnh, tủ đông, kho lạnh. Báo giá rõ ràng, thợ đến đúng hẹn.</p>
        <Link className="btn" to="/dat-lich">Đặt lịch ngay</Link>
      </section>
      <h2>Dịch vụ</h2>
      {error && <div className="msg err">{error}</div>}
      <div className="grid">
        {services.map((s) => (
          <div className="card" key={s.id}>
            <h3>{s.name}</h3>
            <p>{s.description}</p>
            <strong>Từ {money(s.base_price)}</strong>
          </div>
        ))}
      </div>
    </>
  );
}
