import { useMemo, useState } from 'react';
import { geoEqualEarth, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import world from 'world-atlas/countries-110m.json';
import { countryName, flag, numericToAlpha2 } from '../lib/catalog';
import { usePrefs } from '../context/PrefsContext';

const W = 960;
const H = 440;

// Se calcula una sola vez: geometrías de todos los países menos la Antártida.
const SHAPES = (() => {
  const countries = feature(world, world.objects.countries).features.filter((f) => f.id !== '010');
  const projection = geoEqualEarth().fitExtent([[4, 4], [W - 4, H - 4]], { type: 'FeatureCollection', features: countries });
  const path = geoPath(projection);
  return countries
    .map((f) => ({ code: numericToAlpha2(f.id), d: path(f) }))
    .filter((s) => s.code && s.code !== 'XK' && s.d);
})();

/**
 * Mapa del mundo para elegir país. Los países con voluntarios se pintan más fuerte;
 * el elegido queda en amarillo. La lista de países (CountrySelect) es la vía accesible.
 */
export default function WorldMap({ selected, counts = {}, onSelect, label }) {
  const { lang, t } = usePrefs();
  const [hover, setHover] = useState(null);
  const shown = hover || selected;
  const max = useMemo(() => Math.max(1, ...Object.values(counts)), [counts]);

  return (
    <figure className="worldmap">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} onMouseLeave={() => setHover(null)}>
        {SHAPES.map(({ code, d }) => {
          const n = counts[code] || 0;
          return (
            <path
              key={code}
              d={d}
              className={`worldmap__c ${n ? 'has' : ''} ${code === selected ? 'is-selected' : ''}`}
              style={n ? { '--w': 0.45 + 0.55 * (n / max) } : undefined}
              onMouseEnter={() => setHover(code)}
              onClick={() => onSelect?.(code === selected ? '' : code)}
            >
              <title>{countryName(code, lang)}</title>
            </path>
          );
        })}
      </svg>
      <figcaption className="worldmap__caption" aria-live="polite">
        {shown ? (
          <>
            <span className="worldmap__flag" aria-hidden="true">{flag(shown)}</span>
            <strong>{countryName(shown, lang)}</strong>
            <span className="muted">
              {counts[shown] ? (counts[shown] === 1 ? t('search.count1') : t('search.count', { n: counts[shown] })) : ''}
            </span>
          </>
        ) : <span className="muted">{t('home.mapHint')}</span>}
      </figcaption>
    </figure>
  );
}
