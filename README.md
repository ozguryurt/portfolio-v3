# Özgür Yurt — Portfolyo

Web, mobil ve masaüstü uygulama geliştirme çalışmalarını sergileyen kişisel portfolyo. Vite, React, TypeScript ve Tailwind CSS kullanır; scroll animasyonları GSAP ve Lenis ile hazırlanmıştır. Türkçe ve İngilizce dil desteği bulunur.

## Kurulum

Node.js 20.19+ (20.x) veya 22.12+ ve npm gereklidir. Proje klasöründe çalıştırın:

```bash
npm ci
npm run dev
```

Terminalde gösterilen yerel adresi tarayıcıda açın.

```bash
npm run build    # Üretim çıktısını dist/ klasörüne oluşturur
npm run preview  # Üretim çıktısını yerelde önizler
npm run lint     # Kod kontrolünü çalıştırır
```

## Proje yapısı ve içerik

- `src/`: Sayfalar, bileşenler, stiller ve animasyonlar.
- `src/translations.ts`: Türkçe ve İngilizce metinler.
- `public/projects.json`: Proje adları, bağlantıları ve görselleri.
- `public/images/projeler/`: Yerel proje görselleri.

Portre `public/avatar.webp` dosyasından, fontlar `public/fonts` klasöründen yüklenir. Font lisansları aynı klasörde bulunur. Yerel proje görsellerinin mevcut `.thumb.webp` sürümleri derleme sırasında otomatik eşleştirilir.

Proje verileri aşağıdaki biçimde tutulur. Liste sırası sitedeki sırayı belirler; ilk üç proje ana sayfada gösterilir. İlk görsel kapak, diğerleri modal galerisidir. `url` boşsa bağlantı gösterilmez.

```json
[
  {
    "name": "Proje adı",
    "url": "https://example.com",
    "images": ["/images/projeler/proje_1.webp"]
  }
]
```

Sayfalar `/tr/` ve `/en/`, proje arşivleri `/tr/projeler/` ve `/en/projects/` adreslerindedir. Dil değişimi sayfayı yenilemez; seçim tarayıcıda saklanır.

## SEO ve ön üretim

`npm run build`, Vite derlemesinden sonra `scripts/prerender.mjs` ile her sayfayı tam HTML olarak `dist/` içine yazar. Böylece arama motorları ve JavaScript çalıştırmayan yapay zekâ botları içeriği doğrudan okur. Aynı adımda `sitemap.xml`, `llms.txt` ve `404.html` üretilir, WebP sürümü bulunan özgün PNG/JPG dosyaları `dist/` dışında bırakılır.

- `src/profile.ts`: Site adresi ve iletişim bilgileri.
- `src/seo.ts`: Başlık, açıklama, canonical ve dil bağlantıları. Metinler `src/translations.ts` içindedir.
- `src/entry-server.tsx`: Paylaşım etiketleri, yapılandırılmış veri (JSON-LD), site haritası ve `llms.txt`.
- `public/og-tr.jpg`, `public/og-en.jpg`: 1200×630 paylaşım görselleri.

Sunucuda yalnızca `projects.json` güncellenirse ziyaretçiler yeni listeyi görür; ancak HTML, `llms.txt` ve yapılandırılmış veri eski kalır. Botların da görmesi için yeniden derleyip `dist/` klasörünü yükleyin.

## Görselleri WebP'ye dönüştürme

`scripts/convert_images_to_webp.py`, `public/images` klasörünü alt klasörleriyle tarar. PNG, JPG ve JPEG dosyalarından en uzun kenarı en fazla 1600 px olan `.webp` dosyaları ve 640 px olan `.thumb.webp` önizlemeleri üretir. En-boy oranını ve özgün dosyaları korur.

Python 3 ve `libwebp` destekli FFmpeg gereklidir. `ffmpeg` komutu PATH üzerinden erişilebilir olmalıdır.

```bash
python scripts/convert_images_to_webp.py
```

Çıktılardan biri zaten varsa o görsel varsayılan olarak atlanır. Yeniden oluşturmak için `--overwrite`, diğer seçenekleri görmek için `--help` ekleyin. Betik JSON'u değiştirmez; oluşan WebP yollarını `public/projects.json` dosyasına yazın.

## Yayınlama

`npm run build` sonrasında `dist/` klasörünü statik hosting hizmetine yükleyin. Her sayfanın kendi `index.html` dosyası olduğu için tüm yolları tek dosyaya yönlendiren bir kural gerekmez; böyle bir kural 404 sayfasını devre dışı bırakır.

- **Apache / LiteSpeed (cPanel):** HTTPS ve `www` yönlendirmesi, 404 sayfası ve önbellek kuralları `public/.htaccess` ile `assets`, `fonts` ve `images` klasörlerindeki `.htaccess` dosyalarındadır. Dosya yöneticisinde gizli dosyaları göstermeyi açın. Sunucudaki mevcut `.htaccess` içinde cPanel'in eklediği satırlar varsa onları koruyarak birleştirin.
- **Netlify:** Aynı kurallar `public/_redirects` ve `public/_headers` içindedir.
