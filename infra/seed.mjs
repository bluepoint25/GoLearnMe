#!/usr/bin/env node
// Carga perfiles y comentarios de DEMOSTRACIÓN (ficticios) en DynamoDB para la presentación.
// Uso: node infra/seed.mjs        (requiere AWS CLI con credenciales activas)
// Para quitarlos: node infra/seed.mjs --remove
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const now = Date.now();
const iso = (minutesAgo) => new Date(now - minutesAgo * 60_000).toISOString();

const volunteers = [
  ['Camila Rojas', 'Matemáticas', 'Profesora de Matemáticas', 'Liceo Bicentenario de Ñuñoa', 'Metropolitana de Santiago', 'Ñuñoa', 'Ambas', 'Lunes y miércoles 18:00–20:00', 'álgebra, PAES, cálculo I', 'Llevo 8 años preparando estudiantes para la PAES. Me encanta explicar con ejemplos de la vida diaria y sin apuro.'],
  ['Matías Fuentes', 'Música', 'Guitarrista y profesor de música', 'Escuela Moderna de Música', 'Valparaíso', 'Viña del Mar', 'Presencial', 'Sábados en la mañana', 'guitarra, teoría musical, armonía', 'Toco hace 15 años. Enseño guitarra desde cero: acordes, ritmo y tus canciones favoritas.'],
  ['Valentina Muñoz', 'Idiomas', 'Profesora de Inglés', 'Instituto Chileno Británico', 'Biobío', 'Concepción', 'Online', 'Martes y jueves 19:00–21:00', 'inglés conversacional, TOEIC, entrevistas', 'Te ayudo a perder el miedo a hablar inglés. Clases conversacionales y preparación de entrevistas laborales.'],
  ['Diego Soto', 'Informática', 'Desarrollador de software', 'Startup tecnológica en Santiago', 'Metropolitana de Santiago', 'Providencia', 'Online', 'Fines de semana', 'Python, JavaScript, Git, primeros pasos en programación', 'Aprendí a programar gracias a alguien que me ayudó gratis. Ahora quiero devolver la mano.'],
  ['Fernanda Contreras', 'Abogacía', 'Abogada laboral', 'Clínica jurídica universitaria', 'La Araucanía', 'Temuco', 'Ambas', 'Viernes en la tarde', 'derecho laboral, contratos, finiquitos', 'Oriento en dudas laborales y explico tus derechos de forma simple. No reemplaza una asesoría legal formal.'],
  ['Javier Álvarez', 'Medicina', 'Médico general', 'CESFAM de Antofagasta', 'Antofagasta', 'Antofagasta', 'Online', 'Domingos 10:00–12:00', 'anatomía, fisiología, preparación EUNACOM', 'Apoyo a estudiantes de carreras de la salud con anatomía y fisiología. Repasamos con casos clínicos.'],
  ['Antonia Herrera', 'Teatro y Artes Escénicas', 'Actriz y profesora de teatro', 'Compañía de Teatro Regional', 'Maule', 'Talca', 'Presencial', 'Miércoles 17:00–19:00', 'expresión oral, improvisación, hablar en público', 'El teatro me enseñó a comunicarme. Te ayudo a perder el miedo a hablar en público.'],
  ['Sebastián Torres', 'Redes y Telecomunicaciones', 'Ingeniero en redes', 'Empresa de telecomunicaciones', 'Coquimbo', 'La Serena', 'Online', 'Martes 20:00–22:00', 'CCNA, subnetting, configuración de routers', 'Certificado CCNA. Te ayudo con fundamentos de redes, subnetting y laboratorios en Packet Tracer.'],
  ['Catalina Morales', 'Finanzas', 'Ingeniera comercial', 'Banco en Puerto Montt', 'Los Lagos', 'Puerto Montt', 'Ambas', 'Sábados en la tarde', 'presupuesto familiar, Excel financiero, ahorro', 'Enseño finanzas personales: cómo armar un presupuesto, entender créditos y ahorrar.'],
  ['Ignacio Vargas', 'Logística', 'Jefe de logística', 'Centro de distribución en Pudahuel', 'Metropolitana de Santiago', 'Pudahuel', 'Online', 'Jueves 19:00–21:00', 'gestión de inventario, Excel, cadena de suministro', 'Comparto lo que he aprendido en 10 años de bodega y distribución. Ideal si buscas trabajo en el rubro.'],
  ['Josefa Pizarro', 'Comercial y Ventas', 'Ejecutiva comercial', 'Retail en Iquique', 'Tarapacá', 'Iquique', 'Online', 'Lunes 18:00–20:00', 'ventas, atención al cliente, emprendimiento', 'Ayudo a emprendedores a vender mejor: cómo presentar su producto y atender clientes.'],
  ['Tomás Reyes', 'Física', 'Profesor de Física', 'Colegio en Punta Arenas', 'Magallanes', 'Punta Arenas', 'Online', 'Martes y jueves 17:00–18:30', 'mecánica, electricidad, PAES ciencias', 'La física está en todas partes. Te explico paso a paso y con experimentos caseros.'],
];

