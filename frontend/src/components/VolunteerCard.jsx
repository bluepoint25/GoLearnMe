import { Link } from 'react-router-dom';
import Avatar from './Avatar';

export default function VolunteerCard({ v }) {
  return (
    <Link to={`/voluntarios/${v.userId}`} className="vcard">
      <div className="vcard__who">
        <Avatar name={v.name} url={v.avatarUrl} size={56} />
        <div>
          <h3>{v.name}</h3>
          <p>{v.profession}</p>
        </div>
      </div>
      <p className="vcard__bio">{v.bio}</p>
      <dl className="vcard__meta">
        <div><dt>Enseña</dt><dd>{v.area}{v.topics ? `: ${v.topics}` : ''}</dd></div>
        {v.workplace && <div><dt>Trabaja en</dt><dd>{v.workplace}</dd></div>}
        <div><dt>Región</dt><dd>{v.region}{v.comuna ? `, ${v.comuna}` : ''}</dd></div>
        {v.modality && <div><dt>Clases</dt><dd>{v.modality === 'Ambas' ? 'Online o presencial' : v.modality}</dd></div>}
      </dl>
    </Link>
  );
}
