import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePrefs } from '../context/PrefsContext';

export default function Login() {
  const { login } = useAuth();
  const { t, errorText } = usePrefs();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const me = await login(form.email.trim(), form.password);
      navigate(location.state?.from || (me?.isAdmin ? '/ong' : '/buscar'), { replace: true });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={submit}>
        <h1>{t('auth.loginTitle')}</h1>
        <p className="muted">{t('auth.loginLead')}</p>
        <label className="field"><span>{t('auth.email')}</span>
          <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" />
        </label>
        <label className="field"><span>{t('auth.password')}</span>
          <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="current-password" />
        </label>
        {error && <p className="alert alert--error" role="alert">{error}</p>}
        <button className="btn btn--primary btn--lg btn--block" disabled={loading}>{loading ? '…' : t('auth.loginBtn')}</button>
        <p className="center mt">{t('auth.noAccount')} <Link to="/registro">{t('auth.signupLink')}</Link></p>
      </form>
    </div>
  );
}
