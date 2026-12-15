import { Link } from 'react-router-dom';
import Avatar from './Avatar';
import { usePrefs } from '../context/PrefsContext';
import { countryName, flag, languageName } from '../lib/catalog';

export default function VolunteerCard({ v }) {
  const { t, lang } = usePrefs();
  return (
    <Link to={`/voluntarios/${v.userId}`} className="vcard">
      <div className="vcard__who">
        <Avatar name={v.name} url={v.avatarUrl} size={56} />
        <div>
          <h3>{v.name}</h3>
          <p>{v.profession}</p>
        </div>
      </div>
      {(v.sharesLanguage || v.sameCountry) && (
        <p className="vcard__match">
          {v.sharesLanguage && <span className="chip chip--highlight">{t('card.sharesLanguage')}</span>}
          {v.sameCountry && <span className="chip">{t('card.sameCountry')}</span>}
        </p>
      )}
      {v.bio && <p className="vcard__bio">{v.bio}</p>}
      <dl className="vcard__meta">
        <div><dt>{t('card.teaches')}</dt><dd>{t(`area.${v.area}`)}{v.topics ? `: ${v.topics}` : ''}</dd></div>
        <div><dt>{t('card.speaks')}</dt><dd>{(v.languages || []).map((l) => languageName(l, lang)).join(', ')}</dd></div>
        <div><dt>{t('card.where')}</dt><dd>{flag(v.country)} {countryName(v.country, lang)}{v.city ? `, ${v.city}` : ''}</dd></div>
        {v.workplace && <div><dt>{t('card.works')}</dt><dd>{v.workplace}</dd></div>}
        {v.modality && <div><dt>{t('card.classes')}</dt><dd>{t(`modality.${v.modality}`)}</dd></div>}
      </dl>
    </Link>
  );
}
