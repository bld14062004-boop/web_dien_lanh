// Trạng thái đăng nhập quản trị dùng chung cho cả app.
import { createContext, useContext, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { api, getToken, setToken } from './services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);       // { username } khi đã đăng nhập
  const [checking, setChecking] = useState(!!getToken());

  useEffect(() => {
    // Có token cũ trong localStorage: hỏi backend xem còn hiệu lực không.
    if (getToken()) api.me().then(setAdmin).catch(() => setAdmin(null)).finally(() => setChecking(false));
    const onLogout = () => setAdmin(null);
    window.addEventListener('auth:logout', onLogout);
    return () => window.removeEventListener('auth:logout', onLogout);
  }, []);

  const login = async (username, password) => {
    const r = await api.login(username, password);
    setToken(r.token);
    setAdmin({ username: r.username });
  };
  const logout = () => { setToken(null); setAdmin(null); };

  return <AuthContext.Provider value={{ admin, checking, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

// Bọc các trang chỉ dành cho quản trị viên: chưa đăng nhập thì chuyển sang trang đăng nhập.
export function RequireAdmin({ children }) {
  const { admin, checking } = useAuth();
  const location = useLocation();
  if (checking) return <section className="panel">Đang kiểm tra đăng nhập...</section>;
  if (!admin) return <Navigate to="/dang-nhap" replace state={{ from: location.pathname }} />;
  return children;
}
