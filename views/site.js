'use strict';
/* Lumo Teknoloji — sunucu tarafı sayfa üretimi (TR/EN, çok sayfalı).
   Tüm içerik kaçışlanır; markdown alanları views/md.js ile güvenli biçimde işlenir. */
const { LANGS, PATHS, url, t, UI } = require('./i18n');
const { md, esc, readMinutes } = require('./md');

const FX_KEYS = ['circuit', 'power', 'crosshair', 'reveal', 'signal', 'magnetic', 'esl'];
const color = (c, d) => (/^#[0-9a-f]{6}$/i.test(String(c || '')) ? c : d);
const pad = (n) => String(n).padStart(2, '0');
const media = (u) => {
  const v = String(u ?? '').trim();
  return /^(\/uploads\/[\w.-]+|https?:\/\/[^\s"'<>]+)$/i.test(v) ? esc(v) : '';
};
const visibleItems = (arr) => (Array.isArray(arr) ? arr.filter((x) => x && x.visible !== false) : []);
const lines = (s) => String(s ?? '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
const commas = (s) => String(s ?? '').split(',').map((x) => x.trim()).filter(Boolean);
const fmtDate = (iso, lang) => {
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toLocaleDateString(lang === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
};

/* ---------- ikonlar (çizgi) ---------- */
const ICONS = {
  chip: '<rect x="6" y="6" width="12" height="12" rx="1.5"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 2.5V6M15 2.5V6M9 18v3.5M15 18v3.5M2.5 9H6M2.5 15H6M18 9h3.5M18 15h3.5"/>',
  board: '<rect x="2.5" y="4.5" width="19" height="15" rx="1.5"/><circle cx="7" cy="9" r="1.4"/><circle cx="17" cy="15" r="1.4"/><path d="M8.4 9H13l2 2v2.6M7 10.4V15h4.5M15.6 15H13"/>',
  web: '<rect x="2.5" y="4" width="19" height="13" rx="1.5"/><path d="M8 21h8M12 17v4M9 9l-2 2 2 2M15 9l2 2-2 2"/>',
  erp: '<path d="M3.5 20V10M9.5 20V4M15.5 20v-7M21 20H2.5"/><circle cx="15.5" cy="8.5" r="2"/>',
  iot: '<path d="M5 12.5a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M2 9a14.5 14.5 0 0 1 20 0"/><circle cx="12" cy="19" r="1.2"/>',
  mobile: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18h2"/>',
  tag: '<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M6.5 9h6M6.5 12.5h3.5M14.5 13.5h3"/><path d="M14.5 9.5h3"/>',
  gateway: '<rect x="4" y="13" width="16" height="7" rx="1.5"/><path d="M8 16.5h.01M12 13V9M8.5 7a5 5 0 0 1 7 0M6 4.5a8.5 8.5 0 0 1 12 0"/>',
  panel: '<rect x="2.5" y="3.5" width="19" height="14" rx="1.5"/><path d="M2.5 7.5h19M8 21h8M12 17.5V21M6 11h5M6 14h3M14 11h4v3h-4z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
};
const icon = (name, cls = 'ic') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.chip}</svg>`;
const arrow = icon('arrow');

const MARK = '<svg class="logo-o" viewBox="0 0 40 52" aria-hidden="true"><path d="M28.6 19.7A15 15 0 1 1 11.4 19.7"/><line x1="20" y1="4" x2="20" y2="28" pathLength="1"/></svg>';
const POWER = (label) => `<button type="button" class="power" aria-label="${esc(label)}">
  <svg viewBox="-10 -10 220 230" aria-hidden="true">
    <circle class="dial" cx="100" cy="116" r="100" pathLength="120"/>
    <g class="knob"><circle cx="100" cy="16" r="4"/></g>
    <path class="ring" pathLength="1" d="M144.7 52.1A78 78 0 1 1 55.3 52.1"/>
    <line class="bar" pathLength="1" x1="100" y1="16" x2="100" y2="100"/>
  </svg>
</button>`;

/* e-kağıt raf etiketi görseli (CSS ile çizilir; fx.js fiyat değişimini canlandırır) */
const ESL_SAMPLES = {
  tr: [
    { name: 'Filtre Kahve 250 g', prices: ['189,90', '164,90'], unit: ['759,60 TL/KG', '659,60 TL/KG'], badge: 'KAMPANYA' },
    { name: 'Zeytinyağı 1 L', prices: ['429,90', '399,90'], unit: ['429,90 TL/L', '399,90 TL/L'], badge: 'İNDİRİM' },
    { name: 'Tam Buğday Ekmeği', prices: ['34,90', '29,90'], unit: ['69,80 TL/KG', '59,80 TL/KG'], badge: 'YENİ FİYAT' },
  ],
  en: [
    { name: 'Filter Coffee 250 g', prices: ['189.90', '164.90'], unit: ['759.60 TL/KG', '659.60 TL/KG'], badge: 'OFFER' },
    { name: 'Olive Oil 1 L', prices: ['429.90', '399.90'], unit: ['429.90 TL/L', '399.90 TL/L'], badge: 'SALE' },
    { name: 'Wholemeal Bread', prices: ['34.90', '29.90'], unit: ['69.80 TL/KG', '59.80 TL/KG'], badge: 'NEW PRICE' },
  ],
};
function eslTag(lang, i, size = 'm', tone = 'red', manual = false) {
  const s = ESL_SAMPLES[lang][i % 3];
  const [int, dec] = s.prices[0].split(/[,.]/);
  const sep = lang === 'en' ? '.' : ',';
  return `<div class="esl esl-${size} tone-${tone}"${manual ? ' data-manual' : ''} data-prices="${esc(s.prices.join('|'))}" data-units="${esc(s.unit.join('|'))}" data-sep="${sep}" aria-hidden="true">
  <div class="esl-screen">
    <div class="esl-top"><span class="esl-name">${esc(s.name)}</span><span class="esl-badge">${esc(s.badge)}</span></div>
    <div class="esl-price"><span class="cur">₺</span><b class="int">${esc(int)}</b><sup class="dec">${sep}${esc(dec)}</sup></div>
    <div class="esl-meta"><span class="unit">${esc(s.unit[0])}</span><span class="esl-bars"></span></div>
  </div>
  <i class="esl-led"></i>
</div>`;
}
function specValue(model, labels, lang) {
  const row = (model.specs || []).find((r) => labels.includes(t(r.label, 'tr')) || labels.includes(t(r.label, 'en')));
  return row ? t(row.value, lang) : '';
}
/* model kartı/sayfası için ekran oranında çizilmiş boş ekran */
function modelScreen(model, lang) {
  const m = /(\d+)\s*[×x]\s*(\d+)/.exec(specValue(model, ['Çözünürlük', 'Resolution'], lang) || '');
  const w = m ? +m[1] : 296; const h = m ? +m[2] : 128;
  return `<div class="model-screen" style="--r:${(w / h).toFixed(3)}"><div class="ms-in"><span class="ms-size">${esc(model.size || '')}</span><span class="ms-res">${w} × ${h}</span></div></div>`;
}

/* ========================================================================= */
function makeCtx(content, lang, opts = {}) {
  const c = content;
  const L = UI[lang];
  const T = (v) => t(v, lang);
  const e = (v) => esc(T(v));
  /* **vurgu** → turuncu, satır sonu → <br> */
  const rich = (v) => esc(T(v)).replace(/\*\*(.+?)\*\*/g, '<em class="hl">$1</em>').replace(/\r?\n/g, '<br>');
  const paras = (v) => String(T(v)).split(/\r?\n\s*\r?\n/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${esc(p).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\r?\n/g, '<br>')}</p>`).join('');
  /* bağlantı: "@services", "@products/lumo-paper", "@contact?konu=X" dile göre adrese çevrilir */
  const link = (h) => {
    const v = String(T(h) || '').trim();
    const m = /^@([a-z]+)((?:\/[\w-]+)*)(\?[^"'<>\s]*)?$/i.exec(v);
    if (m && PATHS[m[1]]) return esc(url(lang, m[1], ...m[2].split('/').filter(Boolean)) + (m[3] || ''));
    return /^(#|\/(?!\/)|https?:\/\/|mailto:|tel:)/i.test(v) ? esc(v) : '#';
  };
  const U = (key, ...rest) => esc(url(lang, key, ...rest));
  return { c, lang, L, T, e, rich, paras, link, U, preview: Boolean(opts.preview), query: opts.query || {}, origin: opts.origin || '' };
}

function logo(x, cls = '') {
  const img = media(x.c.site.logo);
  if (img) return `<img class="logo-img ${cls}" src="${img}" alt="${esc(x.c.site.name)}">`;
  return `<span class="logo-word ${cls}">Lum${MARK}</span>`;
}
const enabledLangs = (c) => LANGS.filter((l) => l === 'tr' || !c.languages || c.languages[l] !== false);
const hasRefs = (c) => visibleItems(c.references && c.references.logos).length + visibleItems(c.references && c.references.testimonials).length > 0;

/* menüde görünecek öğeler */
function navItems(x) {
  const c = x.c;
  const has = { services: visibleItems(c.services).length, products: visibleItems(c.products).length, projects: visibleItems(c.projects).length, references: hasRefs(c), blog: visibleItems(c.posts).length };
  return visibleItems(c.nav).filter((n) => !n.page || !(n.page in has) || has[n.page]).map((n) => {
    const item = { label: x.T(n.label) || (n.page ? x.L[n.page] : ''), href: n.page ? url(x.lang, n.page) : null, rawHref: n.href, page: n.page, children: [] };
    if (n.page === 'services') item.children = visibleItems(c.services).map((s) => ({ label: x.T(s.title), href: url(x.lang, 'services', s.slug), sub: x.T(s.summary) }));
    if (n.page === 'products') item.children = visibleItems(c.products).map((p) => ({ label: x.T(p.name), href: url(x.lang, 'products', p.slug), sub: x.T(p.category) }));
    return item;
  });
}
const navHref = (x, n) => (n.href ? esc(n.href) : x.link(n.rawHref));

function layout(x, { title, description, body, alt, current, image }) {
  const c = x.c;
  const th = c.theme || {};
  const accent = color(th.accent, '#ea580c'); const ink = color(th.ink, '#1c1917'); const soft = color(th.soft, '#f5f5f4');
  const fav = media(c.site.favicon) || '/favicon.svg';
  const langs = enabledLangs(c);
  const other = langs.find((l) => l !== x.lang);
  const altHref = other && alt ? alt(other) : null;
  const siteName = c.site.name || 'Lumo Teknoloji';
  const fullTitle = title ? (String(title).includes(siteName) ? title : `${title} | ${siteName}`) : x.T(c.seo.title) || siteName;
  const desc = String(description || x.T(c.seo.description)).replace(/\s+/g, ' ').slice(0, 300);
  const nav = navItems(x);
  const fx = FX_KEYS.filter((k) => !c.effects || c.effects[k] !== false).join(' ');
  const social = [['linkedin', 'LinkedIn'], ['instagram', 'Instagram'], ['github', 'GitHub'], ['youtube', 'YouTube']].filter(([k]) => c.site[k]);
  const hreflang = alt ? langs.map((l) => `<link rel="alternate" hreflang="${l}" href="${esc(x.origin + alt(l))}">`).join('') : '';
  const tel = String(c.site.phone || '').replace(/[^\d+]/g, '');
  const services = visibleItems(c.services); const products = visibleItems(c.products);

  return `<!DOCTYPE html>
<html lang="${x.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
${image ? `<meta property="og:image" content="${esc(x.origin)}${image}">` : ''}
${alt ? `<link rel="canonical" href="${esc(x.origin + alt(x.lang))}">` : ''}${hreflang}
<meta name="theme-color" content="${ink}">
<script>document.documentElement.classList.add('js')</script>
<link rel="icon" href="${fav}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700&family=Manrope:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/site.css?v=11">
<style>:root{--accent:${accent};--ink:${ink};--soft:${soft}}</style>
</head>
<body${x.preview ? ' class="is-preview"' : ''} data-fx="${fx}" data-lang="${x.lang}">
<a class="skip" href="#main">${x.lang === 'en' ? 'Skip to content' : 'İçeriğe geç'}</a>
<header class="nav" id="nav">
  <div class="wrap nav-inner">
    <a href="${x.U('home')}" class="brand" aria-label="${esc(siteName)}">${logo(x)}</a>
    <nav class="nav-links" id="navLinks" aria-label="${esc(x.L.menu)}">
      ${nav.map((n) => n.children.length
        ? `<div class="dd${current === n.page ? ' on' : ''}"><a href="${navHref(x, n)}" class="dd-top">${esc(n.label)}<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg></a>
            <div class="dd-menu"><div class="dd-inner">${n.children.map((ch) => `<a href="${esc(ch.href)}"><strong>${esc(ch.label)}</strong>${ch.sub ? `<span>${esc(ch.sub)}</span>` : ''}</a>`).join('')}</div></div></div>`
        : `<a href="${navHref(x, n)}"${current && current === n.page ? ' class="on" aria-current="page"' : ''}>${esc(n.label)}</a>`).join('')}
      ${altHref ? `<a class="lang" href="${esc(altHref)}" hreflang="${other}" lang="${other}" title="${esc(UI[other].langName)}">${other.toUpperCase()}</a>` : ''}
      ${x.T(c.header.ctaLabel) ? `<a href="${x.link(c.header.ctaHref)}" class="btn btn-primary btn-sm">${x.e(c.header.ctaLabel)}</a>` : ''}
    </nav>
    <button class="nav-toggle" id="navToggle" aria-label="${esc(x.L.openMenu)}" data-close="${esc(x.L.closeMenu)}" data-open="${esc(x.L.openMenu)}" aria-expanded="false"><span></span><span></span></button>
  </div>
</header>
<main id="main">
${body}
</main>
<footer class="footer">
  <div class="wrap footer-top">
    <div class="footer-brand">
      ${logo(x)}
      ${c.site.tagline ? `<span class="tagline">${x.e(c.site.tagline)}</span>` : ''}
      <p>${x.e(c.footer.text)}</p>
      ${social.length ? `<div class="footer-social">${social.map(([k, l]) => `<a href="${x.link(c.site[k])}" target="_blank" rel="noopener">${l}</a>`).join('')}</div>` : ''}
    </div>
    ${services.length ? `<div class="footer-col"><h2>${esc(x.L.services)}</h2>${services.map((s) => `<a href="${x.U('services', s.slug)}">${x.e(s.title)}</a>`).join('')}</div>` : ''}
    <div class="footer-col"><h2>${esc(siteName)}</h2>
      ${products.map((p) => `<a href="${x.U('products', p.slug)}">${esc(p.name)}</a>`).join('')}
      ${nav.filter((n) => !['services', 'products'].includes(n.page)).map((n) => `<a href="${navHref(x, n)}">${esc(n.label)}</a>`).join('')}
    </div>
    <div class="footer-col"><h2>${esc(x.L.contact)}</h2>
      ${c.site.email ? `<a href="mailto:${esc(c.site.email)}">${esc(c.site.email)}</a>` : ''}
      ${c.site.phone ? `<a href="tel:${esc(tel)}">${esc(c.site.phone)}</a>` : ''}
      ${x.T(c.site.address) ? `<p>${x.rich(c.site.address)}</p>` : ''}
    </div>
  </div>
  <div class="wrap footer-bottom">
    <span>© ${new Date().getFullYear()} ${x.e(c.footer.copyright)}</span>
    <span class="legal"><a href="${x.U('kvkk')}">${esc(x.L.kvkk)}</a><a href="${x.U('cookies')}">${esc(x.L.cookies)}</a></span>
    <a href="#main" class="to-top" aria-label="${esc(x.L.toTop)}">↑</a>
  </div>
</footer>
<script src="/js/site.js?v=11"></script>
<script src="/js/fx.js?v=11"></script>
</body>
</html>`;
}

/* ---------- ortak parçalar ---------- */
function crumbs(x, trail) {
  return `<nav class="crumbs" aria-label="${esc(x.L.breadcrumb)}"><a href="${x.U('home')}">${esc(x.L.home)}</a>${trail.map(([label, href]) => href ? `<span>/</span><a href="${esc(href)}">${esc(label)}</a>` : `<span>/</span><span aria-current="page">${esc(label)}</span>`).join('')}</nav>`;
}
function pageHero(x, { trail, label, title, text, extra = '', cls = '' }) {
  return `<section class="hero page-hero ${cls}"><div class="wrap">
  ${crumbs(x, trail)}
  ${label ? `<p class="sec-label">${esc(label)}</p>` : ''}
  <h1>${title}</h1>
  ${text ? `<p class="lead">${text}</p>` : ''}
  ${extra}
</div></section>`;
}
function head(x, sec) {
  return `<header class="sec-head">
    <div>${x.T(sec.label) ? `<p class="sec-label">${x.e(sec.label)}</p>` : ''}<h2>${x.rich(sec.title)}</h2></div>
    ${x.T(sec.text) ? `<div class="sec-intro">${x.paras(sec.text)}</div>` : ''}
  </header>`;
}
const simpleHead = (label, title) => `<header class="sec-head"><div>${label ? `<p class="sec-label">${esc(label)}</p>` : ''}<h2>${title}</h2></div></header>`;
function ctaBand(x) {
  const s = x.c.home.cta || {};
  if (s.visible === false) return '';
  return `<section class="cta-band"><div class="wrap cta-inner">
  <div><h2>${x.rich(s.title)}</h2>${x.T(s.text) ? `<p>${x.e(s.text)}</p>` : ''}</div>
  <div class="cta-actions">
    ${x.T(s.primaryLabel) ? `<a href="${x.link(s.primaryHref)}" class="btn btn-primary">${x.e(s.primaryLabel)} ${arrow}</a>` : ''}
    ${x.T(s.secondaryLabel) ? `<a href="${x.link(s.secondaryHref)}" class="btn btn-line">${x.e(s.secondaryLabel)}</a>` : ''}
  </div>
</div></section>`;
}
function faqList(x, items) {
  const list = visibleItems(items);
  if (!list.length) return '';
  return `<div class="faq">${list.map((f) => `<details class="faq-item reveal"><summary>${x.e(f.q)}<span class="faq-ic">${icon('plus')}</span></summary><div class="faq-a">${md(x.T(f.a))}</div></details>`).join('')}</div>`;
}
function serviceRows(x, list) {
  return `<div class="svc-list">${list.map((it, i) => `<a class="svc reveal" href="${x.U('services', it.slug)}">
      <span class="svc-no">${pad(i + 1)}</span>
      <h3>${x.e(it.title)}</h3>
      <p>${x.e(it.summary)}</p>
      <span class="svc-more">${esc(x.L.details)} ${arrow}</span>
    </a>`).join('')}</div>`;
}
function projectCards(x, list) {
  return `<div class="cards">${list.map((p) => {
    const img = media(p.image);
    return `<a class="card reveal" href="${x.U('projects', p.slug)}">
      <div class="card-media${img ? '' : ' empty'}">${img ? `<img src="${img}" alt="" loading="lazy">` : `<span>${x.e(p.sector)}</span>`}</div>
      <div class="card-body"><p class="card-meta">${x.e(p.sector)}${p.year ? ` · ${esc(p.year)}` : ''}</p><h3>${x.e(p.title)}</h3><p>${x.e(p.summary)}</p></div>
    </a>`;
  }).join('')}</div>`;
}
function postCards(x, list) {
  return `<div class="cards">${list.map((p) => {
    const img = media(p.image);
    return `<a class="card post-card reveal" href="${x.U('blog', p.slug)}">
      ${img ? `<div class="card-media"><img src="${img}" alt="" loading="lazy"></div>` : ''}
      <div class="card-body"><p class="card-meta">${x.e(p.category)} · ${esc(fmtDate(p.date, x.lang))}</p><h3>${x.e(p.title)}</h3><p>${x.e(p.excerpt)}</p><span class="card-more">${esc(x.L.readMore)} ${arrow}</span></div>
    </a>`;
  }).join('')}</div>`;
}
const sortedPosts = (c) => visibleItems(c.posts).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
function logoWall(x, logos) {
  return `<div class="logo-wall">${logos.map((l) => {
    const img = media(l.logo);
    const inner = img ? `<img src="${img}" alt="${esc(l.name)}" loading="lazy">` : `<span>${esc(l.name)}</span>`;
    return l.url ? `<a class="logo-cell" href="${x.link(l.url)}" target="_blank" rel="noopener">${inner}</a>` : `<div class="logo-cell">${inner}</div>`;
  }).join('')}</div>`;
}

/* ========================= ANA SAYFA ========================= */
const HOME = {
  hero(x) {
    const s = x.c.home.hero; const img = media(s.image);
    const items = visibleItems(x.c.services);
    return `<section class="hero home-hero" id="top">
  <div class="wrap hero-inner">
    <div class="hero-text">
      <h1>${x.rich(s.title)}</h1>
      <p class="lead">${x.rich(s.text)}</p>
      <div class="hero-cta">
        ${x.T(s.primaryLabel) ? `<a href="${x.link(s.primaryHref)}" class="btn btn-primary">${x.e(s.primaryLabel)} ${arrow}</a>` : ''}
        ${x.T(s.secondaryLabel) ? `<a href="${x.link(s.secondaryHref)}" class="btn btn-line">${x.e(s.secondaryLabel)}</a>` : ''}
      </div>
    </div>
    <div class="hero-art${img ? ' has-img' : ''}">${img ? `<img src="${img}" alt="">` : POWER(x.lang === 'en' ? 'Power button' : 'Güç düğmesi')}</div>
  </div>
  ${s.showIndex !== false && items.length ? `<div class="wrap"><ol class="hero-index">${items.slice(0, 6).map((it, i) =>
    `<li><a href="${x.U('services', it.slug)}"><span>${pad(i + 1)}</span>${x.e(it.title)}</a></li>`).join('')}</ol></div>` : ''}
</section>`;
  },
  services(x) {
    const s = x.c.home.services; const list = visibleItems(x.c.services);
    if (!list.length) return '';
    return `<section class="section"><div class="wrap">${head(x, s)}${serviceRows(x, list)}
      <p class="more-link"><a href="${x.U('services')}">${esc(x.L.allServices)} ${arrow}</a></p></div></section>`;
  },
  product(x) {
    const s = x.c.home.product;
    const p = visibleItems(x.c.products).find((q) => q.slug === s.slug) || visibleItems(x.c.products)[0];
    if (!p) return '';
    return `<section class="section soft spotlight"><div class="wrap spot">
  <div class="spot-text">
    ${x.T(s.label) ? `<p class="sec-label">${x.e(s.label)}</p>` : ''}
    <h2>${x.rich(s.title)}</h2>
    ${x.paras(s.text)}
    ${lines(x.T(s.points)).length ? `<ul class="checks">${lines(x.T(s.points)).map((l) => `<li>${icon('check')}${esc(l)}</li>`).join('')}</ul>` : ''}
    ${connectivity(x, p) ? `<div class="conn-chips">${[p.connectivity.remote, p.connectivity.nfc].filter((b) => b && x.T(b.label)).map((b, i) => `<a href="${x.U('products', p.slug)}#haberlesme"><i class="cc-ic cc-${i ? 'nfc' : 'rf'}"></i>${x.e(b.label)}</a>`).join('')}</div>` : ''}
    <div class="hero-cta">
      <a href="${x.U('products', p.slug)}" class="btn btn-primary">${esc(p.name)} ${arrow}</a>
      <a href="${x.U('contact')}?konu=${encodeURIComponent(p.name)}" class="btn btn-ghost">${esc(x.L.requestDemo)}</a>
    </div>
  </div>
  <div class="spot-art">${eslTag(x.lang, 0, 'l', 'red')}${eslTag(x.lang, 1, 'm', 'yellow')}${eslTag(x.lang, 2, 's', 'red')}</div>
</div></section>`;
  },
  why(x) {
    const s = x.c.home.why;
    return `<section class="section dark" id="neden"><div class="wrap why">
  <div class="why-text">${x.T(s.label) ? `<p class="sec-label">${x.e(s.label)}</p>` : ''}<h2>${x.rich(s.title)}</h2>${x.paras(s.text)}</div>
  <div class="why-grid">${visibleItems(s.items).map((it) => `<div class="why-item reveal"><h3>${x.e(it.title)}</h3><p>${x.e(it.text)}</p></div>`).join('')}</div>
</div></section>`;
  },
  process(x) {
    const s = x.c.home.process;
    return `<section class="section"><div class="wrap">${head(x, s)}
  <ol class="steps">${visibleItems(s.steps).map((it, i) => `<li class="step reveal"><span class="step-no">${x.lang === 'en' ? 'Step' : 'Adım'} ${pad(i + 1)}</span><h3>${x.e(it.title)}</h3><p>${x.e(it.text)}</p></li>`).join('')}</ol>
</div></section>`;
  },
  projects(x) {
    const s = x.c.home.projects; const list = visibleItems(x.c.projects);
    if (!list.length) return '';
    return `<section class="section soft"><div class="wrap">${head(x, s)}${projectCards(x, list.slice(0, 3))}
      <p class="more-link"><a href="${x.U('projects')}">${esc(x.L.allProjects)} ${arrow}</a></p></div></section>`;
  },
  references(x) {
    const s = x.c.home.references; const logos = visibleItems(x.c.references.logos);
    if (!logos.length) return '';
    return `<section class="section refs-band"><div class="wrap">${head(x, s)}${logoWall(x, logos.slice(0, 12))}
      <p class="more-link"><a href="${x.U('references')}">${esc(x.L.references)} ${arrow}</a></p></div></section>`;
  },
  blog(x) {
    const s = x.c.home.blog; const list = sortedPosts(x.c);
    if (!list.length) return '';
    return `<section class="section"><div class="wrap">${head(x, s)}${postCards(x, list.slice(0, 3))}
      <p class="more-link"><a href="${x.U('blog')}">${esc(x.L.allPosts)} ${arrow}</a></p></div></section>`;
  },
  cta: (x) => ctaBand(x),
};
const HOME_IDS = Object.keys(HOME);

function renderHome(x) {
  const h = x.c.home;
  const order = (Array.isArray(h.order) ? h.order : HOME_IDS).filter((k) => HOME[k]);
  HOME_IDS.forEach((k) => { if (!order.includes(k)) order.push(k); });
  const body = order.filter((k) => h[k] && h[k].visible !== false).map((k) => HOME[k](x)).join('\n');
  const org = { '@context': 'https://schema.org', '@type': 'Organization', name: x.c.site.name, url: x.origin + url(x.lang, 'home'), email: x.c.site.email || undefined, telephone: x.c.site.phone || undefined };
  return layout(x, { body: body + `<script type="application/ld+json">${JSON.stringify(org).replace(/</g, '\\u003c')}</script>`, alt: (l) => url(l, 'home'), current: 'home' });
}

/* ========================= HİZMETLER ========================= */
function renderServices(x) {
  const pg = x.c.pages.services; const list = visibleItems(x.c.services);
  if (!list.length) return null;
  const body = pageHero(x, { trail: [[x.L.services]], label: x.T(pg.label), title: x.rich(pg.title), text: x.e(pg.text) })
    + `<section class="section"><div class="wrap">
      <div class="svc-grid">${list.map((s, i) => `<a class="svc-card reveal" href="${x.U('services', s.slug)}">
        <span class="svc-top"><span class="svc-ic">${icon(s.icon)}</span><span class="svc-no">${pad(i + 1)}</span></span>
        <h2>${x.e(s.title)}</h2><p>${x.e(s.summary)}</p>
        <ul class="tags">${commas(s.tech).slice(0, 5).map((tg) => `<li>${esc(tg)}</li>`).join('')}</ul>
        <span class="card-more">${esc(x.L.details)} ${arrow}</span></a>`).join('')}</div>
    </div></section>` + ctaBand(x);
  return layout(x, { title: x.L.services, description: x.T(pg.text), body, alt: (l) => url(l, 'services'), current: 'services' });
}

function renderService(x, slug) {
  const s = visibleItems(x.c.services).find((v) => v.slug === slug);
  if (!s) return null;
  const others = visibleItems(x.c.services).filter((v) => v !== s);
  const projects = visibleItems(x.c.projects).filter((p) => Array.isArray(p.services) && p.services.includes(s.slug));
  const deliver = lines(x.T(s.deliverables));
  const body = pageHero(x, { trail: [[x.L.services, url(x.lang, 'services')], [x.T(s.title)]], label: x.L.services, title: x.e(s.title), text: x.e(s.summary),
    extra: `<div class="hero-cta"><a class="btn btn-primary" href="${x.U('contact')}?konu=${encodeURIComponent(x.T(s.title))}">${esc(x.L.requestQuote)} ${arrow}</a></div>` })
    + `<section class="section"><div class="wrap detail">
      <div class="detail-main prose">${media(s.image) ? `<img class="case-img" src="${media(s.image)}" alt="">` : ''}${md(x.T(s.intro))}</div>
      <aside class="detail-side">
        ${deliver.length ? `<div class="side-box"><h2>${esc(x.L.deliverables)}</h2><ul class="checks">${deliver.map((d) => `<li>${icon('check')}${esc(d)}</li>`).join('')}</ul></div>` : ''}
        ${commas(s.tech).length ? `<div class="side-box"><h2>${esc(x.L.techStack)}</h2><ul class="tags">${commas(s.tech).map((tg) => `<li>${esc(tg)}</li>`).join('')}</ul></div>` : ''}
      </aside>
    </div></section>
    ${visibleItems(s.features).length ? `<section class="section soft"><div class="wrap">${simpleHead(x.L.whatWeDo, x.e(s.title))}
      <div class="feat-grid">${visibleItems(s.features).map((f, i) => `<div class="feat reveal"><span class="feat-no">${pad(i + 1)}</span><h3>${x.e(f.title)}</h3><p>${x.e(f.text)}</p></div>`).join('')}</div>
    </div></section>` : ''}
    ${visibleItems(s.useCases).length ? `<section class="section"><div class="wrap">${simpleHead(x.L.useCases, esc(x.lang === 'en' ? 'Where it is applied' : 'Nerelerde kullanılır?'))}
      <div class="uc-grid">${visibleItems(s.useCases).map((u) => `<div class="uc reveal"><h3>${x.e(u.title)}</h3><p>${x.e(u.text)}</p></div>`).join('')}</div>
    </div></section>` : ''}
    ${projects.length ? `<section class="section soft"><div class="wrap">${simpleHead(x.L.projects, esc(x.L.relatedProjects))}${projectCards(x, projects)}</div></section>` : ''}
    ${visibleItems(s.faq).length ? `<section class="section"><div class="wrap narrow">${simpleHead(x.lang === 'en' ? 'FAQ' : 'SSS', esc(x.L.faq))}${faqList(x, s.faq)}</div></section>` : ''}
    ${others.length ? `<section class="section soft"><div class="wrap">${simpleHead(x.L.services, esc(x.L.otherServices))}${serviceRows(x, others)}</div></section>` : ''}
    ${ctaBand(x)}`;
  return layout(x, { title: x.T(s.seo && s.seo.title) || x.T(s.title), description: x.T(s.seo && s.seo.description) || x.T(s.summary), body, alt: (l) => url(l, 'services', s.slug), current: 'services', image: media(s.image) });
}

/* ========================= ÜRÜNLER ========================= */
function renderProducts(x) {
  const pg = x.c.pages.products; const list = visibleItems(x.c.products);
  if (!list.length) return null;
  const body = pageHero(x, { trail: [[x.L.products]], label: x.T(pg.label), title: x.rich(pg.title), text: x.e(pg.text) })
    + `<section class="section"><div class="wrap">${list.map((p) => `<a class="prod-row reveal" href="${x.U('products', p.slug)}">
        <div class="prod-art">${media(p.image) ? `<img src="${media(p.image)}" alt="">` : eslTag(x.lang, 0, 'm', 'red')}</div>
        <div><p class="sec-label">${x.e(p.category)}</p><h2>${esc(p.name)}</h2><p class="lead-dark">${x.rich(p.tagline)}</p><p>${x.e(p.summary)}</p>
        <span class="card-more">${esc(x.L.details)} ${arrow}</span></div></a>`).join('')}</div></section>` + ctaBand(x);
  return layout(x, { title: x.L.products, description: x.T(pg.text), body, alt: (l) => url(l, 'products'), current: 'products' });
}

function specTable(x, rows) {
  const groups = [];
  visibleItems(rows).forEach((r) => {
    if (!x.T(r.value)) return;
    const g = x.T(r.group) || '';
    let grp = groups.find((q) => q.name === g);
    if (!grp) { grp = { name: g, rows: [] }; groups.push(grp); }
    grp.rows.push(r);
  });
  if (!groups.length) return '';
  return `<div class="spec">${groups.map((g) => `<div class="spec-group">${g.name ? `<h3>${esc(g.name)}</h3>` : ''}<dl>${g.rows.map((r) => `<div><dt>${x.e(r.label)}</dt><dd>${x.rich(r.value)}</dd></div>`).join('')}</dl></div>`).join('')}</div>`;
}
function modelCards(x, p, list) {
  return `<div class="model-grid">${list.map((m) => `<a class="model-card reveal" href="${x.U('products', p.slug, m.slug)}">
      <div class="model-art">${media(m.image) ? `<img src="${media(m.image)}" alt="" loading="lazy">` : modelScreen(m, x.lang)}</div>
      <h3>${esc(m.name)}</h3>
      <dl><div><dt>${esc(x.L.resolution)}</dt><dd>${esc(specValue(m, ['Çözünürlük', 'Resolution'], x.lang) || '—')}</dd></div>
      <div><dt>${esc(x.L.colors)}</dt><dd>${esc(specValue(m, ['Ekran renkleri', 'Display colours', 'Display colors', 'Screen colours', 'Screen colors'], x.lang) || '—')}</dd></div></dl>
      <span class="card-more">${esc(x.L.modelDetail)} ${arrow}</span></a>`).join('')}</div>`;
}

/* Haberleşme: uzaktan (gateway + radyo) ve NFC — iki canlı sahne (fx.js "esl" efekti oynatır) */
const PANEL_SVG = '<svg viewBox="0 0 64 48" aria-hidden="true"><rect x="3" y="3" width="58" height="36" rx="3"/><path d="M3 11h58M22 45h20M32 39v6"/><rect x="9" y="17" width="20" height="16"/><path d="M34 18h20M34 24h14M34 30h17"/></svg>';
const GATEWAY_SVG = '<svg viewBox="0 0 64 48" aria-hidden="true"><rect x="6" y="22" width="52" height="20" rx="3"/><path d="M20 22V8M44 22V8"/><circle cx="16" cy="32" r="2.5"/><path d="M26 32h22"/></svg>';
function connectivity(x, p) {
  const k = p.connectivity;
  if (!k || k.visible === false || (!x.T(k.title) && !x.T(k.remote && k.remote.title))) return '';
  const r = k.remote || {}; const n = k.nfc || {};
  const s = ESL_SAMPLES[x.lang][0];
  const body = (b) => `<div class="conn-body">
      ${x.T(b.label) ? `<p class="conn-label">${x.e(b.label)}</p>` : ''}
      <h3>${x.e(b.title)}</h3>
      ${x.paras(b.text)}
      ${lines(x.T(b.points)).length ? `<ul class="checks">${lines(x.T(b.points)).map((l) => `<li>${icon('check')}${esc(l)}</li>`).join('')}</ul>` : ''}
    </div>`;
  return `<section class="section dark conn" id="haberlesme"><div class="wrap">
  <header class="sec-head">
    <div>${x.T(k.label) ? `<p class="sec-label">${x.e(k.label)}</p>` : ''}<h2>${x.rich(k.title)}</h2></div>
    ${x.T(k.text) ? `<div class="sec-intro">${x.paras(k.text)}</div>` : ''}
  </header>
  <div class="conn-grid">
    <article class="conn-card">
      <div class="scene scene-rf" data-scene="rf" aria-hidden="true">
        <div class="sc-grid"></div>
        <div class="node node-panel">${PANEL_SVG}<span>Lumo Panel</span></div>
        <div class="rf-link"><i class="pkt"></i><i class="pkt p2"></i></div>
        <div class="node node-gw">${GATEWAY_SVG}<span>Gateway</span><i class="gw-led"></i></div>
        <div class="waves"><i></i><i></i><i></i></div>
        <div class="shelf">${[0, 1, 2].map((i) => eslTag(x.lang, i, 'xs', i === 1 ? 'yellow' : 'red', true)).join('')}<span class="rail"></span></div>
        <span class="sc-chip">${x.e(r.chip) || '2.4 GHz'}</span>
      </div>
      ${body(r)}
    </article>
    <article class="conn-card">
      <div class="scene scene-nfc" data-scene="nfc" aria-hidden="true">
        <div class="sc-grid"></div>
        <div class="nfc-target">${eslTag(x.lang, 0, 'm', 'red', true)}</div>
        <div class="nfc-field"><i></i><i></i><i></i></div>
        <div class="phone"><div class="phone-in">
          <div class="ps ps-idle"><svg viewBox="0 0 24 24"><path d="M6 8.5a6 6 0 0 1 0 7M9.5 6a10 10 0 0 1 0 12M13 3.5a14 14 0 0 1 0 17"/></svg><span>${esc(x.L.nfcHold)}</span></div>
          <div class="ps ps-ok"><b>${icon('check')}${esc(x.L.nfcRead)}</b><span class="ps-name">${esc(s.name)}</span><span class="ps-price">₺${esc(s.prices[1])}</span><span class="ps-id">ID · LP-29-04A7</span></div>
        </div></div>
        <span class="sc-chip">${x.e(n.chip) || 'NFC · 13.56 MHz'}</span>
      </div>
      ${body(n)}
    </article>
  </div>
</div></section>`;
}

function renderProduct(x, slug) {
  const p = visibleItems(x.c.products).find((v) => v.slug === slug);
  if (!p) return null;
  const topic = encodeURIComponent(p.name);
  const models = visibleItems(p.models);
  const L = x.lang === 'en';
  const sec = (id, label, title, inner, cls = '') => inner ? `<section class="section ${cls}" id="${id}"><div class="wrap">${simpleHead(label, title)}${inner}</div></section>` : '';
  const body = `<section class="hero page-hero product-hero"><div class="wrap prod-hero">
    <div>${crumbs(x, [[x.L.products, url(x.lang, 'products')], [p.name]])}
      <p class="sec-label">${x.e(p.category)}</p><h1>${esc(p.name)}</h1><p class="lead">${x.rich(p.tagline)}</p><p class="lead small">${x.e(p.summary)}</p>
      <div class="hero-cta"><a class="btn btn-primary" href="${x.U('contact')}?konu=${topic}">${esc(x.L.requestDemo)} ${arrow}</a>${models.length ? `<a class="btn btn-line" href="#modeller">${esc(x.L.viewModels)}</a>` : ''}</div>
    </div>
    <div class="prod-hero-art">${media(p.image) ? `<img src="${media(p.image)}" alt="">` : eslTag(x.lang, 0, 'l', 'red') + eslTag(x.lang, 1, 'm', 'yellow') + eslTag(x.lang, 2, 's', 'red')}</div>
  </div></section>
  <nav class="subnav" aria-label="${esc(p.name)}"><div class="wrap">
    <a href="#bilesenler">${esc(x.L.components)}</a>${connectivity(x, p) ? `<a href="#haberlesme">${esc(x.L.connectivity)}</a>` : ''}<a href="#nasil-calisir">${esc(x.L.howItWorks)}</a><a href="#ozellikler">${esc(x.L.features)}</a>${models.length ? `<a href="#modeller">${esc(x.L.models)}</a>` : ''}<a href="#sektorler">${esc(x.L.sectors)}</a><a href="#entegrasyon">${esc(x.L.integrations)}</a><a href="#teknik">${esc(x.L.specs)}</a>${visibleItems(p.faq).length ? `<a href="#sss">${L ? 'FAQ' : 'SSS'}</a>` : ''}
  </div></nav>
  <section class="section"><div class="wrap detail">
    <div class="detail-main prose">${md(x.T(p.intro))}</div>
    <aside class="detail-side"><div class="hl-list">${visibleItems(p.highlights).map((h) => `<div class="hl-item reveal">${icon('check')}<div><h3>${x.e(h.title)}</h3><p>${x.e(h.text)}</p></div></div>`).join('')}</div></aside>
  </div></section>
  ${sec('bilesenler', x.L.components, esc(L ? 'Three parts, one system' : 'Üç parça, tek sistem'),
    visibleItems(p.components).length ? `<div class="comp-grid">${visibleItems(p.components).map((cp, i) => `<div class="comp reveal">${media(cp.image) ? `<img src="${media(cp.image)}" alt="" loading="lazy">` : `<span class="comp-ic">${icon(['tag', 'gateway', 'panel'][i] || 'chip')}</span>`}<h3>${x.e(cp.title)}</h3><p>${x.e(cp.text)}</p></div>`).join('')}</div>` : '', 'soft')}
  ${connectivity(x, p)}
  ${sec('nasil-calisir', x.L.howItWorks, esc(L ? 'From a price change to the shelf' : 'Fiyat değişikliğinden rafa'),
    visibleItems(p.steps).length ? `<ol class="steps flow">${visibleItems(p.steps).map((st, i) => `<li class="step reveal"><span class="step-no">${pad(i + 1)}</span><h3>${x.e(st.title)}</h3><p>${x.e(st.text)}</p></li>`).join('')}</ol>` : '')}
  ${sec('ozellikler', x.L.features, esc(L ? 'Management panel features' : 'Yönetim paneli özellikleri'),
    visibleItems(p.featureGroups).length ? `<div class="fg-grid">${visibleItems(p.featureGroups).map((g) => `<div class="fg reveal"><h3>${x.e(g.title)}</h3><ul>${lines(x.T(g.items)).map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>`).join('')}</div>` : '', 'dark')}
  ${models.length ? `<section class="section" id="modeller"><div class="wrap">${simpleHead(x.L.models, x.rich(p.modelsTitle) || esc(x.L.models))}${modelCards(x, p, models)}</div></section>` : ''}
  ${sec('sektorler', x.L.sectors, esc(L ? 'Built for the shelf, and beyond' : 'Raf için tasarlandı, rafla sınırlı değil'),
    visibleItems(p.useCases).length ? `<div class="uc-grid four">${visibleItems(p.useCases).map((u) => `<div class="uc reveal"><h3>${x.e(u.title)}</h3><p>${x.e(u.text)}</p></div>`).join('')}</div>` : '', 'soft')}
  ${sec('entegrasyon', x.L.integrations, esc(L ? 'Works with the systems you already use' : 'Kullandığınız sistemlerle çalışır'),
    visibleItems(p.integrations).length ? `<div class="int-list">${visibleItems(p.integrations).map((it, i) => `<div class="intg reveal"><span class="svc-no">${pad(i + 1)}</span><h3>${x.e(it.title)}</h3><p>${x.e(it.text)}</p></div>`).join('')}</div>` : '')}
  ${sec('teknik', x.L.systemSpecs, esc(x.L.specs), specTable(x, p.specs), 'soft')}
  ${visibleItems(p.downloads).filter((d) => media(d.file)).length ? sec('indir', x.L.downloads, esc(x.L.downloads), `<div class="downloads">${visibleItems(p.downloads).filter((d) => media(d.file)).map((d) => `<a class="btn btn-ghost" href="${media(d.file)}" download>${x.e(d.label)}</a>`).join('')}</div>`) : ''}
  ${visibleItems(p.faq).length ? `<section class="section" id="sss"><div class="wrap narrow">${simpleHead(L ? 'FAQ' : 'SSS', esc(x.L.faq))}${faqList(x, p.faq)}</div></section>` : ''}
  ${ctaBand(x)}`;
  return layout(x, { title: x.T(p.seo && p.seo.title) || p.name, description: x.T(p.seo && p.seo.description) || x.T(p.summary), body, alt: (l) => url(l, 'products', p.slug), current: 'products', image: media(p.image) });
}

function renderModel(x, slug, mslug) {
  const p = visibleItems(x.c.products).find((v) => v.slug === slug);
  const m = p && visibleItems(p.models).find((v) => v.slug === mslug);
  if (!m) return null;
  const others = visibleItems(p.models).filter((v) => v !== m);
  const body = pageHero(x, { trail: [[x.L.products, url(x.lang, 'products')], [p.name, url(x.lang, 'products', p.slug)], [m.name]], label: p.name, title: esc(m.name), text: x.e(m.summary),
    extra: `<div class="hero-cta"><a class="btn btn-primary" href="${x.U('contact')}?konu=${encodeURIComponent(m.name)}">${esc(x.L.requestQuote)} ${arrow}</a></div>` })
    + `<section class="section"><div class="wrap model-detail">
      <div class="model-visual">${media(m.image) ? `<img src="${media(m.image)}" alt="${esc(m.name)}">` : modelScreen(m, x.lang)}${m.code ? `<p class="mono-note">${esc(m.code)}</p>` : ''}</div>
      <div><h2 class="h-sm">${esc(x.L.specs)}</h2>${specTable(x, m.specs)}${x.T(m.notes) ? `<div class="prose note">${md(x.T(m.notes))}</div>` : ''}</div>
    </div></section>
    ${others.length ? `<section class="section soft"><div class="wrap">${simpleHead(p.name, esc(x.L.otherModels))}${modelCards(x, p, others)}</div></section>` : ''}
    ${ctaBand(x)}`;
  return layout(x, { title: `${m.name} · ${x.T(p.category)}`, description: x.T(m.summary), body, alt: (l) => url(l, 'products', p.slug, m.slug), current: 'products', image: media(m.image) });
}

/* ========================= PROJELER ========================= */
function renderProjects(x) {
  const pg = x.c.pages.projects; const list = visibleItems(x.c.projects);
  if (!list.length) return null;
  const body = pageHero(x, { trail: [[x.L.projects]], label: x.T(pg.label), title: x.rich(pg.title), text: x.e(pg.text) })
    + `<section class="section"><div class="wrap">${projectCards(x, list)}</div></section>` + ctaBand(x);
  return layout(x, { title: x.L.projects, description: x.T(pg.text), body, alt: (l) => url(l, 'projects'), current: 'projects' });
}
function renderProject(x, slug) {
  const p = visibleItems(x.c.projects).find((v) => v.slug === slug);
  if (!p) return null;
  const svc = (p.services || []).map((s) => visibleItems(x.c.services).find((v) => v.slug === s)).filter(Boolean);
  const body = pageHero(x, { trail: [[x.L.projects, url(x.lang, 'projects')], [x.T(p.title)]], label: x.T(p.sector), title: x.e(p.title), text: x.e(p.summary) })
    + `<section class="section"><div class="wrap detail">
      <div class="detail-main prose case">
        ${media(p.image) ? `<img class="case-img" src="${media(p.image)}" alt="">` : ''}
        ${x.T(p.challenge) ? `<h2>${esc(x.L.challenge)}</h2>${md(x.T(p.challenge))}` : ''}
        ${x.T(p.solution) ? `<h2>${esc(x.L.solution)}</h2>${md(x.T(p.solution))}` : ''}
        ${x.T(p.result) ? `<h2>${esc(x.L.result)}</h2>${md(x.T(p.result))}` : ''}
      </div>
      <aside class="detail-side"><div class="side-box"><dl class="meta">
        ${x.T(p.client) ? `<div><dt>${esc(x.L.client)}</dt><dd>${x.e(p.client)}</dd></div>` : ''}
        ${x.T(p.sector) ? `<div><dt>${esc(x.L.sector)}</dt><dd>${x.e(p.sector)}</dd></div>` : ''}
        ${p.year ? `<div><dt>${esc(x.L.year)}</dt><dd>${esc(p.year)}</dd></div>` : ''}
        ${svc.length ? `<div><dt>${esc(x.L.servicesUsed)}</dt><dd>${svc.map((s) => `<a href="${x.U('services', s.slug)}">${x.e(s.title)}</a>`).join('<br>')}</dd></div>` : ''}
      </dl>${commas(p.tech).length ? `<h2>${esc(x.L.technologies)}</h2><ul class="tags">${commas(p.tech).map((tg) => `<li>${esc(tg)}</li>`).join('')}</ul>` : ''}</div></aside>
    </div></section>` + ctaBand(x);
  return layout(x, { title: x.T(p.title), description: x.T(p.summary), body, alt: (l) => url(l, 'projects', p.slug), current: 'projects', image: media(p.image) });
}

/* ========================= REFERANSLAR ========================= */
function renderReferences(x) {
  const pg = x.c.pages.references; const logos = visibleItems(x.c.references.logos); const quotes = visibleItems(x.c.references.testimonials);
  if (!logos.length && !quotes.length) return null;
  const body = pageHero(x, { trail: [[x.L.references]], label: x.T(pg.label), title: x.rich(pg.title), text: x.e(pg.text) })
    + (logos.length ? `<section class="section"><div class="wrap">${logoWall(x, logos)}</div></section>` : '')
    + (quotes.length ? `<section class="section soft"><div class="wrap">${simpleHead('', esc(x.L.testimonials))}
      <div class="quotes">${quotes.map((q) => `<figure class="quote reveal"><blockquote>${x.e(q.quote)}</blockquote><figcaption><strong>${esc(q.name)}</strong><span>${[x.T(q.title), q.company].filter(Boolean).map(esc).join(' · ')}</span></figcaption></figure>`).join('')}</div></div></section>` : '')
    + ctaBand(x);
  return layout(x, { title: x.L.references, description: x.T(pg.text), body, alt: (l) => url(l, 'references'), current: 'references' });
}

/* ========================= BLOG ========================= */
function renderBlog(x) {
  const pg = x.c.pages.blog; const list = sortedPosts(x.c);
  if (!list.length) return null;
  const body = pageHero(x, { trail: [[x.L.blog]], label: x.T(pg.label), title: x.rich(pg.title), text: x.e(pg.text) })
    + `<section class="section"><div class="wrap">${postCards(x, list)}</div></section>`;
  return layout(x, { title: x.L.blog, description: x.T(pg.text), body, alt: (l) => url(l, 'blog'), current: 'blog' });
}
function renderPost(x, slug) {
  const list = sortedPosts(x.c); const p = list.find((v) => v.slug === slug);
  if (!p) return null;
  const others = list.filter((v) => v !== p).slice(0, 3);
  const img = media(p.image);
  const body = pageHero(x, { trail: [[x.L.blog, url(x.lang, 'blog')], [x.T(p.title)]], label: x.T(p.category), title: x.e(p.title),
    text: `${esc(fmtDate(p.date, x.lang))} · ${readMinutes(x.T(p.body))} ${esc(x.L.minRead)} · ${x.e(p.author)}`, cls: 'post-hero' })
    + `<section class="section"><div class="wrap narrow"><article class="prose article">${img ? `<img class="case-img" src="${img}" alt="">` : ''}<p class="excerpt">${x.e(p.excerpt)}</p>${md(x.T(p.body))}</article></div></section>`
    + (others.length ? `<section class="section soft"><div class="wrap">${simpleHead('', esc(x.L.latestPosts))}${postCards(x, others)}</div></section>` : '')
    + ctaBand(x);
  const ld = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: x.T(p.title), datePublished: p.date, author: { '@type': 'Organization', name: x.T(p.author) || x.c.site.name } };
  return layout(x, { title: x.T(p.seo && p.seo.title) || x.T(p.title), description: x.T(p.seo && p.seo.description) || x.T(p.excerpt), body: body + `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`, alt: (l) => url(l, 'blog', p.slug), current: 'blog', image: img });
}

/* ========================= HAKKIMIZDA ========================= */
function renderAbout(x) {
  const a = x.c.about; const L = x.lang === 'en';
  const body = pageHero(x, { trail: [[x.L.about]], label: x.L.about, title: x.rich(a.title), text: '' })
    + `<section class="section"><div class="wrap about">
      <div class="about-art">${media(a.image) ? `<img class="about-img" src="${media(a.image)}" alt="">` : `<div class="tile tile-dark">${logo(x, 'big')}</div><div class="tile tile-accent">${logo(x, 'big')}</div>`}</div>
      <div class="about-text prose">${md(x.T(a.intro))}</div>
    </div></section>
    ${x.T(a.story) ? `<section class="section soft"><div class="wrap detail"><div class="detail-main prose"><p class="sec-label">${esc(x.L.story)}</p>${md(x.T(a.story))}</div>
      <aside class="detail-side">${x.T(a.mission) ? `<div class="side-box"><h2>${esc(x.L.mission)}</h2><p>${x.e(a.mission)}</p></div>` : ''}${x.T(a.vision) ? `<div class="side-box"><h2>${esc(x.L.vision)}</h2><p>${x.e(a.vision)}</p></div>` : ''}</aside></div></section>` : ''}
    ${visibleItems(a.values).length ? `<section class="section dark"><div class="wrap">${simpleHead(x.L.values, esc(L ? 'What we hold to' : 'Neye önem veriyoruz?'))}
      <div class="why-grid four">${visibleItems(a.values).map((v) => `<div class="why-item reveal"><h3>${x.e(v.title)}</h3><p>${x.e(v.text)}</p></div>`).join('')}</div></div></section>` : ''}
    ${visibleItems(a.approach).length ? `<section class="section"><div class="wrap">${simpleHead(x.L.approach, esc(L ? 'Working with us' : 'Bizimle çalışmak'))}
      <ol class="steps">${visibleItems(a.approach).map((v, i) => `<li class="step reveal"><span class="step-no">${pad(i + 1)}</span><h3>${x.e(v.title)}</h3><p>${x.e(v.text)}</p></li>`).join('')}</ol></div></section>` : ''}
    ${visibleItems(a.timeline).length ? `<section class="section soft"><div class="wrap narrow">${simpleHead('', esc(x.L.timeline))}
      <ol class="timeline">${visibleItems(a.timeline).map((v) => `<li class="reveal"><span class="tl-year">${esc(v.year)}</span><div><h3>${x.e(v.title)}</h3><p>${x.e(v.text)}</p></div></li>`).join('')}</ol></div></section>` : ''}
    ${ctaBand(x)}`;
  return layout(x, { title: x.L.about, description: String(x.T(a.intro)).replace(/[#*]/g, '').slice(0, 160), body, alt: (l) => url(l, 'about'), current: 'about', image: media(a.image) });
}

/* ========================= İLETİŞİM ========================= */
function contactForm(x, preset) {
  const s = x.c.contact;
  const topics = commas(x.T(s.topics));
  visibleItems(x.c.products).slice().reverse().forEach((p) => { if (!topics.includes(p.name)) topics.unshift(p.name); });
  if (preset && !topics.includes(preset)) topics.unshift(preset);
  return `<form class="contact-form" id="contactForm" novalidate data-success="${x.e(s.successText)}" data-invalid="${esc(x.L.f_invalid)}" data-preview="${esc(x.L.f_preview)}" data-error="${esc(x.L.f_error)}">
    <div class="row">
      <label>${esc(x.L.f_name)}<input type="text" name="name" required maxlength="120" autocomplete="name"></label>
      <label>${esc(x.L.f_company)}<input type="text" name="company" maxlength="160" autocomplete="organization"></label>
    </div>
    <div class="row">
      <label>${esc(x.L.f_email)}<input type="email" name="email" required maxlength="160" autocomplete="email"></label>
      <label>${esc(x.L.f_phone)}<input type="tel" name="phone" maxlength="40" autocomplete="tel"></label>
    </div>
    ${topics.length ? `<label>${esc(x.L.f_topic)}<select name="subject"><option value="">—</option>${topics.map((tp) => `<option${tp === preset ? ' selected' : ''}>${esc(tp)}</option>`).join('')}</select></label>` : ''}
    <label>${esc(x.L.f_message)}<textarea name="message" rows="6" required maxlength="5000"></textarea></label>
    <label class="consent"><input type="checkbox" name="consent" required><span>${x.L.f_consent.replace('{kvkk}', x.U('kvkk'))}</span></label>
    <input type="text" name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
    <input type="hidden" name="lang" value="${x.lang}">
    <button type="submit" class="btn btn-primary">${x.e(s.buttonLabel) || esc(x.L.f_send)} ${arrow}</button>
    <p class="form-note" role="status"></p>
  </form>`;
}
function renderContact(x) {
  const s = x.c.contact; const site = x.c.site;
  const tel = String(site.phone || '').replace(/[^\d+]/g, '');
  const preset = String(x.query.konu || x.query.topic || '').slice(0, 120);
  const map = /^https:\/\/(www\.)?google\.[a-z.]+\/maps\/embed\?[^"'<>\s]+$/.test(String(s.mapEmbed || '').trim()) ? esc(s.mapEmbed.trim()) : '';
  const body = pageHero(x, { trail: [[x.L.contact]], label: x.L.contact, title: x.rich(s.title), text: x.e(s.text) })
    + `<section class="section"><div class="wrap contact">
      <div class="contact-info">
        <dl class="contact-list">
          ${site.email ? `<div><dt>${esc(x.L.email)}</dt><dd><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></dd></div>` : ''}
          ${site.phone ? `<div><dt>${esc(x.L.phone)}</dt><dd><a href="tel:${esc(tel)}">${esc(site.phone)}</a></dd></div>` : ''}
          ${x.T(site.address) ? `<div><dt>${esc(x.L.address)}</dt><dd>${x.rich(site.address)}</dd></div>` : ''}
          ${x.T(site.hours) ? `<div><dt>${esc(x.L.hours)}</dt><dd>${x.e(site.hours)}</dd></div>` : ''}
        </dl>
        ${x.T(s.note) ? `<div class="prose note">${md(x.T(s.note))}</div>` : ''}
      </div>
      ${contactForm(x, preset)}
    </div></section>
    ${map ? `<section class="map"><iframe src="${map}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Map"></iframe></section>` : ''}`;
  return layout(x, { title: x.L.contact, description: x.T(s.text), body, alt: (l) => url(l, 'contact'), current: 'contact' });
}

/* ========================= YASAL & 404 ========================= */
function renderLegal(x, key) {
  const d = x.c.legal && x.c.legal[key];
  if (!d || !x.T(d.body)) return null;
  const body = pageHero(x, { trail: [[x.T(d.title) || x.L[key]]], title: x.e(d.title) || esc(x.L[key]), text: '' })
    + `<section class="section"><div class="wrap narrow"><article class="prose article">${md(x.T(d.body))}</article></div></section>`;
  return layout(x, { title: x.T(d.title) || x.L[key], body, alt: (l) => url(l, key) });
}
function render404(x) {
  const body = pageHero(x, { trail: [['404']], label: '404', title: esc(x.L.notFoundTitle), text: esc(x.L.notFoundText),
    extra: `<div class="hero-cta"><a class="btn btn-primary" href="${x.U('home')}">${esc(x.L.backHome)} ${arrow}</a></div>` });
  return layout(x, { title: x.L.notFoundTitle, body });
}

/* ========================= YÖNLENDİRME ========================= */
/* adres → { status, html }; bulunamazsa 404 sayfası */
function renderPath(content, pathname, opts = {}) {
  let parts = String(pathname || '/').split('/').filter(Boolean).map((p) => { try { return decodeURIComponent(p); } catch { return p; } });
  let lang = 'tr';
  if (parts[0] === 'en' && enabledLangs(content).includes('en')) { lang = 'en'; parts = parts.slice(1); }
  const x = makeCtx(content, lang, opts);
  const key = parts.length ? Object.keys(PATHS).find((k) => k !== 'home' && PATHS[k][lang] === parts[0]) : 'home';
  const n = parts.length;
  let html = null;
  switch (key) {
    case 'home': html = renderHome(x); break;
    case 'services': html = n === 1 ? renderServices(x) : n === 2 ? renderService(x, parts[1]) : null; break;
    case 'products': html = n === 1 ? renderProducts(x) : n === 2 ? renderProduct(x, parts[1]) : n === 3 ? renderModel(x, parts[1], parts[2]) : null; break;
    case 'projects': html = n === 1 ? renderProjects(x) : n === 2 ? renderProject(x, parts[1]) : null; break;
    case 'references': html = n === 1 ? renderReferences(x) : null; break;
    case 'blog': html = n === 1 ? renderBlog(x) : n === 2 ? renderPost(x, parts[1]) : null; break;
    case 'about': html = n === 1 ? renderAbout(x) : null; break;
    case 'contact': html = n === 1 ? renderContact(x) : null; break;
    case 'kvkk': case 'cookies': html = n === 1 ? renderLegal(x, key) : null; break;
    default: html = null;
  }
  return html ? { status: 200, html } : { status: 404, html: render404(x) };
}

/* site haritası için tüm adresler */
function allPaths(content) {
  const out = [];
  for (const lang of enabledLangs(content)) {
    const add = (...a) => out.push(url(lang, ...a));
    add('home'); add('about'); add('contact'); add('kvkk'); add('cookies');
    if (visibleItems(content.services).length) { add('services'); visibleItems(content.services).forEach((s) => add('services', s.slug)); }
    if (visibleItems(content.products).length) { add('products'); visibleItems(content.products).forEach((p) => { add('products', p.slug); visibleItems(p.models).forEach((m) => add('products', p.slug, m.slug)); }); }
    if (visibleItems(content.projects).length) { add('projects'); visibleItems(content.projects).forEach((p) => add('projects', p.slug)); }
    if (hasRefs(content)) add('references');
    if (visibleItems(content.posts).length) { add('blog'); visibleItems(content.posts).forEach((p) => add('blog', p.slug)); }
  }
  return out;
}

module.exports = { renderPath, allPaths, HOME_IDS, FX_KEYS, PATHS };
