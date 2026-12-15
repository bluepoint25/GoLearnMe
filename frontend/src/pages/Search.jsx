import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { usePrefs } from '../context/PrefsContext';
import { MODALITIES } from '../lib/catalog';
import { useAllVolunteers } from '../lib/useVolunteers';
import WorldMap from '../components/WorldMap';
import { AreaSelect, CountrySelect, LanguageSelect } from '../components/Fields';
import VolunteerCard from '../components/VolunteerCard';

const KEYS = ['area', 'country', 'lang', 'modality', 'q'];

export default function Search() {
  const { user } = useAuth();
  const { t, lang: uiLang, errorText } = usePrefs();
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries(KEYS.map((k) => [k, params.get(k) || '']));
  const [q, setQ] = useState(filters.q);
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const { byCountry } = useAllVolunteers();
  const key = KEYS.map((k) => filters[k]).join('|');

  const myLangs = user?.languages?.length ? user.languages : [uiLang];

  useEffect(() => {
    setResults(null);
    setError('');
    api.volunteers({ ...filters, myCountry: user?.country || '', myLangs: myLangs.join(',') })
      .then(setResults)
      .catch((e) => { setError(errorText(e)); setResults([]); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, user?.country, myLangs.join(',')]);

  const update = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    setParams(next, { replace: true });
  };
  const active = KEYS.filter((k) => filters[k]).length;

  return (
    <div className="container page">
      <header className="page__head">
        <h1>{t('search.title')}</h1>
        <p className="muted">{t('search.lead')}</p>
      </header>

      <div className="search-layout">
        <button type="button" className="btn btn--ghost show-sm" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {t('search.showFilters', { n: active })}
        </button>
        <aside className={`filters card ${open ? 'filters--open' : ''}`}>
          <div className="filters__head">
            <h2>{t('search.filters')}</h2>
            {active > 0 && <button type="button" className="btn btn--link" onClick={() => { setQ(''); setParams({}, { replace: true }); }}>{t('search.clear')}</button>}
          </div>
          <WorldMap selected={filters.country} counts={byCountry} label={t('search.mapTitle')} onSelect={(c) => update('country', c)} />
          <label className="field"><span>{t('search.country')}</span>
            <CountrySelect value={filters.country} onChange={(v) => update('country', v)} emptyLabel={t('search.anyCountry')} />
          </label>
          <label className="field"><span>{t('search.language')}</span>
            <LanguageSelect value={filters.lang} onChange={(v) => update('lang', v)} emptyLabel={t('search.anyLanguage')} />
          </label>
          <label className="field"><span>{t('search.area')}</span>
            <AreaSelect value={filters.area} onChange={(v) => update('area', v)} emptyLabel={t('search.anyArea')} />
          </label>
          <label className="field"><span>{t('search.modality')}</span>
            <select value={filters.modality} onChange={(e) => update('modality', e.target.value)}>
              <option value="">{t('search.anyModality')}</option>
              {MODALITIES.filter((m) => m !== 'both').map((m) => <option key={m} value={m}>{t(`modality.${m}`)}</option>)}
            </select>
          </label>
          <form className="field" onSubmit={(e) => { e.preventDefault(); update('q', q.trim()); }}>
            <label htmlFor="search-q">{t('search.q')}</label>
            <input id="search-q" value={q} onChange={(e) => setQ(e.target.value)} onBlur={() => update('q', q.trim())}
              placeholder={t('search.qPlaceholder')} />
          </form>
        </aside>

        <section className="results" aria-live="polite">
          {results === null && <div className="page-loading"><span className="spinner" /></div>}
          {error && <p className="alert alert--error">{error}</p>}
          {results && !error && (
            <>
              <p className="results__count">{results.length === 1 ? t('search.count1') : t('search.count', { n: results.length })}</p>
              {results.length === 0 ? (
                <div className="empty card">
                  <p><strong>{t('search.empty')}</strong></p>
                  {filters.country && <p className="muted">{t('search.emptyHint')}</p>}
                  {filters.country && <button type="button" className="btn btn--ghost" onClick={() => update('country', '')}>{t('search.anyCountry')}</button>}
                </div>
              ) : (
                <div className="cards-grid">{results.map((v) => <VolunteerCard key={v.userId} v={v} />)}</div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
