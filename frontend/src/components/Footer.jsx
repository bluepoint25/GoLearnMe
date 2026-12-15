import { Link } from 'react-router-dom';
import Logo from './Logo';
import { useT } from '../context/PrefsContext';

export default function Footer() {
  const t = useT();
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div>
          <Logo />
          <p className="muted">{t('footer.about')}</p>
        </div>
        <div>
          <h4>{t('footer.platform')}</h4>
          <Link to="/buscar">{t('nav.search')}</Link>
          <Link to="/voluntariado">{t('nav.teach')}</Link>
          <Link to="/#como-funciona">{t('home.howTitle')}</Link>
        </div>
        <div>
          <h4>{t('settings.account')}</h4>
          <Link to="/perfil">{t('nav.profile')}</Link>
          <Link to="/mensajes">{t('nav.messages')}</Link>
          <Link to="/configuracion">{t('nav.settings')}</Link>
        </div>
        <div>
          <h4>{t('footer.tech')}</h4>
          <p className="muted small">{t('footer.techText')}</p>
        </div>
      </div>
      <p className="footer__safety">{t('footer.safety')}</p>
      <p className="footer__copy">{t('footer.copy', { year: new Date().getFullYear() })}</p>
    </footer>
  );
}
