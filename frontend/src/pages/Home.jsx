import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { usePrefs } from '../context/PrefsContext';
import { AREAS } from '../lib/catalog';
import { useAllVolunteers } from '../lib/useVolunteers';
import WorldMap from '../components/WorldMap';
import { CountrySelect } from '../components/Fields';
import VolunteerCard from '../components/VolunteerCard';
import ReviewCarousel from '../components/ReviewCarousel';
import ReviewForm from './ReviewForm';

export default function Home() {
  const { user } = useAuth();
  const { t } = usePrefs();
  const navigate = useNavigate();
  const { list, byCountry } = useAllVolunteers();
  const [stats, setStats] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [q, setQ] = useState('');
  const [country, setCountry] = useState(user?.country || '');

  useEffect(() => {
    api.stats().then(setStats).catch(() => {});
    api.reviews().then(setReviews).catch(() => {});
  }, []);

  const perArea = useMemo(() => {
    const out = {};
    (list || []).forEach((v) => { out[v.area] = (out[v.area] || 0) + 1; });
    return out;
  }, [list]);
  const languages = useMemo(() => new Set((list || []).flatMap((v) => v.languages || [])).size, [list]);
  const recent = useMemo(() => [...(list || [])]
    .sort((a, b) => String(b.volunteerSince || '').localeCompare(String(a.volunteerSince || ''))).slice(0, 3), [list]);

  const go = (params) => {
    const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    navigate(`/buscar${s ? `?${s}` : ''}`);
  };

  return (
    <>
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__copy">
            <h1>{t('home.title')}</h1>
            <p className="lead">{t('home.lead')}</p>
            <form className="search-box" onSubmit={(e) => { e.preventDefault(); go({ q, country }); }}>
              <label className="sr-only" htmlFor="hero-q">{t('home.searchLabel')}</label>
              <input id="hero-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('home.searchPlaceholder')} />
              <button className="btn btn--accent">{t('home.searchBtn')}</button>
            </form>
            {list && (
              <p className="hero__pulse">
                {t('home.pulse', {
                  volunteers: list.length, countries: Object.keys(byCountry).length,
                  languages, connections: stats?.connections ?? 0,
                })}
              </p>
            )}
          </div>
          <div className="hero__map">
            <h2>{t('home.mapTitle')}</h2>
            <WorldMap selected={country} counts={byCountry} label={t('home.mapTitle')}
              onSelect={(c) => { setCountry(c); if (c) go({ country: c, q }); }} />
            <label className="field field--inline">
              <span className="sr-only">{t('f.country')}</span>
              <CountrySelect value={country} onChange={(c) => { setCountry(c); if (c) go({ country: c, q }); }} />
            </label>
          </div>
        </div>
      </section>

      <section className="section container">
        <h2>{t('home.topicsTitle')}</h2>
        <p className="muted section__intro">{t('home.topicsIntro')}</p>
        <ul className="topics">
          {AREAS.map((a) => (
            <li key={a.id}>
              <Link to={`/buscar?area=${a.id}`} className={perArea[a.id] ? 'has' : ''}>
                {t(`area.${a.id}`)}<sup>{perArea[a.id] || 0}</sup>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="section section--paper" id="como-funciona">
        <div className="container">
          <h2>{t('home.howTitle')}</h2>
          <ol className="steps">
            {[1, 2, 3, 4].map((n) => (
              <li key={n}>
                <h3>{t(`home.step${n}.t`)}</h3>
                <p>{t(`home.step${n}.d`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {recent.length > 0 && (
        <section className="section container">
          <div className="section__head">
            <h2>{t('home.recent')}</h2>
            <Link to="/buscar">{t('home.seeAll')}</Link>
          </div>
          <div className="cards-grid">{recent.map((v) => <VolunteerCard key={v.userId} v={v} />)}</div>
        </section>
      )}

      <section className="section section--paper">
        <div className="container reviews-block">
          <div>
            <h2>{t('home.reviewsTitle')}</h2>
            <ReviewCarousel reviews={reviews} />
          </div>
          {user
            ? <ReviewForm onCreated={(r) => setReviews((prev) => [r, ...prev])} />
            : <p className="muted"><Link to="/ingresar">{t('home.reviewsLoginLink')}</Link>. {t('home.reviewsLogin')}</p>}
        </div>
      </section>

      <section className="section container">
        <div className="cta">
        <div>
          <h2>{t('home.ctaTitle')}</h2>
          <p>{t('home.ctaText')}</p>
        </div>
        <Link to={user ? '/voluntariado' : '/registro?rol=voluntario'} className="btn btn--accent btn--lg">{t('nav.teach')}</Link>
        </div>
      </section>
    </>
  );
}
