import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { AREAS, MODALITIES, REGIONS } from '../lib/catalog';
import VolunteerCard from '../components/VolunteerCard';

export default function Search() {
  const [params, setParams] = useSearchParams();
  const area = params.get('area') || '';
  const region = params.get('region') || '';
  const modality = params.get('modality') || '';
  const q = params.get('q') || '';
  const [text, setText] = useState(q);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    api.volunteers({ area, region, modality, q })
      .then(setResults)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [area, region, modality, q]);

  useEffect(() => {
    const id = setTimeout(() => {
      if (text !== q) update('q', text);
    }, 400);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  function update(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  }

  const clear = () => { setText(''); setParams({}, { replace: true }); };
  const active = [area, region, modality, q].filter(Boolean).length;

  return (
    <div className="container page">
      <header className="page__head">
        <h1>Encuentra ayuda gratuita</h1>
        <p className="muted">Filtra por área profesional y región de Chile.</p>
      </header>

      <div className="search-layout">
        <aside className={`filters card ${showFilters ? 'filters--open' : ''}`}>
          <div className="filters__head">
            <h2>Filtros {active > 0 && <span className="chip chip--highlight">{active}</span>}</h2>
            {active > 0 && <button type="button" className="btn btn--link" onClick={clear}>Limpiar</button>}
          </div>
          <label className="field">
            <span>Palabra clave</span>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="ej: guitarra, Excel, inglés…" />
          </label>
          <label className="field">
            <span>Región</span>
            <select value={region} onChange={(e) => update('region', e.target.value)}>
              <option value="">Todo Chile</option>
              {REGIONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Modalidad</span>
            <select value={modality} onChange={(e) => update('modality', e.target.value)}>
              <option value="">Cualquiera</option>
              {MODALITIES.map((m) => <option key={m}>{m}</option>)}
            </select>
          </label>
          <div className="field">
            <span>Área</span>
            <div className="chips-wrap">
              <button type="button" className={`chip chip--btn ${!area ? 'is-active' : ''}`} onClick={() => update('area', '')}>
                Todas
              </button>
              {AREAS.map((a) => (
                <button
                  type="button"
                  key={a.name}
                  className={`chip chip--btn ${area === a.name ? 'is-active' : ''}`}
                  onClick={() => update('area', area === a.name ? '' : a.name)}
                >
                  {a.icon} {a.name}
                </button>
              ))}
            </div>
          </div>
        </aside>

        <section>
          <div className="results-bar">
            <p>
              {loading ? 'Buscando…' : <><b>{results.length}</b> voluntario{results.length === 1 ? '' : 's'} disponible{results.length === 1 ? '' : 's'}</>}
            </p>
            <button type="button" className="btn btn--ghost show-sm" onClick={() => setShowFilters((s) => !s)}>
              {showFilters ? 'Ocultar filtros' : `Filtros${active ? ` (${active})` : ''}`}
            </button>
          </div>
          {error && <p className="alert alert--error">{error}</p>}
          {loading ? (
            <div className="cards-grid">{[1, 2, 3].map((i) => <div key={i} className="card skeleton" />)}</div>
          ) : results.length ? (
            <div className="cards-grid">{results.map((v) => <VolunteerCard key={v.userId} v={v} />)}</div>
          ) : (
            <div className="empty card">
              <span>🔍</span>
              <h3>Aún no hay voluntarios con esos filtros</h3>
              <p className="muted">Prueba con otra región o con la modalidad online. ¡O invita a alguien que sepa del tema!</p>
              <button type="button" className="btn btn--primary" onClick={clear}>Ver todos</button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
