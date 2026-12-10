import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Booking from './pages/Booking.jsx';
import Lookup from './pages/Lookup.jsx';
import Admin from './pages/Admin.jsx';
import Login from './pages/Login.jsx';
import { RequireAdmin } from './auth.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/dat-lich" element={<Booking />} />
        <Route path="/tra-cuu" element={<Lookup />} />
        <Route path="/dang-nhap" element={<Login />} />
        <Route path="/quan-tri" element={<RequireAdmin><Admin /></RequireAdmin>} />
      </Route>
    </Routes>
  );
}
