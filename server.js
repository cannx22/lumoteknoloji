'use strict';
const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { renderPath, allPaths, HOME_IDS } = require('./views/site');

const PORT = process.env.PORT || 3090;
const ROOT = __dirname;
/* STORAGE_DIR verilirse (ör. Coolify kalıcı disk) içerik, şifre, mesajlar ve yüklemeler orada tutulur. */
const STORAGE_DIR = process.env.STORAGE_DIR ? path.resolve(process.env.STORAGE_DIR) : null;
const DATA_DIR = STORAGE_DIR ? path.join(STORAGE_DIR, 'data') : path.join(ROOT, 'data');
const UPLOAD_DIR = STORAGE_DIR ? path.join(STORAGE_DIR, 'uploads') : path.join(ROOT, 'public', 'uploads');
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const FILES = {
  defaults: path.join(ROOT, 'data', 'defaults.json'),
  content: path.join(DATA_DIR, 'content.json'),
  auth: path.join(DATA_DIR, 'auth.json'),
  messages: path.join(DATA_DIR, 'messages.json'),
};

/* ---------- depolama ---------- */
function readJSON(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function writeJSON(file, data) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(password, salt, 64).toString('hex') };
}
function verifyPassword(password, { salt, hash }) {
  return crypto.timingSafeEqual(crypto.scryptSync(password, salt, 64), Buffer.from(hash, 'hex'));
}

if (!fs.existsSync(FILES.content)) fs.copyFileSync(FILES.defaults, FILES.content);
if (!fs.existsSync(FILES.messages)) writeJSON(FILES.messages, []);
if (!fs.existsSync(FILES.auth)) {
  const user = process.env.ADMIN_USER || 'admin';
  const pass = process.env.ADMIN_PASSWORD || 'lumo2026';
  writeJSON(FILES.auth, { username: user, ...hashPassword(pass) });
  console.log(`\n  İlk kurulum: admin kullanıcı adı "${user}"` + (process.env.ADMIN_PASSWORD ? ' (şifre ADMIN_PASSWORD değişkeninden)' : ', şifre "lumo2026" — ilk girişte değiştirin') + '\n');
}

/* yeni sürümde eklenen alanlar eski içerikte yoksa varsayılandan tamamla */
function fillMissing(target, defaults) {
  for (const [k, v] of Object.entries(defaults)) {
    if (!(k in target)) target[k] = JSON.parse(JSON.stringify(v));
    else if (v && typeof v === 'object' && !Array.isArray(v) && target[k] && typeof target[k] === 'object' && !Array.isArray(target[k])) fillMissing(target[k], v);
  }
  return target;
}
/* içeriği varsayılanlarla tamamla; hizmet/ürün/proje/yazı öğelerinde aynı slug'lı varsayılanın yeni alanları da eklenir */
function fillContent(c) {
  const defs = readJSON(FILES.defaults, {});
  fillMissing(c, defs);
  for (const k of ['services', 'products', 'projects', 'posts']) {
    if (!Array.isArray(c[k]) || !Array.isArray(defs[k])) continue;
    c[k].forEach((it) => { const d = it && defs[k].find((x) => x.slug === it.slug); if (d) fillMissing(it, d); });
  }
  return c;
}
let content = readJSON(FILES.content, {});
/* v1 (tek sayfa) içeriğini yedekle; iletişim bilgileri, tema ve efektleri yeni yapıya taşı */
if (content.version !== 2) {
  const old = content;
  if (Object.keys(old).length) writeJSON(path.join(DATA_DIR, 'content.v1.json'), old);
  content = readJSON(FILES.defaults, {});
  if (old.site) for (const k of ['email', 'phone', 'logo', 'favicon', 'linkedin', 'instagram', 'github']) if (old.site[k]) content.site[k] = old.site[k];
  if (old.theme) Object.assign(content.theme, old.theme);
  if (old.effects) Object.assign(content.effects, old.effects);
  writeJSON(FILES.content, content);
  if (Object.keys(old).length) console.log('  Eski içerik content.v1.json olarak yedeklendi, çok sayfalı yapıya geçildi.');
}
content = fillContent(content);

