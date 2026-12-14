import { Link } from 'react-router-dom';

export default function Logo({ onClick }) {
  return (
    <Link to="/" className="logo" onClick={onClick} aria-label="GoLearnMe, inicio">
      <svg viewBox="0 0 64 64" width="34" height="34" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#1aa3e8" />
        <path d="M14 27 32 18l18 9-18 9z" fill="#fff" />
        <path d="M22 32v8c0 3 5 6 10 6s10-3 10-6v-8l-10 5z" fill="#fff" />
        <circle cx="50" cy="40" r="4" fill="#ffc83d" />
        <path d="M50 27v13" stroke="#ffc83d" strokeWidth="3" />
      </svg>
      <span>Go<b>Learn</b>Me</span>
    </Link>
  );
}
