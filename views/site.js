'use strict';
/* Sitenin HTML'ini content.json'dan üretir (sunucu tarafı). Tüm içerik kaçışlanır. */

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* **vurgu** → turuncu, satır sonu → <br> */
const rich = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<em class="hl">$1</em>').replace(/\r?\n/g, '<br>');
const paras = (s) => String(s ?? '').split(/\r?\n\s*\r?\n/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${rich(p)}</p>`).join('');
const list = (s, sep) => String(s ?? '').split(sep).map((x) => x.trim()).filter(Boolean);
const href = (h) => {
  const v = String(h ?? '').trim();
  return /^(#|\/(?!\/)|https?:\/\/|mailto:|tel:)/i.test(v) ? esc(v) : '#';
};
const media = (u) => {
  const v = String(u ?? '').trim();
  return /^(\/uploads\/[\w.-]+|https?:\/\/\S+)$/i.test(v) ? esc(v) : '';
};
const color = (c, d) => (/^#[0-9a-f]{6}$/i.test(String(c || '')) ? c : d);
const pad = (n) => String(n).padStart(2, '0');

const MARK = '<svg class="logo-o" viewBox="0 0 40 52" aria-hidden="true"><path d="M28.6 19.7A15 15 0 1 1 11.4 19.7"/><line x1="20" y1="4" x2="20" y2="28" pathLength="1"/></svg>';
/* giriş bölümündeki büyük güç düğmesi: dış kadran + halka + çubuk */
const POWER = `<button type="button" class="power" aria-label="Güç düğmesi">
  <svg viewBox="-10 -10 220 230" aria-hidden="true">
    <circle class="dial" cx="100" cy="116" r="100" pathLength="120"/>
    <g class="knob"><circle cx="100" cy="16" r="4"/></g>
    <path class="ring" pathLength="1" d="M144.7 52.1A78 78 0 1 1 55.3 52.1"/>
    <line class="bar" pathLength="1" x1="100" y1="16" x2="100" y2="100"/>
  </svg>
</button>`;
const FX_KEYS = ['circuit', 'power', 'crosshair', 'reveal', 'signal', 'magnetic'];
function logo(c, cls = '') {
  const img = media(c.site.logo);
  if (img) return `<img class="logo-img ${cls}" src="${img}" alt="${esc(c.site.name)}">`;
  return `<span class="logo-word ${cls}">Lum${MARK}</span>`;
}
const arrow = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

function head(sec, id) {
  return `<header class="sec-head">
    <div><p class="sec-label">${esc(sec.label)}</p><h2>${rich(sec.title)}</h2></div>
    ${sec.text ? `<div class="sec-intro">${paras(sec.text)}</div>` : ''}
  </header>`;
}

const SECTIONS = {
  hero(c) {
    const s = c.hero;
    const img = media(s.image);
    const items = (c.services && c.services.visible !== false ? c.services.items : []) || [];
    return `<section class="hero" id="top">
  <div class="wrap hero-inner">
    <div class="hero-text">
      <h1>${rich(s.title)}</h1>
      <p class="lead">${rich(s.text)}</p>
      <div class="hero-cta">
        ${s.primaryLabel ? `<a href="${href(s.primaryHref)}" class="btn btn-primary">${esc(s.primaryLabel)} ${arrow}</a>` : ''}
        ${s.secondaryLabel ? `<a href="${href(s.secondaryHref)}" class="btn btn-line">${esc(s.secondaryLabel)}</a>` : ''}
      </div>
    </div>
    <div class="hero-art${img ? ' has-img' : ''}">
      ${img ? `<img src="${img}" alt="">` : POWER}
    </div>
  </div>
  ${s.showIndex !== false && items.length ? `<div class="wrap"><ol class="hero-index">${items.slice(0, 6).map((it, i) =>
    `<li><a href="#hizmetler"><span>${pad(i + 1)}</span>${esc(it.title)}</a></li>`).join('')}</ol></div>` : ''}
</section>`;
  },

  services(c) {
    const s = c.services;
    return `<section class="section" id="hizmetler"><div class="wrap">
  ${head(s)}
  <div class="svc-list">
    ${(s.items || []).map((it, i) => `<article class="svc reveal">
      <span class="svc-no">${pad(i + 1)}</span>
      <h3>${esc(it.title)}</h3>
      <p>${rich(it.text)}</p>
      <ul class="svc-tags">${list(it.tags, ',').map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    </article>`).join('')}
  </div>
</div></section>`;
  },

  why(c) {
    const s = c.why;
    return `<section class="section dark" id="neden"><div class="wrap why">
  <div class="why-text">
    <p class="sec-label">${esc(s.label)}</p>
    <h2>${rich(s.title)}</h2>
    ${paras(s.text)}
  </div>
  <div class="why-grid">
    ${(s.items || []).map((it) => `<div class="why-item reveal"><h3>${esc(it.title)}</h3><p>${rich(it.text)}</p></div>`).join('')}
  </div>
</div></section>`;
  },

  process(c) {
    const s = c.process;
    return `<section class="section" id="surec"><div class="wrap">
  ${head(s)}
  <ol class="steps">
    ${(s.steps || []).map((it, i) => `<li class="step reveal"><span class="step-no">Adım ${pad(i + 1)}</span><h3>${esc(it.title)}</h3><p>${rich(it.text)}</p></li>`).join('')}
  </ol>
</div></section>`;
  },

  tech(c) {
    const s = c.tech;
    return `<section class="section soft" id="teknoloji"><div class="wrap">
  ${head(s)}
  <div class="tech-grid">
    ${(s.groups || []).map((g) => `<div class="tech-col reveal"><h3>${esc(g.title)}</h3><ul>${list(g.items, /\r?\n/).map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('')}
  </div>
</div></section>`;
  },

  about(c) {
    const s = c.about;
    const img = media(s.image);
    return `<section class="section" id="hakkimizda"><div class="wrap about">
  <div class="about-art">
    ${img ? `<img class="about-img" src="${img}" alt="">` : `<div class="tile tile-dark">${logo(c, 'big')}</div><div class="tile tile-accent">${logo(c, 'big')}</div>`}
  </div>
  <div class="about-text">
    <p class="sec-label">${esc(s.label)}</p>
    <h2>${rich(s.title)}</h2>
    ${paras(s.text)}
    <div class="values">
      ${(s.values || []).map((v) => `<div><h3>${esc(v.title)}</h3><p>${rich(v.text)}</p></div>`).join('')}
    </div>
  </div>
</div></section>`;
  },

  contact(c) {
    const s = c.contact;
    const site = c.site;
    const tel = String(site.phone || '').replace(/[^\d+]/g, '');
    return `<section class="section soft" id="iletisim"><div class="wrap contact">
  <div class="contact-info">
    <p class="sec-label">${esc(s.label)}</p>
    <h2>${rich(s.title)}</h2>
    ${paras(s.text)}
    <dl class="contact-list">
      ${site.email ? `<div><dt>E-posta</dt><dd><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></dd></div>` : ''}
      ${site.phone ? `<div><dt>Telefon</dt><dd><a href="tel:${esc(tel)}">${esc(site.phone)}</a></dd></div>` : ''}
      ${site.address ? `<div><dt>Adres</dt><dd>${rich(site.address)}</dd></div>` : ''}
      ${site.hours ? `<div><dt>Çalışma saatleri</dt><dd>${esc(site.hours)}</dd></div>` : ''}
    </dl>
  </div>
  <form class="contact-form" id="contactForm" novalidate data-success="${esc(s.successText)}">
    <div class="row">
      <label>Ad Soyad<input type="text" name="name" required maxlength="120"></label>
      <label>Firma<input type="text" name="company" maxlength="160"></label>
    </div>
    <div class="row">
      <label>E-posta<input type="email" name="email" required maxlength="160"></label>
      <label>Telefon<input type="tel" name="phone" maxlength="40"></label>
    </div>
    ${list(s.topics, ',').length ? `<fieldset><legend>Konu</legend><div class="pills">
      ${list(s.topics, ',').map((t) => `<label class="pill"><input type="checkbox" name="topic" value="${esc(t)}"><span>${esc(t)}</span></label>`).join('')}
    </div></fieldset>` : ''}
    <label>Mesajınız<textarea name="message" rows="5" required maxlength="5000"></textarea></label>
    <input type="text" name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
    <button type="submit" class="btn btn-primary">${esc(s.buttonLabel || 'Gönder')} ${arrow}</button>
    <p class="form-note" role="status"></p>
  </form>
</div></section>`;
  },
};

function renderSite(content, opts = {}) {
  const c = content;
  const t = c.theme || {};
  const accent = color(t.accent, '#ea580c');
  const ink = color(t.ink, '#1c1917');
  const soft = color(t.soft, '#f5f5f4');
  const fav = media(c.site.favicon) || '/favicon.svg';
  const order = (c.layout && Array.isArray(c.layout.order) ? c.layout.order : Object.keys(SECTIONS)).filter((k) => SECTIONS[k]);
  Object.keys(SECTIONS).forEach((k) => { if (!order.includes(k)) order.push(k); });
  const body = order.filter((k) => c[k] && c[k].visible !== false).map((k) => SECTIONS[k](c)).join('\n');
  const social = [['linkedin', 'LinkedIn'], ['instagram', 'Instagram'], ['github', 'GitHub']].filter(([k]) => c.site[k]);

  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.seo.title || c.site.name)}</title>
