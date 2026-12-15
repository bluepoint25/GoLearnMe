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

// [nombre, país, ciudad, idiomas, área, profesión, lugar de trabajo, modalidad, disponibilidad, temas, bio]
const volunteers = [
  ['Camila Rojas', 'CL', 'Santiago', ['es', 'en'], 'math', 'Profesora de Matemáticas', 'Liceo Bicentenario de Ñuñoa', 'both', 'Lunes y miércoles 18:00–20:00 (GMT-3)', 'álgebra, fracciones, cálculo I', 'Llevo 8 años preparando estudiantes. Me encanta explicar con ejemplos de la vida diaria y sin apuro.'],
  ['Lucas Almeida', 'BR', 'São Paulo', ['pt', 'es', 'en'], 'it', 'Desenvolvedor de software', 'Fintech em São Paulo', 'online', 'Sábados 10:00–13:00 (GMT-3)', 'Python, JavaScript, Git', 'Aprendi a programar com ajuda gratuita. Agora quero devolver. Também falo espanhol.'],
  ['Valentina Gómez', 'MX', 'Guadalajara', ['es', 'en'], 'languages', 'Profesora de inglés', 'Instituto de idiomas', 'online', 'Martes y jueves 19:00–21:00 (GMT-6)', 'inglés conversacional, entrevistas de trabajo', 'Te ayudo a perder el miedo a hablar inglés, con conversación real desde la primera clase.'],
  ['Amina Diallo', 'SN', 'Dakar', ['fr', 'en'], 'biology', 'Enseignante de biologie', 'Lycée public de Dakar', 'online', 'Mercredi 17:00–19:00 (GMT)', 'biologie cellulaire, génétique', 'Je prépare des élèves au baccalauréat. La science doit être accessible à tous.'],
  ['James Okafor', 'NG', 'Lagos', ['en'], 'finance', 'Financial analyst', 'Commercial bank', 'online', 'Sundays 14:00–16:00 (WAT)', 'personal budgeting, Excel, saving', 'I teach personal finance basics: budgeting, understanding loans and building savings.'],
  ['Sofía Martínez', 'ES', 'Valencia', ['es', 'en', 'fr'], 'literature', 'Profesora de lengua', 'IES público de Valencia', 'both', 'Viernes por la tarde (CET)', 'comprensión lectora, redacción, ortografía', 'Leer bien abre todas las puertas. Te ayudo a escribir con claridad y confianza.'],
  ['Priya Sharma', 'IN', 'Bengaluru', ['hi', 'en'], 'engineering', 'Civil engineer', 'Infrastructure consultancy', 'online', 'Saturdays 18:00–20:00 (IST)', 'statics, AutoCAD, engineering maths', 'I mentor engineering students, especially girls who are the first in their family at university.'],
  ['Mateo Quispe', 'PE', 'Cusco', ['es', 'qu'], 'history', 'Profesor de historia', 'Colegio rural de Cusco', 'both', 'Domingos 10:00–12:00 (GMT-5)', 'historia andina, historia universal', 'Enseño en castellano y en quechua. La historia se entiende mejor en tu propia lengua.'],
  ['Yuki Tanaka', 'JP', 'Osaka', ['ja', 'en'], 'music', 'Pianist and music teacher', 'Community music school', 'online', 'Weekends (JST)', 'piano, music theory, sight reading', 'Music is for everyone. I teach piano from zero with songs you love.'],
  ['Ahmed Hassan', 'EG', 'Cairo', ['ar', 'en'], 'medicine', 'General practitioner', 'Public hospital', 'online', 'Fridays 16:00–18:00 (EET)', 'anatomy, physiology, first aid', 'I help health students with anatomy and physiology using real clinical cases.'],
  ['Lena Schmidt', 'DE', 'Berlin', ['de', 'en', 'es'], 'physics', 'Physiklehrerin', 'Gymnasium in Berlin', 'online', 'Dienstag 18:00–19:30 (CET)', 'mechanics, electricity, exam prep', 'Physik ist überall. I also teach in English and Spanish.'],
  ['Andrés Castillo', 'CO', 'Medellín', ['es'], 'psychology', 'Psicólogo educacional', 'Fundación educativa', 'online', 'Miércoles 19:00–21:00 (GMT-5)', 'técnicas de estudio, ansiedad ante exámenes', 'Te enseño a organizar tu estudio y manejar los nervios antes de una prueba.'],
  ['Marie Joseph', 'HT', 'Port-au-Prince', ['ht', 'fr'], 'math', 'Professeure de mathématiques', 'École communautaire', 'online', 'Samedi matin (EST)', 'arithmétique, algèbre de base', 'J’enseigne en créole et en français. Les maths, pas à pas.'],
  ['Tomás Reyes', 'AR', 'Córdoba', ['es', 'it'], 'chemistry', 'Profesor de química', 'Universidad pública', 'both', 'Martes y jueves 17:00–18:30 (GMT-3)', 'química general, estequiometría', 'La química está en la cocina. Te explico con experimentos caseros.'],
  ['Nguyen Thi Lan', 'VN', 'Hanoi', ['vi', 'en'], 'design', 'Graphic designer', 'Design studio', 'online', 'Sundays (ICT)', 'Figma, typography, portfolio', 'I help beginners build their first design portfolio, for free.'],
  ['Grace Wanjiru', 'KE', 'Nairobi', ['sw', 'en'], 'sales', 'Small business coach', 'Women entrepreneurs network', 'both', 'Thursdays 18:00–20:00 (EAT)', 'selling online, customer service, bookkeeping', 'I coach small business owners to sell better and keep clear accounts.'],
];

