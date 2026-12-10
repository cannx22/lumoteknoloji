/* Lumo Teknoloji — yönetim paneli
   Şema tabanlı düzenleyici: aşağıdaki PAGES listesindeki her alan content.json içindeki bir yola bağlıdır.
   Yeni bir içerik alanı eklerken: data/defaults.json + views/site.js + burada ilgili sayfaya alan ekleyin. */
(() => {
  'use strict';

  /* ---------------- yardımcılar ---------------- */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k in el && typeof v !== 'string') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
    return el;
  }
  const $ = (s, r = document) => r.querySelector(s);
  const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  const setPath = (o, p, v) => {
    const ks = p.split('.'); const last = ks.pop();
    ks.reduce((a, k) => (a[k] ??= {}), o)[last] = v;
  };
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const fmtDate = (iso) => new Date(iso).toLocaleString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const fmtSize = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB');

  async function api(path, opts = {}) {
    const isForm = opts.body instanceof FormData;
    const res = await fetch(path, {
      ...opts,
      body: opts.body && !isForm && typeof opts.body !== 'string' ? JSON.stringify(opts.body) : opts.body,
      headers: opts.body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
    });
    if (res.status === 401 && !path.endsWith('/login')) { showLogin(); throw new Error('Oturum süresi doldu, lütfen tekrar giriş yapın.'); }
    const data = (res.headers.get('content-type') || '').includes('json') ? await res.json() : await res.text();
    if (!res.ok) throw new Error((data && data.error) || 'İşlem başarısız');
    return data;
  }
  function toast(msg, type = 'ok') {
    const t = h('div', { class: 'toast ' + type }, msg);
    $('#toasts').append(t);
    setTimeout(() => t.classList.add('out'), 2800);
    setTimeout(() => t.remove(), 3200);
  }

  /* ---------------- şema ---------------- */
  const RICH = '**kelime** yazarsanız turuncu görünür. Enter ile alt satıra geçer.';
  const visible = (sec) => ({ type: 'toggle', path: sec + '.visible', label: 'Bu bölüm sitede görünsün' });
  const head = (sec, withText = true) => [
    { type: 'text', path: sec + '.label', label: 'Küçük etiket', hint: 'Başlığın üstündeki kısa yazı' },
    { type: 'textarea', path: sec + '.title', label: 'Başlık', rows: 2, hint: RICH },
    withText && { type: 'textarea', path: sec + '.text', label: 'Açıklama', rows: 3, hint: 'Paragrafları boş bir satırla ayırın' },
  ].filter(Boolean);

  const SECTION_NAMES = { hero: 'Giriş', services: 'Hizmetler', why: 'Neden Lumo', process: 'Çalışma Şekli', tech: 'Teknolojiler', about: 'Hakkımızda', contact: 'İletişim' };

  const PAGES = [
    { id: 'dashboard', title: 'Genel Bakış', custom: renderDashboard },

    { group: 'Site' },
    { id: 'company', title: 'Firma Bilgileri', anchor: 'iletisim',
      desc: 'Bu bilgiler iletişim bölümünde ve alt bilgide kullanılır.',
      fields: [
        { type: 'row', fields: [
          { type: 'text', path: 'site.name', label: 'Firma adı' },
          { type: 'text', path: 'site.tagline', label: 'Alt yazı', hint: 'Alt bilgide logonun altında görünür' },
        ] },
        { type: 'row', fields: [
          { type: 'text', path: 'site.email', label: 'E-posta' },
          { type: 'text', path: 'site.phone', label: 'Telefon' },
        ] },
        { type: 'textarea', path: 'site.address', label: 'Adres', rows: 2 },
        { type: 'text', path: 'site.hours', label: 'Çalışma saatleri', hint: 'Boş bırakılırsa gösterilmez' },
        { type: 'heading', label: 'Sosyal medya', hint: 'Tam adresi yazın (https://…). Boş bırakılanlar gösterilmez.' },
        { type: 'row', fields: [
          { type: 'text', path: 'site.linkedin', label: 'LinkedIn' },
          { type: 'text', path: 'site.instagram', label: 'Instagram' },
        ] },
        { type: 'text', path: 'site.github', label: 'GitHub' },
      ] },
    { id: 'brand', title: 'Logo ve Renkler', anchor: 'hakkimizda',
      desc: 'Logo yüklemezseniz sitede güç simgeli yazı logosu kullanılır. Renkleri değiştirdiğinizde önizlemede anında görürsünüz.',
      fields: [
        { type: 'row', fields: [
          { type: 'image', path: 'site.logo', label: 'Logo (koyu zemin için)', hint: 'Beyaz/açık renkli, şeffaf PNG veya SVG. Menü ve alt bilgi koyu zeminlidir.', dark: true, contain: true },
          { type: 'image', path: 'site.favicon', label: 'Sekme ikonu (favicon)', hint: 'Kare, en az 64×64 px', contain: true },
        ] },
        { type: 'heading', label: 'Renkler' },
        { type: 'presets' },
        { type: 'row', fields: [
          { type: 'color', path: 'theme.accent', label: 'Vurgu rengi', hint: 'Butonlar, vurgular, logo çubuğu' },
          { type: 'color', path: 'theme.ink', label: 'Koyu renk', hint: 'Metinler ve koyu bölümler' },
          { type: 'color', path: 'theme.soft', label: 'Açık zemin', hint: 'Gri bölümler' },
        ] },
      ] },
    { id: 'effects', title: 'Hareket ve Efektler', anchor: 'top',
      desc: 'Sitedeki animasyonlar ve fareye tepki veren efektler. Fareye bağlı efektler yalnızca bilgisayarda çalışır; telefonda ve "hareketi azalt" ayarı açık cihazlarda otomatik kapanır. Önizlemede bazı açılış animasyonları gösterilmez, sonucu "Siteyi aç" ile görün.',
      fields: [
        { type: 'toggle', path: 'effects.circuit', label: 'Devre kartı arka planı', hint: 'Giriş bölümünde PCB yolları; fare yaklaştıkça aydınlanır ve yollarda sinyal akar' },
        { type: 'toggle', path: 'effects.power', label: 'Hareketli güç düğmesi', hint: 'Logo açılışta çizilir, fareye doğru eğilir; tıklayınca devreye sinyal dalgası yayılır' },
        { type: 'toggle', path: 'effects.crosshair', label: 'CAD imleci', hint: 'Giriş bölümünde fareyi takip eden ince artı çizgileri ve X/Y koordinatı' },
        { type: 'toggle', path: 'effects.reveal', label: 'Başlık animasyonu', hint: 'Başlıklar ekrana girdiğinde kelime kelime aşağıdan gelir' },
        { type: 'toggle', path: 'effects.signal', label: 'Sinyal efektleri', hint: 'Çalışma şekli adımları kaydırdıkça sırayla yanar; "Neden Lumo" bölümünde lojik analizör şeridi' },
        { type: 'toggle', path: 'effects.magnetic', label: 'Mıknatıslı butonlar', hint: 'Butonlar fareye doğru hafifçe çekilir' },
      ] },
    { id: 'menu', title: 'Menü', anchor: 'top',
      desc: 'Üst menüdeki bağlantılar ve sağdaki buton. Bağlantılar bölüm adresine (#hizmetler gibi) veya tam bir adrese gidebilir.',
      fields: [
        { type: 'row', fields: [
          { type: 'text', path: 'header.ctaLabel', label: 'Buton metni', hint: 'Boş bırakılırsa buton gizlenir' },
          { type: 'link', path: 'header.ctaHref', label: 'Buton bağlantısı' },
        ] },
        { type: 'list', path: 'nav', label: 'Menü bağlantıları', titleKey: 'label', newItem: { label: 'Yeni bağlantı', href: '#' },
          fields: [{ type: 'row', fields: [{ type: 'text', key: 'label', label: 'Metin' }, { type: 'link', key: 'href', label: 'Bağlantı' }] }] },
      ] },
    { id: 'order', title: 'Bölüm Sırası', custom: renderOrder,
      desc: 'Ana sayfadaki bölümlerin sırası ve görünürlüğü.' },
    { id: 'seo', title: 'SEO', desc: 'Google sonuçlarında ve sosyal medya paylaşımlarında görünen bilgiler.',
      fields: [
        { type: 'serp' },
        { type: 'text', path: 'seo.title', label: 'Sayfa başlığı', max: 70, hint: 'İdeal uzunluk 50–60 karakter' },
        { type: 'textarea', path: 'seo.description', label: 'Açıklama', rows: 3, max: 170, hint: 'İdeal uzunluk 140–160 karakter' },
      ] },

    { group: 'Ana Sayfa' },
    { id: 'hero', title: 'Giriş', anchor: 'top', desc: 'Ziyaretçinin ilk gördüğü alan.',
      fields: [
        visible('hero'),
        { type: 'textarea', path: 'hero.title', label: 'Başlık', rows: 2, hint: RICH },
        { type: 'textarea', path: 'hero.text', label: 'Açıklama', rows: 3 },
        { type: 'row', fields: [
          { type: 'text', path: 'hero.primaryLabel', label: 'Ana buton metni' },
          { type: 'link', path: 'hero.primaryHref', label: 'Ana buton bağlantısı' },
        ] },
        { type: 'row', fields: [
          { type: 'text', path: 'hero.secondaryLabel', label: 'İkinci buton metni', hint: 'Boş bırakılırsa gizlenir' },
          { type: 'link', path: 'hero.secondaryHref', label: 'İkinci buton bağlantısı' },
        ] },
        { type: 'image', path: 'hero.image', label: 'Sağdaki görsel', hint: 'Boş bırakılırsa logodaki güç simgesi gösterilir. Dikey fotoğraf önerilir (ör. 1200×1500).' },
        { type: 'toggle', path: 'hero.showIndex', label: 'Alt kısımda hizmet listesi görünsün', hint: 'Hizmetler bölümündeki ilk 6 başlık otomatik gelir' },
      ] },
    { id: 'services', title: 'Hizmetler', anchor: 'hizmetler',
      fields: [
        visible('services'), ...head('services'),
        { type: 'list', path: 'services.items', label: 'Hizmetler', titleKey: 'title',
          newItem: { title: 'Yeni hizmet', text: '', tags: '' },
          fields: [
            { type: 'text', key: 'title', label: 'Başlık' },
            { type: 'textarea', key: 'text', label: 'Açıklama', rows: 3 },
            { type: 'text', key: 'tags', label: 'Etiketler', hint: 'Virgülle ayırın' },
          ] },
      ] },
    { id: 'why', title: 'Neden Lumo', anchor: 'neden',
      fields: [
        visible('why'), ...head('why'),
        { type: 'list', path: 'why.items', label: 'Maddeler', titleKey: 'title', newItem: { title: 'Yeni madde', text: '' },
          fields: [{ type: 'text', key: 'title', label: 'Başlık' }, { type: 'textarea', key: 'text', label: 'Açıklama', rows: 2 }] },
      ] },
    { id: 'process', title: 'Çalışma Şekli', anchor: 'surec',
      fields: [
        visible('process'), ...head('process'),
        { type: 'list', path: 'process.steps', label: 'Adımlar', titleKey: 'title', newItem: { title: 'Yeni adım', text: '' },
          hint: 'Adım numaraları sıraya göre otomatik verilir.',
          fields: [{ type: 'text', key: 'title', label: 'Başlık' }, { type: 'textarea', key: 'text', label: 'Açıklama', rows: 2 }] },
      ] },
    { id: 'tech', title: 'Teknolojiler', anchor: 'teknoloji',
      fields: [
        visible('tech'), ...head('tech'),
        { type: 'list', path: 'tech.groups', label: 'Gruplar', titleKey: 'title', newItem: { title: 'Yeni grup', items: '' },
          fields: [{ type: 'text', key: 'title', label: 'Grup adı' }, { type: 'textarea', key: 'items', label: 'Maddeler', rows: 5, hint: 'Her satıra bir madde' }] },
      ] },
    { id: 'about', title: 'Hakkımızda', anchor: 'hakkimizda',
      fields: [
        visible('about'),
        { type: 'text', path: 'about.label', label: 'Küçük etiket' },
        { type: 'textarea', path: 'about.title', label: 'Başlık', rows: 2, hint: RICH },
        { type: 'textarea', path: 'about.text', label: 'Tanıtım metni', rows: 7, hint: 'Paragrafları boş bir satırla ayırın' },
        { type: 'image', path: 'about.image', label: 'Görsel', hint: 'Boş bırakılırsa logo kartları gösterilir. Ekip veya ofis fotoğrafı önerilir.' },
        { type: 'list', path: 'about.values', label: 'Değerler', titleKey: 'title', newItem: { title: 'Yeni değer', text: '' },
          fields: [{ type: 'text', key: 'title', label: 'Başlık' }, { type: 'textarea', key: 'text', label: 'Açıklama', rows: 2 }] },
      ] },
    { id: 'contact', title: 'İletişim', anchor: 'iletisim',
      desc: 'E-posta, telefon ve adres "Firma Bilgileri" sayfasından gelir. Formdan gönderilen mesajlar "Mesajlar" sayfasına düşer.',
      fields: [
        visible('contact'), ...head('contact'),
        { type: 'text', path: 'contact.topics', label: 'Konu seçenekleri', hint: 'Virgülle ayırın. Boş bırakılırsa seçenekler gizlenir.' },
        { type: 'row', fields: [
          { type: 'text', path: 'contact.buttonLabel', label: 'Gönder butonu metni' },
          { type: 'text', path: 'contact.successText', label: 'Gönderim sonrası mesaj' },
        ] },
      ] },
    { id: 'footer', title: 'Alt Bilgi', anchor: 'footer-end',
      fields: [
        { type: 'text', path: 'footer.text', label: 'Logonun altındaki metin' },
        { type: 'text', path: 'footer.copyright', label: 'Telif satırı', hint: 'Başına © ve yıl otomatik eklenir' },
      ] },

    { group: 'Yönetim' },
    { id: 'messages', title: 'Mesajlar', custom: renderMessages, noPreview: true },
    { id: 'media', title: 'Medya', custom: renderMedia, noPreview: true },
    { id: 'account', title: 'Hesap', custom: renderAccount, noPreview: true },
  ];

  const PRESETS = [
    ['Lumo (varsayılan)', { accent: '#ea580c', ink: '#1c1917', soft: '#f5f5f4' }],
    ['Lacivert', { accent: '#ea580c', ink: '#0f172a', soft: '#f1f5f9' }],
    ['Kömür & amber', { accent: '#d97706', ink: '#18181b', soft: '#f4f4f5' }],
    ['Orman', { accent: '#ea580c', ink: '#14231c', soft: '#f2f5f3' }],
  ];

  /* ---------------- durum ---------------- */
  let content = null;
  let savedJSON = '';
  let current = 'dashboard';
  let unread = 0;
  let previewOn = localStorage.getItem('lumo.preview') !== '0';

  const isDirty = () => content && JSON.stringify(content) !== savedJSON;
  function changed() {
    const d = isDirty();
    $('#dirty').hidden = !d;
    $('#discardBtn').hidden = !d;
    $('#saveBtn').disabled = !d;
    schedulePreview();
  }

  /* ---------------- alanlar ---------------- */
  function field(f, get, set) {
    const wrap = (input, extra) => h('label', { class: 'f' + (f.w ? ' w-' + f.w : '') },
      h('span', null, f.label, f.max ? h('em', { class: 'count' }) : null), input, extra, f.hint ? h('small', null, f.hint) : null);
    const counter = (el, input) => {
      const c = $('.count', el); if (!c) return;
      const upd = () => { const n = input.value.length; c.textContent = `${n}/${f.max}`; c.classList.toggle('over', n > f.max); };
      input.addEventListener('input', upd); upd();
    };

    switch (f.type) {
      case 'row': return h('div', { class: 'row' }, f.fields.map((x) => field(x, x.key ? () => get()[x.key] : () => getPath(content, x.path), x.key ? (v) => { get()[x.key] = v; } : (v) => setPath(content, x.path, v))));
      case 'heading': return h('div', { class: 'f-heading' }, h('h3', null, f.label), f.hint ? h('p', null, f.hint) : null);
      case 'text': case 'link': {
        const input = h('input', { type: 'text', value: get() ?? '', spellcheck: f.type === 'link' ? 'false' : 'true', class: f.type === 'link' ? 'mono' : '' });
        input.addEventListener('input', () => { set(input.value); changed(); });
        const el = wrap(input, f.type === 'link' ? h('div', { class: 'quick' }, ['#hizmetler', '#surec', '#teknoloji', '#hakkimizda', '#iletisim'].map((a) =>
          h('button', { type: 'button', onclick: () => { input.value = a; set(a); changed(); } }, a))) : null);
        counter(el, input);
        return el;
      }
      case 'textarea': {
        const input = h('textarea', { rows: f.rows || 3 });
        input.value = get() ?? '';
        input.addEventListener('input', () => { set(input.value); changed(); });
        const el = wrap(input);
        counter(el, input);
        return el;
      }
      case 'toggle': {
        const input = h('input', { type: 'checkbox', checked: get() !== false });
        input.addEventListener('change', () => { set(input.checked); changed(); });
        return h('label', { class: 'toggle' }, input, h('i'), h('span', null, f.label, f.hint ? h('small', null, f.hint) : null));
      }
      case 'color': {
        const val = get() || '#000000';
        const pick = h('input', { type: 'color', value: val });
        const txt = h('input', { type: 'text', value: val, class: 'mono', maxlength: 7 });
        pick.addEventListener('input', () => { txt.value = pick.value; set(pick.value); changed(); });
        txt.addEventListener('input', () => { if (/^#[0-9a-f]{6}$/i.test(txt.value)) { pick.value = txt.value; set(txt.value); changed(); } });
        return wrap(h('div', { class: 'color' }, pick, txt));
      }
      case 'image': return imageField(f, get, set);
      case 'list': return listField(f, get, set);
      case 'presets': return h('div', { class: 'presets' }, PRESETS.map(([name, t]) =>
        h('button', { type: 'button', class: 'preset', onclick: () => { Object.assign(content.theme, t); renderPage(); changed(); } },
          h('span', { class: 'sw' }, h('i', { style: `background:${t.ink}` }), h('i', { style: `background:${t.accent}` }), h('i', { style: `background:${t.soft}` })), name)));
      case 'serp': {
        const box = h('div', { class: 'serp' });
        const draw = () => {
          box.replaceChildren(h('small', null, 'Google’da yaklaşık görünüm'), h('cite', null, location.host),
            h('strong', null, content.seo.title || content.site.name), h('p', null, content.seo.description || ''));
        };
        draw();
        const onInput = () => (box.isConnected ? draw() : document.removeEventListener('input', onInput));
        document.addEventListener('input', onInput);
        return box;
      }
    }
    return h('div');
  }

  function imageField(f, get, set) {
    const box = h('div', { class: 'img-field' + (f.dark ? ' dark' : '') + (f.contain ? ' contain' : '') });
    const draw = () => {
      const url = get();
      box.replaceChildren(
        h('div', { class: 'img-thumb' }, url ? h('img', { src: url, alt: '' }) : h('span', null, 'Görsel yok')),
        h('div', { class: 'img-actions' },
          h('label', { class: 'b b-ghost b-sm' }, 'Yükle', h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async (e) => {
            const file = e.target.files[0]; if (!file) return;
            try { const r = await uploadFile(file); set(r.url); draw(); changed(); toast('Görsel yüklendi'); } catch (err) { toast(err.message, 'err'); }
          } })),
          h('button', { type: 'button', class: 'b b-ghost b-sm', onclick: () => pickMedia((u) => { set(u); draw(); changed(); }) }, 'Kütüphaneden seç'),
          url ? h('button', { type: 'button', class: 'b b-ghost b-sm danger', onclick: () => { set(''); draw(); changed(); } }, 'Kaldır') : null));
    };
    draw();
    return h('div', { class: 'f' }, h('span', null, f.label), box, f.hint ? h('small', null, f.hint) : null);
  }

  function listField(f, get, set) {
    if (!Array.isArray(get())) set([]);
    const el = h('div', { class: 'list' });
    const open = new Set();
    const draw = () => {
      const arr = get();
      el.replaceChildren(
        h('div', { class: 'list-head' }, h('h3', null, f.label, h('em', null, arr.length)), f.hint ? h('p', null, f.hint) : null),
        ...arr.map((item, i) => {
          const isOpen = open.has(item);
          const title = h('span', { class: 'li-title' }, item[f.titleKey] || '(başlıksız)');
          const body = h('div', { class: 'li-body' }, f.fields.map((x) => field(x, x.type === 'row' ? () => item : () => item[x.key], (v) => { item[x.key] = v; })));
          body.addEventListener('input', () => { title.textContent = item[f.titleKey] || '(başlıksız)'; });
          const move = (d) => { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; draw(); changed(); };
          return h('div', { class: 'li' + (isOpen ? ' open' : '') },
            h('div', { class: 'li-head', onclick: (e) => { if (e.target.closest('button')) return; isOpen ? open.delete(item) : open.add(item); draw(); } },
              h('span', { class: 'li-no' }, String(i + 1).padStart(2, '0')), title,
              h('div', { class: 'li-actions' },
                h('button', { type: 'button', title: 'Yukarı taşı', disabled: i === 0, onclick: () => move(-1) }, '↑'),
                h('button', { type: 'button', title: 'Aşağı taşı', disabled: i === arr.length - 1, onclick: () => move(1) }, '↓'),
                h('button', { type: 'button', title: 'Sil', class: 'danger', onclick: () => {
                  if (!confirm(`"${item[f.titleKey] || 'Bu öğe'}" silinsin mi?`)) return;
                  arr.splice(i, 1); draw(); changed();
                } }, '✕')),
              h('span', { class: 'chev' }, isOpen ? '−' : '+')),
            isOpen ? body : null);
        }),
        h('button', { type: 'button', class: 'b b-ghost add', onclick: () => { const n = clone(f.newItem); arr.push(n); open.add(n); draw(); changed(); } }, '+ Ekle'));
    };
    draw();
    return el;
  }

  /* ---------------- sayfalar ---------------- */
  function renderNav() {
    const nav = $('#sideNav');
    nav.replaceChildren(...PAGES.map((p) => p.group
      ? h('p', { class: 'side-group' }, p.group)
      : h('a', { href: '#' + p.id, class: p.id === current ? 'on' : '' }, p.title,
        p.id === 'messages' && unread ? h('em', null, unread) : null)));
  }

  function renderPage() {
    const page = PAGES.find((p) => p.id === current) || PAGES[0];
    $('#pageTitle').textContent = page.title;
    const c = $('#content');
    const scroll = c.scrollTop;
    c.replaceChildren();
    const inner = h('div', { class: 'page' });
    if (page.desc) inner.append(h('p', { class: 'page-desc' }, page.desc));
    if (page.custom) page.custom(inner);
    else inner.append(...page.fields.map((f) => field(f, () => getPath(content, f.path), (v) => setPath(content, f.path, v))));
    c.append(inner);
    if (renderPage.same === current) c.scrollTop = scroll;
    renderPage.same = current;
    $('#work').classList.toggle('no-preview', !previewOn || Boolean(page.noPreview));
    $('#togglePreview').hidden = Boolean(page.noPreview);
    schedulePreview(true);
  }

  async function renderDashboard(el) {
    const msgs = await api('/api/admin/messages').catch(() => []);
    const order = content.layout.order.filter((k) => SECTION_NAMES[k]);
    const hidden = order.filter((k) => content[k] && content[k].visible === false);
    el.append(...[
      h('div', { class: 'stats' },
        h('a', { class: 'stat', href: '#messages' }, h('strong', null, String(msgs.filter((m) => !m.read).length)), h('span', null, 'okunmamış mesaj')),
        h('a', { class: 'stat', href: '#messages' }, h('strong', null, String(msgs.length)), h('span', null, 'toplam mesaj')),
        h('a', { class: 'stat', href: '#order' }, h('strong', null, `${order.length - hidden.length}/${order.length}`), h('span', null, 'bölüm yayında'))),
      h('h3', { class: 'sub' }, 'Sayfa bölümleri'),
      h('div', { class: 'quick-grid' }, order.map((k) => h('a', { href: '#' + k, class: 'quick-card' + (hidden.includes(k) ? ' off' : '') },
        h('strong', null, SECTION_NAMES[k]), h('span', null, hidden.includes(k) ? 'Gizli' : 'Yayında')))),
      msgs.length ? h('h3', { class: 'sub' }, 'Son mesajlar') : null,
      ...msgs.slice(0, 3).map((m) => h('a', { href: '#messages', class: 'mini-msg' + (m.read ? '' : ' unread') },
        h('strong', null, m.name), h('span', null, m.message.slice(0, 110)), h('time', null, fmtDate(m.createdAt))))].filter(Boolean));
  }

  function renderOrder(el) {
    const order = content.layout.order;
    Object.keys(SECTION_NAMES).forEach((k) => { if (!order.includes(k)) order.push(k); });
    const list = h('div', { class: 'order' });
    const draw = () => list.replaceChildren(...order.filter((k) => SECTION_NAMES[k]).map((k, i, arr) => {
      const vis = content[k].visible !== false;
      const move = (d) => {
        const a = order.indexOf(k); const b = order.indexOf(arr[i + d]);
        [order[a], order[b]] = [order[b], order[a]]; draw(); changed();
      };
      return h('div', { class: 'order-row' + (vis ? '' : ' off') },
        h('span', { class: 'li-no' }, String(i + 1).padStart(2, '0')),
        h('a', { href: '#' + k }, SECTION_NAMES[k]),
        h('label', { class: 'toggle sm' }, h('input', { type: 'checkbox', checked: vis, onchange: (e) => { content[k].visible = e.target.checked; draw(); changed(); } }), h('i'), h('span', null, vis ? 'Görünür' : 'Gizli')),
        h('div', { class: 'li-actions' },
          h('button', { type: 'button', disabled: i === 0, onclick: () => move(-1) }, '↑'),
          h('button', { type: 'button', disabled: i === arr.length - 1, onclick: () => move(1) }, '↓')));
    }));
    draw();
    el.append(list);
  }

  async function renderMessages(el) {
    let msgs = await api('/api/admin/messages');
    const box = h('div', { class: 'msgs' });
    const draw = () => {
      unread = msgs.filter((m) => !m.read).length; renderNav();
      if (!msgs.length) return box.replaceChildren(h('p', { class: 'empty' }, 'Henüz mesaj yok. Sitedeki iletişim formundan gönderilen mesajlar burada görünür.'));
      box.replaceChildren(...msgs.map((m) => h('details', { class: 'msg' + (m.read ? '' : ' unread'), ontoggle: async (e) => {
        if (e.target.open && !m.read) { m.read = true; await api('/api/admin/messages/' + m.id, { method: 'PATCH', body: { read: true } }).catch(() => {}); e.target.classList.remove('unread'); unread--; renderNav(); }
      } },
        h('summary', null, h('strong', null, m.name), h('span', null, [m.company, m.subject].filter(Boolean).join(' · ')), h('time', null, fmtDate(m.createdAt))),
        h('div', { class: 'msg-body' },
          h('dl', null,
            h('dt', null, 'E-posta'), h('dd', null, h('a', { href: 'mailto:' + m.email }, m.email)),
            m.phone ? [h('dt', null, 'Telefon'), h('dd', null, h('a', { href: 'tel:' + m.phone.replace(/[^\d+]/g, '') }, m.phone))] : null,
            m.company ? [h('dt', null, 'Firma'), h('dd', null, m.company)] : null,
            m.subject ? [h('dt', null, 'Konu'), h('dd', null, m.subject)] : null),
          h('p', { class: 'msg-text' }, m.message),
          h('div', { class: 'msg-actions' },
            h('a', { class: 'b b-primary b-sm', href: `mailto:${m.email}?subject=${encodeURIComponent('Re: ' + (m.subject || 'Lumo Teknoloji'))}` }, 'E-postayla yanıtla'),
            h('button', { class: 'b b-ghost b-sm', onclick: async () => { m.read = !m.read; await api('/api/admin/messages/' + m.id, { method: 'PATCH', body: { read: m.read } }); draw(); } }, m.read ? 'Okunmadı işaretle' : 'Okundu işaretle'),
            h('button', { class: 'b b-ghost b-sm danger', onclick: async () => {
              if (!confirm('Bu mesaj silinsin mi?')) return;
              await api('/api/admin/messages/' + m.id, { method: 'DELETE' }); msgs = msgs.filter((x) => x !== m); draw(); toast('Mesaj silindi');
            } }, 'Sil'))))));
    };
    draw();
    el.append(box);
  }

  async function renderMedia(el) {
    const grid = h('div', { class: 'media-grid' });
    const up = h('label', { class: 'b b-primary' }, 'Görsel yükle', h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: async (e) => {
      for (const file of e.target.files) { try { await uploadFile(file); } catch (err) { toast(err.message, 'err'); } }
      toast('Yükleme tamamlandı'); draw();
    } }));
    const draw = async () => {
      const files = await api('/api/admin/media');
      if (!files.length) return grid.replaceChildren(h('p', { class: 'empty' }, 'Henüz görsel yüklenmedi.'));
      grid.replaceChildren(...files.map((f) => h('figure', { class: 'media-item' },
        h('img', { src: f.url, alt: '', loading: 'lazy' }),
        h('figcaption', null, h('span', null, f.name), h('small', null, fmtSize(f.size) + (f.used ? ' · kullanımda' : '')),
          !f.used ? h('button', { class: 'link danger', onclick: async () => {
            if (!confirm(f.name + ' silinsin mi?')) return;
            try { await api('/api/admin/media/' + encodeURIComponent(f.name), { method: 'DELETE' }); draw(); } catch (err) { toast(err.message, 'err'); }
          } }, 'Sil') : null))));
    };
    el.append(h('p', { class: 'page-desc' }, 'Yüklenen görseller burada listelenir. Kullanımdaki görseller silinemez.'), h('div', { class: 'toolbar' }, up), grid);
    draw();
  }

  function renderAccount(el) {
    const form = h('form', { class: 'account' },
      h('label', { class: 'f' }, h('span', null, 'Kullanıcı adı'), h('input', { name: 'username', value: $('#who').textContent, autocomplete: 'username' })),
      h('label', { class: 'f' }, h('span', null, 'Mevcut şifre'), h('input', { name: 'current', type: 'password', required: true, autocomplete: 'current-password' })),
      h('label', { class: 'f' }, h('span', null, 'Yeni şifre'), h('input', { name: 'next', type: 'password', required: true, minlength: 8, autocomplete: 'new-password' }), h('small', null, 'En az 8 karakter')),
      h('button', { class: 'b b-primary', type: 'submit' }, 'Şifreyi güncelle'));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      try { await api('/api/admin/password', { method: 'POST', body: d }); $('#who').textContent = d.username; form.reset(); toast('Hesap bilgileri güncellendi'); } catch (err) { toast(err.message, 'err'); }
    });
    const reset = h('div', { class: 'danger-zone' },
      h('h3', null, 'Varsayılan içeriğe dön'),
      h('p', null, 'Tüm metinleri ilk kurulumdaki haline getirir. Değişiklik kaydedilene kadar uygulanmaz; beğenmezseniz "Vazgeç" deyin.'),
      h('button', { class: 'b b-ghost danger', onclick: async () => {
        if (!confirm('Tüm içerik varsayılana döndürülsün mü? (Kaydedene kadar sitede değişmez)')) return;
        content = await api('/api/admin/defaults'); changed(); toast('Varsayılan içerik yüklendi — kaydetmeyi unutmayın');
      } }, 'Varsayılana döndür'));
    el.append(form, reset);
  }

  /* ---------------- medya ---------------- */
  async function uploadFile(file) {
    const fd = new FormData(); fd.append('file', file);
    return api('/api/admin/upload', { method: 'POST', body: fd });
  }
  let pickCb = null;
  async function pickMedia(cb) {
    pickCb = cb;
    const modal = $('#mediaModal');
    const grid = $('#modalGrid');
    const files = await api('/api/admin/media');
    grid.replaceChildren(...(files.length ? files.map((f) => h('button', { type: 'button', class: 'media-item pick', onclick: () => { modal.close(); pickCb(f.url); } },
      h('img', { src: f.url, alt: '', loading: 'lazy' }), h('span', null, f.name))) : [h('p', { class: 'empty' }, 'Henüz görsel yok. "Yeni yükle" ile ekleyin.')]));
    modal.showModal();
  }
  $('#modalUpload').addEventListener('change', async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try { const r = await uploadFile(file); $('#mediaModal').close(); pickCb(r.url); toast('Görsel yüklendi'); } catch (err) { toast(err.message, 'err'); }
    e.target.value = '';
  });
  $('#mediaModal').addEventListener('click', (e) => { if (e.target.matches('[data-close]') || e.target.id === 'mediaModal') $('#mediaModal').close(); });

  /* ---------------- önizleme ---------------- */
  let pvTimer = null;
  let pvBusy = false;
  function schedulePreview(jump) {
    const page = PAGES.find((p) => p.id === current);
    if (!previewOn || !page || page.noPreview) return;
    clearTimeout(pvTimer);
    pvTimer = setTimeout(() => loadPreview(jump ? page.anchor : null), jump ? 50 : 400);
  }
  async function loadPreview(anchor) {
    if (pvBusy) return schedulePreview();
    pvBusy = true;
    const frame = $('#pvFrame');
    let y = 0;
    try { y = frame.contentWindow.scrollY; } catch {}
    try {
      const html = await api('/api/admin/preview', { method: 'POST', body: content });
      frame.onload = () => {
        const w = frame.contentWindow;
        if (anchor === 'footer-end') w.scrollTo(0, w.document.body.scrollHeight);
        else if (anchor) { const t = w.document.getElementById(anchor); if (t) w.scrollTo(0, t.offsetTop - 60); }
        else w.scrollTo(0, y);
      };
      frame.srcdoc = html;
    } catch (e) { /* önizleme hatası düzenlemeyi engellemesin */ }
    pvBusy = false;
  }
  $('#togglePreview').addEventListener('click', () => {
    previewOn = !previewOn; localStorage.setItem('lumo.preview', previewOn ? '1' : '0');
    $('#work').classList.toggle('no-preview', !previewOn);
    if (previewOn) schedulePreview(true);
  });
  /* masaüstü önizleme: 1280 px genişliğinde çizip panele sığacak şekilde küçült */
  const DESKTOP_W = 1280;
  function fitPreview() {
    const stage = $('#pvStage'); const frame = $('#pvFrame');
    if (stage.classList.contains('mobile')) { frame.style.width = frame.style.height = frame.style.transform = ''; return; }
    const w = stage.clientWidth - 28; const hgt = stage.clientHeight - 28;
    if (w <= 0) return;
    const s = Math.min(1, w / DESKTOP_W);
    frame.style.width = DESKTOP_W + 'px';
    frame.style.height = hgt / s + 'px';
    frame.style.transform = `scale(${s})`;
  }
  new ResizeObserver(fitPreview).observe($('#pvStage'));
  $('#device').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $('#device').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    $('#pvStage').classList.toggle('mobile', b.dataset.d === 'mobile');
    fitPreview();
  });

  /* ---------------- kaydet ---------------- */
  async function save() {
    if (!isDirty()) return;
    const btn = $('#saveBtn');
    btn.disabled = true; btn.textContent = 'Kaydediliyor…';
    try {
      await api('/api/admin/content', { method: 'PUT', body: content });
      savedJSON = JSON.stringify(content);
      toast('Kaydedildi — site güncellendi');
    } catch (e) { toast(e.message, 'err'); }
    btn.textContent = 'Kaydet';
    changed();
  }
  $('#saveBtn').addEventListener('click', save);
  $('#discardBtn').addEventListener('click', () => {
    if (!confirm('Kaydedilmemiş tüm değişiklikler geri alınsın mı?')) return;
    content = JSON.parse(savedJSON); renderPage(); changed();
  });
  document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); } });
  window.addEventListener('beforeunload', (e) => { if (isDirty()) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------------- gezinme ---------------- */
  function route() {
    const id = location.hash.slice(1);
    current = PAGES.some((p) => p.id === id) ? id : 'dashboard';
    renderNav(); renderPage();
    document.body.classList.remove('nav-open');
  }
  window.addEventListener('hashchange', route);
  $('#menuBtn').addEventListener('click', () => document.body.classList.toggle('nav-open'));
  $('#scrim').addEventListener('click', () => document.body.classList.remove('nav-open'));

  /* ---------------- giriş ---------------- */
  function showLogin() {
    $('#app').hidden = true; $('#login').hidden = false;
    setTimeout(() => $('#loginForm [name=username]').focus(), 50);
  }
  async function start(username) {
    $('#who').textContent = username;
    content = await api('/api/admin/content');
    savedJSON = JSON.stringify(content);
    const msgs = await api('/api/admin/messages').catch(() => []);
    unread = msgs.filter((m) => !m.read).length;
    $('#login').hidden = true; $('#app').hidden = false;
    changed(); route();
  }
  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    $('#loginErr').textContent = '';
    try { const r = await api('/api/admin/login', { method: 'POST', body: d }); e.target.reset(); start(r.username); } catch (err) { $('#loginErr').textContent = err.message; }
  });
  $('#logout').addEventListener('click', async () => {
    if (isDirty() && !confirm('Kaydedilmemiş değişiklikler var. Yine de çıkılsın mı?')) return;
    await api('/api/admin/logout', { method: 'POST' }).catch(() => {});
    savedJSON = JSON.stringify(content); showLogin();
  });

  api('/api/admin/me').then((r) => start(r.username)).catch(() => showLogin());
})();
