import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AREAS, MODALITIES, REGIONS } from '../lib/catalog';

export default function BecomeVolunteer() {
  const { user, save } = useAuth();
  const [params] = useSearchParams();
  const isVolunteer = user.role === 'VOLUNTARIO';
  const [form, setForm] = useState({
    area: user.area || '', profession: user.profession || '', workplace: user.workplace || '',
    region: user.region || '', comuna: user.comuna || '', modality: user.modality || 'Ambas',
    availability: user.availability || '', topics: user.topics || '', bio: user.bio || '',
  });
  const [msg, setMsg] = useState({ error: '', ok: '' });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ error: '', ok: '' });
    try {
      await save({ ...form, role: 'VOLUNTARIO' });
      setMsg({ error: '', ok: isVolunteer ? 'Perfil de voluntario actualizado ✔' : '¡Gracias! Ya apareces en la búsqueda 💙' });
    } catch (err) {
      setMsg({ error: err.message, ok: '' });
    } finally {
      setSaving(false);
    }
  };

  const pause = async () => {
    setSaving(true);
    try {
      await save({ role: 'RECEPTOR' });
      setMsg({ error: '', ok: 'Pausaste tu voluntariado. Puedes volver cuando quieras.' });
    } catch (err) {
      setMsg({ error: err.message, ok: '' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container page narrow">
      <header className="page__head">
        {params.get('nuevo') && !isVolunteer && (
          <p className="alert alert--ok">¡Tu cuenta está lista! Completa tu perfil de voluntario para aparecer en la búsqueda.</p>
        )}
        <h1>{isVolunteer ? 'Mi voluntariado' : 'Hazte voluntario'}</h1>
        <p className="muted">
          Comparte lo que sabes con personas que no pueden pagar clases particulares.
          Tú decides cuándo y cómo ayudar.
        </p>
      </header>

      <div className={`card volunteer-status ${isVolunteer ? 'is-on' : ''}`}>
        <span className="volunteer-status__icon">{isVolunteer ? '💙' : '🤍'}</span>
        <div>
          <strong>{isVolunteer ? 'Estás activo como voluntario/a' : 'Aún no eres voluntario/a'}</strong>
          <p className="muted small">
            {isVolunteer ? 'Las personas pueden encontrarte y escribirte.' : 'Completa el formulario y activa tu perfil público.'}
          </p>
        </div>
        {isVolunteer && <Link className="btn btn--ghost btn--sm" to={`/voluntarios/${user.userId}`}>Ver perfil público</Link>}
      </div>

      <form className="card form" onSubmit={submit}>
        <h2>¿En qué puedes ayudar?</h2>
        <label className="field">
          <span>Área profesional *</span>
          <select required value={form.area} onChange={set('area')}>
            <option value="" disabled>Elige un área</option>
            {AREAS.map((a) => <option key={a.name} value={a.name}>{a.icon} {a.name}</option>)}
          </select>
        </label>
        <div className="grid-2">
          <label className="field">
            <span>Profesión u oficio *</span>
            <input required value={form.profession} onChange={set('profession')} placeholder="ej: Profesora de inglés" />
          </label>
          <label className="field">
            <span>Dónde trabajas</span>
            <input value={form.workplace} onChange={set('workplace')} placeholder="ej: Liceo Bicentenario de Temuco" />
          </label>
        </div>
        <label className="field">
          <span>Temas específicos</span>
          <input value={form.topics} onChange={set('topics')} placeholder="ej: álgebra, PAES, cálculo I" />
        </label>
        <div className="grid-2">
          <label className="field">
            <span>Región *</span>
            <select required value={form.region} onChange={set('region')}>
              <option value="" disabled>Selecciona</option>
              {REGIONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Comuna</span>
            <input value={form.comuna} onChange={set('comuna')} />
          </label>
        </div>
        <div className="field">
          <span>Modalidad</span>
          <div className="segmented">
            {MODALITIES.map((m) => (
              <button type="button" key={m} className={form.modality === m ? 'is-active' : ''}
                onClick={() => setForm({ ...form, modality: m })}>{m}</button>
            ))}
          </div>
        </div>
        <label className="field">
          <span>Disponibilidad</span>
          <input value={form.availability} onChange={set('availability')} placeholder="ej: martes y jueves después de las 19:00" />
        </label>
        <label className="field">
          <span>Presentación</span>
          <textarea rows={5} maxLength={800} value={form.bio} onChange={set('bio')}
            placeholder="Cuenta tu experiencia y cómo te gusta enseñar." />
        </label>
        {msg.error && <p className="alert alert--error">{msg.error}</p>}
        {msg.ok && <p className="alert alert--ok">{msg.ok}</p>}
        <div className="row wrap">
          <button className="btn btn--accent btn--lg" disabled={saving}>
            {saving ? 'Guardando…' : isVolunteer ? 'Guardar cambios' : 'Activar mi voluntariado'}
          </button>
          {isVolunteer && (
            <button type="button" className="btn btn--ghost" onClick={pause} disabled={saving}>Pausar voluntariado</button>
          )}
        </div>
      </form>
    </div>
  );
}
