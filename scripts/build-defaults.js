'use strict';
/* data/seed/*.json + aşağıdaki temel içerik → data/defaults.json
   Çalıştırma: node scripts/build-defaults.js */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const seed = (f) => JSON.parse(fs.readFileSync(path.join(root, 'data', 'seed', f), 'utf8'));
const tr = (a, b) => ({ tr: a, en: b });

const services = seed('services.json');
const product = seed('product-lumo-paper.json');
const editorial = seed('editorial.json');

const base = {
  version: 2,
  site: {
    name: 'Lumo Teknoloji',
    tagline: tr('TEKNOLOJİ', 'TECHNOLOGY'),
    logo: '', favicon: '',
    email: 'info@lumoteknoloji.com',
    phone: '+90 (000) 000 00 00',
    address: tr('Adres bilgisi buraya gelecek', 'Address will be added here'),
    hours: tr('Hafta içi 09:00 – 18:00', 'Weekdays 09:00 – 18:00'),
    linkedin: '', instagram: '', github: '', youtube: '',
  },
  seo: {
    title: tr('Lumo Teknoloji | Gömülü Yazılım, Elektronik Kart, Web ve ERP', 'Lumo Teknoloji | Embedded Software, Electronics, Web and ERP'),
    description: tr(
      'Lumo Teknoloji; elektronik kart tasarımı, gömülü yazılım, web uygulamaları, ERP sistemleri ve Lumo Paper elektronik raf etiketi geliştiren bir AR-GE şirketidir.',
      'Lumo Teknoloji is an R&D company building electronic boards, embedded software, web applications, ERP systems and the Lumo Paper electronic shelf label.'),
  },
  theme: { accent: '#ea580c', ink: '#1c1917', soft: '#f5f5f4' },
  effects: { circuit: true, power: true, crosshair: true, reveal: true, signal: true, magnetic: true, esl: true },
  languages: { en: true },
  header: { ctaLabel: tr('Proje Başlat', 'Start a project'), ctaHref: '@contact' },
  nav: [
    { page: 'services', label: '', visible: true },
    { page: 'products', label: '', visible: true },
    { page: 'projects', label: '', visible: true },
    { page: 'references', label: '', visible: true },
    { page: 'blog', label: '', visible: true },
    { page: 'about', label: '', visible: true },
    { page: 'contact', label: '', visible: true },
  ],
  home: {
    order: ['hero', 'services', 'product', 'why', 'process', 'projects', 'references', 'blog', 'cta'],
    hero: {
      visible: true,
      title: tr('Fikrinizi **açın**,\ngerisini biz çalıştıralım.', 'Switch your idea **on**,\nwe will make it run.'),
      text: tr(
        'Lumo Teknoloji; elektronik kart tasarımı, gömülü yazılım, web uygulamaları ve ERP sistemleri geliştiren bir AR-GE şirketidir. Donanımı ve yazılımı aynı ekipte, aynı masada geliştiriyoruz.',
        'Lumo Teknoloji is an R&D company designing electronic boards, embedded software, web applications and ERP systems. Hardware and software are built by the same team, at the same desk.'),
      primaryLabel: tr('Projenizi konuşalım', 'Talk to us about your project'), primaryHref: '@contact',
      secondaryLabel: tr('Hizmetlerimiz', 'Our services'), secondaryHref: '@services',
      image: '', showIndex: true,
    },
    services: {
      visible: true,
      label: tr('Hizmetler', 'Services'),
      title: tr('Kartın üzerindeki bakırdan\nekrandaki rapora kadar.', 'From the copper on the board\nto the report on the screen.'),
      text: tr('Bir ürünün bütün katmanlarında çalışıyoruz. İhtiyacınız tek bir parça da olabilir, ürünün tamamı da.',
        'We work on every layer of a product. You may need a single piece of it, or the whole thing.'),
    },
    product: {
      visible: true, slug: 'lumo-paper',
      label: tr('Kendi ürünümüz', 'Our own product'),
      title: tr('Lumo Paper ile raftaki fiyat\n**kasadaki fiyatla** aynı.', 'With Lumo Paper the shelf price\n**matches the till.**'),
      text: tr(
        'Lumo Paper; e-kağıt ekranlı elektronik raf etiketleri, mağazaya kurulan bir gateway ve web tabanlı bir yönetim panelinden oluşur. Fiyatı panelde değiştirirsiniz, etiket kablosuz olarak güncellenir.\n\nDonanımı, firmware\'i ve paneli kendimiz geliştirdik.',
        'Lumo Paper combines e-paper electronic shelf labels, an in-store gateway and a web-based management panel. Change a price in the panel and the label updates wirelessly.\n\nWe designed the hardware, the firmware and the panel ourselves.'),
      points: tr('Kağıt etiket basma ve değiştirme işi biter\n1.54" ile 10.2" arasında farklı ekran boyutları\nKampanya, stok ve fiyat şablonları panelden yönetilir',
        'No more printing and replacing paper labels\nScreen sizes from 1.54" to 10.2"\nCampaign, stock and price templates managed from the panel'),
    },
    why: {
      visible: true,
      label: tr('Neden Lumo', 'Why Lumo'),
      title: tr('Kart bir firmada, yazılım\nbaşka bir firmada olmasın.', 'The board in one company,\nthe software in another? No.'),
      text: tr(
        'Donanım bir yere, firmware başka bir yere, panel ve ERP entegrasyonu bambaşka bir ekibe gittiğinde sorunlar arada kalır ve kimse sahiplenmez.\n\nBizde kartı çizen mühendis ile firmware\'i ve paneli yazan ekip aynı projede birlikte çalışır.',
        'When the hardware goes to one supplier, the firmware to another and the panel and ERP integration to a third team, problems fall between them and nobody owns them.\n\nAt Lumo, the engineer who draws the board works on the same project as the team writing the firmware and the panel.'),
      items: [
        { title: tr('Tek muhatap', 'One point of contact'), text: tr('Tasarımdan seri üretime ve devreye almaya kadar karşınızda tek bir ekip olur.', 'One team from design to series production and commissioning.') },
        { title: tr('Ölçülebilir hedefler', 'Measurable goals'), text: tr('Her projeye tüketim, maliyet ve süre gibi net hedeflerle başlarız.', 'Every project starts with clear targets for power, cost and schedule.') },
        { title: tr('Görünür ilerleme', 'Visible progress'), text: tr('İki haftalık aralarla çalışan bir sürüm veya prototip görürsünüz.', 'You see a working build or prototype every two weeks.') },
        { title: tr('Teslimden sonra da', 'After delivery, too'), text: tr('Bakım, güncelleme ve yeni sürümlerde aynı ekip devam eder.', 'The same team stays on for maintenance, updates and new versions.') },
      ],
    },
    process: {
      visible: true,
      label: tr('Çalışma şekli', 'How we work'),
      title: tr('Bir proje nasıl ilerler?', 'How does a project run?'),
      text: '',
      steps: [
        { title: tr('Keşif', 'Discovery'), text: tr('İhtiyacı, kısıtları ve bütçeyi birlikte netleştiririz. Sonunda yazılı bir kapsam ve takvim çıkar.', 'We clarify the need, the constraints and the budget together, ending with a written scope and schedule.') },
        { title: tr('Tasarım', 'Design'), text: tr('Şematik, sistem mimarisi ve ekran tasarımları hazırlanır, onayınıza sunulur.', 'Schematics, system architecture and screen designs are prepared for your approval.') },
        { title: tr('Prototip', 'Prototype'), text: tr('Kart üretilir, yazılım geliştirilir ve gerçek koşullarda test edilir.', 'The board is built, the software developed and both are tested in real conditions.') },
        { title: tr('Teslim ve destek', 'Delivery and support'), text: tr('Seri üretim veya canlıya alma yapılır; bakım ve geliştirme devam eder.', 'Series production or go-live follows, with ongoing maintenance and development.') },
      ],
    },
    projects: { visible: true, label: tr('Projeler', 'Projects'), title: tr('Son çalışmalarımız', 'Recent work'), text: '' },
    references: { visible: true, label: tr('Referanslar', 'References'), title: tr('Birlikte çalıştığımız firmalar', 'Companies we work with'), text: '' },
    blog: { visible: true, label: tr('Blog', 'Blog'), title: tr('Yazılar ve notlar', 'Articles and notes'), text: tr('Elektronik, yazılım ve sahadan öğrendiklerimiz.', 'What we learn in electronics, software and in the field.') },
    cta: {
      visible: true,
      title: tr('Aklınızda bir **ürün** mü var?', 'Have a **product** in mind?'),
      text: tr('Birkaç cümleyle anlatın; iki iş günü içinde ön değerlendirmeyle dönelim.', 'Describe it in a few sentences; we will reply with a first assessment within two working days.'),
      primaryLabel: tr('Bize yazın', 'Write to us'), primaryHref: '@contact',
      secondaryLabel: tr('Lumo Paper', 'Lumo Paper'), secondaryHref: '@products/lumo-paper',
    },
  },
  pages: {
    services: {
      label: tr('Hizmetler', 'Services'),
      title: tr('Donanımdan yazılıma **tek ekip**.', 'Hardware to software, **one team**.'),
      text: tr('Elektronik kart tasarımından gömülü yazılıma, web ve mobil uygulamalardan ERP sistemlerine kadar ürünün her katmanında çalışıyoruz.',
        'From electronic board design and embedded software to web and mobile apps and ERP systems, we work on every layer of the product.'),
    },
    products: {
      label: tr('Ürünler', 'Products'),
      title: tr('Kendi geliştirdiğimiz **ürünler**.', 'Products we **build ourselves**.'),
      text: tr('Donanımı, firmware\'i ve yazılımı tamamen ekibimiz tarafından geliştirilen ürünlerimiz.', 'Products whose hardware, firmware and software are developed entirely by our team.'),
    },
    projects: {
      label: tr('Projeler', 'Projects'),
      title: tr('Sahada çalışan **işler**.', 'Work running **in the field**.'),
      text: tr('Farklı sektörlerde geliştirdiğimiz donanım ve yazılım projelerinden örnekler.', 'Examples of hardware and software projects we have built across sectors.'),
    },
    references: {
      label: tr('Referanslar', 'References'),
      title: tr('Bize **güvenen** firmalar.', 'Companies that **trust** us.'),
      text: '',
    },
    blog: {
      label: tr('Blog', 'Blog'),
      title: tr('Yazılar ve **notlar**.', 'Articles and **notes**.'),
      text: tr('Elektronik, gömülü yazılım, ERP ve perakende teknolojileri üzerine yazılar.', 'Articles on electronics, embedded software, ERP and retail technology.'),
    },
  },
  contact: {
    title: tr('Projenizi **anlatın**.', 'Tell us about your **project**.'),
    text: tr('Aklınızdaki fikri birkaç cümleyle yazın. En geç iki iş günü içinde ön değerlendirme ve tahmini yol haritasıyla dönüş yapalım.',
      'Describe your idea in a few sentences. Within two working days we will reply with a first assessment and an estimated roadmap.'),
    topics: tr('Gömülü Yazılım, Elektronik Kart Tasarımı, Web Yazılımı, ERP Sistemleri, IoT ve Uzaktan İzleme, Mobil Uygulama, Diğer',
      'Embedded Software, Electronic Board Design, Web Software, ERP Systems, IoT and Remote Monitoring, Mobile App, Other'),
    buttonLabel: tr('Gönder', 'Send'),
    successText: tr('Mesajınız bize ulaştı. En kısa sürede dönüş yapacağız.', 'Your message has reached us. We will get back to you shortly.'),
    mapEmbed: '',
    note: '',
  },
  footer: {
    text: tr('Gömülü yazılım · Elektronik kart · Web · ERP · Lumo Paper ESL', 'Embedded software · Electronics · Web · ERP · Lumo Paper ESL'),
    copyright: tr('Lumo Teknoloji. Tüm hakları saklıdır.', 'Lumo Teknoloji. All rights reserved.'),
  },
  references: { logos: [], testimonials: [] },
};

const out = {
  ...base,
  services,
  products: [product],
  projects: editorial.projects,
  posts: editorial.posts,
  about: { image: '', ...editorial.about },
  legal: editorial.legal,
};
fs.writeFileSync(path.join(root, 'data', 'defaults.json'), JSON.stringify(out, null, 2) + '\n');
console.log('defaults.json yazıldı:', Object.keys(out).join(', '));
