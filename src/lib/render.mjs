/**
 * Plantillas HTML del sitio. Cada pagina se arma con `layout(...)` +
 * el contenido especifico. La copia de interfaz fija (labels, botones
 * que no cambian entre recursos) vive aca; la copia por recurso viene
 * del JSON en content/lead-magnets.
 */

export function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

/** "Aquí está tu guía, {nombre}." -> partes antes/despues del placeholder. */
export function splitPlaceholder(text, placeholder = '{nombre}') {
  const idx = String(text).indexOf(placeholder);
  if (idx === -1) return [text, ''];
  return [text.slice(0, idx), text.slice(idx + placeholder.length)];
}

/** Resalta `accent` (si aparece) dentro de `headline` con el color de marca. */
function renderHeadline(headline, accent) {
  if (!accent) return esc(headline);
  const idx = String(headline).indexOf(accent);
  if (idx === -1) return esc(headline);
  const before = headline.slice(0, idx);
  const after = headline.slice(idx + accent.length);
  return `${esc(before)}<span class="accent-text">${esc(accent)}</span>${esc(after)}`;
}

const ICONS = {
  arrow: '<svg width="17" height="17" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  back: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M11 4L6 9l5 5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  check: '<svg width="17" height="17" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2.5 8.5L6 12l7.5-8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  download: '<svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 2v8m0 0L4.5 6.5M8 10l3.5-3.5M2.5 13h11" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  whatsapp: '<svg width="21" height="21" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 2.6c-4.1 0-7.4 3.3-7.4 7.4 0 1.4.4 2.7 1.1 3.8l-1.1 3.6 3.7-1.1c1.1.6 2.3.9 3.7.9 4.1 0 7.4-3.3 7.4-7.4S14.1 2.6 10 2.6z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M7.4 7.6c.2-.5.4-.5.6-.5h.5c.2 0 .4 0 .6.5l.6 1.4c.1.2 0 .4-.1.5l-.4.4c-.1.1-.2.3-.1.5.3.6 1 1.3 1.7 1.6.2.1.4 0 .5-.1l.4-.5c.1-.2.3-.2.5-.1l1.4.7c.2.1.3.3.3.5 0 .8-.6 1.3-1.3 1.3-2.4 0-5.2-2.8-5.2-5.2 0-.4.1-.8.1-1z" fill="currentColor"/></svg>',
};

function layout({ site, title, description, basePath, bodyClass = '', content }) {
  const asset = (p) => `${basePath}assets/${p}`;
  return `<!doctype html>
<html lang="${esc(site.lang || 'es')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=swap">
<link rel="stylesheet" href="${asset('site.css')}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:locale" content="${esc(site.locale || 'es_ES')}">
<meta name="theme-color" content="#080B0A">
</head>
<body class="${bodyClass}" style="--accent:${esc(site.brand?.accent || '#00E58A')};--accent-soft:${esc(site.brand?.accentSoft || '#7CFFC4')};--accent-ink:${esc(site.brand?.accentInk || '#04120C')}">
<div class="page">
${content}
</div>
<script src="${asset('site.js')}" defer></script>
</body>
</html>
`;
}

function topbarBrand(site) {
  return `<div class="topbar">
  <span class="topbar__brand">${esc(site.handle)}</span>
  <span class="topbar__tag">${esc(site.tagline)}</span>
</div>`;
}

function topbarBack(site, backHref) {
  return `<div class="topbar">
  <a class="topbar__back" href="${esc(backHref)}">${ICONS.back}<span>Recursos</span></a>
  <span class="topbar__brand">${esc(site.handle)}</span>
</div>`;
}

function footer(site) {
  return `<div class="footer">
  <p>${esc(site.handle)} · ${esc(site.tagline)}</p>
</div>`;
}

function thumbPattern(dashed = false) {
  const stroke = dashed ? '#2E3835' : 'var(--accent)';
  const opacityFor = (o) => (dashed ? 1 : o);
  return `<svg class="thumb-pattern__svg" viewBox="0 0 348 150" fill="none" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <circle cx="36" cy="128" r="5.5" fill="${stroke}"/>
  <path d="M36 90 A38 38 0 0 1 74 128" stroke="${stroke}" stroke-width="2" opacity="${opacityFor(0.95)}"/>
  <path d="M36 52 A76 76 0 0 1 112 128" stroke="${stroke}" stroke-width="1.75" opacity="${opacityFor(0.62)}"/>
  <path d="M36 14 A114 114 0 0 1 150 128" stroke="${stroke}" stroke-width="1.5" opacity="${opacityFor(0.4)}"/>
  <path d="M36 -24 A152 152 0 0 1 188 128" stroke="${stroke}" stroke-width="1.5" opacity="${opacityFor(0.25)}"/>
  <path d="M36 -62 A190 190 0 0 1 226 128" stroke="${stroke}" stroke-width="1.25" opacity="${opacityFor(0.15)}"/>
</svg>`;
}

