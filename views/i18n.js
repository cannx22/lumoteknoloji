'use strict';
/* Dil desteği: içerikteki metin alanları ya düz string (Türkçe) ya da { tr, en } nesnesidir. */

const LANGS = ['tr', 'en'];

/* sayfa anahtarı → dil başına adres parçası */
const PATHS = {
  home: { tr: '', en: '' },
  services: { tr: 'hizmetler', en: 'services' },
  products: { tr: 'urunler', en: 'products' },
  projects: { tr: 'projeler', en: 'projects' },
  references: { tr: 'referanslar', en: 'references' },
  blog: { tr: 'blog', en: 'blog' },
  about: { tr: 'hakkimizda', en: 'about' },
  contact: { tr: 'iletisim', en: 'contact' },
  kvkk: { tr: 'kvkk', en: 'privacy' },
  cookies: { tr: 'cerez-politikasi', en: 'cookies' },
};

function url(lang, key, ...rest) {
  const base = lang === 'en' ? '/en' : '';
  const parts = [PATHS[key] ? PATHS[key][lang] : key, ...rest].filter(Boolean).map((p) => encodeURIComponent(p));
  const p = parts.join('/');
  return p ? `${base}/${p}` : base || '/';
}

/* metni seçilen dilde döndür; İngilizcesi boşsa Türkçesi kullanılır */
function t(v, lang) {
  if (v == null) return '';
  if (typeof v === 'object' && !Array.isArray(v)) return (v[lang] != null && String(v[lang]).trim() !== '' ? v[lang] : v.tr) ?? '';
  return String(v);
}

