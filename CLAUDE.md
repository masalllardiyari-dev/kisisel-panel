# Panelim: çalışma kuralları

Kişisel iş takip paneli. Kullanıcı Türkçe konuşur, teknik ayrıntı istemez. Yanıtlar kısa ve Türkçe olsun.

## Güncelleme akışı
1. İsteneni yap, `test/calistir.sh` ve `test/calistir.sh prosedur`, `test/calistir.sh kanit`, `test/calistir.sh firma`, `test/calistir.sh bildirim`, `test/calistir.sh arama`, `test/calistir.sh acil` ile dene, telefon ekran görüntülerine bak.
2. Kullanıcıya ne değiştiğini kısaca anlat, gerekiyorsa ekran görüntüsü göster ve "Yayınlayayım mı?" diye sor.
3. Kullanıcı bu soruya "onayla" veya "evet" deyince değişikliği doğrudan `main` dalına gönder. PR açma.
   Onay yalnızca o değişiklik içindir, sonraki değişiklikte yeniden sor.
4. `main` dalına giden kodu Cloudflare Workers Builds yayınlar (`npx wrangler deploy`). Kullanıcıdan dosya çalıştırmasını isteme.

## Yapı
- `src/index.js`: API, giriş, veritabanı. `src/ai.js`: Workers AI (yazım, kategori, ses, ayırma, özet).
- `public/app.js`: arayüz (çatı kütüphanesi yok). `public/period.js`: dönem hesapları. `public/report.js`: PDF raporları.
- `evidence` tablosu dokümana bağlı kanıtlar, `analyses` tablosu son analiz sonucudur (`genel` = tüm başlıklar). Kanıt gösterilemeyen gereklilik kodda "eksik" sayılır.
- `programs.flows` iş akışlarını JSON olarak tutar: `[{h, s:[adım]}]`. Panel şifre kasası değildir, şifre alanı ekleme; `noSecret` açık şifreyi reddeder.
- `firms` ve `firm_docs`: firma belgeleri. Teklif ve siparişler firma adına göre eşleşip aynı sayfada görünür.
- Bildirim: `src/push.js` (Web Push), `src/remind.js` (ne hatırlatılacağı). `scheduled` her dakika çalışır: `tasks.remind_at` zamanı gelen iş hemen (bir kez, `reminded`), günlük özet `push_last` ile günde bir kez gider. `public/when.js` yazıdan saat bulur. `vapid` anahtarı `meta` içindedir; değişirse tüm cihazların bildirimi yeniden açması gerekir, silme.
- Gelişmiş arama: `public/search.js` ekranda ve sunucuda ortak arama kuralı. `file_texts` dosyalardan okunan yazıları tutar, yalnızca `scan` ayarı açıksa dolar (varsayılan açık), kapatılınca silinir. Yazısı olmayan PDF `pages` durumuna düşer, ekranda `public/vendor/pdf.min.mjs` ile sayfa sayfa okunur. Görseller cihazda küçültülüp gönderilir, diğer dosyaları `scanNext` okur (dakikada bir de arka planda).
- Aciliyet: `tasks.priority` (`yuksek` = Acil). Acil işler listede üsttedir; `saysUrgent` yazıdan anlar.
- Ekran, sunucudan gelmeyen tabloları boş sayar (`NEED`). Yeni tablo eklenince bu listeye de ekle.
- `public/docs.js`: doküman listesi okuma, dosya adından doküman bulma, Word üretimi.
- `test/`: sahte yapay zekâyla telefon testi, yayına girmez.

## Dikkat
- Yayındaki veriyi bozma: tablo değişikliği yalnızca `MIGRATIONS` içine yeni sürüm ekleyerek yapılır ve `VERSION` artırılır. Var olan sürümler değiştirilmez, tablo veya sütun silinmez.
- `wrangler.jsonc` içindeki Worker adı ile `DB`, `FILES`, `AI` bağ adları değişmez. Kimlikler bilerek yazılmamıştır, yayındaki Worker'dan devralınır.
- `public/` değişince `public/sw.js` içindeki `CACHE` sürümünü artır.
- Yapay zekâ sayı üretmez, raporlardaki sayılar kayıtlardan hesaplanır. Yazım düzeltmesi anlamı ve sayıları değiştirmez, orijinal metin saklanır.
- Satırlar `data-sw="tablo:id"` ile sola kaydırılıp silinir, silme 6 saniye geri alınabilir.
- Prosedür yazdırırken yapay zekâ bilmediğini uydurmaz, `[köşeli parantezle]` boşluk bırakır.
- Depoya şifre, anahtar, kullanıcı kaydı veya kurum belgesi ekleme.
- Tasarım: sade, yeşil tonlu, Poppins. 320-1400 px arasında taşma olmamalı, telefonda dokunma alanları en az 36 px.
