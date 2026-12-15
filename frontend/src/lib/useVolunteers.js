import { useEffect, useMemo, useState } from 'react';
import { api } from './api';

/** Todos los voluntarios aprobados (para contar por país en el mapa). */
export function useAllVolunteers() {
  const [list, setList] = useState(null);
  useEffect(() => { api.volunteers().then(setList).catch(() => setList([])); }, []);
  const byCountry = useMemo(() => {
    const out = {};
    (list || []).forEach((v) => { if (v.country) out[v.country] = (out[v.country] || 0) + 1; });
    return out;
  }, [list]);
  return { list, byCountry };
}
