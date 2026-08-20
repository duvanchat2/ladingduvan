/**
 * Generador de PDF sin dependencias.
 *
 * Escribe PDF 1.4 usando las fuentes base-14 (Helvetica / Helvetica-Bold), que
 * todo lector trae incorporadas: no hay que empotrar ficheros de fuente y el
 * PDF pesa unos pocos KB. El texto se codifica en WinAnsi (CP1252), que cubre
 * todos los acentos y signos del español.
 */

// --- Métricas de las fuentes (unidades por 1000) --------------------------

const HELVETICA = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
  556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];

const HELVETICA_BOLD = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
  975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
  333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
  611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584,
];

/** Letra base equivalente para caracteres acentuados (misma anchura). */
const FOLD = {
  'á': 'a', 'à': 'a', 'ä': 'a', 'â': 'a', 'ã': 'a', 'å': 'a',
  'é': 'e', 'è': 'e', 'ë': 'e', 'ê': 'e',
  'í': 'i', 'ì': 'i', 'ï': 'i', 'î': 'i',
  'ó': 'o', 'ò': 'o', 'ö': 'o', 'ô': 'o', 'õ': 'o',
  'ú': 'u', 'ù': 'u', 'ü': 'u', 'û': 'u',
  'ñ': 'n', 'ç': 'c', 'ý': 'y', 'ÿ': 'y',
  'Á': 'A', 'À': 'A', 'Ä': 'A', 'Â': 'A', 'Ã': 'A', 'Å': 'A',
  'É': 'E', 'È': 'E', 'Ë': 'E', 'Ê': 'E',
  'Í': 'I', 'Ì': 'I', 'Ï': 'I', 'Î': 'I',
  'Ó': 'O', 'Ò': 'O', 'Ö': 'O', 'Ô': 'O', 'Õ': 'O',
  'Ú': 'U', 'Ù': 'U', 'Ü': 'U', 'Û': 'U',
  'Ñ': 'N', 'Ç': 'C',
};

/** Anchuras de los signos fuera del rango ASCII que sí usamos. */
const EXTRA = {
  '¿': [556, 611], '¡': [333, 333], '«': [556, 556], '»': [556, 556],
  '°': [400, 400], '·': [278, 278], '–': [556, 556], '—': [1000, 1000],
  '‘': [222, 238], '’': [222, 238],
  '“': [333, 500], '”': [333, 500],
  '•': [350, 350], '…': [1000, 1000], '€': [556, 556], 'ª': [370, 370], 'º': [365, 365],
};

/** Codepoints Unicode que en CP1252 viven en el rango 0x80-0x9F. */
const CP1252 = {
  0x20ac: 0x80, 0x201a: 0x82, 0x0192: 0x83, 0x201e: 0x84, 0x2026: 0x85,
  0x2020: 0x86, 0x2021: 0x87, 0x02c6: 0x88, 0x2030: 0x89, 0x0160: 0x8a,
  0x2039: 0x8b, 0x0152: 0x8c, 0x017d: 0x8e, 0x2018: 0x91, 0x2019: 0x92,
  0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97,
  0x02dc: 0x98, 0x2122: 0x99, 0x0161: 0x9a, 0x203a: 0x9b, 0x0153: 0x9c,
  0x017e: 0x9e, 0x0178: 0x9f,
};

/** Anchura de un carácter en milésimas de em. */
function charWidth(ch, bold, mono) {
  if (mono) return 600; // Courier es de paso fijo
  const table = bold ? HELVETICA_BOLD : HELVETICA;
  const extra = EXTRA[ch];
  if (extra) return extra[bold ? 1 : 0];
  const folded = FOLD[ch] || ch;
  const code = folded.charCodeAt(0);
  if (code >= 32 && code <= 126) return table[code - 32];
  return table[0]; // desconocido: espacio
}

export function textWidth(str, size, bold, mono) {
  let total = 0;
  for (const ch of str) total += charWidth(ch, bold, mono);
  return (total * size) / 1000;
}

/** Clave de fuente del recurso PDF para un run dado. */
function fontKey(word) {
  if (word.mono) return 'FM';
  return word.bold ? 'FB' : 'FR';
}

