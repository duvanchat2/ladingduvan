#!/usr/bin/env node
/**
 * Dev server: build inicial + servidor estatico de dist/ + rebuild
 * automatico cuando cambia config/, content/ o src/. Sin dependencias.
 */

import { createReadStream } from 'node:fs';
import { stat, watch } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';

import { ROOT, ContentError } from '../src/lib/content.mjs';
import { build } from '../src/build.mjs';

const PORT = Number(process.env.PORT) || 4173;
const DIST = path.join(ROOT, 'dist');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.pdf': 'application/pdf',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

let building = false;
let queued = false;
let lastError = null;

async function rebuild(reason) {
  if (building) { queued = true; return; }
  building = true;
  try {
    console.log(`\n[dev] cambio en ${reason}, reconstruyendo...`);
    await build();
    lastError = null;
  } catch (err) {
    lastError = err instanceof ContentError ? err.message : String(err.stack || err);
    console.error(`[dev] error de build:\n${lastError}`);
  } finally {
    building = false;
    if (queued) { queued = false; rebuild('cambio en cola'); }
  }
}

function watchDir(dir, label) {
  (async () => {
    try {
      const watcher = watch(dir, { recursive: true });
      for await (const event of watcher) {
        if (event.filename) rebuild(`${label}/${event.filename}`);
      }
    } catch (err) {
      console.warn(`[dev] no se pudo observar ${label} (${err.message}). Reinicia el server tras editar ahi.`);
    }
  })();
}

async function serveFile(res, filePath) {
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.endsWith('/')) pathname += 'index.html';

    const filePath = path.join(DIST, path.normalize(pathname));
    if (!filePath.startsWith(DIST)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    const info = await stat(filePath).catch(() => null);
    if (info?.isFile()) {
      await serveFile(res, filePath);
      return;
    }

    // Fallback: probamos con /index.html dentro de esa carpeta (rutas sin barra final).
    const asIndex = path.join(filePath, 'index.html');
    const indexInfo = await stat(asIndex).catch(() => null);
    if (indexInfo?.isFile()) {
      await serveFile(res, asIndex);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 - no encontrado');
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`500 - ${err.message}`);
  }
});

async function main() {
  await rebuild('build inicial');

  watchDir(path.join(ROOT, 'config'), 'config');
  watchDir(path.join(ROOT, 'content'), 'content');
  watchDir(path.join(ROOT, 'src'), 'src');

  server.listen(PORT, () => {
    console.log(`\n[dev] sirviendo en http://localhost:${PORT}`);
  });
}

main();
