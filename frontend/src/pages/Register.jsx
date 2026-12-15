import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePrefs } from '../context/PrefsContext';
import { CommonFields, NeedFields, VolunteerFields } from '../components/Fields';

export default function Register() {
  const { register } = useAuth();
  const { t, lang, errorText } = usePrefs();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({
    role: params.get('rol') === 'voluntario' ? 'VOLUNTARIO' : 'RECEPTOR',
    name: '', email: '', password: '', country: params.get('country') || '', city: '', languages: [lang],
    learnArea: params.get('area') || '', level: '', problem: '',
    area: '', profession: '', workplace: '', modality: '', topics: '', availability: '', bio: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const volunteer = form.role === 'VOLUNTARIO';

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.languages.length) return setError(t('err.languages_required'));
    if (!volunteer && !form.level) return setError(t('err.level_required'));
    if (volunteer && !form.modality) return setError(t('err.modality_required'));
    setLoading(true);
    try {
      const { email, password, ...rest } = form;
      const keys = ['role', 'name', 'country', 'city', 'languages', 'bio',
        ...(volunteer ? ['area', 'profession', 'workplace', 'modality', 'topics', 'availability'] : ['learnArea', 'level', 'problem'])];
      await register({ email: email.trim(), password, ...Object.fromEntries(keys.map((k) => [k, rest[k]])) });
      navigate('/perfil', { replace: true });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="card auth-card auth-card--wide" onSubmit={submit}>
        <h1>{t('auth.signupTitle')}</h1>
        <p className="muted">{t('auth.signupLead')}</p>

        <p className="field__label">{t('auth.iWantTo')}</p>
        <div className="role-picker" role="radiogroup" aria-label={t('auth.iWantTo')}>
          {[['RECEPTOR', '📘', 'learn'], ['VOLUNTARIO', '💙', 'teach']].map(([role, icon, key]) => (
            <button key={role} type="button" role="radio" aria-checked={form.role === role}
              className={form.role === role ? 'is-active' : ''} onClick={() => set('role', role)}>
              <span aria-hidden="true">{icon}</span>
              <strong>{t(`auth.${key}`)}</strong>
              <small>{t(`auth.${key}Hint`)}</small>
            </button>
          ))}
        </div>

        <fieldset>
          <legend>{t('auth.sectionYou')}</legend>
          <CommonFields form={form} set={set} />
          <div className="grid-2">
            <label className="field"><span>{t('auth.email')}</span>
              <input type="email" required value={form.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" />
            </label>
            <label className="field"><span>{t('auth.password')}</span>
              <input type="password" required minLength={8} value={form.password} onChange={(e) => set('password', e.target.value)} autoComplete="new-password" />
              <small className="muted">{t('auth.passwordHint')}</small>
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>{volunteer ? t('auth.sectionTeach') : t('auth.sectionNeed')}</legend>
          {volunteer ? <VolunteerFields form={form} set={set} /> : <NeedFields form={form} set={set} />}
        </fieldset>

        <p className="muted small">{t('auth.review')}</p>
        {error && <p className="alert alert--error" role="alert">{error}</p>}
        <button className="btn btn--accent btn--lg btn--block" disabled={loading}>{loading ? '…' : t('auth.signupBtn')}</button>
        <p className="center mt">{t('auth.haveAccount')} <Link to="/ingresar">{t('auth.loginBtn')}</Link></p>
      </form>
    </div>
  );
}