/** Codifica a bytes WinAnsi y escapa los caracteres especiales del PDF. */
function pdfString(str) {
  const bytes = [];
  for (const ch of str) {
    const cp = ch.codePointAt(0);
    let byte;
    if (CP1252[cp] !== undefined) byte = CP1252[cp];
    else if (cp < 256) byte = cp;
    else byte = 0x3f; // '?'
    if (byte === 0x28 || byte === 0x29 || byte === 0x5c) bytes.push(0x5c); // ( ) \
    bytes.push(byte);
  }
  return Buffer.from(bytes).toString('latin1');
}

// --- Runs de texto (normal / negrita en la misma línea) -------------------

/** Parte "texto con **negrita**" en runs {text, bold}. */
export function parseRuns(str, baseBold = false, mono = false) {
  if (mono) return [{ text: String(str), bold: baseBold, mono: true }];
  const runs = [];
  const parts = String(str).split(/(\*\*[^*]+\*\*)/g);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      runs.push({ text: part.slice(2, -2), bold: true });
    } else {
      runs.push({ text: part, bold: baseBold });
    }
  }
  return runs.length ? runs : [{ text: '', bold: baseBold }];
}

/** Reparte los runs en líneas que caben en maxWidth. */
function wrapRuns(runs, size, maxWidth) {
  const words = [];
  for (const run of runs) {
    const pieces = run.text.split(/(\s+)/);
    for (const piece of pieces) {
      if (!piece) continue;
      words.push({ text: piece, bold: run.bold, mono: run.mono, space: /^\s+$/.test(piece) });
    }
  }

  const lines = [];
  let line = [];
  let width = 0;

  for (const word of words) {
    const w = textWidth(word.text, size, word.bold, word.mono);
    if (word.space) {
      if (line.length === 0) continue; // no arrancamos línea con espacio
      line.push(word);
      width += w;
      continue;
    }
    if (width + w > maxWidth && line.length > 0) {
      while (line.length && line[line.length - 1].space) {
        const last = line[line.length - 1];
        width -= textWidth(last.text, size, last.bold, last.mono);
        line.pop();
      }
      lines.push(line);
      line = [word];
      width = w;
    } else {
      line.push(word);
      width += w;
    }
  }
  if (line.length) {
    while (line.length && line[line.length - 1].space) line.pop();
    lines.push(line);
  }
  return lines.length ? lines : [[]];
}

// --- Documento -------------------------------------------------------------

const A4 = { width: 595.28, height: 841.89 };

export class PdfDoc {
  constructor(opts = {}) {
    this.page = opts.page || A4;
    this.margin = { top: 76, right: 64, bottom: 68, left: 64, ...(opts.margin || {}) };
    this.title = opts.title || '';
    this.author = opts.author || '';
    this.subject = opts.subject || '';
    this.keywords = opts.keywords || '';
    this.ink = opts.ink || [0.09, 0.11, 0.10];
    this.muted = opts.muted || [0.42, 0.46, 0.44];
    this.accent = opts.accent || [0.0, 0.68, 0.47];
    this.footerText = opts.footerText || '';

    this.pages = [];
    this.ops = null;
    this.y = 0;
    this.pageNumber = 0;
    this.newPage();
  }

  get contentWidth() {
    return this.page.width - this.margin.left - this.margin.right;
  }

  newPage() {
    this.ops = [];
    this.pages.push(this.ops);
    this.pageNumber = this.pages.length;
    this.y = this.page.height - this.margin.top;
    if (this.pageNumber > 1) this._pageFurniture();
  }

  _pageFurniture() {
    // Solo pie de página: el filete de acento lo pone cada encabezado.
    if (this.footerText) {
      this.textAt(this.footerText, this.margin.left, 42, { size: 8, color: this.muted });
    }
    const label = String(this.pageNumber);
    const w = textWidth(label, 8, false);
    this.textAt(label, this.page.width - this.margin.right - w, 42, { size: 8, color: this.muted });
  }

  /** Reserva vertical: salta de página si no caben `needed` puntos. */
  ensure(needed) {
    if (this.y - needed < this.margin.bottom) {
      this.newPage();
      return true;
    }
    return false;
  }

  space(pts) {
    this.y -= pts;
  }

  rect(x, y, w, h, color) {
    const [r, g, b] = color;
    this.ops.push(`${f(r)} ${f(g)} ${f(b)} rg`);
    this.ops.push(`${f(x)} ${f(y)} ${f(w)} ${f(h)} re f`);
  }

