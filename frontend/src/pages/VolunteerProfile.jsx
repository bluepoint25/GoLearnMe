import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { AREAS, countryName, flag, languageName } from '../lib/catalog';
import { useAuth } from '../context/AuthContext';
import { usePrefs } from '../context/PrefsContext';
import Avatar from '../components/Avatar';

export default function VolunteerProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t, lang, errorText } = usePrefs();
  const navigate = useNavigate();
  const [v, setV] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.volunteer(id).then(setV).catch((e) => setError(errorText(e)));
  }, [id, errorText]);

  const contact = async () => {
    if (!user) return navigate('/ingresar', { state: { from: `/voluntarios/${id}` } });
    setBusy(true);
    setError('');
    try {
      const conv = await api.openConversation(id);
      navigate(`/mensajes/${conv.conversationId}`);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  if (error && !v) return <div className="container page"><p className="alert alert--error">{error}</p></div>;
  if (!v) return <div className="page-loading"><span className="spinner" /></div>;

  const isMe = user?.userId === v.userId;
  const icon = AREAS.find((a) => a.id === v.area)?.icon;
  const canWrite = user && (user.status === 'APROBADO' || user.isAdmin);

  return (
    <div className="container page narrow">
      <Link to="/buscar" className="btn btn--link">‹ {t('vp.back')}</Link>
      <article className="card profile-card">
        <div className="profile-card__head">
          <Avatar name={v.name} url={v.avatarUrl} size={110} />
          <div>
            <h1>{v.name}</h1>
            <p className="lead">{v.profession}</p>
            <div className="row wrap">
              <span className="chip chip--area">{icon} {t(`area.${v.area}`)}</span>
              {v.modality && <span className="chip">{t(`modality.${v.modality}`)}</span>}
              <span className="badge-free">{t('card.free')}</span>
            </div>
          </div>
        </div>

        <dl className="facts">
          <div><dt>{t('card.where')}</dt><dd>{flag(v.country)} {countryName(v.country, lang)}{v.city ? `, ${v.city}` : ''}</dd></div>
          <div><dt>{t('card.speaks')}</dt><dd>{(v.languages || []).map((l) => languageName(l, lang)).join(', ')}</dd></div>
          {v.workplace && <div><dt>{t('card.works')}</dt><dd>{v.workplace}</dd></div>}
          {v.availability && <div><dt>{t('vp.availability')}</dt><dd>{v.availability}</dd></div>}
          {v.topics && <div><dt>{t('vp.topics')}</dt><dd>{v.topics}</dd></div>}
        </dl>

        {v.bio && (
          <section>
            <h2>{t('vp.about')}</h2>
            <p className="pre">{v.bio}</p>
          </section>
        )}

        {error && <p className="alert alert--error">{error}</p>}
        {isMe ? (
          <p className="muted">{t('vp.self')} <Link to="/voluntariado">{t('profile.volunteerLink')}</Link></p>
        ) : (
          <>
            <button type="button" className="btn btn--accent btn--lg btn--block" onClick={contact} disabled={busy || (user && !canWrite)}>
              {busy ? '…' : user ? t('vp.contact') : t('vp.loginToContact')}
            </button>
            {user && !canWrite && <p className="muted small center">{t('vp.contactHint')}</p>}
          </>
        )}
        <p className="muted small center">{t('footer.safety')}</p>
      </article>
    </div>
  );
}