/* ---------- oturum ---------- */
const sessions = new Map();
const SESSION_MS = 1000 * 60 * 60 * 8;
const COOKIE = 'lumo_sid';
function getCookie(req, name) {
  for (const part of (req.headers.cookie || '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}
function requireAuth(req, res, next) {
  const token = getCookie(req, COOKIE);
  const exp = token && sessions.get(token);
  if (!exp || exp < Date.now()) {
    if (token) sessions.delete(token);
    return res.status(401).json({ error: 'Oturum gerekli' });
  }
  sessions.set(token, Date.now() + SESSION_MS);
  next();
}
const hits = new Map();
function rateLimit(key, max, windowMs) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  return arr.length > max;
}

/* ---------- uygulama ---------- */
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.get('/health', (req, res) => res.json({ ok: true }));
const origin = (req) => (process.env.SITE_URL ? process.env.SITE_URL.replace(/\/$/, '') : `${req.protocol}://${req.get('host')}`);
app.get('/robots.txt', (req, res) => res.type('text').send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: ${origin(req)}/sitemap.xml\n`));
app.get('/sitemap.xml', (req, res) => {
  const o = origin(req);
  const urls = allPaths(content).map((p) => `<url><loc>${o}${encodeURI(decodeURI(p))}</loc></url>`).join('');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
});
/* yüklenen SVG'ler içinde betik çalışmasın */
app.use('/uploads', (req, res, next) => {
  if (/\.svg$/i.test(req.path)) res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
  next();
});
if (STORAGE_DIR) app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '1h', index: false }));
app.use(express.static(path.join(ROOT, 'public'), { maxAge: '1h', index: false }));
app.get(['/admin', '/admin/'], (req, res) => {
  res.setHeader('X-Frame-Options', 'DENY');
  res.sendFile(path.join(ROOT, 'public', 'admin', 'index.html'));
});

/* iletişim formu */
app.post('/api/contact', (req, res) => {
  if (rateLimit('c:' + req.ip, 5, 10 * 60 * 1000)) return res.status(429).json({ error: 'Çok fazla deneme. Lütfen biraz sonra tekrar deneyin.' });
  const b = req.body || {};
  if (b.website) return res.json({ ok: true }); // bot tuzağı
  const en = b.lang === 'en';
  const clip = (v, n) => String(v || '').trim().slice(0, n);
  const msg = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    read: false,
    name: clip(b.name, 120),
    company: clip(b.company, 160),
    email: clip(b.email, 160),
    phone: clip(b.phone, 40),
    subject: clip(b.subject, 200),
    message: clip(b.message, 5000),
  };
  if (!msg.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(msg.email) || !msg.message) {
    return res.status(400).json({ error: en ? 'Please fill in your name, a valid e-mail and your message.' : 'Lütfen ad, geçerli bir e-posta ve mesaj alanlarını doldurun.' });
  }
  if (!b.consent) return res.status(400).json({ error: en ? 'Please confirm that you have read the privacy notice.' : 'Lütfen KVKK aydınlatma metnini okuduğunuzu onaylayın.' });
  msg.lang = en ? 'en' : 'tr';
  const list = readJSON(FILES.messages, []);
  list.unshift(msg);
  writeJSON(FILES.messages, list.slice(0, 2000));
  res.json({ ok: true });
});

/* admin: giriş */
app.post('/api/admin/login', (req, res) => {
  if (rateLimit('l:' + req.ip, 10, 15 * 60 * 1000)) return res.status(429).json({ error: 'Çok fazla deneme. 15 dakika sonra tekrar deneyin.' });
  const { username, password } = req.body || {};
  const auth = readJSON(FILES.auth, null);
  if (!auth || username !== auth.username || !password || !verifyPassword(String(password), auth)) {
    return res.status(401).json({ error: 'Kullanıcı adı veya şifre hatalı.' });
  }
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, Date.now() + SESSION_MS);
  const secure = req.secure ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_MS / 1000}${secure}`);
  res.json({ ok: true, username: auth.username });
});
app.post('/api/admin/logout', (req, res) => {
  const token = getCookie(req, COOKIE);
  if (token) sessions.delete(token);
  res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`);
  res.json({ ok: true });
});
app.get('/api/admin/me', requireAuth, (req, res) => res.json({ username: readJSON(FILES.auth, {}).username }));
app.post('/api/admin/password', requireAuth, (req, res) => {
  const { current, next: nextPw, username } = req.body || {};
  const auth = readJSON(FILES.auth, null);
  if (!current || !verifyPassword(String(current), auth)) return res.status(400).json({ error: 'Mevcut şifre hatalı.' });
  if (!nextPw || String(nextPw).length < 8) return res.status(400).json({ error: 'Yeni şifre en az 8 karakter olmalı.' });
  writeJSON(FILES.auth, { username: String(username || auth.username).trim() || auth.username, ...hashPassword(String(nextPw)) });
  res.json({ ok: true });
});

/* admin: içerik */
app.get('/api/admin/content', requireAuth, (req, res) => res.json(content));
app.get('/api/admin/defaults', requireAuth, (req, res) => res.json(readJSON(FILES.defaults, {})));
const validContent = (b) => b && typeof b === 'object' && !Array.isArray(b) && b.version === 2 && b.site && b.seo && b.theme && b.footer && b.home
  && ['services', 'products', 'projects', 'posts', 'nav'].every((k) => Array.isArray(b[k]));
app.put('/api/admin/content', requireAuth, (req, res) => {
  if (!validContent(req.body)) return res.status(400).json({ error: 'Geçersiz içerik.' });
  content = fillContent(req.body);
  writeJSON(FILES.content, content);
  res.json({ ok: true, savedAt: new Date().toISOString() });
});
app.post('/api/admin/preview', requireAuth, (req, res) => {
  if (!validContent(req.body)) return res.status(400).send('Geçersiz içerik');
  try {
    const p = String(req.query.path || '/');
    const r = renderPath(fillContent(req.body), p.startsWith('/') ? p : '/', { preview: true, query: {} });
    res.type('html').send(r.html);
  } catch (e) {
    res.status(400).send('Önizleme oluşturulamadı: ' + e.message);
  }
});
app.get('/api/admin/sections', requireAuth, (req, res) => res.json(HOME_IDS));

/* admin: medya */
const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/avif': '.avif', 'image/gif': '.gif', 'image/svg+xml': '.svg', 'image/x-icon': '.ico', 'image/vnd.microsoft.icon': '.ico' };
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => {
      const base = path.parse(file.originalname).name.toLowerCase()
        .replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c]))
        .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'gorsel';
      cb(null, `${base}-${Date.now().toString(36)}${ALLOWED[file.mimetype]}`);
    },
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, Boolean(ALLOWED[file.mimetype])),
});
app.post('/api/admin/upload', requireAuth, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Dosya en fazla 8 MB olabilir.' : 'Yükleme başarısız.' });
    if (!req.file) return res.status(400).json({ error: 'Yalnızca JPG, PNG, WEBP, AVIF, GIF, SVG veya ICO yükleyebilirsiniz.' });
    res.json({ url: '/uploads/' + req.file.filename });
  });
});
app.get('/api/admin/media', requireAuth, (req, res) => {
  const files = fs.readdirSync(UPLOAD_DIR)
    .filter((f) => /\.(jpe?g|png|webp|avif|gif|svg|ico)$/i.test(f))
    .map((f) => {
      const st = fs.statSync(path.join(UPLOAD_DIR, f));
      return { name: f, url: '/uploads/' + f, size: st.size, mtime: st.mtimeMs, used: JSON.stringify(content).includes('/uploads/' + f) };
    })
    .sort((a, b) => b.mtime - a.mtime);
  res.json(files);
});
app.delete('/api/admin/media/:name', requireAuth, (req, res) => {
  const name = path.basename(req.params.name);
  if (JSON.stringify(content).includes('/uploads/' + name)) return res.status(409).json({ error: 'Bu görsel sitede kullanılıyor. Önce ilgili alandan kaldırıp kaydedin.' });
  try { fs.unlinkSync(path.join(UPLOAD_DIR, name)); } catch { return res.status(404).json({ error: 'Dosya bulunamadı.' }); }
  res.json({ ok: true });
});

/* admin: mesajlar */
app.get('/api/admin/messages', requireAuth, (req, res) => res.json(readJSON(FILES.messages, [])));
app.patch('/api/admin/messages/:id', requireAuth, (req, res) => {
  const list = readJSON(FILES.messages, []);
  const m = list.find((x) => x.id === req.params.id);
  if (!m) return res.status(404).json({ error: 'Bulunamadı' });
  m.read = Boolean(req.body && req.body.read);
  writeJSON(FILES.messages, list);
  res.json(m);
});
app.delete('/api/admin/messages/:id', requireAuth, (req, res) => {
  writeJSON(FILES.messages, readJSON(FILES.messages, []).filter((x) => x.id !== req.params.id));
  res.json({ ok: true });
});

/* site sayfaları (TR: /hizmetler..., EN: /en/services...) */
app.use('/api', (req, res) => res.status(404).json({ error: 'Bulunamadı' }));
app.get('*', (req, res) => {
  if (req.path.length > 1 && req.path.endsWith('/')) return res.redirect(301, req.path.replace(/\/+$/, '') + req.url.slice(req.path.length));
  const r = renderPath(content, req.path, { origin: origin(req), query: req.query });
  res.status(r.status).type('html').send(r.html);
});
app.use((req, res) => res.status(404).json({ error: 'Bulunamadı' }));

app.listen(PORT, () => {
  console.log(`Lumo Teknoloji  →  http://localhost:${PORT}`);
  console.log(`Admin paneli    →  http://localhost:${PORT}/admin`);
});
