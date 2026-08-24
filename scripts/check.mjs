#!/usr/bin/env node
/**
 * Valida config/site.json y todos los content/lead-magnets/*.json sin
 * generar nada. Pensado para correr antes de un build o como chequeo
 * rapido tras editar contenido: `npm run check`.
 */

import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { ROOT, validateSite, readMagnetFiles } from '../src/lib/content.mjs';

async function main() {
  let hasErrors = false;

  let site;
  try {
    site = JSON.parse(await readFile(path.join(ROOT, 'config', 'site.json'), 'utf8'));
  } catch (err) {
    console.error(`config/site.json: no se pudo leer o parsear (${err.message})`);
    process.exit(1);
  }

  const siteErrors = validateSite(site);
  if (siteErrors.length) {
    hasErrors = true;
    console.error('config/site.json:');
    for (const err of siteErrors) console.error(`  - ${err}`);
  } else {
    console.log('config/site.json ok');
  }

  const { magnets, errors } = await readMagnetFiles();
  if (errors.length) {
    hasErrors = true;
    console.error(`content/lead-magnets: ${errors.length} error${errors.length === 1 ? '' : 'es'}`);
    for (const err of errors) console.error(`  - ${err}`);
  }

  const published = magnets.filter((m) => m.published);
  console.log(`content/lead-magnets: ${magnets.length} recurso${magnets.length === 1 ? '' : 's'} valido${magnets.length === 1 ? '' : 's'} (${published.length} publicado${published.length === 1 ? '' : 's'})`);
  for (const magnet of magnets) {
    console.log(`  ${magnet.published ? '●' : '○'} ${magnet.slug}  ${magnet._file}`);
  }

  if (hasErrors) {
    console.error('\nCorrige lo anterior antes de hacer build.');
    process.exit(1);
  }
  console.log('\nTodo bien.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
