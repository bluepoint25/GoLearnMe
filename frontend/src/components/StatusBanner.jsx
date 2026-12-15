import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useT } from '../context/PrefsContext';

/** Aviso permanente mientras la ONG no aprueba la cuenta. */
export default function StatusBanner() {
  const { user } = useAuth();
  const t = useT();
  const { pathname } = useLocation();
  if (!user || user.isAdmin || user.status === 'APROBADO') return null;
  const rejected = user.status === 'RECHAZADO';
  return (
    <div className={`status-banner ${rejected ? 'is-rejected' : ''}`} role="status">
      <div className="container status-banner__inner">
        <p>
          {rejected ? t('banner.rejected') : t('banner.pending')}
          {rejected && user.reviewNote ? ` ${t('banner.note', { note: user.reviewNote })}` : ''}
          {rejected ? ` ${t('banner.retry')}` : ''}
        </p>
        {pathname !== '/perfil' && <Link to="/perfil" className="btn btn--ghost btn--sm">{t('banner.toProfile')}</Link>}
      </div>
    </div>
  );
}
