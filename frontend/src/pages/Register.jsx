import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { REGIONS } from '../lib/catalog';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({
    name: '', email: '', password: '', region: '',
    role: params.get('rol') === 'voluntario' ? 'VOLUNTARIO' : 'RECEPTOR',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await register({ ...form, email: form.email.trim(), name: form.name.trim() });
      navigate(form.role === 'VOLUNTARIO' ? '/voluntariado?nuevo=1' : '/buscar', { replace: true });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={submit}>
        <h1>Únete a GoLearnMe</h1>
        <p className="muted">Gratis, para siempre. ¿Cómo quieres participar?</p>

        <div className="role-picker" role="radiogroup" aria-label="Tipo de cuenta">
          <button type="button" role="radio" aria-checked={form.role === 'RECEPTOR'}
            className={form.role === 'RECEPTOR' ? 'is-active' : ''} onClick={() => setForm({ ...form, role: 'RECEPTOR' })}>
            <span>📘</span>
            <strong>Quiero aprender</strong>
            <small>Busco ayuda en alguna materia</small>
          </button>
          <button type="button" role="radio" aria-checked={form.role === 'VOLUNTARIO'}
            className={form.role === 'VOLUNTARIO' ? 'is-active' : ''} onClick={() => setForm({ ...form, role: 'VOLUNTARIO' })}>
            <span>💙</span>
            <strong>Quiero enseñar</strong>
            <small>Ofrezco clases gratis como voluntario</small>
          </button>
        </div>

        <label className="field">
          <span>Nombre y apellido</span>
          <input required minLength={2} autoComplete="name" value={form.name} onChange={set('name')} />
        </label>
        <label className="field">
          <span>Correo electrónico</span>
          <input type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
        </label>
        <label className="field">
          <span>Región</span>
          <select required value={form.region} onChange={set('region')}>
            <option value="" disabled>Selecciona tu región</option>
            {REGIONS.map((r) => <option key={r}>{r}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Contraseña</span>
          <input type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={set('password')} />
          <small className="muted">Mínimo 8 caracteres, con al menos una minúscula y un número.</small>
        </label>
        {error && <p className="alert alert--error">{error}</p>}
        <button className="btn btn--primary btn--lg btn--block" disabled={loading}>
          {loading ? 'Creando tu cuenta…' : 'Crear cuenta gratis'}
        </button>
        <p className="center">¿Ya tienes cuenta? <Link to="/ingresar">Ingresa</Link></p>
      </form>
    </div>
  );
}
