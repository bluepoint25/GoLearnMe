import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { MESSAGES } from '../lib/messages';
import { UI_LANGUAGES } from '../lib/catalog';

/** Preferencias de lectura: idioma de la interfaz, tamaño del texto y alto contraste. */
const PrefsContext = createContext(null);

const FONT_STEPS = [87.5, 100, 112.5, 125, 140, 160];
const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const initialLang = () => {
  const saved = read('ls-lang', null);
  if (UI_LANGUAGES.includes(saved)) return saved;
  const nav = (navigator.language || 'es').slice(0, 2);
  return UI_LANGUAGES.includes(nav) ? nav : 'es';
};

export function PrefsProvider({ children }) {
  const [lang, setLang] = useState(initialLang);
  const [fontStep, setFontStep] = useState(() => read('ls-font', 1));
  const [contrast, setContrast] = useState(() => read('ls-contrast', false));

  useEffect(() => {
    localStorage.setItem('ls-lang', JSON.stringify(lang));
    document.documentElement.lang = lang;
    document.title = MESSAGES[lang]['meta.title'];
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('ls-font', JSON.stringify(fontStep));
    document.documentElement.style.fontSize = `${FONT_STEPS[fontStep]}%`;
  }, [fontStep]);

  useEffect(() => {
    localStorage.setItem('ls-contrast', JSON.stringify(contrast));
    document.documentElement.dataset.theme = contrast ? 'contrast' : 'light';
  }, [contrast]);

  /** t('clave', { variable }) → texto en el idioma actual (o en español si falta). */
  const t = useCallback((key, vars, fallback) => {
    let text = MESSAGES[lang][key] ?? MESSAGES.es[key] ?? fallback ?? key;
    if (vars) Object.entries(vars).forEach(([k, v]) => { text = text.replaceAll(`{${k}}`, v); });
    return text;
  }, [lang]);

  /** Mensaje de error traducido a partir del código que envían la API o Cognito. */
  const errorText = useCallback((err) => {
    if (!err) return '';
    if (err.code && MESSAGES.es[`err.${err.code}`]) return t(`err.${err.code}`);
    if (err.name === 'TypeError') return t('err.network');
    return err.message || t('err.unexpected');
  }, [t]);

  const value = useMemo(() => ({
    lang, setLang, t, errorText,
    fontStep, canShrink: fontStep > 0, canGrow: fontStep < FONT_STEPS.length - 1,
    shrink: () => setFontStep((s) => Math.max(0, s - 1)),
    grow: () => setFontStep((s) => Math.min(FONT_STEPS.length - 1, s + 1)),
    resetFont: () => setFontStep(1),
    contrast, toggleContrast: () => setContrast((c) => !c),
  }), [lang, t, errorText, fontStep, contrast]);

  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export const usePrefs = () => useContext(PrefsContext);
export const useT = () => useContext(PrefsContext).t;
