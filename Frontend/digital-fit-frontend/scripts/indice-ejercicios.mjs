// Genera public/assets/ejercicios/indice.json: lo justo para listar y filtrar sin descargar los 5 MB del catálogo.
// Se ejecuta a mano al cambiar de versión: node scripts/indice-ejercicios.mjs
import { mkdir, writeFile } from 'node:fs/promises';

const VERSION = '1.1.0'; // la misma que en src/app/services/ejercicios.service.ts
const url = `https://cdn.jsdelivr.net/gh/yupipi93/open-exercises-3d@${VERSION}/data/exercises.json`;

const respuesta = await fetch(url);
if (!respuesta.ok) throw new Error(`${respuesta.status} al descargar ${url}`);
const { exercises } = await respuesta.json();

const ejercicios = exercises
  .filter((e) => e.images?.thumb)
  .map((e) => ({
    id: e.id,
    n: { es: e.name.es ?? e.name.en, en: e.name.en, fr: e.name.fr ?? e.name.en },
    m: e.muscles.primary,
    e: e.equipment,
  }));

await mkdir('public/assets/ejercicios', { recursive: true });
await writeFile(
  'public/assets/ejercicios/indice.json',
  JSON.stringify({
    fuente: 'https://github.com/yupipi93/open-exercises-3d',
    version: VERSION,
    licencia: 'CC-BY-SA-4.0',
    cambios: 'Extracto con identificador, nombre (es, en, fr), músculos principales y material.',
    ejercicios,
  }),
);
console.log(`${ejercicios.length} ejercicios`);
