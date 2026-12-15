import countries from 'i18n-iso-countries';

/** Áreas: se guardan por id y se muestran traducidas (t(`area.${id}`)). */
export const AREAS = [
  { id: 'it', icon: '💻' }, { id: 'math', icon: '➗' }, { id: 'languages', icon: '🗣️' },
  { id: 'music', icon: '🎵' }, { id: 'medicine', icon: '🩺' }, { id: 'law', icon: '⚖️' },
  { id: 'networks', icon: '🌐' }, { id: 'finance', icon: '💰' }, { id: 'sales', icon: '🤝' },
  { id: 'logistics', icon: '📦' }, { id: 'theater', icon: '🎭' }, { id: 'physics', icon: '🔭' },
  { id: 'chemistry', icon: '⚗️' }, { id: 'biology', icon: '🧬' }, { id: 'history', icon: '🏛️' },
  { id: 'literature', icon: '📚' }, { id: 'psychology', icon: '🧠' }, { id: 'accounting', icon: '🧾' },
  { id: 'design', icon: '🎨' }, { id: 'engineering', icon: '🛠️' }, { id: 'nutrition', icon: '🥗' },
  { id: 'special-ed', icon: '🧩' }, { id: 'sports', icon: '⚽' }, { id: 'other', icon: '✨' },
];

/** Idiomas que una persona puede declarar (ISO 639-1); deben coincidir con el backend. */
export const LANGUAGES = [
  'es', 'en', 'pt', 'fr', 'de', 'it', 'zh', 'ja', 'ko', 'ar', 'hi', 'ru', 'tr', 'nl', 'pl',
  'uk', 'sw', 'id', 'vi', 'fil', 'qu', 'gn', 'arn', 'ht',
];

export const LEVELS = ['none', 'basic', 'intermediate', 'advanced'];
export const MODALITIES = ['online', 'inperson', 'both'];

/** Idiomas de la interfaz. */
export const UI_LANGUAGES = ['es', 'en'];

// Kosovo no tiene código ISO 3166 oficial y el backend no lo acepta.
export const COUNTRY_CODES = Object.keys(countries.getAlpha2Codes()).filter((c) => c !== 'XK' && c !== 'AQ');

export const numericToAlpha2 = (n) => countries.numericToAlpha2(String(n).padStart(3, '0'));

export const flag = (code) => (code && code.length === 2
  ? String.fromCodePoint(...[...code.toUpperCase()].map((c) => 127397 + c.charCodeAt(0)))
  : '');

const LANGUAGE_FALLBACK = { arn: 'Mapudungun', gn: 'Guaraní', qu: 'Quechua', fil: 'Filipino', ht: 'Kreyòl' };

const cache = new Map();
const displayNames = (lang, type) => {
  const key = `${lang}:${type}`;
  if (!cache.has(key)) {
    try { cache.set(key, new Intl.DisplayNames([lang], { type })); } catch { cache.set(key, null); }
  }
  return cache.get(key);
};

export const countryName = (code, lang) => {
  if (!code) return '';
  return displayNames(lang, 'region')?.of(code) || code;
};

export const languageName = (code, lang) => {
  if (!code) return '';
  const name = displayNames(lang, 'language')?.of(code);
  const value = name && name !== code ? name : LANGUAGE_FALLBACK[code] || code;
  return value.charAt(0).toLocaleUpperCase(lang) + value.slice(1);
};

/** Países ordenados alfabéticamente en el idioma de la interfaz. */
export const sortedCountries = (lang) => COUNTRY_CODES
  .map((code) => ({ code, name: countryName(code, lang) }))
  .sort((a, b) => a.name.localeCompare(b.name, lang));
