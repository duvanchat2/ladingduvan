/**
 * Convierte el markdown de un recurso en un PDF con la identidad de marca.
 *
 * Subconjunto de markdown soportado:
 *   # Título        -> portada (solo el primero) / título de sección
 *   ## Sección      -> encabezado con filete de acento
 *   ### Subsección  -> encabezado menor
 *   - viñeta        -> lista con punto de acento
 *   > cita          -> bloque monoespaciado sobre fondo tenue (plantillas)
 *   ---             -> salto de página
 *   **negrita**     -> dentro de párrafos y viñetas
 */

import { PdfDoc, parseRuns, textWidth } from './pdf.mjs';

/** #rrggbb -> [r, g, b] en 0..1 */
export function hexToRgb(hex) {
  const clean = String(hex).replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** Oscurece un color para que tenga contraste sobre papel blanco. */
function darken(rgb, factor) {
  return rgb.map((c) => Math.max(0, Math.min(1, c * factor)));
}

function mix(rgb, target, amount) {
  return rgb.map((c, i) => c + (target[i] - c) * amount);
}

/** Markdown -> lista de bloques. */
export function parseBlocks(markdown) {
  const lines = String(markdown).replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let paragraph = [];
  let quote = [];

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: 'p', text: paragraph.join(' ').trim() });
      paragraph = [];
    }
  };
  const flushQuote = () => {
    if (quote.length) {
      blocks.push({ type: 'quote', lines: quote.slice() });
      quote = [];
    }
  };
  const flushAll = () => {
    flushParagraph();
    flushQuote();
  };

  for (const raw of lines) {
    const line = raw.trimEnd();

    if (line.startsWith('> ') || line === '>') {
      flushParagraph();
      quote.push(line.replace(/^>\s?/, ''));
      continue;
    }
    flushQuote();

    if (!line.trim()) {
      flushParagraph();
      continue;
    }
    if (/^---+$/.test(line.trim())) {
      flushAll();
      blocks.push({ type: 'pagebreak' });
      continue;
    }
    if (line.startsWith('### ')) {
      flushAll();
      blocks.push({ type: 'h3', text: line.slice(4).trim() });
      continue;
    }
    if (line.startsWith('## ')) {
      flushAll();
      blocks.push({ type: 'h2', text: line.slice(3).trim() });
      continue;
    }
    if (line.startsWith('# ')) {
      flushAll();
      blocks.push({ type: 'h1', text: line.slice(2).trim() });
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      flushParagraph();
      blocks.push({ type: 'li', text: line.replace(/^[-*]\s+/, '').trim() });
      continue;
    }
    paragraph.push(line.trim());
  }
  flushAll();
  return blocks;
}

/**
 * Renderiza los bloques a un PDF.
 * @param {string} markdown
 * @param {{title:string, accent:string, author:string, subject:string, footer:string}} meta
 * @returns {{buffer: Buffer, pageCount: number}}
 */
