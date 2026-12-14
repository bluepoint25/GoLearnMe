import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { REGIONS } from '../lib/catalog';
import Avatar from '../components/Avatar';

export default function Profile() {
  const { user, save } = useAuth();
  const [form, setForm] = useState({
    name: user.name || '', region: user.region || '', comuna: user.comuna || '', bio: user.bio || '',
  });
  const [msg, setMsg] = useState({ error: '', ok: '' });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ error: '', ok: '' });
    try {
      await save(form);
      setMsg({ error: '', ok: 'Perfil actualizado ✔' });
    } catch (err) {
      setMsg({ error: err.message, ok: '' });
    } finally {
      setSaving(false);
    }
  };

  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return setMsg({ error: 'La imagen debe pesar menos de 3 MB', ok: '' });
    setUploading(true);
    setMsg({ error: '', ok: '' });
    try {
      const { uploadUrl, publicUrl } = await api.avatarUpload(file.type);
      const res = await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
      if (!res.ok) throw new Error('No se pudo subir la imagen');
      await save({ avatarUrl: publicUrl });
      setMsg({ error: '', ok: 'Foto actualizada ✔' });
    } catch (err) {
      setMsg({ error: err.message, ok: '' });
    } finally {
      setUploading(false);
    }
  };

  const isVolunteer = user.role === 'VOLUNTARIO';

  return (
    <div className="container page narrow">
      <header className="page__head">
        <h1>Mi perfil</h1>
      </header>

      <div className="card profile-summary">
        <div className="avatar-upload">
          <Avatar name={user.name} url={user.avatarUrl} size={96} />
          <label className="btn btn--ghost btn--sm">
            {uploading ? 'Subiendo…' : 'Cambiar foto'}
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={upload} disabled={uploading} />
          </label>
        </div>
        <div>
          <h2>{user.name}</h2>
          <p className="muted">{user.email}</p>
          <span className={`chip ${isVolunteer ? 'chip--highlight' : 'chip--soft'}`}>
            {isVolunteer ? `💙 Voluntario/a de ${user.area}` : '📘 Receptor/a: buscas ayuda'}
          </span>
          <div className="row wrap mt">
            {isVolunteer
              ? <Link to={`/voluntarios/${user.userId}`} className="btn btn--link">Ver mi perfil público →</Link>
              : <Link to="/voluntariado" className="btn btn--link">¿Quieres enseñar? Hazte voluntario →</Link>}
          </div>
        </div>
      </div>

      <form className="card form" onSubmit={submit}>
        <h2>Datos personales</h2>
        <label className="field">
          <span>Nombre y apellido</span>
          <input required minLength={2} value={form.name} onChange={set('name')} />
        </label>
        <div className="grid-2">
          <label className="field">
            <span>Región</span>
            <select value={form.region} onChange={set('region')}>
              <option value="">Selecciona</option>
              {REGIONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Comuna</span>
            <input value={form.comuna} onChange={set('comuna')} placeholder="ej: Ñuñoa" />
          </label>
        </div>
        <label className="field">
          <span>Sobre mí</span>
          <textarea rows={4} maxLength={800} value={form.bio} onChange={set('bio')}
            placeholder="Cuéntale a la comunidad qué te gustaría aprender o en qué puedes ayudar." />
        </label>
        {msg.error && <p className="alert alert--error">{msg.error}</p>}
        {msg.ok && <p className="alert alert--ok">{msg.ok}</p>}
        <button className="btn btn--primary" disabled={saving}>{saving ? 'Guardando…' : 'Guardar cambios'}</button>
      </form>
    </div>
  );
}
