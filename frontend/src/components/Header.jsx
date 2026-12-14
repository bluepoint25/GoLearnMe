import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Logo from './Logo';
import Avatar from './Avatar';
import ReviewCarousel from './ReviewCarousel';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

export default function Header() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [unread, setUnread] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    if (open && !reviews.length) api.reviews().then(setReviews).catch(() => {});
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, reviews.length]);

  useEffect(() => {
    if (!user) return undefined;
    const load = () => api.conversations()
      .then((cs) => setUnread(localStorage.getItem('glm-notif') === 'off' ? 0 : cs.reduce((n, c) => n + (c.unread || 0), 0)))
      .catch(() => {});
    load();
    const id = setInterval(load, 20000);
    return () => clearInterval(id);
  }, [user, location.pathname]);

  const close = () => setOpen(false);
  const isVolunteer = user?.role === 'VOLUNTARIO';

  return (
    <header className={`header ${open ? 'header--open' : ''}`}>
      <div className="header__bar container">
        <Logo onClick={close} />
        <nav className="header__quick" aria-label="Accesos rápidos">
          <NavLink to="/buscar">Buscar ayuda</NavLink>
          <NavLink to={user ? '/voluntariado' : '/registro'}>Ser voluntario</NavLink>
        </nav>
        <div className="header__actions">
          {!user && <Link to="/ingresar" className="btn btn--ghost hide-sm">Ingresar</Link>}
          {user && (
            <Link to="/mensajes" className="icon-btn" aria-label={`Mensajes${unread ? `, ${unread} sin leer` : ''}`}>
              💬{unread > 0 && <span className="dot-count">{unread}</span>}
            </Link>
          )}
          <button
            type="button"
            className={`hamburger ${open ? 'is-open' : ''}`}
            aria-expanded={open}
            aria-controls="main-menu"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setOpen((o) => !o)}
          >
            <span /><span /><span />
          </button>
        </div>
      </div>

      <div id="main-menu" className="menu" aria-hidden={!open}>
        <div className="menu__inner container">
          <div className="menu__col">
            {user ? (
              <div className="menu__user">
                <Avatar name={user.name} url={user.avatarUrl} size={52} />
                <div>
                  <strong>Hola, {user.name.split(' ')[0]} 👋</strong>
                  <span className={`chip ${isVolunteer ? 'chip--highlight' : 'chip--soft'}`}>
                    {isVolunteer ? '💙 Voluntario/a' : '📘 Receptor/a'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="menu__guest">
                <p>Únete gratis y encuentra a alguien que te enseñe, o comparte lo que sabes.</p>
                <div className="row">
                  <Link to="/registro" className="btn btn--primary" onClick={close}>Crear cuenta</Link>
                  <Link to="/ingresar" className="btn btn--ghost" onClick={close}>Ingresar</Link>
                </div>
              </div>
            )}

            <ul className="menu__links">
              <li><NavLink to="/" end onClick={close}><span>🏠</span> Inicio</NavLink></li>
              <li><NavLink to="/buscar" onClick={close}><span>🔎</span> Buscar ayuda</NavLink></li>
              <li><NavLink to="/perfil" onClick={close}><span>👤</span> Perfil</NavLink></li>
              <li><NavLink to="/voluntariado" onClick={close}><span>💙</span> Voluntario {isVolunteer && <em className="chip chip--highlight">activo</em>}</NavLink></li>
              <li>
                <NavLink to="/mensajes" onClick={close}>
                  <span>💬</span> Mensajes {unread > 0 && <em className="dot-count dot-count--inline">{unread}</em>}
                </NavLink>
              </li>
              <li><NavLink to="/configuracion" onClick={close}><span>⚙️</span> Configuración</NavLink></li>
              <li><Link to="/#comentarios" onClick={close}><span>⭐</span> Comentarios</Link></li>
            </ul>
            {user && (
              <button
                type="button"
                className="btn btn--link menu__logout"
                onClick={() => { logout(); close(); navigate('/'); }}
              >
                Cerrar sesión
              </button>
            )}
          </div>

          <aside className="menu__col menu__reviews" aria-label="Lo que dice la comunidad">
            <h3>Lo que dice la comunidad</h3>
            <ReviewCarousel reviews={reviews} compact interval={4500} />
          </aside>
        </div>
      </div>
      <button type="button" className="menu__backdrop" aria-hidden="true" tabIndex={-1} onClick={close} />
    </header>
  );
}
