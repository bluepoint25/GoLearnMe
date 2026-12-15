import { usePrefs } from '../context/PrefsContext';
import { UI_LANGUAGES } from '../lib/catalog';

/** A− / A+ para el tamaño del texto, alto contraste e idioma de la página. */
export default function A11yBar({ className = '' }) {
  const { t, lang, setLang, shrink, grow, canShrink, canGrow, contrast, toggleContrast } = usePrefs();
  return (
    <div className={`a11y ${className}`} role="group" aria-label={t('a11y.tools')}>
      <button type="button" className="a11y__btn" onClick={shrink} disabled={!canShrink} aria-label={t('a11y.smaller')} title={t('a11y.smaller')}>
        A<span aria-hidden="true">−</span>
      </button>
      <button type="button" className="a11y__btn a11y__btn--big" onClick={grow} disabled={!canGrow} aria-label={t('a11y.bigger')} title={t('a11y.bigger')}>
        A<span aria-hidden="true">+</span>
      </button>
      <button type="button" className={`a11y__btn ${contrast ? 'is-on' : ''}`} onClick={toggleContrast} aria-pressed={contrast}
        aria-label={contrast ? t('a11y.contrastOn') : t('a11y.contrast')} title={contrast ? t('a11y.contrastOn') : t('a11y.contrast')}>
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
          <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M10 2a8 8 0 0 1 0 16z" fill="currentColor" />
        </svg>
      </button>
      <label className="a11y__lang">
        <span className="sr-only">{t('a11y.language')}</span>
        <select value={lang} onChange={(e) => setLang(e.target.value)}>
          {UI_LANGUAGES.map((l) => <option key={l} value={l}>{l.toUpperCase()}</option>)}
        </select>
      </label>
    </div>
  );
}
