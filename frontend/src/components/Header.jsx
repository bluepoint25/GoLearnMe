import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Logo from './Logo';
import Avatar from './Avatar';
import ReviewCarousel from './ReviewCarousel';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import A11yBar from './A11yBar';
import { useT } from '../context/PrefsContext';

export default function Header() {
  const { user, logout } = useAuth();
  const t = useT();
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
        <nav className="header__quick" aria-label={t('nav.quick')}>
          <NavLink to="/buscar">{t('nav.search')}</NavLink>
          <NavLink to={user ? '/voluntariado' : '/registro?rol=voluntario'}>{t('nav.teach')}</NavLink>
          {user?.isAdmin && <NavLink to="/ong">{t('nav.ong')}</NavLink>}
        </nav>
        <div className="header__actions">
          <A11yBar className="hide-sm" />
          {!user && <Link to="/ingresar" className="btn btn--ghost hide-sm">{t('nav.login')}</Link>}
          {user && (
            <Link to="/mensajes" className="icon-btn" aria-label={unread ? t('nav.messagesUnread', { n: unread }) : t('nav.messages')}>
              💬{unread > 0 && <span className="dot-count">{unread}</span>}
            </Link>
          )}
          <button
            type="button"
            className={`hamburger ${open ? 'is-open' : ''}`}
            aria-expanded={open}
            aria-controls="main-menu"
            aria-label={open ? t('nav.closeMenu') : t('nav.openMenu')}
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
                  <strong>{t('nav.hello', { name: user.name.split(' ')[0] })}</strong>
                  <span className={`chip ${isVolunteer ? 'chip--highlight' : 'chip--soft'}`}>
                    {t(`role.${user.role}`)}{user.status !== 'APROBADO' ? `: ${t(`status.${user.status}`)}` : ''}
                  </span>
                </div>
              </div>
            ) : (
              <div className="menu__guest">
                <p>{t('nav.guest')}</p>
                <div className="row">
                  <Link to="/registro" className="btn btn--primary" onClick={close}>{t('nav.signup')}</Link>
                  <Link to="/ingresar" className="btn btn--ghost" onClick={close}>{t('nav.login')}</Link>
                </div>
              </div>
            )}

            <ul className="menu__links">
              <li><NavLink to="/" end onClick={close}><span>🏠</span> {t('nav.home')}</NavLink></li>
              <li><NavLink to="/buscar" onClick={close}><span>🔎</span> {t('nav.search')}</NavLink></li>
              <li><NavLink to="/perfil" onClick={close}><span>👤</span> {t('nav.profile')}</NavLink></li>
              <li><NavLink to="/voluntariado" onClick={close}><span>💙</span> {t('nav.volunteer')} {isVolunteer && user.status === 'APROBADO' && !user.paused && <em className="chip chip--highlight">{t('nav.active')}</em>}</NavLink></li>
              <li>
                <NavLink to="/mensajes" onClick={close}>
                  <span>💬</span> {t('nav.messages')} {unread > 0 && <em className="dot-count dot-count--inline">{unread}</em>}
                </NavLink>
              </li>
              <li><NavLink to="/configuracion" onClick={close}><span>⚙️</span> {t('nav.settings')}</NavLink></li>
              {user?.isAdmin && <li><NavLink to="/ong" onClick={close}><span>🛡️</span> {t('nav.ong')}</NavLink></li>}
              <li><Link to="/#comentarios" onClick={close}><span>⭐</span> {t('nav.reviews')}</Link></li>
            </ul>
            {user && (
              <button
                type="button"
                className="btn btn--link menu__logout"
                onClick={() => { logout(); close(); navigate('/'); }}
              >
                {t('nav.logout')}
              </button>
            )}
            <A11yBar className="menu__a11y" />
          </div>

          <aside className="menu__col menu__reviews" aria-label={t('nav.community')}>
            <h3>{t('nav.community')}</h3>
            <ReviewCarousel reviews={reviews} compact interval={4500} />
          </aside>
        </div>
      </div>
      <button type="button" className="menu__backdrop" aria-hidden="true" tabIndex={-1} onClick={close} />
    </header>
  );
}
