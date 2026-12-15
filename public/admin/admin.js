/* Lumo Teknoloji — yönetim paneli (TR/EN, çok sayfalı site)
   Şema tabanlı düzenleyici: PAGES listesindeki her alan content.json içindeki bir yola bağlıdır.
   Metin alanları iki dillidir: değer ya düz metin (Türkçe) ya da { tr, en } nesnesidir.
   Üst çubuktaki TR/EN düğmesi hangi dilin düzenlendiğini seçer; İngilizcesi boş bırakılan alanlarda sitede Türkçesi görünür. */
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
  /* iki dilli değerin seçili dildeki metni */
  const tv = (v, l = lang) => (v && typeof v === 'object' ? (l === 'en' ? v.en || v.tr : v.tr) || '' : String(v ?? ''));
  const slugify = (s) => String(s || '').toLowerCase()
    .replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c]))
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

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

  /* site adresleri (views/i18n.js ile aynı) */
  const PATHS = { home: ['', ''], services: ['hizmetler', 'services'], products: ['urunler', 'products'], projects: ['projeler', 'projects'], references: ['referanslar', 'references'], blog: ['blog', 'blog'], about: ['hakkimizda', 'about'], contact: ['iletisim', 'contact'], kvkk: ['kvkk', 'privacy'], cookies: ['cerez-politikasi', 'cookies'] };
  const sitePath = (key, ...rest) => {
    const parts = [PATHS[key][lang === 'en' ? 1 : 0], ...rest].filter(Boolean);
    return (lang === 'en' ? '/en' : '') + (parts.length ? '/' + parts.join('/') : '') || '/';
  };
  const PAGE_NAMES = { services: 'Hizmetler', products: 'Ürünler', projects: 'Projeler', references: 'Referanslar', blog: 'Blog', about: 'Hakkımızda', contact: 'İletişim' };
  const LINKS = ['@contact', '@services', '@products', '@products/lumo-paper', '@about', '@blog', '@projects'];
  const ICONS = { chip: 'İşlemci', board: 'Devre kartı', web: 'Web', erp: 'Grafik / ERP', iot: 'Kablosuz', mobile: 'Telefon', tag: 'Etiket', gateway: 'Gateway', panel: 'Panel' };

  /* ---------------- şema ---------------- */
  const RICH = '**kelime** yazarsanız turuncu görünür. Enter ile alt satıra geçer.';
  const MD = 'Paragrafları boş satırla ayırın. "## " ara başlık, "- " madde, **kalın** için.';
  const visible = (p, label = 'Bu bölüm sitede görünsün') => ({ type: 'toggle', path: p + '.visible', label });
  const head = (p, withText = true) => [
    { type: 'text', path: p + '.label', label: 'Küçük etiket', hint: 'Başlığın üstündeki kısa yazı' },
    { type: 'textarea', path: p + '.title', label: 'Başlık', rows: 2, hint: RICH },
    withText && { type: 'textarea', path: p + '.text', label: 'Açıklama', rows: 3, hint: 'Paragrafları boş bir satırla ayırın' },
  ].filter(Boolean);
  const tt = (key, label, extra = {}) => ({ type: 'text', key, label, ...extra });
  const ta = (key, label, rows = 3, extra = {}) => ({ type: 'textarea', key, label, rows, ...extra });
  const titleText = (newTitle) => ({ titleKey: 'title', newItem: { title: { tr: newTitle, en: '' }, text: '' }, fields: [tt('title', 'Başlık'), ta('text', 'Açıklama', 2)] });
  const seoFields = [
    { type: 'heading', label: 'SEO', hint: 'Boş bırakılırsa başlık ve özet kullanılır.' },
    { type: 'text', key: 'seo.title', label: 'SEO başlığı', max: 70 },
    { type: 'textarea', key: 'seo.description', label: 'SEO açıklaması', rows: 2, max: 170 },
  ];
  const slugField = { type: 'slug', key: 'slug', label: 'Adres (slug)', hint: 'Yalnızca küçük harf, rakam ve tire. Değiştirirseniz eski adres çalışmaz.' };
  const visField = { type: 'toggle', key: 'visible', label: 'Sitede görünsün' };
  const faqList = { type: 'list', key: 'faq', label: 'Sıkça sorulan sorular', titleKey: 'q', newItem: { q: { tr: 'Yeni soru', en: '' }, a: '' }, fields: [tt('q', 'Soru'), ta('a', 'Cevap', 4, { hint: MD })] };

  const HOME_NAMES = { hero: 'Giriş', services: 'Hizmetler', product: 'Ürün tanıtımı', why: 'Neden Lumo', process: 'Çalışma şekli', projects: 'Projeler', references: 'Referans logoları', blog: 'Blog yazıları', cta: 'Harekete geçirme bandı' };

  const PAGES = [
    { id: 'dashboard', title: 'Genel Bakış', custom: renderDashboard, preview: () => sitePath('home') },

    { group: 'Site' },
    { id: 'company', title: 'Firma Bilgileri', preview: () => sitePath('contact'),
      desc: 'İletişim sayfasında ve alt bilgide kullanılır.',
      fields: [
        { type: 'row', fields: [
          { type: 'text', path: 'site.name', label: 'Firma adı', plain: true },
          { type: 'text', path: 'site.tagline', label: 'Alt yazı', hint: 'Alt bilgide logonun altında görünür' },
        ] },
        { type: 'row', fields: [
          { type: 'text', path: 'site.email', label: 'E-posta', plain: true },
          { type: 'text', path: 'site.phone', label: 'Telefon', plain: true },
        ] },
        { type: 'textarea', path: 'site.address', label: 'Adres', rows: 2 },
        { type: 'text', path: 'site.hours', label: 'Çalışma saatleri', hint: 'Boş bırakılırsa gösterilmez' },
        { type: 'heading', label: 'Sosyal medya', hint: 'Tam adresi yazın (https://…). Boş bırakılanlar gösterilmez.' },
        { type: 'row', fields: [
          { type: 'text', path: 'site.linkedin', label: 'LinkedIn', plain: true },
          { type: 'text', path: 'site.instagram', label: 'Instagram', plain: true },
        ] },
        { type: 'row', fields: [
          { type: 'text', path: 'site.github', label: 'GitHub', plain: true },
          { type: 'text', path: 'site.youtube', label: 'YouTube', plain: true },
        ] },
      ] },
    { id: 'brand', title: 'Logo ve Renkler', preview: () => sitePath('about'),
      desc: 'Logo yüklemezseniz sitede güç simgeli yazı logosu kullanılır.',
      fields: [
        { type: 'row', fields: [
          { type: 'image', path: 'site.logo', label: 'Logo (koyu zemin için)', hint: 'Beyaz/açık renkli, şeffaf PNG veya SVG.', dark: true, contain: true },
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
    { id: 'effects', title: 'Hareket ve Efektler', preview: () => sitePath('home'),
      desc: 'Fareye bağlı efektler yalnızca bilgisayarda çalışır; telefonda ve "hareketi azalt" ayarı açık cihazlarda otomatik kapanır. Önizlemede açılış animasyonları gösterilmez, sonucu "Siteyi aç" ile görün.',
      fields: [
        { type: 'toggle', path: 'effects.circuit', label: 'Devre kartı arka planı', hint: 'Sayfa başlıklarında PCB yolları; fare yaklaştıkça aydınlanır' },
        { type: 'toggle', path: 'effects.power', label: 'Hareketli güç düğmesi', hint: 'Ana sayfada logo açılışta çizilir, fareye doğru eğilir, tıklanınca sinyal yayar' },
        { type: 'toggle', path: 'effects.crosshair', label: 'CAD imleci', hint: 'Başlık alanında fareyi takip eden artı çizgileri ve X/Y koordinatı' },
        { type: 'toggle', path: 'effects.reveal', label: 'Başlık animasyonu', hint: 'Başlıklar kelime kelime aşağıdan gelir' },
        { type: 'toggle', path: 'effects.signal', label: 'Sinyal efektleri', hint: 'Adımlar kaydırdıkça sırayla yanar; "Neden Lumo" bölümünde lojik analizör' },
        { type: 'toggle', path: 'effects.esl', label: 'E-kağıt etiket animasyonu', hint: 'Lumo Paper etiketlerinde fiyat, gerçek e-kağıt gibi yanıp sönerek değişir' },
        { type: 'toggle', path: 'effects.magnetic', label: 'Mıknatıslı butonlar', hint: 'Butonlar fareye doğru hafifçe çekilir' },
      ] },
    { id: 'languages', title: 'Diller', preview: () => '/en',
      desc: 'Türkçe her zaman açıktır. İngilizce açıkken siteye /en adresleri ve menüye dil düğmesi eklenir. Metinlerin İngilizcesini girmek için sağ üstteki EN düğmesine geçin; İngilizcesi boş kalan alanlarda Türkçe metin gösterilir.',
      fields: [{ type: 'toggle', path: 'languages.en', label: 'İngilizce site yayında' }] },
    { id: 'menu', title: 'Menü', preview: () => sitePath('home'),
      desc: 'Üst menü. Sayfa seçerseniz bağlantı dile göre otomatik oluşur; Hizmetler ve Ürünler alt menüleri kendiliğinden dolar. Projeler, Referanslar ve Blog, içlerinde görünür öğe yoksa menüde gösterilmez.',
      fields: [
        { type: 'row', fields: [
          { type: 'text', path: 'header.ctaLabel', label: 'Sağdaki buton metni', hint: 'Boş bırakılırsa buton gizlenir' },
          { type: 'link', path: 'header.ctaHref', label: 'Buton bağlantısı' },
        ] },
        { type: 'list', path: 'nav', label: 'Menü bağlantıları', titleFn: (n) => tv(n.label) || PAGE_NAMES[n.page] || n.href || 'Bağlantı', newItem: { page: '', label: { tr: 'Yeni bağlantı', en: '' }, href: '#', visible: true },
          fields: [
            visField,
            { type: 'row', fields: [
              { type: 'select', key: 'page', label: 'Sayfa', options: [['', '— Özel bağlantı —'], ...Object.entries(PAGE_NAMES)] },
              tt('label', 'Metin', { hint: 'Sayfa seçiliyse boş bırakabilirsiniz' }),
              { type: 'link', key: 'href', label: 'Özel bağlantı', hint: 'Yalnızca sayfa seçilmediyse kullanılır' },
            ] },
          ] },
      ] },
    { id: 'seo', title: 'SEO', preview: () => sitePath('home'), desc: 'Ana sayfanın Google sonuçlarında ve paylaşımlarda görünen bilgileri. Diğer sayfalar kendi başlığını kullanır.',
      fields: [
        { type: 'serp' },
        { type: 'text', path: 'seo.title', label: 'Sayfa başlığı', max: 70, hint: 'İdeal uzunluk 50–60 karakter' },
        { type: 'textarea', path: 'seo.description', label: 'Açıklama', rows: 3, max: 170, hint: 'İdeal uzunluk 140–160 karakter' },
      ] },

    { group: 'Ana Sayfa' },
    { id: 'order', title: 'Bölüm Sırası', custom: renderOrder, preview: () => sitePath('home'), desc: 'Ana sayfadaki bölümlerin sırası ve görünürlüğü. Projeler, referans ve blog bölümleri, içerik yoksa kendiliğinden gizlenir.' },
    { id: 'h-hero', title: 'Giriş', preview: () => sitePath('home'), desc: 'Ziyaretçinin ilk gördüğü alan.',
      fields: [
        visible('home.hero'),
        { type: 'textarea', path: 'home.hero.title', label: 'Başlık', rows: 2, hint: RICH },
        { type: 'textarea', path: 'home.hero.text', label: 'Açıklama', rows: 3 },
        { type: 'row', fields: [{ type: 'text', path: 'home.hero.primaryLabel', label: 'Ana buton metni' }, { type: 'link', path: 'home.hero.primaryHref', label: 'Ana buton bağlantısı' }] },
        { type: 'row', fields: [{ type: 'text', path: 'home.hero.secondaryLabel', label: 'İkinci buton metni', hint: 'Boş bırakılırsa gizlenir' }, { type: 'link', path: 'home.hero.secondaryHref', label: 'İkinci buton bağlantısı' }] },
        { type: 'image', path: 'home.hero.image', label: 'Sağdaki görsel', hint: 'Boş bırakılırsa hareketli güç simgesi gösterilir.' },
        { type: 'toggle', path: 'home.hero.showIndex', label: 'Alt kısımda hizmet listesi görünsün' },
      ] },
    { id: 'h-services', title: 'Hizmetler bölümü', preview: () => sitePath('home'), desc: 'Hizmetlerin kendisi "İçerik → Hizmetler" sayfasından düzenlenir.', fields: [visible('home.services'), ...head('home.services')] },
    { id: 'h-product', title: 'Ürün tanıtımı', preview: () => sitePath('home'),
      fields: [
        visible('home.product'),
        { type: 'select', path: 'home.product.slug', label: 'Tanıtılan ürün', options: () => (content.products || []).map((p) => [p.slug, p.name]) },
        ...head('home.product'),
        { type: 'textarea', path: 'home.product.points', label: 'Maddeler', rows: 4, hint: 'Her satıra bir madde' },
      ] },
    { id: 'h-why', title: 'Neden Lumo', preview: () => sitePath('home'),
      fields: [visible('home.why'), ...head('home.why'), { type: 'list', path: 'home.why.items', label: 'Maddeler', ...titleText('Yeni madde') }] },
    { id: 'h-process', title: 'Çalışma şekli', preview: () => sitePath('home'),
      fields: [visible('home.process'), ...head('home.process', false), { type: 'list', path: 'home.process.steps', label: 'Adımlar', hint: 'Adım numaraları sıraya göre verilir.', ...titleText('Yeni adım') }] },
    { id: 'h-more', title: 'Projeler, Referans, Blog', preview: () => sitePath('home'),
      desc: 'Bu bölümler ilgili içerikten en fazla 3 (logolarda 12) öğe gösterir.',
      fields: [
        { type: 'heading', label: 'Projeler bölümü' }, visible('home.projects'), ...head('home.projects'),
        { type: 'heading', label: 'Referans logoları' }, visible('home.references'), ...head('home.references'),
        { type: 'heading', label: 'Blog bölümü' }, visible('home.blog'), ...head('home.blog'),
      ] },
    { id: 'h-cta', title: 'Harekete geçirme bandı', preview: () => sitePath('home'), desc: 'Turuncu bant. Ana sayfa dahil neredeyse tüm sayfaların altında görünür.',
      fields: [
        visible('home.cta', 'Bant görünsün'),
        { type: 'textarea', path: 'home.cta.title', label: 'Başlık', rows: 2, hint: RICH },
        { type: 'textarea', path: 'home.cta.text', label: 'Açıklama', rows: 2 },
        { type: 'row', fields: [{ type: 'text', path: 'home.cta.primaryLabel', label: 'Ana buton metni' }, { type: 'link', path: 'home.cta.primaryHref', label: 'Ana buton bağlantısı' }] },
        { type: 'row', fields: [{ type: 'text', path: 'home.cta.secondaryLabel', label: 'İkinci buton metni' }, { type: 'link', path: 'home.cta.secondaryHref', label: 'İkinci buton bağlantısı' }] },
      ] },

    { group: 'İçerik' },
    { id: 'services', title: 'Hizmetler', collection: {
      path: 'services', titleFn: (s) => tv(s.title), subFn: (s) => tv(s.summary), url: (s) => sitePath('services', s.slug), listUrl: () => sitePath('services'),
      newItem: () => ({ slug: 'yeni-hizmet', visible: true, icon: 'chip', image: '', title: { tr: 'Yeni hizmet', en: '' }, summary: '', intro: '', features: [], deliverables: '', tech: '', useCases: [], faq: [], seo: { title: '', description: '' } }),
      fields: [
        visField,
        { type: 'row', fields: [tt('title', 'Hizmet adı'), slugField] },
        ta('summary', 'Kısa özet', 2, { hint: 'Kartlarda ve menüde görünür' }),
        ta('intro', 'Giriş yazısı', 8, { hint: MD }),
        { type: 'row', fields: [{ type: 'select', key: 'icon', label: 'İkon', options: Object.entries(ICONS) }, { type: 'image', key: 'image', label: 'Görsel (isteğe bağlı)' }] },
        ta('deliverables', 'Teslim ettiklerimiz', 5, { hint: 'Her satıra bir madde' }),
        tt('tech', 'Kullanılan araçlar', { plain: true, hint: 'Virgülle ayırın' }),
        { type: 'list', key: 'features', label: 'Neler yapıyoruz', ...titleText('Yeni özellik') },
        { type: 'list', key: 'useCases', label: 'Uygulama örnekleri', ...titleText('Yeni örnek') },
        faqList,
        ...seoFields,
      ] } },
    { id: 'products', title: 'Ürünler', collection: {
      path: 'products', titleFn: (p) => p.name, subFn: (p) => tv(p.tagline), url: (p) => sitePath('products', p.slug), listUrl: () => sitePath('products'),
      newItem: () => ({ slug: 'yeni-urun', visible: true, image: '', name: 'Yeni ürün', category: '', tagline: '', summary: '', intro: '', highlights: [], components: [], steps: [], featureGroups: [], useCases: [], integrations: [], modelsTitle: '', models: [], specs: [], faq: [], downloads: [], seo: { title: '', description: '' } }),
      fields: [
        visField,
        { type: 'row', fields: [tt('name', 'Ürün adı', { plain: true }), slugField] },
        { type: 'row', fields: [tt('category', 'Kategori'), tt('tagline', 'Slogan')] },
        ta('summary', 'Kısa özet', 3),
        ta('intro', 'Tanıtım yazısı', 10, { hint: MD }),
        { type: 'image', key: 'image', label: 'Ürün görseli', hint: 'Boş bırakılırsa e-kağıt etiket çizimleri gösterilir.' },
        { type: 'list', key: 'highlights', label: 'Öne çıkanlar (yan sütun)', ...titleText('Yeni madde') },
        { type: 'list', key: 'components', label: 'Sistem bileşenleri', titleKey: 'title', newItem: { title: { tr: 'Yeni bileşen', en: '' }, text: '', image: '' }, fields: [tt('title', 'Başlık'), ta('text', 'Açıklama', 3), { type: 'image', key: 'image', label: 'Görsel (isteğe bağlı)' }] },
        { type: 'heading', label: 'Haberleşme bölümü (uzaktan + NFC)', hint: 'Ürün sayfasında iki hareketli sahneyle gösterilir: panel → gateway → etiket ve telefon → etiket. Ana sayfadaki ürün tanıtımında da kısa bağlantı olarak görünür.' },
        { type: 'toggle', key: 'connectivity.visible', label: 'Haberleşme bölümü görünsün' },
        { type: 'row', fields: [tt('connectivity.label', 'Küçük etiket'), tt('connectivity.title', 'Başlık', { hint: RICH })] },
        ta('connectivity.text', 'Açıklama', 3),
        { type: 'row', fields: [tt('connectivity.remote.label', 'Uzaktan: kısa ad'), tt('connectivity.remote.chip', 'Uzaktan: sahne etiketi', { plain: true, hint: 'Örn. 2.4 GHz' })] },
        tt('connectivity.remote.title', 'Uzaktan: başlık'),
        ta('connectivity.remote.text', 'Uzaktan: açıklama', 3),
        ta('connectivity.remote.points', 'Uzaktan: maddeler', 3, { hint: 'Her satıra bir madde' }),
        { type: 'row', fields: [tt('connectivity.nfc.label', 'NFC: kısa ad'), tt('connectivity.nfc.chip', 'NFC: sahne etiketi', { plain: true, hint: 'Örn. NFC · 13.56 MHz' })] },
        tt('connectivity.nfc.title', 'NFC: başlık'),
        ta('connectivity.nfc.text', 'NFC: açıklama', 3),
        ta('connectivity.nfc.points', 'NFC: maddeler', 3, { hint: 'Her satıra bir madde' }),
        { type: 'list', key: 'steps', label: 'Nasıl çalışır (adımlar)', ...titleText('Yeni adım') },
        { type: 'list', key: 'featureGroups', label: 'Panel özellikleri (gruplar)', titleKey: 'title', newItem: { title: { tr: 'Yeni grup', en: '' }, items: '' }, fields: [tt('title', 'Grup adı'), ta('items', 'Maddeler', 6, { hint: 'Her satıra bir madde' })] },
        tt('modelsTitle', 'Modeller bölümü başlığı', { hint: RICH }),
        { type: 'list', key: 'models', label: 'Modeller', titleKey: 'name', newItem: { slug: 'yeni-model', visible: true, name: 'Yeni model', size: '', code: '', image: '', summary: '', specs: [], notes: '' },
          hint: 'Her modelin kendi sayfası olur. Boş bırakılan özellikler sitede gösterilmez.',
          fields: [
            visField,
            { type: 'row', fields: [tt('name', 'Model adı', { plain: true }), slugField] },
            { type: 'row', fields: [tt('size', 'Ekran boyutu', { plain: true, hint: 'Örn. 2.9"' }), tt('code', 'Model kodu', { plain: true })] },
            ta('summary', 'Kısa açıklama', 2),
            { type: 'image', key: 'image', label: 'Model görseli', hint: 'Boş bırakılırsa ekran oranında bir çizim gösterilir.' },
            { type: 'list', key: 'specs', label: 'Teknik özellikler', titleFn: (r) => `${tv(r.label)}: ${tv(r.value) || '—'}`, newItem: { group: '', label: '', value: '' },
              hint: '"Çözünürlük" değeri (ör. 296×128 piksel) model çiziminin oranını belirler.',
              fields: [{ type: 'row', fields: [tt('group', 'Grup'), tt('label', 'Özellik'), tt('value', 'Değer')] }] },
            ta('notes', 'Not', 3, { hint: MD }),
          ] },
        { type: 'list', key: 'useCases', label: 'Kullanım alanları', ...titleText('Yeni alan') },
        { type: 'list', key: 'integrations', label: 'Entegrasyonlar', ...titleText('Yeni entegrasyon') },
        { type: 'list', key: 'specs', label: 'Sistem teknik özellikleri', titleFn: (r) => `${tv(r.label)}: ${tv(r.value) || '—'}`, newItem: { group: '', label: '', value: '' },
          fields: [{ type: 'row', fields: [tt('group', 'Grup'), tt('label', 'Özellik'), tt('value', 'Değer')] }] },
        { type: 'list', key: 'downloads', label: 'İndirilebilir dosyalar', titleKey: 'label', newItem: { label: { tr: 'Ürün broşürü', en: '' }, file: '' },
          hint: 'Şimdilik yalnızca görsel dosyalar yüklenebilir; PDF için tam adres (https://…) yazın.',
          fields: [{ type: 'row', fields: [tt('label', 'Metin'), { type: 'link', key: 'file', label: 'Dosya adresi', noQuick: true }] }] },
        faqList,
        ...seoFields,
      ] } },
    { id: 'projects', title: 'Projeler', collection: {
      path: 'projects', titleFn: (p) => tv(p.title), subFn: (p) => tv(p.sector), url: (p) => sitePath('projects', p.slug), listUrl: () => sitePath('projects'),
      note: 'Gerçek müşteri izni alınmış projeleri "Sitede görünsün" ile yayınlayın. Görünür proje yoksa Projeler sayfası ve menüsü gizlenir.',
      newItem: () => ({ slug: 'yeni-proje', visible: false, year: String(new Date().getFullYear()), image: '', title: { tr: 'Yeni proje', en: '' }, client: '', sector: '', summary: '', challenge: '', solution: '', result: '', services: [], tech: '' }),
      fields: [
        visField,
        { type: 'row', fields: [tt('title', 'Proje adı'), slugField] },
        { type: 'row', fields: [tt('client', 'Müşteri'), tt('sector', 'Sektör'), tt('year', 'Yıl', { plain: true })] },
        ta('summary', 'Kısa özet', 2),
        { type: 'image', key: 'image', label: 'Kapak görseli' },
        ta('challenge', 'İhtiyaç / problem', 5, { hint: MD }),
        ta('solution', 'Çözüm', 5, { hint: MD }),
        ta('result', 'Sonuç', 4, { hint: MD }),
        { type: 'multi', key: 'services', label: 'İlgili hizmetler', options: () => (content.services || []).map((s) => [s.slug, tv(s.title, 'tr')]), hint: 'Proje, seçilen hizmetlerin sayfasında da listelenir.' },
        tt('tech', 'Teknolojiler', { plain: true, hint: 'Virgülle ayırın' }),
      ] } },
    { id: 'references', title: 'Referanslar', preview: () => sitePath('references'),
      desc: 'Logolar ve müşteri yorumları. İkisi de boşsa Referanslar sayfası ve menüsü gizlenir. Yalnızca izin aldığınız firmaları ekleyin.',
      fields: [
        { type: 'list', path: 'references.logos', label: 'Logolar', titleKey: 'name', newItem: { name: 'Firma adı', logo: '', url: '', visible: true },
          fields: [visField, { type: 'row', fields: [tt('name', 'Firma adı', { plain: true }), { type: 'link', key: 'url', label: 'Web sitesi', noQuick: true }] }, { type: 'image', key: 'logo', label: 'Logo', contain: true }] },
        { type: 'list', path: 'references.testimonials', label: 'Müşteri yorumları', titleKey: 'name', newItem: { quote: '', name: 'Ad Soyad', title: '', company: '', visible: true },
          fields: [visField, ta('quote', 'Yorum', 4), { type: 'row', fields: [tt('name', 'Ad Soyad', { plain: true }), tt('title', 'Unvan'), tt('company', 'Firma', { plain: true })] }] },
      ] },
    { id: 'posts', title: 'Blog', collection: {
      path: 'posts', titleFn: (p) => tv(p.title), subFn: (p) => `${p.date || ''} · ${tv(p.category)}`, url: (p) => sitePath('blog', p.slug), listUrl: () => sitePath('blog'),
      sort: (a, b) => String(b.date).localeCompare(String(a.date)),
      newItem: () => ({ slug: 'yeni-yazi', visible: true, date: new Date().toISOString().slice(0, 10), image: '', author: { tr: 'Lumo Teknoloji', en: '' }, category: '', title: { tr: 'Yeni yazı', en: '' }, excerpt: '', body: '', seo: { title: '', description: '' } }),
      fields: [
        visField,
        { type: 'row', fields: [tt('title', 'Başlık'), slugField] },
        { type: 'row', fields: [{ type: 'date', key: 'date', label: 'Tarih' }, tt('category', 'Kategori'), tt('author', 'Yazar')] },
        ta('excerpt', 'Özet', 3, { hint: 'Kartlarda ve yazının başında görünür' }),
        { type: 'image', key: 'image', label: 'Kapak görseli (isteğe bağlı)' },
        ta('body', 'Yazı', 22, { hint: MD }),
        ...seoFields,
      ] } },
    { id: 'about', title: 'Hakkımızda', preview: () => sitePath('about'),
      fields: [
        { type: 'textarea', path: 'about.title', label: 'Başlık', rows: 2, hint: RICH },
        { type: 'textarea', path: 'about.intro', label: 'Giriş', rows: 5, hint: MD },
        { type: 'image', path: 'about.image', label: 'Görsel', hint: 'Boş bırakılırsa logo kartları gösterilir.' },
        { type: 'textarea', path: 'about.story', label: 'Hikayemiz', rows: 7, hint: MD },
        { type: 'row', fields: [{ type: 'textarea', path: 'about.mission', label: 'Misyon', rows: 4 }, { type: 'textarea', path: 'about.vision', label: 'Vizyon', rows: 4 }] },
        { type: 'list', path: 'about.values', label: 'Değerler', ...titleText('Yeni değer') },
        { type: 'list', path: 'about.approach', label: 'Çalışma yaklaşımı', ...titleText('Yeni madde') },
        { type: 'list', path: 'about.timeline', label: 'Kilometre taşları', titleFn: (t) => `${t.year || ''} · ${tv(t.title)}`, newItem: { year: String(new Date().getFullYear()), title: { tr: 'Yeni gelişme', en: '' }, text: '' },
          fields: [{ type: 'row', fields: [tt('year', 'Yıl', { plain: true }), tt('title', 'Başlık')] }, ta('text', 'Açıklama', 2)] },
      ] },
    { id: 'contact', title: 'İletişim', preview: () => sitePath('contact'),
      desc: 'E-posta, telefon ve adres "Firma Bilgileri"nden gelir. Formdan gelen mesajlar "Mesajlar" sayfasına düşer.',
      fields: [
        { type: 'textarea', path: 'contact.title', label: 'Başlık', rows: 2, hint: RICH },
        { type: 'textarea', path: 'contact.text', label: 'Açıklama', rows: 3 },
        { type: 'text', path: 'contact.topics', label: 'Konu seçenekleri', hint: 'Virgülle ayırın. Ürün adları otomatik eklenir.' },
        { type: 'row', fields: [{ type: 'text', path: 'contact.buttonLabel', label: 'Gönder butonu metni' }, { type: 'text', path: 'contact.successText', label: 'Gönderim sonrası mesaj' }] },
        { type: 'textarea', path: 'contact.note', label: 'Ek not (isteğe bağlı)', rows: 3, hint: 'İletişim bilgilerinin altında görünür. ' + MD },
        { type: 'text', path: 'contact.mapEmbed', label: 'Google Haritalar yerleştirme adresi', plain: true, hint: 'Google Haritalar → Paylaş → Harita yerleştir → src="…" içindeki https://www.google.com/maps/embed?… adresi' },
      ] },
    { id: 'pages', title: 'Liste Sayfaları', preview: () => sitePath('services'),
      desc: 'Hizmetler, Ürünler, Projeler, Referanslar ve Blog sayfalarının üst başlıkları.',
      fields: ['services', 'products', 'projects', 'references', 'blog'].flatMap((k) => [
        { type: 'heading', label: PAGE_NAMES[k] },
        { type: 'row', fields: [{ type: 'text', path: `pages.${k}.label`, label: 'Küçük etiket' }, { type: 'textarea', path: `pages.${k}.title`, label: 'Başlık', rows: 2, hint: RICH }] },
        { type: 'textarea', path: `pages.${k}.text`, label: 'Açıklama', rows: 2 },
      ]) },
    { id: 'legal', title: 'KVKK ve Çerezler', preview: () => sitePath('kvkk'),
      desc: 'Köşeli parantezli alanları ([Şirket Unvanı] gibi) kendi bilgilerinizle değiştirin. Yayından önce bir hukuk danışmanına kontrol ettirmeniz önerilir.',
      fields: [
        { type: 'text', path: 'legal.kvkk.title', label: 'KVKK başlığı' },
        { type: 'textarea', path: 'legal.kvkk.body', label: 'KVKK aydınlatma metni', rows: 16, hint: MD },
        { type: 'text', path: 'legal.cookies.title', label: 'Çerez politikası başlığı' },
        { type: 'textarea', path: 'legal.cookies.body', label: 'Çerez politikası metni', rows: 12, hint: MD },
      ] },
    { id: 'footer', title: 'Alt Bilgi', preview: () => sitePath('home'),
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
  let itemIdx = null; // koleksiyonda düzenlenen öğe
  let unread = 0;
  let lang = 'tr';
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
  /* get/set: ham değer. Çevrilebilir alanlarda seçili dilin metni okunur/yazılır. */
  function langIO(f, get, set) {
    if (f.plain || !['text', 'textarea'].includes(f.type)) return { val: () => get() ?? '', put: set, ph: '' };
    return {
      val: () => { const v = get(); return v && typeof v === 'object' ? v[lang] ?? '' : lang === 'tr' ? v ?? '' : ''; },
      put: (x) => {
        const v = get();
        if (v && typeof v === 'object') v[lang] = x;
        else if (lang === 'tr') set(x);
        else set({ tr: v ?? '', en: x });
      },
      ph: lang === 'en' ? (() => { const v = get(); return (v && typeof v === 'object' ? v.tr : v) || ''; })() : '',
    };
  }

  function field(f, get, set) {
    const io = langIO(f, get, set);
    const badge = !f.plain && ['text', 'textarea'].includes(f.type) ? h('b', { class: 'lng ' + lang }, lang.toUpperCase()) : null;
    const wrap = (input, extra) => h('label', { class: 'f' },
      h('span', null, h('span', null, f.label, badge), f.max ? h('em', { class: 'count' }) : null), input, extra, f.hint ? h('small', null, f.hint) : null);
    const counter = (el, input) => {
      const c = $('.count', el); if (!c) return;
      const upd = () => { const n = input.value.length; c.textContent = `${n}/${f.max}`; c.classList.toggle('over', n > f.max); };
      input.addEventListener('input', upd); upd();
    };
    const keyIO = (x, base) => (x.key ? [() => getPath(base(), x.key), (v) => setPath(base(), x.key, v)] : [() => getPath(content, x.path), (v) => setPath(content, x.path, v)]);

    switch (f.type) {
      case 'row': return h('div', { class: 'row' }, f.fields.map((x) => field(x, ...keyIO(x, get))));
      case 'heading': return h('div', { class: 'f-heading' }, h('h3', null, f.label), f.hint ? h('p', null, f.hint) : null);
      case 'text': case 'link': case 'slug': case 'date': {
        const input = h('input', { type: f.type === 'date' ? 'date' : 'text', value: io.val(), placeholder: io.ph, spellcheck: ['link', 'slug'].includes(f.type) ? 'false' : 'true', class: ['link', 'slug'].includes(f.type) ? 'mono' : '' });
        input.addEventListener('input', () => {
          if (f.type === 'slug') {
            const s = input.value.toLowerCase().replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c])).replace(/[^a-z0-9-]+/g, '-');
            if (s !== input.value) input.value = s;
          }
          io.put(input.value); changed();
        });
        if (f.type === 'slug') input.addEventListener('blur', () => { input.value = slugify(input.value) || 'sayfa'; io.put(input.value); changed(); });
        const el = wrap(input, f.type === 'link' && !f.noQuick ? h('div', { class: 'quick' }, LINKS.map((a) =>
          h('button', { type: 'button', onclick: () => { input.value = a; io.put(a); changed(); } }, a))) : null);
        counter(el, input);
        return el;
      }
      case 'textarea': {
        const input = h('textarea', { rows: f.rows || 3, placeholder: io.ph });
        input.value = io.val();
        input.addEventListener('input', () => { io.put(input.value); changed(); });
        const el = wrap(input);
        counter(el, input);
        return el;
      }
      case 'select': {
        const opts = typeof f.options === 'function' ? f.options() : f.options;
        const v = get() ?? '';
        const input = h('select', { onchange: () => { set(input.value); changed(); } }, opts.map(([k, l]) => h('option', { value: k, selected: k === v }, l)));
        return wrap(input);
      }
      case 'multi': {
        const opts = typeof f.options === 'function' ? f.options() : f.options;
        if (!Array.isArray(get())) set([]);
        return h('div', { class: 'f' }, h('span', null, f.label), h('div', { class: 'multi' }, opts.map(([k, l]) => h('label', null,
          h('input', { type: 'checkbox', checked: get().includes(k), onchange: (e) => { const arr = get().filter((x) => x !== k); if (e.target.checked) arr.push(k); set(arr); changed(); } }), l))),
        f.hint ? h('small', null, f.hint) : null);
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
        const draw = () => box.replaceChildren(h('small', null, 'Google’da yaklaşık görünüm'), h('cite', null, location.host + (lang === 'en' ? '/en' : '')),
          h('strong', null, tv(content.seo.title) || content.site.name), h('p', null, tv(content.seo.description)));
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
    const label = (item) => (f.titleFn ? f.titleFn(item) : tv(item[f.titleKey])) || '(başlıksız)';
    const draw = () => {
      const arr = get();
      el.replaceChildren(
        h('div', { class: 'list-head' }, h('h3', null, f.label, h('em', null, arr.length)), f.hint ? h('p', null, f.hint) : null),
        ...arr.map((item, i) => {
          const isOpen = open.has(item);
          const title = h('span', { class: 'li-title' + (item.visible === false ? ' off' : '') }, label(item));
          const body = isOpen ? h('div', { class: 'li-body' }, f.fields.map((x) => field(x, x.type === 'row' ? () => item : () => getPath(item, x.key), (v) => setPath(item, x.key, v)))) : null;
          if (body) body.addEventListener('input', () => { title.textContent = label(item); });
          const move = (d) => { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; draw(); changed(); };
          return h('div', { class: 'li' + (isOpen ? ' open' : '') },
            h('div', { class: 'li-head', onclick: (e) => { if (e.target.closest('button')) return; isOpen ? open.delete(item) : open.add(item); draw(); } },
              h('span', { class: 'li-no' }, String(i + 1).padStart(2, '0')), title,
              h('div', { class: 'li-actions' },
                h('button', { type: 'button', title: 'Yukarı taşı', disabled: i === 0, onclick: () => move(-1) }, '↑'),
                h('button', { type: 'button', title: 'Aşağı taşı', disabled: i === arr.length - 1, onclick: () => move(1) }, '↓'),
                h('button', { type: 'button', title: 'Çoğalt', onclick: () => { const n = clone(item); if (n.slug) n.slug += '-kopya'; arr.splice(i + 1, 0, n); open.add(n); draw(); changed(); } }, '⧉'),
                h('button', { type: 'button', title: 'Sil', class: 'danger', onclick: () => {
                  if (!confirm(`"${label(item)}" silinsin mi?`)) return;
                  arr.splice(i, 1); draw(); changed();
                } }, '✕')),
              h('span', { class: 'chev' }, isOpen ? '−' : '+')),
            body);
        }),
        h('button', { type: 'button', class: 'b b-ghost add', onclick: () => { const n = clone(f.newItem); arr.push(n); open.add(n); draw(); changed(); } }, '+ Ekle'));
    };
    draw();
    return el;
  }

  /* ---------------- koleksiyonlar (hizmet, ürün, proje, yazı) ---------------- */
  function collectionList(page, el) {
    const c = page.collection;
    const arr = getPath(content, c.path);
    const order = arr.map((x, i) => i);
    if (c.sort) order.sort((a, b) => c.sort(arr[a], arr[b]));
    if (c.note) el.append(h('p', { class: 'page-desc note' }, c.note));
    const draw = () => box.replaceChildren(...order.map((i, n) => {
      const item = arr[i];
      const move = (d) => { const j = i + d; [arr[i], arr[j]] = [arr[j], arr[i]]; renderPage(); changed(); };
      return h('div', { class: 'coll-item' + (item.visible === false ? ' off' : '') },
        h('a', { href: `#${page.id}/${i}`, class: 'coll-main' }, h('strong', null, c.titleFn(item) || '(başlıksız)'), h('span', null, c.subFn(item) || '')),
        h('label', { class: 'toggle sm' }, h('input', { type: 'checkbox', checked: item.visible !== false, onchange: (e) => { item.visible = e.target.checked; draw(); changed(); } }), h('i'), h('span', null, item.visible !== false ? 'Yayında' : 'Gizli')),
        h('div', { class: 'li-actions' },
          c.sort ? null : h('button', { type: 'button', title: 'Yukarı', disabled: n === 0, onclick: () => move(-1) }, '↑'),
          c.sort ? null : h('button', { type: 'button', title: 'Aşağı', disabled: n === arr.length - 1, onclick: () => move(1) }, '↓'),
          h('button', { type: 'button', title: 'Sil', class: 'danger', onclick: () => {
            if (!confirm(`"${c.titleFn(item)}" silinsin mi? (Kaydedene kadar sitede değişmez)`)) return;
            arr.splice(i, 1); renderPage(); changed();
          } }, '✕')),
        h('a', { class: 'b b-ghost b-sm', href: `#${page.id}/${i}` }, 'Düzenle'));
    }));
    const box = h('div', { class: 'coll' });
    draw();
    el.append(box, h('button', { type: 'button', class: 'b b-primary add', onclick: () => {
      const n = c.newItem();
      let s = n.slug; let k = 2; while (arr.some((x) => x.slug === s)) s = `${n.slug}-${k++}`; n.slug = s;
      arr.push(n); changed(); location.hash = `${page.id}/${arr.length - 1}`;
    } }, '+ Yeni ekle'));
  }
  function collectionItem(page, el) {
    const c = page.collection;
    const arr = getPath(content, c.path);
    const item = arr[itemIdx];
    if (!item) { location.hash = page.id; return; }
    const dup = arr.filter((x) => x.slug === item.slug).length > 1;
    el.append(h('div', { class: 'item-bar' },
      h('a', { href: '#' + page.id, class: 'back' }, '← ' + page.title),
      h('a', { class: 'b b-ghost b-sm', href: c.url(item), target: '_blank' }, 'Sitede aç ↗')));
    if (dup) el.append(h('p', { class: 'page-desc warn' }, 'Bu adres (slug) başka bir öğede de kullanılıyor; birini değiştirin.'));
    if (item.visible === false) el.append(h('p', { class: 'page-desc note' }, 'Bu öğe gizli. Önizlemede görmek için "Sitede görünsün" seçeneğini açın.'));
    el.append(...c.fields.map((x) => field(x, x.type === 'row' ? () => item : () => getPath(item, x.key), (v) => setPath(item, x.key, v))));
  }

  /* ---------------- sayfalar ---------------- */
  function renderNav() {
    const nav = $('#sideNav');
    nav.replaceChildren(...PAGES.map((p) => p.group
      ? h('p', { class: 'side-group' }, p.group)
      : h('a', { href: '#' + p.id, class: p.id === current ? 'on' : '' }, p.title,
        p.id === 'messages' && unread ? h('em', null, unread) : null)));
  }

  function previewPath() {
    const page = PAGES.find((p) => p.id === current);
    if (!page || page.noPreview) return null;
    if (page.collection) {
      const item = itemIdx != null && getPath(content, page.collection.path)[itemIdx];
      return item ? page.collection.url(item) : page.collection.listUrl();
    }
    return page.preview ? page.preview() : sitePath('home');
  }

  function renderPage() {
    const page = PAGES.find((p) => p.id === current) || PAGES[0];
    const item = page.collection && itemIdx != null ? getPath(content, page.collection.path)[itemIdx] : null;
    $('#pageTitle').textContent = item ? page.collection.titleFn(item) || page.title : page.title;
    const c = $('#content');
    const key = current + '/' + itemIdx;
    const scroll = c.scrollTop;
    c.replaceChildren();
    const inner = h('div', { class: 'page' });
    if (lang === 'en' && !page.custom) inner.append(h('p', { class: 'page-desc lang-note' }, 'İngilizce düzenliyorsunuz. Gri yazılar Türkçe metindir; boş bırakılan alanlarda sitede Türkçesi görünür.'));
    if (page.desc) inner.append(h('p', { class: 'page-desc' }, page.desc));
    if (page.custom) page.custom(inner);
    else if (page.collection) (itemIdx != null ? collectionItem : collectionList)(page, inner);
    else inner.append(...page.fields.map((f) => field(f, () => getPath(content, f.path), (v) => setPath(content, f.path, v))));
    c.append(inner);
    if (renderPage.same === key) c.scrollTop = scroll;
    renderPage.same = key;
    $('#work').classList.toggle('no-preview', !previewOn || Boolean(page.noPreview));
    $('#togglePreview').hidden = Boolean(page.noPreview);
    const pp = previewPath();
    $('#openSite').href = pp || (lang === 'en' ? '/en' : '/');
    schedulePreview(true);
  }

  async function renderDashboard(el) {
    const msgs = await api('/api/admin/messages').catch(() => []);
    const vis = (a) => (a || []).filter((x) => x.visible !== false).length;
    const stat = (href, n, label) => h('a', { class: 'stat', href }, h('strong', null, String(n)), h('span', null, label));
    const missingEn = [];
    const walk = (o, p) => {
      if (o && typeof o === 'object' && 'tr' in o && 'en' in o && Object.keys(o).length === 2) { if (String(o.tr).trim() && !String(o.en || '').trim()) missingEn.push(p); return; }
      if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, p ? p + '.' + k : k);
    };
    walk(content, '');
    el.append(...[
      h('div', { class: 'stats' },
        stat('#messages', msgs.filter((m) => !m.read).length, 'okunmamış mesaj'),
        stat('#services', vis(content.services), 'hizmet yayında'),
        stat('#products', vis(content.products), 'ürün yayında'),
        stat('#posts', vis(content.posts), 'blog yazısı'),
        stat('#projects', `${vis(content.projects)}/${content.projects.length}`, 'proje yayında'),
        stat('#references', vis(content.references.logos), 'referans logosu')),
      h('h3', { class: 'sub' }, 'Yayından önce'),
      h('ul', { class: 'checklist' },
        h('li', { class: /000 00 00/.test(content.site.phone) ? '' : 'done' }, h('a', { href: '#company' }, 'Telefon, adres ve e-posta bilgilerini girin')),
        h('li', { class: JSON.stringify(content.legal).includes('[Şirket') ? '' : 'done' }, h('a', { href: '#legal' }, 'KVKK ve çerez metinlerindeki [köşeli parantez] alanlarını doldurun')),
        h('li', { class: vis(content.projects) ? 'done' : '' }, h('a', { href: '#projects' }, 'İzin alınmış gerçek projeleri ekleyip yayınlayın')),
        h('li', { class: vis(content.references.logos) ? 'done' : '' }, h('a', { href: '#references' }, 'Referans logolarını ekleyin')),
        h('li', { class: missingEn.length ? '' : 'done' }, h('a', { href: '#languages' }, missingEn.length ? `${missingEn.length} alanın İngilizcesi boş (Türkçesi gösterilir)` : 'Tüm İngilizce metinler dolu'))),
      msgs.length ? h('h3', { class: 'sub' }, 'Son mesajlar') : null,
      ...msgs.slice(0, 3).map((m) => h('a', { href: '#messages', class: 'mini-msg' + (m.read ? '' : ' unread') },
        h('strong', null, m.name), h('span', null, m.message.slice(0, 110)), h('time', null, fmtDate(m.createdAt))))].filter(Boolean));
  }

  function renderOrder(el) {
    const home = content.home;
    const order = home.order;
    Object.keys(HOME_NAMES).forEach((k) => { if (!order.includes(k)) order.push(k); });
    const link = { hero: 'h-hero', services: 'h-services', product: 'h-product', why: 'h-why', process: 'h-process', projects: 'h-more', references: 'h-more', blog: 'h-more', cta: 'h-cta' };
    const list = h('div', { class: 'order' });
    const draw = () => list.replaceChildren(...order.filter((k) => HOME_NAMES[k]).map((k, i, arr) => {
      const vis = home[k].visible !== false;
      const move = (d) => {
        const a = order.indexOf(k); const b = order.indexOf(arr[i + d]);
        [order[a], order[b]] = [order[b], order[a]]; draw(); changed();
      };
      return h('div', { class: 'order-row' + (vis ? '' : ' off') },
        h('span', { class: 'li-no' }, String(i + 1).padStart(2, '0')),
        h('a', { href: '#' + link[k] }, HOME_NAMES[k]),
        h('label', { class: 'toggle sm' }, h('input', { type: 'checkbox', checked: vis, onchange: (e) => { home[k].visible = e.target.checked; draw(); changed(); } }), h('i'), h('span', null, vis ? 'Görünür' : 'Gizli')),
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
        h('summary', null, h('strong', null, m.name), h('span', null, [m.company, m.subject, m.lang === 'en' ? 'EN' : null].filter(Boolean).join(' · ')), h('time', null, fmtDate(m.createdAt))),
        h('div', { class: 'msg-body' },
          h('dl', null,
            h('dt', null, 'E-posta'), h('dd', null, h('a', { href: 'mailto:' + m.email }, m.email)),
            m.phone ? [h('dt', null, 'Telefon'), h('dd', null, h('a', { href: 'tel:' + m.phone.replace(/[^\d+]/g, '') }, m.phone))] : null,
            m.company ? [h('dt', null, 'Firma'), h('dd', null, m.company)] : null,
            m.subject ? [h('dt', null, 'Konu'), h('dd', null, m.subject)] : null,
            m.lang ? [h('dt', null, 'Dil'), h('dd', null, m.lang === 'en' ? 'İngilizce site' : 'Türkçe site')] : null),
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
  let pvLast = '';
  function schedulePreview(jump) {
    if (!previewOn || !previewPath()) return;
    clearTimeout(pvTimer);
    pvTimer = setTimeout(loadPreview, jump ? 50 : 400);
  }
  async function loadPreview() {
    if (pvBusy) return schedulePreview();
    pvBusy = true;
    const frame = $('#pvFrame');
    const path = previewPath();
    let y = 0;
    try { y = path === pvLast ? frame.contentWindow.scrollY : 0; } catch {}
    try {
      const html = await api('/api/admin/preview?path=' + encodeURIComponent(path), { method: 'POST', body: content });
      frame.onload = () => { try { frame.contentWindow.scrollTo(0, y); } catch {} };
      frame.srcdoc = html;
      pvLast = path;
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
  $('#langSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.dataset.l === lang) return;
    lang = b.dataset.l;
    $('#langSeg').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    document.body.classList.toggle('editing-en', lang === 'en');
    renderPage();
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
    const [id, idx] = location.hash.slice(1).split('/');
    current = PAGES.some((p) => p.id === id) ? id : 'dashboard';
    itemIdx = idx != null && idx !== '' && !isNaN(idx) ? Number(idx) : null;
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
