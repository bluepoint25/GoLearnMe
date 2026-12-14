import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { AREAS } from '../lib/catalog';
import { useAuth } from '../context/AuthContext';
import ChileStrip from '../components/ChileStrip';
import ReviewCarousel from '../components/ReviewCarousel';
import VolunteerCard from '../components/VolunteerCard';
import ReviewForm from './ReviewForm';

const fmt = (n) => (n ?? 0).toLocaleString('es-CL');

export default function Home() {
  const [stats, setStats] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [volunteers, setVolunteers] = useState(null);
  const [area, setArea] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();
  const { hash } = useLocation();

  useEffect(() => {
    api.stats().then(setStats).catch(() => {});
    api.reviews().then(setReviews).catch(() => {});
    api.volunteers().then(setVolunteers).catch(() => setVolunteers([]));
  }, []);

  useEffect(() => {
    if (hash) setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }), 150);
  }, [hash]);

  const perArea = useMemo(() => {
    const m = {};
    (volunteers || []).forEach((v) => { m[v.area] = (m[v.area] || 0) + 1; });
    return m;
  }, [volunteers]);

  const search = (e) => {
    e.preventDefault();
    navigate(area ? `/buscar?area=${encodeURIComponent(area)}` : '/buscar');
  };

  const volunteerHref = user ? '/voluntariado' : '/registro?rol=voluntario';

  return (
    <>
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__text">
            <h1>Encuentra a alguien que te enseñe, gratis.</h1>
            <p className="lead">
              Profesores y profesionales de todo Chile regalan su tiempo para ayudarte a estudiar.
              Eliges el tema, conversas con la persona y coordinan la clase. Nadie cobra.
            </p>
            <form className="search-box" onSubmit={search} role="search">
              <label htmlFor="hero-area" className="sr-only">Tema que quieres aprender</label>
              <select id="hero-area" value={area} onChange={(e) => setArea(e.target.value)}>
                <option value="">¿Qué quieres aprender?</option>
                {AREAS.map((a) => <option key={a.name} value={a.name}>{a.name}</option>)}
              </select>
              <button className="btn btn--accent btn--lg" type="submit">Buscar voluntarios</button>
            </form>
            {stats && (
              <p className="hero__pulse">
                Hasta hoy hay <b>{fmt(stats.volunteers)} voluntarios activos</b>, {fmt(Math.max(stats.users, stats.volunteers))} personas
                registradas y {fmt(stats.connections)} conversaciones de ayuda iniciadas, en {fmt(stats.visits)} visitas
                a la plataforma.
              </p>
            )}
          </div>
          <ChileStrip volunteers={volunteers} />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2>¿Qué quieres aprender?</h2>
          <p className="muted section__intro">Cada área muestra cuántos voluntarios la enseñan ahora.</p>
          <ul className="topics">
            {AREAS.map((a) => (
              <li key={a.name}>
                <Link to={`/buscar?area=${encodeURIComponent(a.name)}`} className={perArea[a.name] ? 'has' : ''}>
                  {a.name}
                  {perArea[a.name] > 0 && <sup>{perArea[a.name]}</sup>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {volunteers?.length > 0 && (
        <section className="section section--paper">
          <div className="container">
            <div className="section__head">
              <h2>Voluntarios que se sumaron hace poco</h2>
              <Link to="/buscar" className="btn btn--ghost">Ver todos</Link>
            </div>
            <div className="cards-grid">
              {volunteers.slice(0, 6).map((v) => <VolunteerCard key={v.userId} v={v} />)}
            </div>
          </div>
        </section>
      )}

      <section className="section" id="como-funciona">
        <div className="container">
          <h2>Cómo funciona</h2>
          <ol className="steps">
            <li>
              <h3>Crea tu cuenta</h3>
              <p>Es gratis. Al registrarte eliges si quieres aprender o enseñar, y puedes cambiarlo después.</p>
            </li>
            <li>
              <h3>Elige a tu voluntario</h3>
              <p>Filtra por tema y región. En cada perfil ves su profesión, dónde trabaja y cuándo puede.</p>
            </li>
            <li>
              <h3>Escríbele y coordinen</h3>
              <p>Usa el chat para presentarte y acordar la clase, online o en persona.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className="section section--sky" id="comentarios">
        <div className="container narrow">
          <h2>Lo que cuenta la comunidad</h2>
          <ReviewCarousel reviews={reviews} />
          {user ? (
            <ReviewForm onCreated={(r) => setReviews((rs) => [r, ...rs])} />
          ) : (
            <p className="reviews__login">
              <Link to="/ingresar" state={{ from: '/#comentarios' }}>Inicia sesión</Link> para dejar tu comentario.
            </p>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container cta">
          <div>
            <h2>Lo que sabes le sirve a alguien</h2>
            <p className="muted">
              Basta una hora a la semana. Tú decides el tema, el horario y si la clase es online o presencial.
            </p>
          </div>
          <Link to={volunteerHref} className="btn btn--accent btn--lg">Quiero enseñar</Link>
        </div>
      </section>
    </>
  );
}