  /** Dibuja una cadena simple en coordenadas absolutas. */
  textAt(str, x, y, { size = 10, bold = false, mono = false, color = this.ink } = {}) {
    const [r, g, b] = color;
    this.ops.push('BT');
    this.ops.push(`${f(r)} ${f(g)} ${f(b)} rg`);
    this.ops.push(`/${fontKey({ bold, mono })} ${f(size)} Tf`);
    this.ops.push(`1 0 0 1 ${f(x)} ${f(y)} Tm`);
    this.ops.push(`(${pdfString(str)}) Tj`);
    this.ops.push('ET');
  }

  /** Dibuja una línea ya compuesta de runs. */
  _drawLine(line, x, y, size, color) {
    if (!line.length) return;
    const [r, g, b] = color;
    this.ops.push('BT');
    this.ops.push(`${f(r)} ${f(g)} ${f(b)} rg`);
    this.ops.push(`1 0 0 1 ${f(x)} ${f(y)} Tm`);
    let currentFont = null;
    for (const word of line) {
      const key = fontKey(word);
      if (key !== currentFont) {
        this.ops.push(`/${key} ${f(size)} Tf`);
        currentFont = key;
      }
      this.ops.push(`(${pdfString(word.text)}) Tj`);
    }
    this.ops.push('ET');
  }

  /**
   * Bloque de texto con ajuste automático de línea y salto de página.
   * Devuelve la altura consumida.
   */
  flow(runs, { size = 10.5, leading = 1.55, color = this.ink, x = null, width = null, indent = 0 } = {}) {
    const left = (x === null ? this.margin.left : x) + indent;
    const maxWidth = (width === null ? this.contentWidth : width) - indent;
    const lines = wrapRuns(runs, size, maxWidth);
    const lineHeight = size * leading;
    for (const line of lines) {
      this.ensure(lineHeight);
      this.y -= lineHeight;
      this._drawLine(line, left, this.y + lineHeight * 0.24, size, color);
    }
  }

  toBuffer() {
    const objects = [];
    const add = (body) => {
      objects.push(body);
      return objects.length; // números de objeto empiezan en 1
    };

    const fontRegular = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const fontBold = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const fontMono = add('<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>');

    const pagesId = objects.length + this.pages.length * 2 + 1;
    const pageIds = [];

    for (const ops of this.pages) {
      const stream = ops.join('\n');
      const contentId = add(
        `<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`
      );
      const pageId = add(
        `<< /Type /Page /Parent ${pagesId} 0 R ` +
          `/MediaBox [0 0 ${f(this.page.width)} ${f(this.page.height)}] ` +
          `/Resources << /Font << /FR ${fontRegular} 0 R /FB ${fontBold} 0 R /FM ${fontMono} 0 R >> >> ` +
          `/Contents ${contentId} 0 R >>`
      );
      pageIds.push(pageId);
    }

    const realPagesId = add(
      `<< /Type /Pages /Count ${pageIds.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] >>`
    );
    const catalogId = add(`<< /Type /Catalog /Pages ${realPagesId} 0 R >>`);
    const infoId = add(
      `<< /Title (${pdfString(this.title)}) /Author (${pdfString(this.author)}) ` +
        `/Subject (${pdfString(this.subject)}) /Keywords (${pdfString(this.keywords)}) ` +
        `/Creator (byduvan-lead-magnets) /Producer (byduvan-lead-magnets) >>`
    );

    // pagesId calculado a ojo puede desviarse; lo corregimos en el texto ya escrito.
    if (realPagesId !== pagesId) {
      for (let i = 0; i < objects.length; i++) {
        objects[i] = objects[i].replace(`/Parent ${pagesId} 0 R`, `/Parent ${realPagesId} 0 R`);
      }
    }

    let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
    const offsets = [0];
    for (let i = 0; i < objects.length; i++) {
      offsets.push(Buffer.byteLength(out, 'latin1'));
      out += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
    }
    const xrefOffset = Buffer.byteLength(out, 'latin1');
    out += `xref\n0 ${objects.length + 1}\n`;
    out += '0000000000 65535 f \n';
    for (let i = 1; i <= objects.length; i++) {
      out += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R /Info ${infoId} 0 R >>\n`;
    out += `startxref\n${xrefOffset}\n%%EOF\n`;

    return Buffer.from(out, 'latin1');
  }
}

function f(n) {
  return Number(n.toFixed(3)).toString();
}
