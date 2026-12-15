import { useEffect, useState } from 'react';
import Avatar from './Avatar';
import { usePrefs } from '../context/PrefsContext';
import { countryName, flag } from '../lib/catalog';

export default function ReviewCarousel({ reviews, compact = false, interval = 5000 }) {
  const { t, lang } = usePrefs();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = reviews?.length || 0;

  useEffect(() => {
    if (count < 2 || paused) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), interval);
    return () => clearInterval(id);
  }, [count, paused, interval]);

  if (!count) return <p className="muted">{t('reviews.empty')}</p>;

  const go = (d) => setIndex((i) => (i + d + count) % count);

  return (
    <div
      className={`carousel ${compact ? 'carousel--compact' : ''}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
    >
      <div className="carousel__track" style={{ transform: `translateX(-${index * 100}%)` }}>
        {reviews.map((r) => (
          <figure className="carousel__slide" key={r.id} aria-hidden={reviews[index]?.id !== r.id}>
            <div className="stars" aria-label={`${r.rating}/5`}>
              {'★'.repeat(r.rating || 5)}<span>{'★'.repeat(5 - (r.rating || 5))}</span>
            </div>
            <blockquote>“{r.text}”</blockquote>
            <figcaption>
              <Avatar name={r.name} size={compact ? 30 : 40} />
              <div>
                <strong>{r.name}</strong>
                <span className="muted">
                  {r.role === 'VOLUNTARIO' ? t('role.VOLUNTARIO') : t('reviews.helped')}{r.country ? `, ${flag(r.country)} ${countryName(r.country, lang)}` : ''}
                </span>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
      {count > 1 && (
        <div className="carousel__controls">
          <button type="button" onClick={() => go(-1)} aria-label={t('reviews.prev')}>‹</button>
          <div className="carousel__dots">
            {reviews.map((r, i) => (
              <button
                type="button"
                key={r.id}
                className={i === index ? 'active' : ''}
                onClick={() => setIndex(i)}
                aria-label={t('reviews.goto', { n: i + 1 })}
              />
            ))}
          </div>
          <button type="button" onClick={() => go(1)} aria-label={t('reviews.next')}>›</button>
        </div>
      )}
    </div>
  );
}
