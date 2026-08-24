#!/usr/bin/env node
/**
 * Scaffolding interactivo de un lead magnet nuevo: `npm run new`.
 * Crea content/lead-magnets/<slug>.json (published:false) y
 * content/recursos/<slug>.md, listos para editar. No toca codigo.
 */

import { access, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createInterface } from 'node:readline';

import { ROOT } from '../src/lib/content.mjs';

// Cola de lineas propia en lugar de readline/promises: `question()` de esa
// API compite mal con EOF cuando el input llega ya bufferizado (pipes,
// scripts), asi que escuchamos 'line' directamente y encolamos.
const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
const lineQueue = [];
const waiters = [];
let closed = false;

rl.on('line', (line) => {
  if (waiters.length) waiters.shift()(line);
  else lineQueue.push(line);
});
rl.on('close', () => {
  closed = true;
  while (waiters.length) waiters.shift()(null);
});

function nextLine() {
  if (lineQueue.length) return Promise.resolve(lineQueue.shift());
  if (closed) return Promise.resolve(null);
  return new Promise((resolve) => waiters.push(resolve));
}

async function ask(question, { required = true, fallback = '' } = {}) {
  while (true) {
    process.stdout.write(question);
    const line = await nextLine();
    if (line === null) {
      console.log('\nEntrada interrumpida.');
      process.exit(1);
    }
    const answer = line.trim();
    if (answer) return answer;
    if (!required) return fallback;
    console.log('  (obligatorio)');
  }
}

async function askList(question) {
  console.log(question);
  console.log('  (una por linea, linea vacia para terminar)');
  const items = [];
  while (true) {
    process.stdout.write(`  ${items.length + 1}. `);
    const line = await nextLine();
    if (line === null) {
      console.log('\nEntrada interrumpida.');
      process.exit(1);
    }
    const trimmed = line.trim();
    if (!trimmed) {
      if (items.length > 0) return items;
      console.log('  Necesitas al menos una.');
      continue;
    }
    items.push(trimmed);
  }
}

// Quita diacriticos (acentos) tras normalizar a forma descompuesta (NFD).
const DIACRITICS = /[̀-ͯ]/g;

function slugify(str) {
  return str
    .normalize('NFD').replace(DIACRITICS, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function fileExists(p) {
  try { await access(p); return true; } catch { return false; }
}

async function main() {
  console.log('Nuevo lead magnet\n');

  let slug = slugify(await ask('Slug (ej. plantillas-cotizaciones): '));
  while (!slug || await fileExists(path.join(ROOT, 'content', 'lead-magnets', `${slug}.json`))) {
    if (!slug) console.log('  Slug invalido.');
    else console.log(`  Ya existe content/lead-magnets/${slug}.json`);
    slug = slugify(await ask('Slug (ej. plantillas-cotizaciones): '));
  }

  const title = await ask('Titulo (promesa en 6-8 palabras): ');
  const shortDescription = await ask('Descripcion corta (1-2 lineas, para la tarjeta): ');
  const headline = await ask('Headline grande de la landing: ', { required: false, fallback: title });
  const subheadline = await ask('Subheadline (una linea de apoyo): ', { required: false, fallback: shortDescription });
  const benefits = await askList('Beneficios (bullets de la landing):');
  const proofLine = await ask('Frase de prueba social ("Es el mismo sistema que uso..."): ', { required: false, fallback: '' });
  const cta = await ask('Texto del boton principal [Quiero mi guía]: ', { required: false, fallback: 'Quiero mi guía' });
  const cardCta = await ask('Texto del boton en la tarjeta de biblioteca [Quiero esto]: ', { required: false, fallback: 'Quiero esto' });

  rl.close();

  const today = new Date().toISOString().slice(0, 10);
  const yearMonth = today.slice(0, 7);

  const magnet = {
    slug,
    id: `${slug}-${yearMonth}`,
    campaign: `lanzamiento-${yearMonth}`,
    published: false,
    featured: false,
    publishedAt: today,

    eyebrow: 'Guía gratis',
    title,
    shortDescription,

    headline,
    subheadline,

    benefits,

    proofLine: proofLine || `Es el sistema que uso yo mismo para esto.`,

    cta,
    cardCta,

    form: {
      namePlaceholder: '¿Cómo te llamas?',
      phonePlaceholder: '300 123 4567',
      sending: 'Preparando tu guía...',
    },

    thanks: {
      eyebrow: 'Listo',
      title: 'Aquí está tu guía, {nombre}.',
      body: 'Descárgala o léela aquí mismo. Y si quieres las plantillas y los casos reales que publico cada semana, únete al canal — es donde mando todo primero.',
      whatsappCta: 'Únete al canal de WhatsApp',
      whatsappNote: 'Ahí publico las herramientas nuevas antes que en Instagram.',
    },

    resource: {
      type: 'pdf',
      file: `recursos/${slug}.pdf`,
      source: `content/recursos/${slug}.md`,
      downloadName: `${slug}-byduvan.pdf`,
      label: 'Descargar la guía en PDF',
    },

    seo: {
      description: shortDescription,
    },
  };

  const magnetPath = path.join(ROOT, 'content', 'lead-magnets', `${slug}.json`);
  await writeFile(magnetPath, `${JSON.stringify(magnet, null, 2)}\n`);

  const benefitLines = benefits.map((b) => `- ${b}`).join('\n');
  const markdown = `# ${title}

@byduvan_ai · Guía práctica · ${today}

${shortDescription}

---

## Antes de empezar

${benefitLines}

---

## Paso 1: [primer paso]

Escribe aqui el contenido. Soporta \`## \` y \`### \` para secciones, \`- \` para
listas, \`> \` para bloques de plantilla/cita, \`**negrita**\`, y \`---\` para
salto de pagina.

---

## Tu siguiente paso

Cuando lo tengas andando, escríbeme por el canal y me cuentas cómo te fue.

**@byduvan_ai** — IA aplicada a marketing y ventas
`;

  const markdownPath = path.join(ROOT, 'content', 'recursos', `${slug}.md`);
  await writeFile(markdownPath, markdown);

  console.log('\nListo:');
  console.log(`  content/lead-magnets/${slug}.json`);
  console.log(`  content/recursos/${slug}.md`);
  console.log('\nSiguiente:');
  console.log(`  1. Escribe el contenido en content/recursos/${slug}.md`);
  console.log(`  2. Ajusta content/lead-magnets/${slug}.json si hace falta`);
  console.log(`  3. Cambia "published" a true cuando este listo`);
  console.log('  4. npm run check && npm run build');
}

main().catch((err) => {
  rl.close();
  console.error(err);
  process.exit(1);
});
