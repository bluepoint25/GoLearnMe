import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { areaIcon } from '../lib/catalog';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';

export default function VolunteerProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [v, setV] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.volunteer(id).then(setV).catch((e) => setError(e.message));
  }, [id]);

  const contact = async () => {
    if (!user) return navigate('/ingresar', { state: { from: `/voluntarios/${id}` } });
    setBusy(true);
    try {
      const conv = await api.openConversation(id);
      navigate(`/mensajes/${conv.conversationId}`);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  if (error && !v) return <div className="container page"><p className="alert alert--error">{error}</p></div>;
  if (!v) return <div className="page-loading"><span className="spinner" /></div>;

  const isMe = user?.userId === v.userId;

  return (
    <div className="container page narrow">
      <Link to="/buscar" className="btn btn--link">Volver a la búsqueda</Link>
      <article className="card profile-card">
        <div className="profile-card__banner" />
        <div className="profile-card__head">
          <Avatar name={v.name} url={v.avatarUrl} size={110} />
          <div>
            <h1>{v.name}</h1>
            <p className="lead">{v.profession}</p>
            <div className="row wrap">
              <span className="chip chip--area">{areaIcon(v.area)} {v.area}</span>
              {v.modality && <span className="chip chip--soft">{v.modality === 'Ambas' ? 'Online o presencial' : v.modality}</span>}
              <span className="badge-free">Clases gratis</span>
            </div>
          </div>
        </div>

        <dl className="facts">
          {v.workplace && <div><dt>Dónde trabaja</dt><dd>{v.workplace}</dd></div>}
          <div><dt>Región</dt><dd>{v.region}{v.comuna ? `, ${v.comuna}` : ''}</dd></div>
          {v.availability && <div><dt>Disponibilidad</dt><dd>{v.availability}</dd></div>}
          {v.topics && <div><dt>Temas</dt><dd>{v.topics}</dd></div>}
        </dl>

        {v.bio && (
          <section>
            <h2>Sobre mí</h2>
            <p className="pre">{v.bio}</p>
          </section>
        )}

        {error && <p className="alert alert--error">{error}</p>}
        {isMe ? (
          <Link to="/voluntariado" className="btn btn--primary btn--lg">Editar mi perfil de voluntario</Link>
        ) : (
          <button type="button" className="btn btn--accent btn--lg btn--block" onClick={contact} disabled={busy}>
            {busy ? 'Abriendo chat…' : `💬 Enviar mensaje a ${v.name.split(' ')[0]}`}
          </button>
        )}
        <p className="muted small center">
          GoLearnMe solo conecta personas. Nunca pagues por una clase: aquí todo es voluntario.
        </p>
      </article>
    </div>
  );
}