function resourceEyebrow(magnet) {
  if (magnet.resource?.type === 'pdf' && magnet.resource._pageCount) {
    return `Guía PDF · ${magnet.resource._pageCount} página${magnet.resource._pageCount === 1 ? '' : 's'}`;
  }
  return 'Recurso gratis';
}

function magnetCard(magnet) {
  return `<a class="resource-tile" href="./${esc(magnet.slug)}/">
  <div class="thumb-pattern">
    ${thumbPattern(false)}
    ${magnet.featured ? `<span class="tag-badge"><span class="tag-badge__dot"></span>Nuevo</span>` : ''}
  </div>
  <div class="resource-tile__body">
    <span class="resource-tile__eyebrow">${esc(resourceEyebrow(magnet))}</span>
    <h2 class="resource-tile__title">${esc(magnet.title)}</h2>
    <p class="resource-tile__desc">${esc(magnet.shortDescription)}</p>
    <span class="btn btn--primary">${esc(magnet.cardCta)}${ICONS.arrow}</span>
  </div>
</a>`;
}

export function renderLibraryPage(site, magnets) {
  const bib = site.biblioteca || {};
  const cards = magnets.length
    ? magnets.map(magnetCard).join('\n')
    : `<p class="empty-state">${esc(bib.emptyState || 'Estoy preparando el proximo recurso.')}</p>`;

  const content = `${topbarBrand(site)}
<div class="hero">
  <span class="eyebrow">${esc(bib.eyebrow || 'Recursos gratis')}</span>
  <h1>${esc(bib.title)}</h1>
  <p>${esc(bib.subtitle || '')}</p>
</div>
<div class="tile-stack">
${cards}
</div>
<div class="closing">
  <div class="divider-mark"></div>
  <p class="closing__title">Cada mes subo uno nuevo.</p>
  <p class="closing__note">Los aviso primero por el canal de WhatsApp.</p>
</div>
${footer(site)}`;

  return layout({
    site,
    title: `${bib.title || site.tagline} · ${site.name}`,
    description: bib.subtitle || site.tagline,
    basePath: '',
    bodyClass: 'page--biblioteca',
    content,
  });
}

export function renderLandingPage(site, magnet) {
  const benefits = magnet.benefits.map((b) => `<li class="benefit">
  <span class="benefit__icon">${ICONS.arrow}</span>
  <p>${esc(b)}</p>
</li>`).join('\n');

  const content = `${topbarBack(site, '../')}
<div class="hero">
  <span class="eyebrow"><span class="eyebrow__dot"></span>${esc(magnet.eyebrow)}</span>
  <h1>${renderHeadline(magnet.headline, magnet.headlineAccent)}</h1>
  <p>${esc(magnet.subheadline)}</p>
</div>
<ul class="benefit-list">
${benefits}
</ul>
<div class="section">
  <form class="form-card" id="lead-form" data-slug="${esc(magnet.slug)}" data-id="${esc(magnet.id || magnet.slug)}" data-campaign="${esc(magnet.campaign || '')}" data-country-code="${esc(site.whatsapp?.defaultCountryCode || '')}" data-backend-endpoint="${esc(site.backend?.endpoint || '')}" data-backend-timeout="${esc(site.backend?.timeoutMs || 8000)}" novalidate>
    <h2>Te la mando ahora mismo.</h2>
    <div class="field">
      <label for="lead-nombre">Tu nombre</label>
      <input id="lead-nombre" name="nombre" type="text" autocomplete="given-name" placeholder="${esc(magnet.form.namePlaceholder)}" required>
    </div>
    <div class="field">
      <label for="lead-telefono">Tu WhatsApp</label>
      <div class="phone-input">
        <span class="phone-input__prefix">${esc(site.whatsapp?.defaultCountryCode || '+57')}</span>
        <input id="lead-telefono" name="telefono" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="${esc(magnet.form.phonePlaceholder)}" required>
      </div>
    </div>
    <button type="submit" class="btn btn--primary btn--block">
      <span class="btn__label">${esc(magnet.cta)}</span>
      <span class="btn__sending">${esc(magnet.form.sending)}</span>
      ${ICONS.arrow}
    </button>
    <p class="form-note">Te llega la guía al instante. Cero spam, y te sales cuando quieras.</p>
    <p class="form-error" hidden>Revisa tu nombre y tu WhatsApp antes de enviar.</p>
  </form>
</div>
<div class="proof">
  <div class="divider-mark"></div>
  <p class="proof__quote">${esc(magnet.proofLine)}</p>
  <p class="proof__author">${esc(site.name)} · ${esc(site.handle)}</p>
</div>
${footer(site)}`;

  return layout({
    site,
    title: `${magnet.title} · ${site.name}`,
    description: magnet.seo?.description || magnet.shortDescription,
    basePath: '../',
    bodyClass: 'page--landing',
    content,
  });
}

