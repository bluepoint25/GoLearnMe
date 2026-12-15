import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePrefs } from '../context/PrefsContext';
import { CommonFields, VolunteerFields } from '../components/Fields';

export default function BecomeVolunteer() {
  const { user, save } = useAuth();
  const { t, errorText } = usePrefs();
  const [form, setForm] = useState({
    name: user.name || '', country: user.country || '', city: user.city || '', languages: user.languages || [],
    area: user.area || '', profession: user.profession || '', workplace: user.workplace || '', modality: user.modality || '',
    topics: user.topics || '', availability: user.availability || '', bio: user.bio || '',
  });
  const [msg, setMsg] = useState({ error: '', ok: '' });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const isVolunteer = user.role === 'VOLUNTARIO';

  const run = async (data, okText) => {
    setSaving(true);
    setMsg({ error: '', ok: '' });
    try {
      await save(data);
      setMsg({ error: '', ok: okText });
    } catch (err) {
      setMsg({ error: errorText(err), ok: '' });
    } finally {
      setSaving(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    if (!form.modality) return setMsg({ error: t('err.modality_required'), ok: '' });
    run({ ...form, role: 'VOLUNTARIO' }, t('f.saved'));
  };

  let state = null;
  if (isVolunteer) {
    if (user.status === 'PENDIENTE') state = ['highlight', t('vol.pending')];
    else if (user.status === 'APROBADO') state = user.paused ? ['muted', t('vol.paused')] : ['ok', t('vol.on')];
  }

  return (
    <div className="container page narrow">
      <header className="page__head">
        <h1>{t('vol.title')}</h1>
        <p className="muted">{t('vol.lead')}</p>
      </header>

      {state && (
        <div className={`card vol-state vol-state--${state[0]}`}>
          <p><strong>{state[1]}</strong></p>
          <div className="row wrap">
            {user.status === 'APROBADO' && (
              <button type="button" className="btn btn--ghost btn--sm" disabled={saving}
                onClick={() => run({ paused: !user.paused }, user.paused ? t('vol.on') : t('vol.paused'))}>
                {user.paused ? t('vol.resume') : t('vol.pause')}
              </button>
            )}
            {user.status === 'APROBADO' && !user.paused && <Link className="btn btn--link" to={`/voluntarios/${user.userId}`}>{t('vol.viewPublic')}</Link>}
          </div>
        </div>
      )}
      {!isVolunteer && <p className="alert alert--info">{t('vol.becomeHint')}</p>}

      <form className="card form" onSubmit={submit}>
        <CommonFields form={form} set={set} />
        <VolunteerFields form={form} set={set} />
        {msg.error && <p className="alert alert--error" role="alert">{msg.error}</p>}
        {msg.ok && <p className="alert alert--ok" role="status">{msg.ok}</p>}
        <button className="btn btn--accent" disabled={saving}>{saving ? t('f.saving') : isVolunteer ? t('f.save') : t('vol.send')}</button>
      </form>
    </div>
  );
}