const UI = {
  tr: {
    home: 'Ana Sayfa', services: 'Hizmetler', products: 'Ürünler', projects: 'Projeler', references: 'Referanslar', blog: 'Blog',
    about: 'Hakkımızda', contact: 'İletişim', kvkk: 'KVKK Aydınlatma Metni', cookies: 'Çerez Politikası',
    allServices: 'Tüm hizmetler', details: 'Ayrıntılar', readMore: 'Devamını oku', allPosts: 'Tüm yazılar', allProjects: 'Tüm projeler',
    deliverables: 'Teslim ettiklerimiz', techStack: 'Kullandığımız araçlar', useCases: 'Uygulama örnekleri', faq: 'Sıkça sorulan sorular',
    whatWeDo: 'Neler yapıyoruz', otherServices: 'Diğer hizmetler', relatedProjects: 'İlgili projeler',
    requestDemo: 'Demo talep edin', requestQuote: 'Teklif isteyin', viewModels: 'Modelleri inceleyin', models: 'Modeller',
    connectivity: 'Haberleşme', nfcHold: 'Etikete yaklaştırın', nfcRead: 'Etiket okundu',
    components: 'Sistem bileşenleri', howItWorks: 'Nasıl çalışır?', features: 'Özellikler', sectors: 'Kullanım alanları',
    integrations: 'Entegrasyonlar', specs: 'Teknik özellikler', systemSpecs: 'Sistem özellikleri', downloads: 'İndirmeler',
    otherModels: 'Diğer modeller', resolution: 'Çözünürlük', colors: 'Renkler', modelDetail: 'Model ayrıntısı',
    challenge: 'İhtiyaç', solution: 'Çözüm', result: 'Sonuç', client: 'Müşteri', sector: 'Sektör', year: 'Yıl', servicesUsed: 'Hizmetler', technologies: 'Teknolojiler',
    latestPosts: 'Son yazılar', minRead: 'dk okuma', backTo: 'Geri dön', testimonials: 'Müşterilerimiz ne diyor?', ourReferences: 'Referanslarımız',
    mission: 'Misyon', vision: 'Vizyon', values: 'Değerlerimiz', timeline: 'Yolculuğumuz', approach: 'Nasıl çalışıyoruz?', story: 'Hikayemiz',
    notFoundTitle: 'Sayfa bulunamadı', notFoundText: 'Aradığınız sayfa taşınmış veya kaldırılmış olabilir.', backHome: 'Ana sayfaya dön',
    menu: 'Menü', openMenu: 'Menüyü aç', closeMenu: 'Menüyü kapat', toTop: 'Yukarı çık', rights: 'Tüm hakları saklıdır.',
    f_name: 'Ad Soyad', f_company: 'Firma', f_email: 'E-posta', f_phone: 'Telefon', f_topic: 'Konu', f_message: 'Mesajınız', f_send: 'Gönder',
    f_consent: '<a href="{kvkk}" target="_blank">Aydınlatma metnini</a> okudum; iletişim talebim için bilgilerimin işlenmesini kabul ediyorum.',
    f_invalid: 'Lütfen ad, geçerli bir e-posta, mesaj alanlarını doldurun ve onay kutusunu işaretleyin.', f_preview: 'Önizlemede form gönderilmez.',
    f_error: 'Mesaj gönderilemedi. Lütfen daha sonra tekrar deneyin.',
    phone: 'Telefon', email: 'E-posta', address: 'Adres', hours: 'Çalışma saatleri', breadcrumb: 'Konum',
    langName: 'Türkçe', switchTo: 'English',
  },
  en: {
    home: 'Home', services: 'Services', products: 'Products', projects: 'Projects', references: 'References', blog: 'Blog',
    about: 'About', contact: 'Contact', kvkk: 'Privacy Notice', cookies: 'Cookie Policy',
    allServices: 'All services', details: 'Details', readMore: 'Read more', allPosts: 'All posts', allProjects: 'All projects',
    deliverables: 'What you receive', techStack: 'Tools we use', useCases: 'Application examples', faq: 'Frequently asked questions',
    whatWeDo: 'What we do', otherServices: 'Other services', relatedProjects: 'Related projects',
    requestDemo: 'Request a demo', requestQuote: 'Request a quote', viewModels: 'See the models', models: 'Models',
    connectivity: 'Connectivity', nfcHold: 'Hold near the label', nfcRead: 'Label read',
    components: 'System components', howItWorks: 'How does it work?', features: 'Features', sectors: 'Where it is used',
    integrations: 'Integrations', specs: 'Technical specifications', systemSpecs: 'System specifications', downloads: 'Downloads',
    otherModels: 'Other models', resolution: 'Resolution', colors: 'Colours', modelDetail: 'Model details',
    challenge: 'Challenge', solution: 'Solution', result: 'Result', client: 'Client', sector: 'Sector', year: 'Year', servicesUsed: 'Services', technologies: 'Technologies',
    latestPosts: 'Latest posts', minRead: 'min read', backTo: 'Back', testimonials: 'What our customers say', ourReferences: 'Our references',
    mission: 'Mission', vision: 'Vision', values: 'Our values', timeline: 'Our journey', approach: 'How we work', story: 'Our story',
    notFoundTitle: 'Page not found', notFoundText: 'The page you are looking for may have been moved or removed.', backHome: 'Back to home',
    menu: 'Menu', openMenu: 'Open menu', closeMenu: 'Close menu', toTop: 'Back to top', rights: 'All rights reserved.',
    f_name: 'Full name', f_company: 'Company', f_email: 'E-mail', f_phone: 'Phone', f_topic: 'Topic', f_message: 'Your message', f_send: 'Send',
    f_consent: 'I have read the <a href="{kvkk}" target="_blank">privacy notice</a> and agree to the processing of my details for this request.',
    f_invalid: 'Please fill in your name, a valid e-mail and your message, and tick the consent box.', f_preview: 'The form is not sent in preview.',
    f_error: 'Your message could not be sent. Please try again later.',
    phone: 'Phone', email: 'E-mail', address: 'Address', hours: 'Office hours', breadcrumb: 'Breadcrumb',
    langName: 'English', switchTo: 'Türkçe',
  },
};

module.exports = { LANGS, PATHS, url, t, UI };
