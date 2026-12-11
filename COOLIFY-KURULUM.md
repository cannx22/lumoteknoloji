# Coolify ile kurulum

## 1. Uygulamayı oluşturun

1. Coolify → **Projects** → projeniz → **+ New** → **Public Repository** (depo gizliyse **Private Repository (with GitHub App)**).
2. Depo adresi: `https://github.com/cannx22/lumoteknoloji`, dal: `main`.
3. **Build Pack:** `Dockerfile`.
4. **Ports Exposes:** `3000`.

## 2. Kalıcı disk (zorunlu)

Admin panelinden yapılan değişiklikler, şifre, gelen mesajlar ve yüklenen görseller `/data` klasöründe tutulur. Disk bağlanmazsa **her yeniden dağıtımda hepsi silinir**.

**Storages** → **+ Add** → **Volume**:

- Name: `lumo-data`
- Destination Path: `/data`

## 3. Ortam değişkenleri

**Environment Variables** bölümüne ekleyin:

| Anahtar | Değer |
| --- | --- |
| `ADMIN_USER` | `admin` (veya istediğiniz kullanıcı adı) |
| `ADMIN_PASSWORD` | güçlü bir şifre |
| `SITE_URL` | (isteğe bağlı) sitenin tam adresi, ör. `https://lumoteknoloji.com`. Kendi alan adınıza geçince güncelleyin; site haritası ve Google için kullanılır. |

Bu değerler yalnızca **ilk** açılışta kullanılır. Sonrasında şifreyi admin panelinde **Hesap** sayfasından değiştirin. Değişkenleri vermezseniz varsayılan giriş `admin` / `lumo2026` olur; bu durumda şifreyi hemen değiştirin.

## 4. Domain

İlk kurulumda Coolify'ın verdiği otomatik adresi (`…sslip.io`) kullanabilirsiniz.

Kendi domaininizi aldığınızda:

1. Domain sağlayıcınızda **A kaydı** oluşturun: `@` (ve istenirse `www`) → Coolify sunucusunun IP adresi.
2. Coolify → uygulama → **General** → **Domains** alanına `https://lumoteknoloji.com,https://www.lumoteknoloji.com` yazın.
3. **Save** → **Redeploy**. SSL sertifikası otomatik alınır.

Domain değişikliği içerikleri etkilemez; veriler kalıcı diskte kalır.

## 5. Kontrol

- Site: `https://<adres>/`
- Admin: `https://<adres>/admin`
- Sağlık kontrolü: `https://<adres>/health` → `{"ok":true}`

## Güncelleme

Koddaki değişiklikleri GitHub'a gönderdikten sonra Coolify'da **Redeploy** deyin (veya otomatik dağıtımı açın). Admin panelinden yapılan içerik değişiklikleri kalıcı diskte olduğu için kaybolmaz.
