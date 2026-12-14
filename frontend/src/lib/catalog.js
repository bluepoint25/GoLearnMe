// Áreas profesionales con un ícono para las tarjetas de categoría
export const AREAS = [
  { name: 'Informática', icon: '💻' },
  { name: 'Matemáticas', icon: '➗' },
  { name: 'Idiomas', icon: '🗣️' },
  { name: 'Música', icon: '🎸' },
  { name: 'Medicina', icon: '🩺' },
  { name: 'Abogacía', icon: '⚖️' },
  { name: 'Redes y Telecomunicaciones', icon: '🛜' },
  { name: 'Finanzas', icon: '📈' },
  { name: 'Comercial y Ventas', icon: '🤝' },
  { name: 'Logística', icon: '🚚' },
  { name: 'Teatro y Artes Escénicas', icon: '🎭' },
  { name: 'Física', icon: '🧲' },
  { name: 'Química', icon: '🧪' },
  { name: 'Biología', icon: '🧬' },
  { name: 'Historia', icon: '🏛️' },
  { name: 'Lenguaje y Literatura', icon: '📚' },
  { name: 'Psicología', icon: '🧠' },
  { name: 'Contabilidad', icon: '🧾' },
  { name: 'Diseño', icon: '🎨' },
  { name: 'Ingeniería', icon: '⚙️' },
  { name: 'Nutrición', icon: '🥗' },
  { name: 'Educación Diferencial', icon: '🧩' },
  { name: 'Deportes', icon: '⚽' },
  { name: 'Otra', icon: '✨' },
];

export const areaIcon = (name) => AREAS.find((a) => a.name === name)?.icon || '✨';

export const REGIONS = [
  'Arica y Parinacota', 'Tarapacá', 'Antofagasta', 'Atacama', 'Coquimbo', 'Valparaíso',
  'Metropolitana de Santiago', "O'Higgins", 'Maule', 'Ñuble', 'Biobío', 'La Araucanía',
  'Los Ríos', 'Los Lagos', 'Aysén', 'Magallanes', 'Online (todo Chile)',
];

export const MODALITIES = ['Online', 'Presencial', 'Ambas'];
