import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { usePrefs } from '../context/PrefsContext';
import { countryName, flag, languageName } from '../lib/catalog';
import Avatar from '../components/Avatar';

const TABS = ['PENDIENTE', 'APROBADO', 'RECHAZADO'];

export default function Admin() {
  const { user } = useAuth();
  const { t, errorText } = usePrefs();
  const [tab, setTab] = useState('PENDIENTE');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api.requests(tab).then(setData).catch((e) => { setError(errorText(e)); setData({ items: [], counts: {} }); });
  }, [tab, errorText]);

  useEffect(() => { setData(null); load(); }, [load]);

  if (!user.isAdmin) return <div className="container page"><p className="alert alert--error">{t('ong.noAccess')}</p></div>;

  return (
    <div className="container page">
      <header className="page__head">
        <h1>{t('ong.title')}</h1>
        <p className="muted">{t('ong.lead')}</p>
      </header>
      <div className="tabs" role="tablist">
        {TABS.map((s) => (
          <button key={s} type="button" role="tab" aria-selected={tab === s} className={tab === s ? 'is-active' : ''} onClick={() => setTab(s)}>
            {t(`ong.tab.${s}`)} <span className="tabs__count">{data?.counts?.[s] ?? '·'}</span>
          </button>
        ))}
      </div>
      {error && <p className="alert alert--error">{error}</p>}
      {data === null && <div className="page-loading"><span className="spinner" /></div>}
      {data?.items.length === 0 && <p className="empty card">{t('ong.empty')}</p>}
      <div className="requests">
        {data?.items.map((r) => <Request key={r.userId} r={r} onDone={load} />)}
      </div>
    </div>
  );
}

function Request({ r, onDone }) {
  const { t, lang, errorText } = usePrefs();
  const [note, setNote] = useState(r.reviewNote || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const learner = r.role === 'RECEPTOR';

  const decide = async (decision) => {
    setBusy(true);
    setError('');
    try {
      await api.decide(r.userId, decision, note.trim());
      onDone();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <article className="card request">
      <header className="request__head">
        <Avatar name={r.name} url={r.avatarUrl} size={52} />
        <div>
          <h2>{r.name}</h2>
          <p className="muted">
            {t(`role.${r.role}`)} · {flag(r.country)} {countryName(r.country, lang)}{r.city ? `, ${r.city}` : ''}
          </p>
        </div>
        <span className={`chip ${r.status === 'APROBADO' ? 'chip--ok' : r.status === 'RECHAZADO' ? 'chip--bad' : 'chip--highlight'}`}>{t(`status.${r.status}`)}</span>
      </header>
      <dl className="facts">
        <div><dt>{t('ong.email')}</dt><dd>{r.email}</dd></div>
        <div><dt>{t('card.speaks')}</dt><dd>{(r.languages || []).map((l) => languageName(l, lang)).join(', ')}</dd></div>
        {learner ? (
          <>
            <div><dt>{t('f.learnArea')}</dt><dd>{t(`area.${r.learnArea}`)} ({t(`level.${r.level}`)})</dd></div>
            <div className="facts__wide"><dt>{t('f.problem')}</dt><dd className="pre">{r.problem}</dd></div>
          </>
        ) : (
          <>
            <div><dt>{t('f.area')}</dt><dd>{t(`area.${r.area}`)}{r.topics ? `: ${r.topics}` : ''}</dd></div>
            <div><dt>{t('f.profession')}</dt><dd>{r.profession}{r.workplace ? `, ${r.workplace}` : ''}</dd></div>
            <div><dt>{t('f.modality')}</dt><dd>{r.modality ? t(`modality.${r.modality}`) : '—'}</dd></div>
            {r.bio && <div className="facts__wide"><dt>{t('vp.about')}</dt><dd className="pre">{r.bio}</dd></div>}
          </>
        )}
        {r.submittedAt && <div><dt>{t('ong.sentLabel')}</dt><dd>{new Date(r.submittedAt).toLocaleString(lang)}</dd></div>}
        {r.reviewedBy && <div><dt>{t('ong.reviewedLabel')}</dt><dd>{r.reviewedBy}</dd></div>}
      </dl>
      <label className="field"><span>{t('ong.note')}</span>
        <input value={note} maxLength={300} placeholder={t('ong.notePh')} onChange={(e) => setNote(e.target.value)} />
      </label>
      {error && <p className="alert alert--error">{error}</p>}
      <div className="row">
        {r.status !== 'APROBADO' && <button type="button" className="btn btn--primary" disabled={busy} onClick={() => decide('APROBADO')}>{t('ong.approve')}</button>}
        {r.status !== 'RECHAZADO' && <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => decide('RECHAZADO')}>{t('ong.reject')}</button>}
      </div>
    </article>
  );
}
