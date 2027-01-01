# VetEgg

Yumurtadan çıkan yavru kediyi besleyip temizlediğin, muayene edip iyileştirdiğin ve büyüttüğün Türkçe veterinerlik oyunu. Kendi kliniğinde hastaları iyileştirip unvan kazanır, günlük görevleri yapar, mini oyun oynarsın. Tarayıcıda, iPhone'da ve Android'de çalışır. Pro aboneliği App Store ve Google Play'den uygulama içi satın almayla alınır. Sunucu tarafı saf PHP ve MySQL'dir.

| Klasör | İçinde ne var |
|---|---|
| `web/` | Sunucuya giden her şey: oyun, `api/` (üyelik, kayıt, mağaza), `vetx/` (yönetim paneli), `lib/` (ortak kod ve ayarlar), `setup.php`, `kurulum/` (nginx ve Apache örnekleri) |
| `mobil/` | iPhone ve Android uygulaması ile mağaza adımları ([mobil/README.md](mobil/README.md)). Oyunu derlerken `web/` klasöründen alır |
| `docs/` | Tasarım belgeleri |
| `test/` | Otomatik testler |

## VPS'e kurulum (Hestia)

DNS kaydı sunucuya bakmalı. Sunucuda root ile:

```bash
curl -fsSL https://raw.githubusercontent.com/mrbalkay/VetEgg/claude/beautiful-archimedes-17f0qs/web/kurulum/hestia.sh -o hestia.sh && bash hestia.sh
```

Alan adını, dosyaları, nginx ayarını, HTTPS'i, veritabanını ve saatlik kontrolü kurar; sonunda `setup.php` için gereken bilgileri yazar. Hestia kullanıcısını bulamazsa komutun sonuna kullanıcı adını ekle. Aynı komut sonraki sürümlerde siteyi günceller; ayarlar, anahtarlar ve veritabanı korunur.

## VPS'e kurulum (panelsiz Ubuntu/Debian, nginx)

Gerekenler: PHP 8.1+, `pdo_mysql`, MySQL 8 veya MariaDB 10.6+.

```bash
sudo apt install nginx php-fpm php-mysql mysql-server unzip certbot python3-certbot-nginx
```

`vetegg.zip`, `web/` klasörünün sunucuya hazır halidir. Paketi aç (bulunduğun klasörde olmalı) ve kurulumun yazabilmesi için izin ver:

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

Apache için `web/kurulum/apache.conf` örneğini kullan.

## Mağaza satışı

Panelde Mağaza sayfasına App Store ve Google Play anahtarlarını yapıştırıp **Bağlantıyı dene**. Anahtar girilene kadar uygulamada satış kapalıdır. Anahtarlar `lib/market-keys.php` dosyasında durur; yedeğe ve pakete girmez.

Kaçan mağaza bildirimlerini yakalayan saatlik kontrolü kur:

```bash
echo '7 * * * * www-data php /var/www/vetegg/lib/cron.php >/dev/null 2>&1' | sudo tee /etc/cron.d/vetegg
```

## Güncelleme ve yedek

Yeni paketi aynı klasöre açman yeterli; `lib/config.php`, mağaza anahtarları ve veritabanı korunur, eksik tablolar kendiliğinden eklenir. `setup.php` geri gelir ama kurulum yapılmışsa çalışmaz. Yedek:

```bash
sudo mysqldump vetegg > vetegg-yedek.sql
```

`lib/config.php` dosyasını da sakla: içindeki gizli anahtar değişirse eski cihazlar yeni ziyaretçi sayılır.

Site Cloudflare gibi bir vekil arkasındaysa nginx `real_ip` ayarını yap; yoksa deneme sınırı tüm oyuncular için ortak işler.

## Geliştirme

```bash
npm test
```

3B sahne `web/js/stage3d.js` (oda, aletler, bakım hareketleri), `cat3d.js` (kedi ve tüyler) ve `sound.js` (sesler) içindedir. Kedi, mama, su ve kum sesleri gerçek kayıttır: `web/ses/`, kaynakları `web/ses/KAYNAKLAR.md`, hazırlayan betik `araclar/ses.py`. Model dosyası yoktur. Ekran kartı 3B'yi desteklemezse çizimli oda açılır; denemek için adrese `?2b` ekle.

Balkon: kurallar `web/js/bahce.js`, sahne ve bitki modelleri `web/js/balkon.js`.

Misafir kedi: kurallar `web/js/arkadas.js`, iki kedinin sahnesi `web/js/misafir.js`.

Kontrol günü: iyileşen hastaların yeniden gelişi ve pati izi duvarı `web/js/kontrol.js`.
Kurtarılan yavru: kapıya bırakılan kediyi büyütme, tartma ve yuvaya verme `web/js/kurtarma.js`.
Gerçek muayene: hangi alet kedinin neresine bakar, ne görünür ve ne duyulur `web/js/muayene.js`.

Küçük operasyonun adımları ve yaranın her andaki görünümü: `web/js/operasyon.js`.

`web/js/three.js`, three.js 0.188 (MIT) sürümünün yalnızca kullanılan sınıflarıdır. Yeni bir sınıf gerekirse aşağıdaki listeye ekleyip boş bir klasörde yeniden üret:

```bash
npm i three@0.188.0 esbuild && echo "export { LISTE } from 'three';" > giris.js && npx esbuild giris.js --bundle --minify --format=esm --target=es2022 --legal-comments=inline --outfile=three.js
```

LISTE: WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Vector2, Vector3, Vector4, Color, Quaternion, Raycaster, Plane, ShaderMaterial, MeshLambertMaterial, MeshStandardMaterial, MeshBasicMaterial, BufferGeometry, InstancedBufferGeometry, BufferAttribute, IcosahedronGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, PlaneGeometry, BoxGeometry, CircleGeometry, RingGeometry, LatheGeometry, TubeGeometry, ExtrudeGeometry, Shape, CatmullRomCurve3, CanvasTexture, HemisphereLight, DirectionalLight, SRGBColorSpace, PCFShadowMap, DoubleSide, DynamicDrawUsage, RepeatWrapping

Sunucu testleri boş bir MySQL veritabanı ister; nasıl verileceği `test/api.test.js` başında yazar. Kurulum paketi `npm run paket` ile `dist/vetegg.zip` olarak oluşur.
