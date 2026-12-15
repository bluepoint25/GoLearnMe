import { useMemo } from 'react';
import { AREAS, LANGUAGES, LEVELS, MODALITIES, flag, languageName, sortedCountries } from '../lib/catalog';
import { usePrefs } from '../context/PrefsContext';

export function CountrySelect({ value, onChange, required, emptyLabel, id }) {
  const { lang, t } = usePrefs();
  const list = useMemo(() => sortedCountries(lang), [lang]);
  return (
    <select id={id} value={value || ''} required={required} onChange={(e) => onChange(e.target.value)}>
      <option value="">{emptyLabel || t('f.chooseCountry')}</option>
      {list.map((c) => <option key={c.code} value={c.code}>{flag(c.code)} {c.name}</option>)}
    </select>
  );
}

export function AreaSelect({ value, onChange, required, emptyLabel, id }) {
  const { t } = usePrefs();
  return (
    <select id={id} value={value || ''} required={required} onChange={(e) => onChange(e.target.value)}>
      <option value="">{emptyLabel || t('f.chooseArea')}</option>
      {AREAS.map((a) => <option key={a.id} value={a.id}>{t(`area.${a.id}`)}</option>)}
    </select>
  );
}

export function LanguageSelect({ value, onChange, emptyLabel, id }) {
  const { lang } = usePrefs();
  return (
    <select id={id} value={value || ''} onChange={(e) => onChange(e.target.value)}>
      <option value="">{emptyLabel}</option>
      {LANGUAGES.map((code) => <option key={code} value={code}>{languageName(code, lang)}</option>)}
    </select>
  );
}

/** Selección múltiple de idiomas como fichas que se activan y desactivan. */
export function LanguagePicker({ value = [], onChange }) {
  const { lang } = usePrefs();
  const toggle = (code) => onChange(value.includes(code) ? value.filter((c) => c !== code) : [...value, code]);
  return (
    <div className="chips-wrap" role="group">
      {LANGUAGES.map((code) => (
        <button key={code} type="button" aria-pressed={value.includes(code)}
          className={`chip chip--btn ${value.includes(code) ? 'is-active' : ''}`} onClick={() => toggle(code)}>
          {languageName(code, lang)}
        </button>
      ))}
    </div>
  );
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value}
          className={value === o.value ? 'is-active' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Datos que comparten estudiantes y voluntarios. */
export function CommonFields({ form, set }) {
  const { t } = usePrefs();
  return (
    <>
      <label className="field"><span>{t('f.name')}</span>
        <input required minLength={2} maxLength={80} value={form.name || ''} onChange={(e) => set('name', e.target.value)} autoComplete="name" />
      </label>
      <div className="grid-2">
        <label className="field"><span>{t('f.country')}</span>
          <CountrySelect required value={form.country} onChange={(v) => set('country', v)} />
        </label>
        <label className="field"><span>{t('f.city')}</span>
          <input maxLength={80} value={form.city || ''} onChange={(e) => set('city', e.target.value)} autoComplete="address-level2" />
        </label>
      </div>
      <div className="field">
        <span>{t('f.languages')}</span>
        <small className="muted">{t('f.languagesHint')}</small>
        <LanguagePicker value={form.languages || []} onChange={(v) => set('languages', v)} />
      </div>
    </>
  );
}

/** Lo que necesita aprender quien pide ayuda. */
export function NeedFields({ form, set }) {
  const { t } = usePrefs();
  return (
    <>
      <label className="field"><span>{t('f.learnArea')}</span>
        <AreaSelect required value={form.learnArea} onChange={(v) => set('learnArea', v)} />
      </label>
      <div className="field">
        <span>{t('f.level')}</span>
        <Segmented label={t('f.level')} value={form.level} onChange={(v) => set('level', v)}
          options={LEVELS.map((l) => ({ value: l, label: t(`level.${l}`) }))} />
      </div>
      <label className="field"><span>{t('f.problem')}</span>
        <small className="muted">{t('f.problemHint')}</small>
        <textarea required minLength={20} maxLength={1200} rows={4} value={form.problem || ''} onChange={(e) => set('problem', e.target.value)} />
      </label>
    </>
  );
}

/** Lo que enseña un voluntario. */
export function VolunteerFields({ form, set }) {
  const { t } = usePrefs();
  return (
    <>
      <div className="grid-2">
        <label className="field"><span>{t('f.area')}</span>
          <AreaSelect required value={form.area} onChange={(v) => set('area', v)} />
        </label>
        <label className="field"><span>{t('f.profession')}</span>
          <input required maxLength={100} value={form.profession || ''} onChange={(e) => set('profession', e.target.value)} />
        </label>
      </div>
      <label className="field"><span>{t('f.workplace')}</span>
        <input maxLength={120} value={form.workplace || ''} onChange={(e) => set('workplace', e.target.value)} />
      </label>
      <div className="field">
        <span>{t('f.modality')}</span>
        <Segmented label={t('f.modality')} value={form.modality} onChange={(v) => set('modality', v)}
          options={MODALITIES.map((m) => ({ value: m, label: t(`modality.${m}`) }))} />
      </div>
      <label className="field"><span>{t('f.topics')}</span>
        <input maxLength={200} placeholder={t('f.topicsPh')} value={form.topics || ''} onChange={(e) => set('topics', e.target.value)} />
      </label>
      <label className="field"><span>{t('f.availability')}</span>
        <input maxLength={200} placeholder={t('f.availabilityPh')} value={form.availability || ''} onChange={(e) => set('availability', e.target.value)} />
      </label>
      <label className="field"><span>{t('f.bio')}</span>
        <textarea rows={3} maxLength={800} value={form.bio || ''} onChange={(e) => set('bio', e.target.value)} />
      </label>
    </>
  );
}
