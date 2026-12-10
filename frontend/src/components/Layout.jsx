import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Layout() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const doLogout = () => { logout(); navigate('/'); };
  return (
    <>
      <header>
        <div className="container bar">
          <strong className="logo">
            <img src="/logo.png" alt="Logo Điện Lạnh Út Mập" />
            Điện Lạnh Út Mập
          </strong>
          <nav>
            <NavLink to="/" end>Trang chủ</NavLink>
            <NavLink to="/dat-lich">Đặt lịch</NavLink>
            <NavLink to="/tra-cuu">Tra cứu</NavLink>
            {admin ? (<>
              <NavLink to="/quan-tri">Quản trị</NavLink>
              <button className="link" onClick={doLogout} title={`Đăng nhập với ${admin.username}`}>Đăng xuất ({admin.username})</button>
            </>) : (
              <NavLink to="/dang-nhap">Đăng nhập</NavLink>
            )}
          </nav>
        </div>
      </header>
      <main className="container"><Outlet /></main>
      <footer><div className="container">HCMUT</div></footer>
    </>
  );
}
