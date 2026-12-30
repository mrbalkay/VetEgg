# VetEgg

Yumurtadan çıkan yavru kediyi besleyip temizlediğin, muayene edip iyileştirdiğin ve büyüttüğün Türkçe veterinerlik oyunu. Oyun üyeliksiz oynanır; hesap açan oyuncunun kedisi her cihazda aynıdır.

Çalıştırmak için (PHP 8 ve `pdo_sqlite` gerekir):

```bash
npm start
```

Sonra tarayıcıda `http://localhost:8000` adresini aç. Testler için:

```bash
npm test
```

- `js/engine.js`: oyun kuralları
- `js/art.js`: çizimler
- `js/app.js`: arayüz
- `js/store.js`: kayıt; bu tarayıcıya, hesap varsa sunucuya da
- `api/index.php`: üyelik ve kayıt servisi

## Sunucuya kurulum

```bash
npm run paket
```

1. Oluşan `dist/vetegg.zip` dosyasını sitenin kök klasörüne aç (`.htaccess` dosyaları dahil).
2. PHP 8 veya üstünü ve `pdo_sqlite` eklentisini etkinleştir. `api/data` klasörü PHP tarafından yazılabilir olmalı.
3. Siteyi HTTPS ile yayınla.

Üyelerin kayıtları `api/data/vetegg-*.sqlite` dosyasındadır. Yedeklenecek tek dosya budur; güncellerken silme.
Nginx `.htaccess` okumaz: `location ^~ /api/data/ { deny all; }` ekle. Klasörü web alanının dışına taşımak için `VETEGG_DATA` ortam değişkenini kullan.
Site Cloudflare gibi bir vekil arkasındaysa gerçek ziyaretçi IP'si PHP'ye iletilmeli; yoksa deneme sınırı tüm oyuncular için ortak işler.
