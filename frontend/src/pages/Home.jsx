import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { AREAS, REGIONS } from '../lib/catalog';
import { useAuth } from '../context/AuthContext';
import StatsCounter from '../components/StatsCounter';
import ReviewCarousel from '../components/ReviewCarousel';
import VolunteerCard from '../components/VolunteerCard';
import ReviewForm from './ReviewForm';

export default function Home() {
  const [stats, setStats] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [area, setArea] = useState('');
  const [region, setRegion] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();
  const { hash } = useLocation();

  useEffect(() => {
    api.stats().then(setStats).catch(() => {});
    api.reviews().then(setReviews).catch(() => {});
    api.volunteers().then((v) => setFeatured(v.slice(0, 6))).catch(() => {});
  }, []);

  useEffect(() => {
    if (hash) setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }), 150);
  }, [hash]);

  const search = (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (area) p.set('area', area);
    if (region) p.set('region', region);
    navigate(`/buscar?${p}`);
  };

  return (
    <>
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__text">
            <span className="eyebrow">💙 100% gratis · 100% voluntario</span>
            <h1>Encuentra a alguien que te <span className="highlight">enseñe</span>, gratis.</h1>
            <p className="lead">
              Profesores, profesionales y especialistas de todo Chile regalan su tiempo para ayudarte a aprender:
              matemáticas, idiomas, música, informática, derecho, medicina y mucho más.
            </p>
            <form className="search-box" onSubmit={search} role="search">
              <label>
                <span>¿Qué quieres aprender?</span>
                <select value={area} onChange={(e) => setArea(e.target.value)}>
                  <option value="">Todas las áreas</option>
                  {AREAS.map((a) => <option key={a.name} value={a.name}>{a.icon} {a.name}</option>)}
                </select>
              </label>
              <label>
                <span>¿Dónde?</span>
                <select value={region} onChange={(e) => setRegion(e.target.value)}>
                  <option value="">Todo Chile</option>
                  {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </label>
              <button className="btn btn--accent btn--lg" type="submit">Buscar ayuda</button>
            </form>
            <p className="hero__alt">
              ¿Sabes algo que puedes enseñar?{' '}
              <Link to={user ? '/voluntariado' : '/registro?rol=voluntario'}>Hazte voluntario →</Link>
            </p>
          </div>
          <div className="hero__art" aria-hidden="true">
            <div className="bubble bubble--1">🎸 Música</div>
            <div className="bubble bubble--2">➗ Matemáticas</div>
            <div className="bubble bubble--3">🗣️ Inglés</div>
            <div className="bubble bubble--4">💻 Programación</div>
            <div className="hero__circle">
              <span>🎓</span>
              <strong>Aprender no debería costar dinero</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <StatsCounter stats={stats} />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section__head">
            <h2>Explora por área</h2>
            <Link to="/buscar" className="btn btn--link">Ver todas →</Link>
          </div>
          <div className="areas-grid">
            {AREAS.slice(0, 16).map((a) => (
              <Link key={a.name} to={`/buscar?area=${encodeURIComponent(a.name)}`} className="area-tile">
                <span className="area-tile__icon">{a.icon}</span>
                <span>{a.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="section section--soft">
          <div className="container">
            <div className="section__head">
              <h2>Voluntarios que te esperan</h2>
              <Link to="/buscar" className="btn btn--link">Ver más →</Link>
            </div>
            <div className="cards-grid">
              {featured.map((v) => <VolunteerCard key={v.userId} v={v} />)}
            </div>
          </div>
        </section>
      )}

      <section className="section" id="como-funciona">
        <div className="container">
          <h2 className="center">Así de simple funciona</h2>
          <div className="steps">
            <div className="step">
              <span className="step__n">1</span>
              <h3>Crea tu cuenta</h3>
              <p>Regístrate gratis y elige si quieres <b>recibir ayuda</b> o ser <b>voluntario</b>.</p>
            </div>
            <div className="step">
              <span className="step__n">2</span>
              <h3>Encuentra a tu voluntario</h3>
              <p>Filtra por área y región de Chile. Revisa su perfil, profesión y dónde trabaja.</p>
            </div>
            <div className="step">
              <span className="step__n">3</span>
              <h3>Conversa y aprende</h3>
              <p>Escríbele por el chat directo y coordinen la clase, online o presencial.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--blue" id="comentarios">
        <div className="container narrow">
          <h2 className="center">Lo que dice nuestra comunidad</h2>
          <ReviewCarousel reviews={reviews} />
          {user ? (
            <ReviewForm onCreated={(r) => setReviews((rs) => [r, ...rs])} />
          ) : (
            <p className="center">
              <Link to="/ingresar" className="btn btn--ghost-light">Inicia sesión para dejar tu comentario</Link>
            </p>
          )}
        </div>
      </section>

      <section className="section cta">
        <div className="container cta__box">
          <div>
            <h2>Lo que sabes puede cambiar la vida de alguien</h2>
            <p>Dona una hora a la semana enseñando lo que mejor haces. Sin costos, sin intermediarios.</p>
          </div>
          <Link to={user ? '/voluntariado' : '/registro?rol=voluntario'} className="btn btn--accent btn--lg">
            Quiero ser voluntario
          </Link>
        </div>
      </section>
    </>
  );
}
