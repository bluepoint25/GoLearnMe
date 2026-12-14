const COLORS = ['#1aa3e8', '#0e7fbf', '#3cc0f0', '#2b95d6', '#5bb8e8'];

export default function Avatar({ name = '', url, size = 48 }) {
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '?';
  const color = COLORS[(name.charCodeAt(0) || 0) % COLORS.length];
  const style = { width: size, height: size, fontSize: size * 0.38 };
  if (url) return <img className="avatar" src={url} alt={name} style={style} />;
  return <span className="avatar" style={{ ...style, background: color }} aria-hidden="true">{initials}</span>;
}
