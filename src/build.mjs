#!/usr/bin/env node
/**
 * Genera el sitio estatico en dist/: biblioteca, landing + gracias de cada
 * recurso publicado, y el PDF entregable de cada uno.
 *
 *   dist/index.html
 *   dist/assets/{site.css,site.js}
 *   dist/<slug>/index.html
 *   dist/<slug>/gracias/index.html
 *   dist/<resource.file>            (ej. dist/recursos/whatsapp-agente.pdf)
 */

import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { ROOT, ContentError, loadSite, loadMagnets } from './lib/content.mjs';
import { renderGuidePdf } from './lib/guide.mjs';
import { renderLibraryPage, renderLandingPage, renderThanksPage } from './lib/render.mjs';

const DIST = path.join(ROOT, 'dist');
const ASSETS_SRC = path.join(ROOT, 'src', 'assets');

async function writeFileEnsuringDir(filePath, data) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, data);
}

async function copyAssets() {
  const files = await readdir(ASSETS_SRC);
  for (const file of files) {
    const data = await readFile(path.join(ASSETS_SRC, file));
    await writeFileEnsuringDir(path.join(DIST, 'assets', file), data);
  }
  return files;
}

export async function build() {
  const started = Date.now();

  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });

  const site = await loadSite();
  const magnets = await loadMagnets();

  await copyAssets();

  for (const magnet of magnets) {
    const markdown = await readFile(path.join(ROOT, magnet.resource.source), 'utf8');
    const { buffer, pageCount } = renderGuidePdf(markdown, {
      title: magnet.title,
      accent: site.brand?.accent,
      author: site.name,
      subject: magnet.shortDescription,
      footer: `${site.handle} · ${magnet.title}`,
    });

    magnet.resource._pageCount = pageCount;
    magnet.resource._sizeKb = Math.max(1, Math.round(buffer.length / 1024));

    await writeFileEnsuringDir(path.join(DIST, magnet.resource.file), buffer);
    await writeFileEnsuringDir(path.join(DIST, magnet.slug, 'index.html'), renderLandingPage(site, magnet));
    await writeFileEnsuringDir(path.join(DIST, magnet.slug, 'gracias', 'index.html'), renderThanksPage(site, magnet));
  }

  await writeFileEnsuringDir(path.join(DIST, 'index.html'), renderLibraryPage(site, magnets));

  const ms = Date.now() - started;
  console.log(`Listo en ${ms}ms · ${magnets.length} recurso${magnets.length === 1 ? '' : 's'} publicado${magnets.length === 1 ? '' : 's'}`);
  for (const magnet of magnets) {
    console.log(`  /${magnet.slug}/  (+gracias)  ·  ${magnet.resource.file} · ${magnet.resource._pageCount}p · ${magnet.resource._sizeKb}KB`);
  }

  return { site, magnets };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  build().catch((err) => {
    if (err instanceof ContentError) {
      console.error(err.message);
    } else {
      console.error(err);
    }
    process.exit(1);
  });
}
