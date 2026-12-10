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
| `STORAGE_DIR` | Verilirse içerik, şifre, mesajlar ve yüklenen görseller bu klasörde tutulur (sunucuda kalıcı disk için) |

## Klasörler

- `server.js`: API, oturum, dosya yükleme
- `views/site.js`: sitenin HTML'i (içerikten üretilir)
- `public/css/site.css`, `public/js/site.js`: site stil ve etkileşimleri
- `public/admin/`: yönetim paneli
- `data/defaults.json`: varsayılan içerik. `content.json`, `auth.json` ve `messages.json` ilk çalıştırmada oluşur ve git'e eklenmez.

Yeni bir içerik alanı eklerken: `data/defaults.json` + `views/site.js` + `public/admin/admin.js` içindeki `PAGES` şeması.
