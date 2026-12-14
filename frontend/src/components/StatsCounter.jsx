import { useEffect, useRef, useState } from 'react';

function useCountUp(target, duration = 1400) {
  const [value, setValue] = useState(0);
  const raf = useRef();
  useEffect(() => {
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration]);
  return value;
}

function Stat({ value, label, icon }) {
  const n = useCountUp(value || 0);
  return (
    <div className="stat">
      <span className="stat__icon" aria-hidden="true">{icon}</span>
      <strong>{n.toLocaleString('es-CL')}</strong>
      <span>{label}</span>
    </div>
  );
}

export default function StatsCounter({ stats, compact = false }) {
  if (!stats) return null;
  return (
    <div className={`stats ${compact ? 'stats--compact' : ''}`}>
      <Stat icon="👀" value={stats.visits} label="visitas a la plataforma" />
      <Stat icon="🙋" value={stats.users} label="personas registradas" />
      <Stat icon="💙" value={stats.volunteers} label="voluntarios activos" />
      <Stat icon="🔗" value={stats.connections} label="conexiones de ayuda" />
    </div>
  );
}
