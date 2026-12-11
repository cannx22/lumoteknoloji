# Lumo Teknoloji — Web Sitesi ve Yönetim Paneli

Node.js + Express. İçerik `data/content.json` dosyasında tutulur, veritabanı gerekmez.

## Çalıştırma

```
npm install
npm start
```

- Site: http://localhost:3090
- Admin paneli: http://localhost:3090/admin
- İlk kurulum kullanıcı adı / şifresi: `admin` / `lumo2026` (ilk girişte **Hesap** sayfasından değiştirin)

## Ortam değişkenleri

| Değişken | Açıklama |
| --- | --- |
| `PORT` | Varsayılan 3090 |
| `ADMIN_USER`, `ADMIN_PASSWORD` | Yalnızca ilk kurulumda, `auth.json` yokken kullanılır |
| `SITE_URL` | İsteğe bağlı, ör. `https://lumoteknoloji.com`. Site haritası, canonical ve hreflang adresleri bununla üretilir; verilmezse istek adresi kullanılır |
| `STORAGE_DIR` | Verilirse içerik, şifre, mesajlar ve yüklenen görseller bu klasörde tutulur (sunucuda kalıcı disk için) |

## Site yapısı

Çok sayfalı, Türkçe + İngilizce. Türkçe adresler kökte, İngilizceler `/en` altında:

| Sayfa | TR | EN |
| --- | --- | --- |
| Hizmetler + 6 detay | `/hizmetler/<slug>` | `/en/services/<slug>` |
| Ürünler, Lumo Paper, model sayfaları | `/urunler/lumo-paper/<model>` | `/en/products/lumo-paper/<model>` |
| Projeler (görünür proje yoksa gizli) | `/projeler/<slug>` | `/en/projects/<slug>` |
| Referanslar (logo/yorum yoksa gizli) | `/referanslar` | `/en/references` |
| Blog | `/blog/<slug>` | `/en/blog/<slug>` |
| Hakkımızda, İletişim, KVKK, Çerezler | `/hakkimizda` … | `/en/about` … |

`/sitemap.xml` ve `/robots.txt` otomatik üretilir.

## Klasörler

- `server.js`: API, oturum, dosya yükleme, sayfa yönlendirme
- `views/site.js`: tüm sayfaların HTML'i (içerikten üretilir); `views/i18n.js` adresler ve arayüz metinleri; `views/md.js` güvenli mini-markdown
- `public/css/site.css`, `public/js/site.js`, `public/js/fx.js`: stil, etkileşim, hareket efektleri
- `public/admin/`: yönetim paneli (üstteki TR/EN düğmesiyle dil seçilir)
- `data/seed/*.json` + `scripts/build-defaults.js` → `data/defaults.json` (varsayılan içerik). Seed dosyalarını değiştirdikten sonra `node scripts/build-defaults.js` çalıştırın.
- `content.json`, `auth.json` ve `messages.json` ilk çalıştırmada oluşur ve git'e eklenmez. Eski tek sayfalık içerik bulunursa `content.v1.json` olarak yedeklenir; iletişim bilgileri, renkler ve efekt ayarları yeni yapıya taşınır.

Metin alanları düz metin (Türkçe) ya da `{ "tr": "…", "en": "…" }` olabilir; İngilizcesi boşsa Türkçesi gösterilir.

Yeni bir içerik alanı eklerken: `data/seed` veya `scripts/build-defaults.js` + `views/site.js` + `public/admin/admin.js` içindeki `PAGES` şeması.