<meta name="description" content="${esc(c.seo.description)}">
<meta property="og:title" content="${esc(c.seo.title || c.site.name)}">
<meta property="og:description" content="${esc(c.seo.description)}">
<meta name="theme-color" content="${ink}">
<script>document.documentElement.classList.add('js')</script>
<link rel="icon" href="${fav}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700&family=Manrope:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/site.css?v=5">
<style>:root{--accent:${accent};--ink:${ink};--soft:${soft}}</style>
</head>
<body${opts.preview ? ' class="is-preview"' : ''} data-fx="${FX_KEYS.filter((k) => !c.effects || c.effects[k] !== false).join(' ')}">
<header class="nav" id="nav">
  <div class="wrap nav-inner">
    <a href="#top" class="brand" aria-label="${esc(c.site.name)}">${logo(c)}</a>
    <nav class="nav-links" id="navLinks">
      ${(c.nav || []).map((n) => `<a href="${href(n.href)}">${esc(n.label)}</a>`).join('')}
      ${c.header.ctaLabel ? `<a href="${href(c.header.ctaHref)}" class="btn btn-primary btn-sm">${esc(c.header.ctaLabel)}</a>` : ''}
    </nav>
    <button class="nav-toggle" id="navToggle" aria-label="Menüyü aç" aria-expanded="false"><span></span><span></span></button>
  </div>
</header>
<main>
${body}
</main>
<footer class="footer">
  <div class="wrap footer-top">
    <div class="footer-brand">
      ${logo(c)}
      ${c.site.tagline ? `<span class="tagline">${esc(c.site.tagline)}</span>` : ''}
      <p>${esc(c.footer.text)}</p>
    </div>
    <nav class="footer-links">
      ${(c.nav || []).map((n) => `<a href="${href(n.href)}">${esc(n.label)}</a>`).join('')}
    </nav>
    ${social.length ? `<div class="footer-social">${social.map(([k, l]) => `<a href="${href(c.site[k])}" target="_blank" rel="noopener">${l}</a>`).join('')}</div>` : ''}
  </div>
  <div class="wrap footer-bottom">
    <span>© ${new Date().getFullYear()} ${esc(c.footer.copyright)}</span>
    <a href="#top" class="to-top" aria-label="Yukarı çık">↑</a>
  </div>
</footer>
<script src="/js/site.js?v=3"></script>
<script src="/js/fx.js?v=3"></script>
</body>
</html>`;
}

module.exports = { renderSite, SECTION_IDS: Object.keys(SECTIONS) };