export function renderThanksPage(site, magnet) {
  const [titleBefore, titleAfter] = splitPlaceholder(magnet.thanks.title);
  const pdfMeta = magnet.resource?.type === 'pdf' && magnet.resource._pageCount
    ? `PDF · ${magnet.resource._pageCount} página${magnet.resource._pageCount === 1 ? '' : 's'}${magnet.resource._sizeKb ? ` · ${magnet.resource._sizeKb} KB` : ''}`
    : '';

  const waHref = site.whatsapp?.channelUrl || '#';

  const content = `${topbarBrand(site)}
<div class="hero hero--tight">
  <span class="eyebrow">${ICONS.check}${esc(magnet.thanks.eyebrow)}</span>
  <h1>${esc(titleBefore)}<span class="accent-text" data-js-nombre>amigo</span>${esc(titleAfter)}</h1>
  <p>${esc(magnet.thanks.body)}</p>
</div>
<div class="section">
  <div class="delivery-card">
    <div class="delivery-card__row">
      <div class="pdf-thumb" aria-hidden="true">
        <span class="pdf-thumb__bar"></span>
        <span class="pdf-thumb__line pdf-thumb__line--full"></span>
        <span class="pdf-thumb__line pdf-thumb__line--m"></span>
        <span class="pdf-thumb__line pdf-thumb__line--s"></span>
        <span class="pdf-thumb__rule"></span>
        <span class="pdf-thumb__line pdf-thumb__line--thin"></span>
        <span class="pdf-thumb__line pdf-thumb__line--thin"></span>
        <span class="pdf-thumb__line pdf-thumb__line--thin"></span>
        <span class="pdf-thumb__line pdf-thumb__line--thin pdf-thumb__line--s"></span>
      </div>
      <div class="delivery-card__meta">
        <h2>${esc(magnet.title)}</h2>
        <span>${esc(pdfMeta)}</span>
      </div>
    </div>
    <div class="delivery-card__actions">
      <a class="btn btn--primary btn--block" id="download-link" href="../../${esc(magnet.resource.file)}" download="${esc(magnet.resource.downloadName)}">
        ${ICONS.download}<span>${esc(magnet.resource.label)}</span>
      </a>
      <button type="button" class="btn btn--outline btn--block" data-toggle-reader data-toggle-label="Leerla aquí abajo" data-toggle-label-open="Ocultar la guía">Leerla aquí abajo</button>
    </div>
  </div>
  <div class="reader" data-reader hidden>
    <div class="reader__bar"><span>Vista previa</span></div>
    <iframe class="reader__frame" data-reader-frame title="${esc(magnet.title)}" src="" loading="lazy"></iframe>
  </div>
</div>
<div class="channel">
  <div class="channel__label">
    <span class="divider-mark divider-mark--inline"></span>
    <span>Y ahora lo importante</span>
  </div>
  <h2>Lo bueno lo mando primero por el canal.</h2>
  <p>Plantillas, herramientas nuevas y los casos reales que no publico en ningún otro lado.</p>
  <a class="btn btn--primary btn--block btn--tall" href="${esc(waHref)}" target="_blank" rel="noopener">
    ${ICONS.whatsapp}<span>${esc(magnet.thanks.whatsappCta)}</span>
  </a>
  <p class="channel__note">${esc(magnet.thanks.whatsappNote)}</p>
</div>
<div class="back-link">
  <a href="../../">Ver los demás recursos${ICONS.arrow}</a>
</div>`;

  return layout({
    site,
    title: `Listo · ${magnet.title}`,
    description: magnet.seo?.description || magnet.shortDescription,
    basePath: '../../',
    bodyClass: 'page--gracias',
    content,
  });
}
