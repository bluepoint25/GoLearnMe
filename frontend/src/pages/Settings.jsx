import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { changePassword } from '../lib/auth';

export default function Settings() {
  const { user, logout, save } = useAuth();
  const navigate = useNavigate();
  const [pw, setPw] = useState({ old: '', next: '' });
  const [msg, setMsg] = useState({ error: '', ok: '' });
  const [busy, setBusy] = useState(false);
  const [emailNotif, setEmailNotif] = useState(() => localStorage.getItem('glm-notif') !== 'off');

  const submitPw = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ error: '', ok: '' });
    try {
      await changePassword(pw.old, pw.next);
      setPw({ old: '', next: '' });
      setMsg({ error: '', ok: 'Contraseña actualizada ✔' });
    } catch (err) {
      setMsg({ error: err.message, ok: '' });
    } finally {
      setBusy(false);
    }
  };

  const toggleNotif = () => {
    const next = !emailNotif;
    setEmailNotif(next);
    localStorage.setItem('glm-notif', next ? 'on' : 'off');
  };

  return (
    <div className="container page narrow">
      <header className="page__head"><h1>Configuración</h1></header>

      <section className="card form">
        <h2>Cuenta</h2>
        <p><span className="muted">Correo:</span> <b>{user.email}</b></p>
        <p>
          <span className="muted">Tipo de cuenta:</span>{' '}
          <b>{user.role === 'VOLUNTARIO' ? 'Voluntario/a' : 'Receptor/a'}</b>
        </p>
        <div className="row wrap">
          {user.role === 'VOLUNTARIO' ? (
            <button type="button" className="btn btn--ghost" onClick={() => save({ role: 'RECEPTOR' })}>
              Pausar voluntariado
            </button>
          ) : (
            <button type="button" className="btn btn--primary" onClick={() => navigate('/voluntariado')}>
              Hacerme voluntario
            </button>
          )}
        </div>
      </section>

      <section className="card form">
        <h2>Preferencias</h2>
        <label className="switch">
          <input type="checkbox" checked={emailNotif} onChange={toggleNotif} />
          <span className="switch__track" />
          Mostrar aviso de mensajes nuevos
        </label>
      </section>

      <form className="card form" onSubmit={submitPw}>
        <h2>Cambiar contraseña</h2>
        <label className="field">
          <span>Contraseña actual</span>
          <input type="password" required autoComplete="current-password" value={pw.old}
            onChange={(e) => setPw({ ...pw, old: e.target.value })} />
        </label>
        <label className="field">
          <span>Nueva contraseña</span>
          <input type="password" required minLength={8} autoComplete="new-password" value={pw.next}
            onChange={(e) => setPw({ ...pw, next: e.target.value })} />
        </label>
        {msg.error && <p className="alert alert--error">{msg.error}</p>}
        {msg.ok && <p className="alert alert--ok">{msg.ok}</p>}
        <button className="btn btn--primary" disabled={busy}>{busy ? 'Guardando…' : 'Actualizar contraseña'}</button>
      </form>

      <section className="card form">
        <h2>Sesión</h2>
        <button type="button" className="btn btn--danger" onClick={() => { logout(); navigate('/'); }}>
          Cerrar sesión
        </button>
      </section>
    </div>
  );
}