const reviews = [
  ['Martina G.', 'RECEPTOR', 'Metropolitana de Santiago', 'Gracias a Camila subí mi puntaje PAES de matemáticas. Nunca pensé que alguien me ayudaría gratis.', 5],
  ['Luis P.', 'RECEPTOR', 'Biobío', 'Practiqué inglés para mi entrevista y quedé en el trabajo. ¡Esta plataforma cambia vidas!', 5],
  ['Rocío A.', 'VOLUNTARIO', 'Valparaíso', 'Ser voluntaria aquí me recordó por qué elegí enseñar. Mis alumnos son muy motivados.', 5],
  ['Pedro M.', 'RECEPTOR', 'La Araucanía', 'Me orientaron con mi finiquito cuando no podía pagar un abogado. Muy agradecido.', 5],
  ['Daniela S.', 'RECEPTOR', 'Los Lagos', 'Aprendí a ordenar mis finanzas y por fin estoy ahorrando. Súper fácil encontrar ayuda.', 4],
  ['Andrés F.', 'VOLUNTARIO', 'Metropolitana de Santiago', 'Enseñar programación los sábados es lo mejor de mi semana. El chat hace todo muy simple.', 5],
];

const users = volunteers.map(([name, area, profession, workplace, region, comuna, modality, availability, topics, bio], i) => ({
  userId: { S: `demo-${String(i + 1).padStart(2, '0')}` },
  name: { S: name },
  role: { S: 'VOLUNTARIO' },
  area: { S: area },
  volunteerArea: { S: area },
  profession: { S: profession },
  workplace: { S: workplace },
  region: { S: region },
  comuna: { S: comuna },
  modality: { S: modality },
  availability: { S: availability },
  topics: { S: topics },
  bio: { S: bio },
  demo: { BOOL: true },
  createdAt: { S: iso(60 * 24 * (20 - i)) },
  volunteerSince: { S: iso(60 * 24 * (20 - i)) },
}));

const reviewItems = reviews.map(([name, role, region, text, rating], i) => ({
  pk: { S: 'REVIEW' },
  sk: { S: `${iso(60 * (i + 1))}#demo${i}` },
  userId: { S: `demo-review-${i}` },
  name: { S: name },
  role: { S: role },
  region: { S: region },
  text: { S: text },
  rating: { N: String(rating) },
  demo: { BOOL: true },
  createdAt: { S: iso(60 * (i + 1)) },
}));

const dir = mkdtempSync(join(tmpdir(), 'glm-seed-'));
const env = { ...process.env, AWS_CLI_FILE_ENCODING: 'UTF-8' };
const aws = (...args) => execFileSync('aws', args, { env, stdio: ['ignore', 'pipe', 'inherit'] }).toString();

function batch(table, requests) {
  for (let i = 0; i < requests.length; i += 25) {
    const file = join(dir, `batch-${table}-${i}.json`);
    writeFileSync(file, JSON.stringify({ [table]: requests.slice(i, i + 25) }), 'utf8');
    aws('dynamodb', 'batch-write-item', '--request-items', `file://${file}`);
  }
}

const remove = process.argv.includes('--remove');
try {
  if (remove) {
    batch('golearnme-users', users.map((u) => ({ DeleteRequest: { Key: { userId: u.userId } } })));
    batch('golearnme-reviews', reviewItems.map((r) => ({ DeleteRequest: { Key: { pk: r.pk, sk: r.sk } } })));
    aws('dynamodb', 'update-item', '--table-name', 'golearnme-stats', '--key', '{"id":{"S":"volunteers"}}',
      '--update-expression', 'ADD #v :d', '--expression-attribute-names', '{"#v":"value"}',
      '--expression-attribute-values', JSON.stringify({ ':d': { N: String(-users.length) } }));
    console.log('Datos de demostración eliminados.');
  } else {
    batch('golearnme-users', users.map((Item) => ({ PutRequest: { Item } })));
    batch('golearnme-reviews', reviewItems.map((Item) => ({ PutRequest: { Item } })));
    aws('dynamodb', 'put-item', '--table-name', 'golearnme-stats',
      '--item', JSON.stringify({ id: { S: 'volunteers' }, value: { N: String(users.length) } }));
    console.log(`Cargados ${users.length} voluntarios y ${reviewItems.length} comentarios de demostración.`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
