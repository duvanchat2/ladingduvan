/**
 * Carga y valida el contenido del sistema: config/site.json y cada
 * content/lead-magnets/*.json. Un solo lugar para las reglas de forma,
 * usado por el build, el dev server y `npm run check`.
 */

import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../..', import.meta.url));
export const LEAD_MAGNETS_DIR = path.join(ROOT, 'content', 'lead-magnets');

const REQUIRED_SITE_FIELDS = ['name', 'handle', 'tagline', 'url', 'lang', 'locale'];

const REQUIRED_MAGNET_FIELDS = [
  'slug', 'title', 'shortDescription', 'headline', 'subheadline',
  'benefits', 'proofLine', 'cta', 'cardCta', 'form', 'thanks', 'resource', 'seo',
];

const SUPPORTED_RESOURCE_TYPES = new Set(['pdf']);

export class ContentError extends Error {}

export function validateSite(site) {
  const errors = [];
  if (!site || typeof site !== 'object') return ['el archivo no contiene un objeto JSON'];
  for (const field of REQUIRED_SITE_FIELDS) {
    if (!site[field]) errors.push(`falta "${field}"`);
  }
  if (!site.brand?.accent) errors.push('falta "brand.accent"');
  if (!site.whatsapp?.channelUrl) errors.push('falta "whatsapp.channelUrl"');
  if (!site.whatsapp?.defaultCountryCode) errors.push('falta "whatsapp.defaultCountryCode"');
  if (!site.biblioteca?.title) errors.push('falta "biblioteca.title"');
  return errors;
}

export async function loadSite() {
  const file = path.join(ROOT, 'config', 'site.json');
  const site = JSON.parse(await readFile(file, 'utf8'));
  const errors = validateSite(site);
  if (errors.length) {
    throw new ContentError(`config/site.json invalido:\n  - ${errors.join('\n  - ')}`);
  }
  return site;
}

/** Valida un lead magnet ya parseado. Devuelve una lista de mensajes de error (vacia si es valido). */
export async function validateMagnet(magnet, { file } = {}) {
  const errors = [];
  if (!magnet || typeof magnet !== 'object') return ['el archivo no contiene un objeto JSON'];

  for (const field of REQUIRED_MAGNET_FIELDS) {
    const value = magnet[field];
    const missing = value === undefined || value === null || value === '';
    if (missing) errors.push(`falta "${field}"`);
  }

  if (magnet.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(magnet.slug)) {
    errors.push(`"slug" (${magnet.slug}) debe ser kebab-case: solo minusculas, numeros y guiones`);
  }

  if (magnet.benefits !== undefined && (!Array.isArray(magnet.benefits) || magnet.benefits.length === 0)) {
    errors.push('"benefits" debe ser un array con al menos un elemento');
  }

  for (const field of ['namePlaceholder', 'phonePlaceholder', 'sending']) {
    if (magnet.form && !magnet.form[field]) errors.push(`falta "form.${field}"`);
  }
  for (const field of ['eyebrow', 'title', 'body', 'whatsappCta', 'whatsappNote']) {
    if (magnet.thanks && !magnet.thanks[field]) errors.push(`falta "thanks.${field}"`);
  }
  if (magnet.thanks?.title && !magnet.thanks.title.includes('{nombre}')) {
    errors.push('"thanks.title" debe incluir el placeholder {nombre}');
  }

  if (magnet.resource) {
    if (!magnet.resource.type) errors.push('falta "resource.type"');
    else if (!SUPPORTED_RESOURCE_TYPES.has(magnet.resource.type)) {
      errors.push(`"resource.type" (${magnet.resource.type}) no soportado. Usa: ${[...SUPPORTED_RESOURCE_TYPES].join(', ')}`);
    }
    for (const field of ['file', 'source', 'downloadName', 'label']) {
      if (!magnet.resource[field]) errors.push(`falta "resource.${field}"`);
    }
    if (magnet.resource.source) {
      try {
        await stat(path.join(ROOT, magnet.resource.source));
      } catch {
        errors.push(`"resource.source" no existe: ${magnet.resource.source}`);
      }
    }
  }

  if (magnet.seo && !magnet.seo.description) errors.push('falta "seo.description"');

  if (magnet.slug && file) {
    const expected = `${magnet.slug}.json`;
    if (file !== expected) {
      errors.push(`el nombre del archivo (${file}) deberia ser "${expected}" para que coincida con el slug`);
    }
  }

  return errors;
}

/**
 * Lee todos los content/lead-magnets/*.json.
 * @returns {Promise<{ magnets: object[], errors: string[] }>}
 */
export async function readMagnetFiles() {
  let files;
  try {
    files = (await readdir(LEAD_MAGNETS_DIR)).filter((f) => f.endsWith('.json')).sort();
  } catch {
    return { magnets: [], errors: [`no existe el directorio ${path.relative(ROOT, LEAD_MAGNETS_DIR)}`] };
  }

  const magnets = [];
  const errors = [];
  const seenSlugs = new Map();

  for (const file of files) {
    const raw = await readFile(path.join(LEAD_MAGNETS_DIR, file), 'utf8');
    let magnet;
    try {
      magnet = JSON.parse(raw);
    } catch (err) {
      errors.push(`${file}: JSON invalido (${err.message})`);
      continue;
    }

    const fileErrors = await validateMagnet(magnet, { file });
    if (fileErrors.length) {
      errors.push(...fileErrors.map((e) => `${file}: ${e}`));
      continue;
    }

    if (seenSlugs.has(magnet.slug)) {
      errors.push(`${file}: slug "${magnet.slug}" ya lo usa ${seenSlugs.get(magnet.slug)}`);
      continue;
    }
    seenSlugs.set(magnet.slug, file);
    magnets.push({ ...magnet, _file: file });
  }

  return { magnets, errors };
}

function sortMagnets(magnets) {
  return [...magnets].sort((a, b) => {
    if (!!b.featured !== !!a.featured) return b.featured ? 1 : -1;
    return String(b.publishedAt || '').localeCompare(String(a.publishedAt || ''));
  });
}

/**
 * @param {{ includeUnpublished?: boolean }} [opts]
 * @returns {Promise<object[]>} lead magnets validos, ordenados (destacado primero, luego mas reciente).
 */
export async function loadMagnets({ includeUnpublished = false } = {}) {
  const { magnets, errors } = await readMagnetFiles();
  if (errors.length) {
    throw new ContentError(`Contenido invalido en content/lead-magnets:\n  - ${errors.join('\n  - ')}`);
  }
  const filtered = includeUnpublished ? magnets : magnets.filter((m) => m.published);
  return sortMagnets(filtered);
}
