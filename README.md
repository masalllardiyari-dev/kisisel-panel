# Panelim

Kişisel iş takip paneli. Cloudflare Workers, D1 (kayıtlar), KV (dosyalar) ve Workers AI kullanır.

## Yayın
`main` dalına gönderilen kod Cloudflare tarafından otomatik yayınlanır.

- Cloudflare: Workers & Pages > kisisel-panel > Settings > Builds > Connect
- Dal: `main`, deploy komutu: `npx wrangler deploy`, build komutu boş

Veritabanı ve dosya deposu yayındaki Worker'dan devralınır. İlk kurulum `YAYINLA.bat` ile yapılır.
Veritabanı değişiklikleri `src/index.js` içindeki `MIGRATIONS` ile kendiliğinden uygulanır.

Bu depoda şifre, anahtar veya kayıt bulunmaz.
