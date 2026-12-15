import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import { useAuth } from './context/AuthContext';
import { api } from './lib/api';
import Home from './pages/Home';
import Search from './pages/Search';
import VolunteerProfile from './pages/VolunteerProfile';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import BecomeVolunteer from './pages/BecomeVolunteer';
import Messages from './pages/Messages';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';
import Admin from './pages/Admin';
import StatusBanner from './components/StatusBanner';

function Private({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="page-loading"><span className="spinner" /></div>;
  if (!user) return <Navigate to="/ingresar" replace state={{ from: location.pathname }} />;
  return children;
}

export default function App() {
  const { pathname } = useLocation();

  // Cuenta una visita por sesión del navegador
  useEffect(() => {
    if (!sessionStorage.getItem('glm-visit')) {
      sessionStorage.setItem('glm-visit', '1');
      api.visit().catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <Header />
      <StatusBanner />
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/buscar" element={<Search />} />
          <Route path="/voluntarios/:id" element={<VolunteerProfile />} />
          <Route path="/ingresar" element={<Login />} />
          <Route path="/registro" element={<Register />} />
          <Route path="/perfil" element={<Private><Profile /></Private>} />
          <Route path="/voluntariado" element={<Private><BecomeVolunteer /></Private>} />
          <Route path="/mensajes" element={<Private><Messages /></Private>} />
          <Route path="/mensajes/:conversationId" element={<Private><Messages /></Private>} />
          <Route path="/configuracion" element={<Private><Settings /></Private>} />
          <Route path="/ong" element={<Private><Admin /></Private>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