const reviews = [
  ['Martina G.', 'RECEPTOR', 'CL', 'Gracias a Camila entendí fracciones antes de mi prueba. Nunca pensé que alguien me ayudaría gratis.', 5],
  ['Luis P.', 'RECEPTOR', 'MX', 'Practiqué inglés para mi entrevista y quedé en el trabajo. ¡Y todo por videollamada!', 5],
  ['Aïcha B.', 'RECEPTOR', 'SN', 'Amina m’a aidée en biologie. Merci à toute l’équipe de Let’s Study.', 5],
  ['Rocío A.', 'VOLUNTARIO', 'ES', 'Ser voluntaria aquí me recordó por qué elegí enseñar. Me encanta tener alumnos de otros países.', 5],
  ['Daniel K.', 'RECEPTOR', 'KE', 'Grace helped me open my small shop online. Very easy to find someone who speaks my language.', 4],
  ['Juan Q.', 'RECEPTOR', 'PE', 'Encontré un profesor que habla quechua como mi abuela. Así sí entiendo la historia.', 5],
];

const users = volunteers.map(([name, country, city, languages, area, profession, workplace, modality, availability, topics, bio], i) => ({
  userId: { S: `demo-${String(i + 1).padStart(2, '0')}` },
  name: { S: name },
  role: { S: 'VOLUNTARIO' },
  status: { S: 'APROBADO' },
  country: { S: country },
  city: { S: city },
  languages: { L: languages.map((l) => ({ S: l })) },
  area: { S: area },
  volunteerArea: { S: area },
  profession: { S: profession },
  workplace: { S: workplace },
  modality: { S: modality },
  availability: { S: availability },
  topics: { S: topics },
  bio: { S: bio },
  demo: { BOOL: true },
  createdAt: { S: iso(60 * 24 * (30 - i)) },
  submittedAt: { S: iso(60 * 24 * (30 - i)) },
  reviewedAt: { S: iso(60 * 24 * (29 - i)) },
  reviewedBy: { S: 'Equipo Let’s Study' },
  volunteerSince: { S: iso(60 * 24 * (29 - i)) },
}));

const reviewItems = reviews.map(([name, role, country, text, rating], i) => ({
  pk: { S: 'REVIEW' },
  sk: { S: `${iso(60 * (i + 1))}#demo${i}` },
  userId: { S: `demo-review-${i}` },
  name: { S: name },
  role: { S: role },
  country: { S: country },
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

/** Borra todos los ítems de demostración que ya existan (por ejemplo, de una versión anterior). */
function clearDemo(table, keyNames) {
  const out = JSON.parse(aws('dynamodb', 'scan', '--table-name', table, '--filter-expression', '#d = :t',
    '--expression-attribute-names', '{"#d":"demo"}', '--expression-attribute-values', '{":t":{"BOOL":true}}',
    '--projection-expression', keyNames.join(','), '--output', 'json'));
  const keys = out.Items.map((it) => Object.fromEntries(keyNames.map((k) => [k, it[k]])));
  if (keys.length) batch(table, keys.map((Key) => ({ DeleteRequest: { Key } })));
  return keys.length;
}

const remove = process.argv.includes('--remove');
try {
  const removedUsers = clearDemo('golearnme-users', ['userId']);
  clearDemo('golearnme-reviews', ['pk', 'sk']);
  if (remove) {
    aws('dynamodb', 'update-item', '--table-name', 'golearnme-stats', '--key', '{"id":{"S":"volunteers"}}',
      '--update-expression', 'ADD #v :d', '--expression-attribute-names', '{"#v":"value"}',
      '--expression-attribute-values', JSON.stringify({ ':d': { N: String(-removedUsers) } }));
    console.log('Datos de demostración eliminados.');
  } else {
    batch('golearnme-users', users.map((Item) => ({ PutRequest: { Item } })));
    batch('golearnme-reviews', reviewItems.map((Item) => ({ PutRequest: { Item } })));
    aws('dynamodb', 'update-item', '--table-name', 'golearnme-stats', '--key', '{"id":{"S":"volunteers"}}',
      '--update-expression', 'ADD #v :d', '--expression-attribute-names', '{"#v":"value"}',
      '--expression-attribute-values', JSON.stringify({ ':d': { N: String(users.length - removedUsers) } }));
    console.log(`Cargados ${users.length} voluntarios y ${reviewItems.length} comentarios de demostración.`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
