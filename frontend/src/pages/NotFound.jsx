import { Link } from 'react-router-dom';
import { useT } from '../context/PrefsContext';

export default function NotFound() {
  const t = useT();
  return (
    <div className="container page center">
      <h1>{t('nf.title')}</h1>
      <Link to="/" className="btn btn--primary">{t('nf.back')}</Link>
    </div>
  );
}
