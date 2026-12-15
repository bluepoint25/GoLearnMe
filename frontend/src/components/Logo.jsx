import { Link } from 'react-router-dom';

export default function Logo({ onClick }) {
  return (
    <Link to="/" className="logo" onClick={onClick} aria-label="Let’s Study">
      <svg viewBox="0 0 64 64" width="34" height="34" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#2a9fd8" />
        <circle cx="32" cy="32" r="19" fill="none" stroke="#fff" strokeWidth="3" />
        <path d="M13 32h38M32 13c-7 6-7 32 0 38M32 13c7 6 7 32 0 38" fill="none" stroke="#fff" strokeWidth="2.5" />
        <path d="M22 44 32 39l10 5-10 5z" fill="#ffd23f" />
      </svg>
      <span>Let’s <b>Study</b></span>
    </Link>
  );
}
