import { Link } from 'react-router-dom';
import Avatar from './Avatar';
import { areaIcon } from '../lib/catalog';

export default function VolunteerCard({ v }) {
  return (
    <Link to={`/voluntarios/${v.userId}`} className="card volunteer-card">
      <div className="volunteer-card__top">
        <span className="chip chip--area">{areaIcon(v.area)} {v.area}</span>
        {v.modality && <span className="chip chip--soft">{v.modality}</span>}
      </div>
      <div className="volunteer-card__body">
        <Avatar name={v.name} url={v.avatarUrl} size={64} />
        <div>
          <h3>{v.name}</h3>
          <p className="muted">{v.profession}</p>
        </div>
      </div>
      {v.workplace && <p className="volunteer-card__work">🏢 {v.workplace}</p>}
      <p className="volunteer-card__bio">{v.bio}</p>
      <div className="volunteer-card__footer">
        <span>📍 {v.region}{v.comuna ? `, ${v.comuna}` : ''}</span>
        <span className="badge-free">Gratis</span>
      </div>
    </Link>
  );
}
