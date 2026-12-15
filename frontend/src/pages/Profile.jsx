import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePrefs } from '../context/PrefsContext';
import { api } from '../lib/api';
import Avatar from '../components/Avatar';
import { CommonFields, NeedFields } from '../components/Fields';

export default function Profile() {
  const { user, save } = useAuth();
  const { t, errorText } = usePrefs();
  const [form, setForm] = useState({
    name: user.name || '', country: user.country || '', city: user.city || '', languages: user.languages || [],
    bio: user.bio || '', learnArea: user.learnArea || '', level: user.level || '', problem: user.problem || '',
  });
  const [msg, setMsg] = useState({ error: '', ok: '' });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const learner = user.role === 'RECEPTOR';

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ error: '', ok: '' });
    try {
      const data = { ...form };
      if (!learner) ['learnArea', 'level', 'problem'].forEach((k) => delete data[k]);
      await save(data);
      setMsg({ error: '', ok: t('f.saved') });
    } catch (err) {
      setMsg({ error: errorText(err), ok: '' });
    } finally {
      setSaving(false);
    }
  };

  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return setMsg({ error: t('profile.photoBig'), ok: '' });
    setUploading(true);
    setMsg({ error: '', ok: '' });
    try {
      const { uploadUrl, publicUrl } = await api.avatarUpload(file.type);
      const res = await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
      if (!res.ok) throw new Error(t('profile.photoFail'));
      await save({ avatarUrl: publicUrl });
      setMsg({ error: '', ok: t('profile.photoSaved') });
    } catch (err) {
      setMsg({ error: errorText(err), ok: '' });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="container page narrow">
      <header className="page__head"><h1>{t('profile.title')}</h1></header>

      <div className="card profile-summary">
        <div className="avatar-upload">
          <Avatar name={user.name} url={user.avatarUrl} size={88} />
          <label className="btn btn--ghost btn--sm">
            {uploading ? t('profile.uploading') : t('profile.photo')}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} hidden />
          </label>
        </div>
        <div>
          <h2>{user.name}</h2>
          <p className="muted">{user.email}</p>
          <p className="row wrap">
            <span className="chip">{t(`role.${user.role}`)}</span>
            <span className={`chip ${user.status === 'APROBADO' ? 'chip--ok' : 'chip--highlight'}`}>
              {t('profile.status')}: {t(`status.${user.status}`)}
            </span>
          </p>
        </div>
      </div>

      <form className="card form" onSubmit={submit}>
        <CommonFields form={form} set={set} />
        <label className="field"><span>{t('f.bio')}</span>
          <textarea rows={3} maxLength={800} value={form.bio} onChange={(e) => set('bio', e.target.value)} />
        </label>
        {learner ? (
          <fieldset>
            <legend>{t('profile.need')}</legend>
            <NeedFields form={form} set={set} />
          </fieldset>
        ) : (
          <p><Link to="/voluntariado">{t('profile.volunteerLink')}</Link></p>
        )}
        {msg.error && <p className="alert alert--error" role="alert">{msg.error}</p>}
        {msg.ok && <p className="alert alert--ok" role="status">{msg.ok}</p>}
        <button className="btn btn--primary" disabled={saving}>{saving ? t('f.saving') : t('f.save')}</button>
      </form>
    </div>
  );
}
