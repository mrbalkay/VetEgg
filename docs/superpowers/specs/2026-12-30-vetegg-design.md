# VetEgg – Tasarım (sürüm 1)

**Amaç:** 6-12 yaş çocuklara hayvan bakımını eğlenerek öğreten veterinerlik oyunu. Hediye yumurtadan yavru kedi çıkar; oyuncu onu besler, temizler, tedavi eder ve büyütür.

## Yaklaşımlar
1. **Kendi kedinin veterineri ol (seçildi):** bakım ile sağlık bağlıdır, ihmal belirli hastalıklara yol açar. İlk istenen oyuna en yakın olan.
2. Klinik işletme: daha geniş, ama kediyle bağı zayıflatır. Sürüm 2.
3. Gizemli yumurta koleksiyonu: tekrar oynanabilirlik katar, çok içerik ister. Sürüm 2.

## Oyun
- **Başlangıç:** Yumurtaya dokunarak ısıt, çatlar, yavru kedi çıkar, isim ver.
- **Göstergeler:** tokluk, temizlik, mutluluk, enerji, sağlık (0-100).
- **Bakım:** mama ver, kum kabını temizle, oyna, uyut.
- **Neden-sonuç:** temizlenmeyen kaka → parazit; yanlış/aşırı mama → karın ağrısı; yorgunluk ve ihmal → soğuk algınlığı.
- **Veterinerlik:** belirtiyi gör → termometre, stetoskop, büyüteç ile muayene → teşhis → tedavi. Yanlış seçim cezalandırmaz, ipucu verir. Aşı takvimi vardır.
- **Büyüme:** yavru → genç → yetişkin; iyi bakım hızlandırır.
- **Para:** bakım ve doğru teşhisten kazanılır; mama, oyuncak ve tasma alınır. İlaç ücretsizdir: hasta kedi parasızlıktan tedavisiz kalmaz. Oyuncu parasız kalıp tıkanamaz.

## Kurallar
- Kedi ölmez; her durumdan iyileştirilebilir.
- Oyun kapalıyken göstergeler yavaş ve sınırlı düşer.
- Türkçe; telefon ve bilgisayar tarayıcısı; kayıt cihazda; reklam ve gerçek para yok.
- İlaçlar genel adlarla anılır, doz verilmez; gerçek hayvan için veterinere gidilmesi hatırlatılır.

## Kapsam dışı
Klinik, başka hastalar, yeni yumurtalar.

## Yapım kararları (geliştiricinin)
Bağımlılıksız HTML/CSS/JS, SVG çizimler; oyun kuralları arayüzden ayrı ve `node --test` ile test edilir.

## Üyelik (sonradan eklendi)
- İsteğe bağlıdır; üyeliksiz oyun aynen kalır. Hedef adres: vetegg.balkay.net.
- Takma ad + 6 rakamlı PIN. E-posta, gerçek ad, yaş istenmez. PIN unutulursa bir kez gösterilen kurtarma kodu kullanılır.
- 5 yanlış denemede hesap 15 dakika kilitlenir. Hesap oyundan silinebilir.
- İki cihaz çakışırsa sunucudaki kayıt geçerlidir. Yalnızca oyuncunun işlem yaptığı cihaz kayıt gönderir.
- Sunucu: PHP + SQLite (geliştiricinin kararı: hem paylaşımlı hostingde hem VPS'te kurulumsuz çalışır).

## Sürüm 2: MySQL, yönetim paneli, uygulama, Pro
- **Sunucu:** VPS, saf PHP 8 ve MySQL/MariaDB (SQLite'ın yerine). `setup.php` tarayıcıdan kurar; sunucudaki dosyadan okunan kurulum kodunu ister, bitince kendini kapatır.
- **Yönetim paneli `/vetx`:** ziyaretçiler, kurulumlar, üyeler ve misafirler, oyun ilerlemesi, Pro ve kod yönetimi, ayarlar.
- **iOS ve Android:** ana ekrana kurulan web uygulaması (PWA). Mağaza paketi sürüm 3'te eklendi.
- **Pro:** 4 kediye kadar yumurta, oda temaları, özel aksesuarlar. Tedavi, mama ve bakım hiçbir zaman ücretli olmaz. Süre bitince kediler silinmez, kilitlenmez. Kodla veya panelden etkinleşir; ödeme sürüm 3'te mağazalara taşındı.
- **Gizlilik:** ham IP, tam adres, e-posta tutulmaz. Cihaz rastgele numarayla sayılır, 365 gün görünmeyen cihaz silinir.

## Sürüm 3: App Store ve Google Play ile Pro
**İstek:** Pro ödemesi Apple ve Google mağazasından, uygulama içi satın almayla; kullanıcının diğer uygulamalarındaki düzenle aynı.

**Yaklaşımlar:** (1) Oyunu Capacitor kabuğuna gömmek: tek kod, internetsiz açılır (seçildi). (2) Kabuğun siteyi uzaktan açması: daha az iş, ama internetsiz açılmaz ve Apple'ın "yalnızca web sitesi" reddine açıktır. (3) Oyunu Flutter veya React Native ile yeniden yazmak: karşılığı yok.

- **Ürünler:** kendiliğinden yenilenen `vetegg_pro_aylik` ve `vetegg_pro_yillik`. Fiyat mağazadan okunur, kodda yazmaz.
- **Doğrulama:** uygulama yalnızca işlem kimliğini gönderir. PHP, App Store Server API'ye veya Play Developer API'ye sorar; yanıt gelmeden Pro açılmaz ve satın alım mağazada tamamlanmaz. Mağazaya ulaşılamaması var olan Pro'yu kapatmaz.
- **Yenileme, iptal, iade:** mağaza bildirimleri ve saatlik kontrol. Bildirimin içeriğine güvenilmez, durum yeniden sorulur.
- **Hesap zorunlu değil:** Apple hesap şartını kabul etmez. Hesapsız alınan Pro telefonda çalışır, hesap açılınca ona bağlanır ve her cihaza gelir. Bir abonelik tek hesaba bağlıdır; Geri yükle ile taşınır.
- **Çocuk güvenliği:** satın almadan ve abonelik yönetiminden önce yetişkin sorusu.
- **Mağaza kuralları:** uygulamada kod girişi ve dış ödeme bağlantısı yoktur; geri yükleme, yenileme açıklaması, koşullar ve gizlilik vardır. Kodlar hediye olarak yalnızca web sitesinde kalır.
- **Kapsam dışı:** Android'de abonelik sürerken aylık/yıllık arasında geçiş (iptal edip dönem sonunda diğeri alınır), ücretsiz deneme.
