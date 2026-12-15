import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePrefs } from '../context/PrefsContext';
import { changePassword } from '../lib/auth';
import { UI_LANGUAGES, languageName } from '../lib/catalog';

export default function Settings() {
  const { user } = useAuth();
  const { t, lang, setLang, errorText, shrink, grow, canShrink, canGrow, resetFont, contrast, toggleContrast } = usePrefs();
  const [pw, setPw] = useState({ old: '', next: '' });
  const [msg, setMsg] = useState({ error: '', ok: '' });
  const [busy, setBusy] = useState(false);
  const [notif, setNotif] = useState(() => localStorage.getItem('glm-notif') !== 'off');

  const submitPw = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ error: '', ok: '' });
    try {
      await changePassword(pw.old, pw.next);
      setPw({ old: '', next: '' });
      setMsg({ error: '', ok: t('settings.changed') });
    } catch (err) {
      setMsg({ error: errorText(err), ok: '' });
    } finally {
      setBusy(false);
    }
  };

  const toggleNotif = () => {
    const next = !notif;
    setNotif(next);
    localStorage.setItem('glm-notif', next ? 'on' : 'off');
  };

  return (
    <div className="container page narrow">
      <header className="page__head"><h1>{t('settings.title')}</h1></header>

      <section className="card form">
        <h2>{t('settings.display')}</h2>
        <div className="field">
          <span>{t('settings.textSize')}</span>
          <div className="row">
            <button type="button" className="btn btn--ghost" onClick={shrink} disabled={!canShrink} aria-label={t('a11y.smaller')}>A−</button>
            <button type="button" className="btn btn--ghost" onClick={resetFont}>A</button>
            <button type="button" className="btn btn--ghost" onClick={grow} disabled={!canGrow} aria-label={t('a11y.bigger')}>A+</button>
          </div>
        </div>
        <label className="switch">
          <input type="checkbox" checked={contrast} onChange={toggleContrast} />
          <span className="switch__track" />
          {t('settings.contrast')}
        </label>
        <label className="field"><span>{t('settings.language')}</span>
          <select value={lang} onChange={(e) => setLang(e.target.value)}>
            {UI_LANGUAGES.map((l) => <option key={l} value={l}>{languageName(l, l)}</option>)}
          </select>
        </label>
      </section>

      <section className="card form">
        <h2>{t('settings.notifications')}</h2>
        <label className="switch">
          <input type="checkbox" checked={notif} onChange={toggleNotif} />
          <span className="switch__track" />
          {t('settings.unread')}
        </label>
      </section>

      <form className="card form" onSubmit={submitPw}>
        <h2>{t('settings.password')}</h2>
        <p className="muted">{t('auth.email')}: <b>{user.email}</b></p>
        <label className="field"><span>{t('settings.current')}</span>
          <input type="password" required autoComplete="current-password" value={pw.old} onChange={(e) => setPw({ ...pw, old: e.target.value })} />
        </label>
        <label className="field"><span>{t('settings.newPassword')}</span>
          <input type="password" required minLength={8} autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
          <small className="muted">{t('auth.passwordHint')}</small>
        </label>
        {msg.error && <p className="alert alert--error" role="alert">{msg.error}</p>}
        {msg.ok && <p className="alert alert--ok" role="status">{msg.ok}</p>}
        <button className="btn btn--primary" disabled={busy}>{t('settings.changeBtn')}</button>
      </form>
    </div>
  );
}