export function renderGuidePdf(markdown, meta = {}) {
  const accentRaw = hexToRgb(meta.accent || '#00E58A');
  const accent = darken(accentRaw, 0.66);          // legible sobre papel blanco
  const accentTint = mix(accentRaw, [1, 1, 1], 0.9); // fondo de los bloques

  const doc = new PdfDoc({
    title: meta.title || '',
    author: meta.author || '',
    subject: meta.subject || '',
    keywords: meta.keywords || '',
    ink: hexToRgb('#14201B'),
    muted: hexToRgb('#6B7A73'),
    accent,
    footerText: meta.footer || meta.title || '',
  });

  const blocks = parseBlocks(markdown);
  let coverDone = false;
  let lastType = null;

  for (const block of blocks) {
    switch (block.type) {
      case 'h1': {
        if (!coverDone) {
          coverDone = true;
          drawCover(doc, block.text, accent);
        } else {
          doc.newPage();
          doc.space(6);
          drawH2(doc, block.text, accent);
        }
        break;
      }

      case 'h2': {
        doc.ensure(96);
        doc.space(lastType ? 26 : 4);
        drawH2(doc, block.text, accent);
        break;
      }

      case 'h3': {
        doc.ensure(52);
        doc.space(16);
        doc.flow(parseRuns(block.text, true), { size: 12, leading: 1.35 });
        doc.space(4);
        break;
      }

      case 'p': {
        doc.space(lastType === 'p' || lastType === 'li' ? 9 : 7);
        doc.flow(parseRuns(block.text), { size: 10.5, leading: 1.62 });
        break;
      }

      case 'li': {
        doc.space(lastType === 'li' ? 4 : 9);
        doc.ensure(20);
        // Punto de acento alineado con la primera línea.
        const dotY = doc.y - 10.5 * 1.55 + 4.6;
        doc.rect(doc.margin.left + 2, dotY, 3.2, 3.2, accent);
        doc.flow(parseRuns(block.text), { size: 10.5, leading: 1.55, indent: 16 });
        break;
      }

      case 'quote': {
        doc.space(14);
        drawQuote(doc, block.lines, accent, accentTint);
        doc.space(6);
        break;
      }

      case 'pagebreak': {
        doc.newPage();
        lastType = null;
        continue;
      }
    }
    lastType = block.type;
  }

  return { buffer: doc.toBuffer(), pageCount: doc.pages.length };
}

function drawCover(doc, title, accent) {
  const { margin, page } = doc;
  doc.y = page.height - 150;

  doc.rect(margin.left, doc.y + 46, 56, 4, accent);
  doc.flow(parseRuns(title, true), { size: 30, leading: 1.16 });
  doc.space(10);
  doc.rect(margin.left, doc.y, doc.contentWidth, 0.8, [0.87, 0.89, 0.88]);
  doc.space(16);
}

function drawH2(doc, text, accent) {
  doc.rect(doc.margin.left, doc.y + 4, 24, 2.4, accent);
  doc.space(12);
  doc.flow(parseRuns(text, true), { size: 16.5, leading: 1.28 });
  doc.space(4);
}

function drawQuote(doc, lines, accent, tint) {
  const size = 8.6;
  const leading = 1.5;
  const padX = 16;
  const padY = 12;
  const barW = 3;
  const innerWidth = doc.contentWidth - padX * 2 - barW;

  // Pre-envolvemos para saber cuánto mide el bloque y poder paginarlo.
  const wrapped = [];
  for (const line of lines) {
    if (!line.trim()) {
      wrapped.push('');
      continue;
    }
    wrapped.push(...hardWrap(line, size, innerWidth));
  }

  const lineHeight = size * leading;
  let index = 0;
  while (index < wrapped.length) {
    const available = doc.y - doc.margin.bottom - padY * 2;
    let fit = Math.max(1, Math.floor(available / lineHeight));
    if (fit < 3 && index === 0 && doc.y < doc.page.height - doc.margin.top - 1) {
      doc.newPage();
      continue;
    }
    const chunk = wrapped.slice(index, index + fit);
    const boxHeight = chunk.length * lineHeight + padY * 2;
    const boxTop = doc.y;
    const boxBottom = boxTop - boxHeight;

    doc.rect(doc.margin.left, boxBottom, doc.contentWidth, boxHeight, tint);
    doc.rect(doc.margin.left, boxBottom, barW, boxHeight, accent);

    let cursor = boxTop - padY - lineHeight;
    for (const line of chunk) {
      if (line) {
        doc.textAt(line, doc.margin.left + barW + padX, cursor + lineHeight * 0.26, {
          size,
          mono: true,
          color: doc.ink,
        });
      }
      cursor -= lineHeight;
    }

    doc.y = boxBottom;
    index += chunk.length;
    if (index < wrapped.length) doc.newPage();
  }
}

/** Envuelve una línea monoespaciada respetando palabras. */
function hardWrap(text, size, maxWidth) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const out = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (textWidth(candidate, size, false, true) > maxWidth && current) {
      out.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) out.push(current);
  return out.length ? out : [''];
}
