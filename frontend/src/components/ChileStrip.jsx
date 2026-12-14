import { Link } from 'react-router-dom';
import { REGIONS } from '../lib/catalog';

const ONLINE = 'Online (todo Chile)';
const SHORT = { 'Metropolitana de Santiago': 'Metropolitana', 'Online (todo Chile)': 'Online' };

/** Chile de norte a sur: cada región muestra cuántos voluntarios la atienden y lleva a la búsqueda. */
export default function ChileStrip({ volunteers }) {
  const count = (region) => {
    if (!volunteers) return null;
    if (region === ONLINE) return volunteers.filter((v) => v.modality === 'Online' || v.modality === 'Ambas').length;
    return volunteers.filter((v) => v.region === region).length;
  };

  return (
    <nav className="chile" aria-label="Buscar voluntarios por región, de norte a sur">
      <p className="chile__title">¿Dónde estás?</p>
      <ol className="chile__list">
        {REGIONS.map((region, i) => {
          const n = count(region);
          const online = region === ONLINE;
          return (
            <li key={region} className={online ? 'chile__online' : ''} style={{ '--i': i }}>
              <Link to={`/buscar?region=${encodeURIComponent(region)}`} className={n ? 'has' : ''}>
                <span className="chile__name">{SHORT[region] || region}</span>
                <span className="chile__dots" aria-hidden="true" />
                <span className="chile__count">
                  {n === null ? '' : n === 0 ? 'sin voluntarios aún' : `${n} ${n === 1 ? 'voluntario' : 'voluntarios'}`}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
