# VetEgg

Yumurtadan çıkan yavru kediyi besleyip temizlediğin, muayene edip iyileştirdiğin ve büyüttüğün Türkçe veterinerlik oyunu. Tarayıcıda çalışır, iOS ve Android ana ekranına uygulama gibi kurulur. Sunucu tarafı saf PHP ve MySQL'dir.

- `index.html`, `js/`, `css/`, `sw.js`: oyun
- `api/`: üyelik, kayıt, ziyaret bildirimi
- `vetx/`: yönetim paneli
- `lib/`: ortak sunucu kodu ve ayar dosyası (dışarı kapalı olmalı)
- `setup.php`: tarayıcıdan kurulum

## VPS'e kurulum (Ubuntu/Debian, nginx)

Gerekenler: PHP 8.1+, `pdo_mysql`, MySQL 8 veya MariaDB 10.6+.

```bash
sudo apt install nginx php-fpm php-mysql mysql-server unzip certbot python3-certbot-nginx
```

Paketi aç (`vetegg.zip` bulunduğun klasörde olmalı) ve kurulumun yazabilmesi için izin ver:

```bash
sudo mkdir -p /var/www/vetegg && sudo unzip vetegg.zip -d /var/www/vetegg && sudo chown -R www-data:www-data /var/www/vetegg
```

`sudo mysql` ile girip veritabanını oluştur. Parolayı kendin belirle:

```sql
CREATE DATABASE vetegg CHARACTER SET utf8mb4;
CREATE USER 'vetegg'@'localhost' IDENTIFIED BY 'BURAYA_GUCLU_PAROLA';
GRANT ALL ON vetegg.* TO 'vetegg'@'localhost';
```

Site ayarını kopyala. Dosyadaki PHP sürümünü (`php8.3-fpm.sock`) `ls /run/php/` çıktısına göre düzelt:

```bash
sudo cp /var/www/vetegg/kurulum/nginx.conf /etc/nginx/sites-available/vetegg.balkay.net
```

```bash
sudo ln -s /etc/nginx/sites-available/vetegg.balkay.net /etc/nginx/sites-enabled/ && sudo nginx -t && sudo systemctl reload nginx
```

`vetegg.balkay.net` DNS kaydı sunucuya bakıyorsa HTTPS'i aç. Uygulama olarak kurulum HTTPS olmadan çalışmaz:

```bash
sudo certbot --nginx -d vetegg.balkay.net
```

Son olarak `https://vetegg.balkay.net/setup.php` adresini aç. Kurulum kodu için sayfadaki komutu sunucuda çalıştır. MySQL sunucusu olarak `127.0.0.1` bağlanamazsa `localhost` yaz. Bitince `setup.php` kendini siler. Panel: `https://vetegg.balkay.net/vetx`

Apache için `kurulum/apache.conf` örneğini kullan.

## Güncelleme ve yedek

Yeni paketi aynı klasöre açman yeterli; `lib/config.php` ve veritabanı korunur. `setup.php` geri gelir ama kurulum yapılmışsa çalışmaz. Yedek:

```bash
sudo mysqldump vetegg > vetegg-yedek.sql
```

`lib/config.php` dosyasını da sakla: içindeki gizli anahtar değişirse eski cihazlar yeni ziyaretçi sayılır.

Site Cloudflare gibi bir vekil arkasındaysa nginx `real_ip` ayarını yap; yoksa deneme sınırı tüm oyuncular için ortak işler.

## Geliştirme

```bash
npm test
```

Sunucu testleri boş bir MySQL veritabanı ister; nasıl verileceği `test/api.test.js` başında yazar. Kurulum paketi `npm run paket` ile `dist/vetegg.zip` olarak oluşur.
