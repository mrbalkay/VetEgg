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

## Sürüm 4: 3B sahne ve ses

Amaç: bakım bir düğmeye basmak değil, elle yapılan bir iş olsun.

- Tara: tarak kedinin üstünde gezer, tüyler tarağın gittiği yöne yatar, dolaşık yerler açılıp parlar, kopan tüyler uçar.
- Mama: kutu kabın üstünde eğilir, kap dolar. Kedi eğilip yer; çıtırtı, "nyam" ve yutma sesleriyle kaptaki azalır.
- Oyna: top fırlatılır, fare yerde gezdirilir, olta sallanır. Kedi zıplar ve pati atar.
- Temizle: her kaka kürekle ayrı alınır. Muayene ve aşı: alet doğru yere tutulur, bulgu sonra gelir.
- Sevmek: parmağın altındaki tüy hareket eder, kedi mırlar. Buruna dokununca hapşırır, patiye dokununca pati verir.
- Her işte "Kendiliğinden" ve "Vazgeç" düğmesi vardır; klavye ve ekran okuyucu düğmeleri kalır.
- Kurallar `engine.js` içinde değişmedi; iş bitince aynı kural çalışır, yarıda bırakılan iş hiçbir şey harcamaz.
- Yavaş cihazda önce tüy katmanı, sonra çözünürlük azalır. 3B açılamazsa çizimli oda kullanılır.
- Sesler menüden kapatılır ve seçim cihazda saklanır.

## Sürüm 5: Klinik, görevler, mini oyun ve telefon

**Sorun:** kedi yaklaşık 20 dakikada yetişkin oluyordu; aşılar ve birkaç eşya bitince amaç kalmıyordu. Yarın dönmek için de bir neden yoktu.

- **Amaç, veterinerlik kariyeri:** on unvan (stajyerden "kedilerin efsanesi"ne). Her yeni seviye yeni hastalık, yeni hasta veya dükkânda yeni eşya açar.
- **Klinik:** 24 farklı kedi sırayla bekleme odasına gelir (en çok 3, yaklaşık 3 dakikada bir). Muayene, teşhis ve tedavi kendi kedindekiyle aynıdır. Yanlışlar yıldızı azaltır, hasta her zaman iyileşir. İyileşen albüme girer.
- **Yeni hastalıklar:** kulak uyuzu, diş taşı, göz iltihabı, patide diken, mama alerjisi. Yalnızca klinikte görülür, oyuncunun kedisi bunlara yakalanmaz.
- **Dönme nedeni:** günde üç görev ve bir hediye. Yedi hediyede bir 50 altın. Gün kaçırmanın cezası yoktur, damga silinmez, bildirim gönderilmez.
- **Oturum:** "Mama yağmuru" (45 saniye, tek parmak). Kedilere zehirli yiyecekleri öğretir. Kedinin enerjisini harcar, bu yüzden sınırsız altın vermez.
- **Dükkân:** seviyeyle açılan oda eşyaları (yatak, bayrak, tırmalama direği, akvaryum, yıldız fener) ve aksesuarlar (fular, veteriner kepi). Hiçbiri Pro istemez.
- **Telefon:** Klinik, Görev ve Mini oyun başparmağın yetiştiği yerde. Balon sıradaki işi söyler ve tek dokunuşla açar. Android'de titreşim vardır, menüden kapanır (iPhone tarayıcısı titreşimi desteklemez). 320 piksel genişliğe ve yatay ekrana göre düzen.
- **Kurallar** `klinik.js` içinde, DOM'suz ve testlidir. Kariyer `vet` alanında saklanır, bütün kediler için ortaktır. Eski kayıtlar kariyere baştan başlar, kedi ve altınlar korunur.

## Sürüm 6: Kum kabı alışkanlığı, su ve geniş telefon ekranı

- **Çiş:** mesane zamanla, su ve yaş mamayla daha hızlı dolar. Kedi dolunca kum kabına yürür, eşeler, yapar, üstünü kumla örter ve döner. Uyurken gitmez; kapta üç çiş topağı varsa tutar ve mutluluğu azalır.
- **Örtme:** yavru kedi bazen (10'da 4), genç kedi seyrek unutur, yetişkin unutmaz. Açıkta kalan daha çok kokar; oyuncu tırmıkla örter ve 3 altın alır.
- **Temizlik:** kaka (5 altın) ve çiş topağı (3 altın) kürekle ayrı alınır. Tek çiş topağı için uyarı çıkmaz.
- **Su:** ücretsiz. Susuzluk ayrı bir gösterge değildir, balonda söylenir. Susuz kalmak kediyi hasta etmez.
- **Klinik:** 3. seviyede "İdrar yolu sorunu". Öğrettiği: çiş yapamayan kedi beklemeden veterinere götürülür.
- **Animasyon** `stage3d.js` içindedir, sayılar `engine.js`'te hemen işlenir. Oyuncu araya girerse animasyon biter, kayıt bozulmaz.
- **Dik telefon:** oda üst ve alt düğmelerin arkasına uzanır, göstergeler tek satırdır (dokununca adı ve yüzdesi söylenir), Klinik, Görev ve Mini oyun sağda yüzer. Kamera daha geniş açıdan bakar, kum kabı bütün görünür. Yatay ve tablet düzeni aynı kaldı.

## Sürüm 7: Numaralar, gösteri, diş ve tırnak bakımı

- **Numaralar:** kedi beş numarayı parmak hareketiyle öğrenir. Pati ver (patiye dokun) ve Zıpla (yukarı kaydır) yavruyken, Selam ver (sağa sola) ve Yat (aşağı) gençken, Dön (daire) yetişkinken açılır; büyümenin bir amacı olur.
- **Ders:** üç doğru tekrar bir derstir, üç ders numarayı öğretir. Ders 8 enerji harcar, 4 altın verir. Yanlış harekette ceza yoktur, halka doğru hareketi gösterir.
- **Gösteri:** iki numara öğrenilince açılır. Sekiz numara azalan süreyle istenir (5 saniyeden 3'e), albümdeki son beş hasta izler. 15 enerji başta ödenir. Puan başına 2 altın ve 1 deneyim. "Kendiliğinden" gösteride yoktur, rekor oyuncunundur. 3B oda gerekir.
- **Bakım:** "Tara" düğmesi "Bakım" oldu: tarama, diş fırçalama, tırnak kesme. Diş ve tırnak ihtiyacı balonda söylenir, yapılmaması hasta etmez. Tırmalama direği tırnağın uzamasını yarıya indirir.
- **Öğrettiği:** kediye insan macunu sürülmez; tırnağın yalnızca şeffaf ucu kesilir; kedi bağırarak değil ödülle öğrenir.
- **Kayıt:** `plaque`, `claws`, `tricks`, `showBest` kediye özeldir. Eski sürüm bir cihaz numaraları göndermezse sunucu aynı kedininkini korur.

## Sürüm 8: Röntgen, elle tedavi, hastalık defteri, gerçekçi kum

- **Röntgen:** ikinci seviyede açılan muayene aleti. Çerçeve kafa, karın ve kalça üstünde gezdirilir, içinden kedinin kendi iskeleti görünür. Işın bir oyun canlandırmasıdır.
- **Yeni hastalıklar:** Kırık bacak (2. seviye, kedi topallar) ve Yuttuğu cisim (4. seviye, midede düğme görünür).
- **Elle tedavi:** tedavi seçilince iş oyuncunun elinde yapılır: silme, damlatma, ilaç sürme, bandaj sarma, dikeni cımbızla çekme, düğmeyi kıskaçla çıkarma. Vazgeçilirse muayeneye dönülür, ceza yoktur.
- **Hastalık defteri:** iyileştirilen her hastalık bir sayfa açar, ilk sayfa 5 deneyim verir. Henüz görülmemiş hastalıklar daha sık gelir. `vet.cases` içinde durur, eski bir cihaz göndermezse sunucu korur.
- **Kum:** kum inip kalkan bir yüzeydir. Kedi kabın içine girer, koklar, sırayla iki patisiyle çukur açar, olduğu yerde dönüp çömelir. Çiş çukurdaki kumu yavaşça koyultur, kaka parça parça düşer. Sonra dönüp koklar, kenardaki kumu çukura çeker, tümsek kalır, patisini silkeler. Tırmık da aynı kumda iz bırakır.
- **Yarıda kesilirse:** kum kayıttaki son duruma göre çizilir, hiçbir şey kaybolmaz.
- **Yürüyüş:** kedi zıplayarak değil dört ayak üstünde yürür: sol arka, sol ön, sağ arka, sağ ön. Adım, gidilen yola bağlıdır, pati yerde kaymaz. Gövde yere paralel olur, kuyruk kalkar. Yalnızca kum kabına girip çıkarken atlar. Bacağı kırık kedi patisini havada tutar.
- **Tırmalama:** her odada basit bir tırmalama tahtası vardır, satın alınan direk onun yerine geçer. Kedi 45-90 saniyede bir, boştaysa gidip tırmalar; tahtaya dokununca hemen gider. Tırnak hesabını değiştirmez, yalnızca davranıştır.
- **Oda:** evde kamera daha geniş bakar, iş başlayınca kediye yaklaşır.

## Sürüm 9: Kendi başına yaşayan kedi ve kedi dili

- **Kendiliğinden hareketler:** boş kalan kedi 20-40 saniyede bir bir şey yapar: yalanır, gerinir, yoğurur, somun gibi oturur, göbeğini açar, yavaşça göz kırpar, kuyruğunu dikip gelir, penceredeki kuşu izler. Uyanınca önce gerinir. Uzun okşanınca kulaklarını yatırıp "yeter" der. Hasta, uyuyan ya da işi olan kedi yapmaz; oyuncu bir işe başlayınca hareket hemen biter.
- **Kedi dili:** hareket sırasında "Ne anlatıyor?" düğmesine ya da kediye dokunulunca üç seçenek çıkar. Yanlış seçenek yalnızca kapanır, ceza yoktur. Doğru cevap sayfayı açar: 5 altın, 5 deneyim. On sayfa tamamlanınca bir kez 50 altın daha verilir. Açılmış sayfada aynı düğme kediye karşılık verir, ödülü yoktur.
- **Kayıt:** `vet.signs` içinde durur. Eski bir cihaz göndermezse sunucu `vet.cases` ile aynı koşulda korur.
- **Av:** oyuncak uzaktaysa kedi koşar, yaklaşınca yere siner, kalçasını sallar, sonra atılır.
- **2B oda:** hareket çizilmez, balonda anlatılır; soru ve sayfalar aynıdır.

## Sürüm 10: Dokunuşa cevap veren kedi ve oda

- **Okşama:** kedi elin nerede olduğunu bilir. Çenesi okşanınca başını kaldırır, yanağını ele dayar, kulakları okşanınca gevşer, omuzları ve yanları okşanınca kuyruğunu kaldırır. El durursa kedi kendisi yaslanır. Hızlı el sevilmez, "yeter" işaretini çabuklaştırır.
- **Sevdiği yer:** her kedinin adından ve renginden çıkan, hiç değişmeyen bir sevdiği yer vardır (`favOf`). Bulununca bir kez mutluluk +10 verir, `s.fav` olarak kedinin kaydında durur ve sağlık kartında yazar.
- **Göbek:** kedi göbeğini açtığında göbeğine dokunulursa eli yakalar. Kedi dili sayfasındaki bilgi böylece yaşanır, ceza yoktur.
- **Çağırma:** yere dokununca kedi oraya yürür, koklar, oyuncuya bakar, sonra yerine döner. Bacağı ya da patisi ağrıyan kedi yürümez.
- **Oda:** saksı, pencere (kuş gelir), klinik panosu (klinik açılır), akvaryum, fener (söner, yanar), minder (kedi üstüne çıkıp uyuklar) ve kedi ağacının topu dokunuşa cevap verir.
- **Titreşim:** uygulamada `@capacitor/haptics` ile telefonun dokunuş motoru kullanılır; mırıltı elde hissedilir. Eklenti eklendiği için kabuk izi değişir, yeni mağaza derlemesi gerekir. Menüdeki titreşim düğmesi iPhone'da da görünür.

## Sürüm 11: daha gerçekçi kedi, yeri değişen eşyalar

- **Görünüm:** Ağız öne çıkar, burun köprüsü ve yanaklar belirginleşir. Gövdede omuz, bel ve but ayrılır; patilerde dört parmak vardır. Kedi büyüdükçe başı gövdesine göre küçülür (1,16 / 0,98 / 0,87). Gözde üst kapak gölgesi ve alttan ışık vardır, tüy telleri daha incedir.
- **Kedi ağacı:** Yalnızca dekor değildir. Kedi soldaki direğini tırmalar, üstüne sıçrayıp yatar. Direğe dokununca tırmalar, üst kata dokununca çıkar. Ağaç, tırmalama tahtası ve minder kendiliğinden de kullanılır.
- **Odayı düzenle:** Menüden açılır. Kum kabı, tırmalama yeri, minder ve kedi ağacı yerde, akvaryum ve fener duvar boyunca sürüklenir. Uygun olmayan yerde halka kırmızı olur, bırakılınca eşya en yakın boş yere geçer. Telefonda (dik ekran) ağaç düğmeyle getirilir veya kaldırılır. "Baştaki yerler" ilk düzene döner.
- **Kayıt:** `place = { dik: {id: [x, z]}, yatay: {…} }`. Dik ve yatay ekranın düzeni ayrıdır, kediler arasında ortaktır. Dik ekranda x, kediyle büyüyen oda ölçüsüne bölünerek yazılır. Sunucu, bu alanı bilmeyen eski uygulamanın kaydında önceki düzeni korur.
- **Kurallar:** Kedinin oturduğu yer, mama kabının yeri ve tırmalarken duracağı yer boş kalır. Kedi, yolundaki eşyanın yanından dolaşır. Oyun alanı eşyalara göre daralır.
- 2B sürümde eşyalar taşınmaz.

## Sürüm 12: banyo

- **Çamur:** `mud` (0-100) kedi uyanıkken dakikada 2 artar; patilerden yukarı doğru tüyde görünür. 70'te oyun yıkamayı önerir, 40'ın altında kedi yıkanmaz ("kediler kendini temizler"). Hasta kedi yıkanmaz. Çamur hastalık yapmaz, ceza vermez.
- **Dört adım, tek iş (`banyo`):** Süngerle köpürt, duşla durula, kedi silkelenir (ekrana su sıçrar), havluyla kurula. İlerleme dokunulan yüzeyden hesaplanır, kalan yerler adım sonunda kendiliğinden tamamlanır. "Kendiliğinden" ve "Vazgeç" burada da vardır; vazgeçince çamur geri gelir.
- **Tüy:** Her tüy köşesinde `bath = (çamur, köpük, ıslaklık)` tutulur. Göz, burun ve ağız çevresi köpüklenmez. Banyo süresince yakındaki eşyalar gizlenir.
- 2B sürümde banyo tek dokunuşla yapılır.

## Sürüm 13: fotoğraf makinesi ve albüm

- **Çekim:** Sol alttaki mor makine düğmesi oyunu durdurmadan o anı çeker; bakım ve oyun sırasında da çalışır. Ayrı bir kamera kediyi ortalar, 4:5 fotoğraf üretir. Çekilmemiş bir an yaşanırken düğme sarıya döner.
- **Albüm:** 25 an, beş sayfa (`SHOTS`, `PAGES`). Yeni an 5 altın ve 3 deneyim, sayfayı dolduran an 25 altın ve 8 deneyim verir; her an bir kez ödüllenir. Aynı an yeniden çekilince eskisi ancak "Albüme koy" ile değişir.
- **Mahremiyet:** Kedi kum kabındayken fotoğraf çekilmez. Resimler yalnızca cihazda (IndexedDB, `foto.js`) durur; kayda ve sunucuya yalnızca `vet.photos[an] = { t, n, d, y }` gider. Başka cihazda resim yerine bilgi yazısı görünür. Paylaşma düğmesi yoktur.
- 2B sürümde çekim yoktur, albüm açılır.
- **Gerçek sesler:** Miyav, mırlama, hapşırık, yalanma, çiğneme, kum eşeleme ve tırmalama gerçek kedilerden; su içme, oyuncak ve banyo gerçek kayıtlardan gelir (42 kayıt, hepsi CC0). Hepsi tek dosyada (`ses/ses-<iz>.mp3`, yaklaşık 600 KB), yerleri `sesler.js` içindedir. Aynı çeşit art arda çalmaz, yavru kedi daha ince ses çıkarır. Dosya inene kadar eski üretilen ses çalar.
- **Ücretsiz ve Pro:** Menüde her zaman görünür. Ekran hangi sürümde olunduğunu söyler, farkı üç satırda (kedi, oda, aksesuar) gösterir, ikisinde de olanları ayrı sayar. Görünüm ekranında kilitli aksesuarda ya altın fiyatı ya "Pro" yazar.

## Sürüm 14: balkon

- **Sahne:** "Balkon" düğmesi kediyi fileli, çiçekli bir balkona çıkarır (`balkon.js`). Manzara cihazın saatine göre sabah, gündüz, akşam veya gecedir; gündüz kelebek, gece ateş böceği uçar. Kelebeğe dokununca kedi peşinden zıplar.
- **Saksılar:** Üç saksı; kedi çimi (3 dakika), kedi nanesi (yarım saat), ayçiçeği (3 saat). Her bitki üç sulama ister, gerçek saatle büyür. Susuz kalan bitki solmaz, bekler. Parmak saksıda basılı tutulunca sulanır.
- **Hasat:** Kedi çimi kemirir, büyük kedi naneye yuvarlanır (yavru umursamaz), ayçiçeği çekirdeğine kuş gelir. Çim günde en çok beş kez altın verir.
- **Bitki defteri:** Her gün bir bitki gelir, çocuk kediye güvenli mi zararlı mı karar verir. Yanlış cevapta ceza yoktur, doğrusu anlatılır. 12 bitki, bilgiler ASPCA listesiyle uyumludur.
- **Kayıt:** `vet.garden = { pots, book, day, kept, cut }`, kediler arasında ortaktır. Herkese açıktır, Pro istemez. 3B yoksa aynı işler panelden yapılır.

## Sürüm 15: misafir kedi

- **Davet:** Klinikte iyileşen kedi, "Oyna" içindeki "Arkadaş çağır" ya da Menü > Arkadaşlar ile eve gelir. Odada ilk kez iki 3B kedi birlikte durur (`misafir.js`). Misafir taşıma çantasıyla gelir, kapağı çocuk açar, kedi kendi isteğiyle çıkar. "Uğurla" ile çantasına döner.
- **Beş adım:** Koku (mendili misafirin yanağına sür, kedine koklat), Ödül (sırayla at), Oyun (tüyü sırayla yakalasınlar), Sev (ikisini de okşa, kedin arkadaşını yalar), Uyku (yatağı sürükle, birlikte uyurlar). Hepsinde "Kendiliğinden" ve "Vazgeç" vardır.
- **Arkadaşlık:** 0-24 puan, dört düzey: Yeni tanıştılar, Tanıdık (4), Arkadaş (12), Can dostu (24). Bir adım aynı arkadaşla günde bir kez 2 puan verir; can dostluğu birkaç gün sürer. Puan hiç azalmaz. Düzey arttıkça kediler daha yakın oturur; burun buruna koklaşma, kafa tokuşturma, kovalamaca ve yalama kendiliğinden başlar.
- **Kurallar:** Uyuyan, hasta, aşı günü gelmiş ya da çok yorgun kedi misafir ağırlamaz. Misafir varken kum, açlık ve susuzluk yine hatırlatılır. Günde en çok 12 adım altın verir.
- **Defter ve albüm:** Her adımın ilk seferi arkadaşlık defterine kedi tanıştırma bilgisi ekler. Albüme beşinci sayfa ("İki kedi") gelir.
- **Kayıt:** `vet.friends = { p, notes, day, did, paid }`. `p` ve `did` anahtarı `renk:ad/misafir` biçimindedir; evdeki her kedi misafirle baştan tanışır, defter ortaktır. Herkese açıktır, Pro istemez. 3B yoksa adımlar panelden yapılır.
- Sunucu, eski sürümün tanımadığı fotoğraf anlarını ve arkadaşları kayıttan düşürmez.

## Sürüm 16: kontrol günü

- **Ses düzeltmesi:** Telefon, arka plana geçen oyunun ses bağlantısını kesebilir; dönüşte bağlantı çalışıyor görünür ama ses çıkmaz. Oyun gizlenince bağlantı kapatılır, dönüşte yenisi kurulur (`sound.js`). iPhone'da sayfa, uygulama etkinleşmeden 0,3-0,7 saniye önce görünür ve o anda kurulan bağlantı sessiz kalır; bu yüzden dönüşte 1 saniye (ya da ilk dokunuş) beklenir, ses oturumunun türü değiştirilip geri alınır, ilk dokunuşta bir kez daha yenilenir. Menüden sesi kapatıp açmak da bağlantıyı yeniler. Yeni bağlantının saati ilerlemiyorsa üç kez daha denenir, olmazsa sonraki dokunuşta açılır. Ses dosyası yeniden inmez. `test/ses.test.js`, `test/ses-iphone.test.js`.
- **Kontrol:** İyileşen hasta 3 saat sonra klinikte "Kontrol günü" listesinde görünür (`kontrol.js`). Çocuk aynı aletle yeniden bakar, "Geçen sefer" ile "Şimdi" bulgusunu karşılaştırır, "İyileşti" ya da "Tedavi sürsün" der. Yanlış karar ceza değildir, bulguyu yeniden okutur.
- **Tedavi sürerse:** Bakım bir kez daha elle yapılır, hasta 6 saat sonra (kırıkta 18) yine gelir. En çok bir kez uzar. Kırık her zaman iki kontrol ister.
- **Kırık bacak:** İlk röntgende kırığın çevresinde yeni kemik bulutu, ikincisinde kaynamış kemik görünür. Sonra sargı döndürülerek açılır.
- **Pati izi duvarı:** Taburcu olan hasta karta patisini basar, iz duvara asılır. 24 iz vardır, her 6 izde 30 altın gelir.
- **Kurallar:** Hasta ne kadar gecikilirse gecikilsin bekler. Aynı anda 4 hasta izlenir, kırık bacak bu sınıra takılmaz. Kontrolü bitmeyen kedi misafirliğe gelmez.
- **Kayıt:** `vet.care = { hasta: { ill, at, n, slow } }`, `vet.prints = { hasta: hastalık }`. Herkese açıktır, Pro istemez. 3B yoksa adımlar panelden yapılır.

## Sürüm 17: kurtarılan yavru

- **Kutu:** Üç hasta iyileşince kliniğin kapısına bir kutu bırakılır. İçinden 5 günlük, gözleri kapalı bir yavru çıkar, çocuk adını dört öneriden seçer (`kurtarma.js`).
- **Altı tur:** 5 gün, 1 hafta, 10 gün, 3, 5 ve 8 hafta. Her turda önce bir soru sorulur, sonra iş elle yapılır: havluyla ısıtma, biberon, silme, göz temizliği, ilk mama, dinleme. Her tur tartıyla biter, kilo çizelgesi büyür. Turlar arası 3-6 saattir.
- **3B:** Yavru turdan tura büyür, üşürken titrer, biberonu emerken patileriyle yoğurur, gözleri üçüncü turda mavi açılır. Tartıda yavru tutulup tablaya bırakılır.
- **Yuva:** Son turda yavrunun huyuna (oyuncu, sakin, meraklı) uyan yuva seçilir. Yanlış seçim yalnızca ipucu verir. Yuvadan 1, 3 ve 7 gün sonra mektup gelir. Yeni kutu 20 saat sonra gelebilir.
- **Kurallar:** Gecikmenin cezası yoktur, o sırada klinik nöbetçisi bakar. Herkese açıktır, Pro istemez. 3B yoksa işler panelden yapılır.
- **Kayıt:** `vet.rescue = { baby: { c, t, n, r, s, at }, next, homes: [{ c, t, n, at, m }], total }`.
- **Sesler:** Kum eşeleme ve tırmalama artık gerçek kedi kayıtlarıdır, her pati çekişinde bir vuruş çalar. Kürek ve elle örtme ayrı bir kedi kumu kaydındandır.
- **Ses düzeltmesi:** Sayfa gizlenmeden gelen arama ya da alarmdan sonra da iPhone'da ilk dokunuş ses bağlantısını yeniler.
- **Kendiliğinden:** Otomatik sürerken ekrana dokunulursa düğme yeniden basılabilir olur.

## Sürüm 18: gerçek muayene

- **Kural:** `muayene.js` her alet ve dert için bakılacak yerleri, sorunun nerede çıkacağını, dereceyi, nabzı ve duyulacak sesi söyler. Bulgu yazıları `engine.js` ve `kontrol.js`'tedir. Yer listesi derde göre değişmez, cevabı ele vermez.
- **Büyüteç:** Camın içi aynı sahnenin yakından çizilmiş halidir. Kulak, göz, ağız, tüy, pati ve kuyruk altı gezilir. Diş taşı, çene kızarıklığı, kuyruk altındaki parçalar, dolaşık tüy ve sulanan göz artık kedide görünür. Kontrol gününde aynı izin azı kalır.
- **Stetoskop:** Önce kalp, sonra karın dinlenir. Ses ekrandaki çizgide de akar, telefon her atışta hafifçe titrer. Nezlede hırıltı, mide derdinde gurultu duyulur, yutmada karın sessizdir.
- **Termometre:** Kulağa tutulur, derece gerçek değere tırmanır. Yeşil bant normal aralıktır (38 - 39,2).
- **Elle:** Altı yere basılır. Acıyan yerde kedi irkilip miyavlar, kaşıntılı yerde kaşınır, şiş karın yalnızca guruldar.
- **Sesler:** Kalp atışı gerçek bir kedinin kaydıdır. Küçük hoparlörde duyulsun diye üst sesleri güçlendirilir (`ses.py`: `ust`, `hiz`).
- **Yedek:** 3B yoksa bulgu eskisi gibi doğrudan yazılır. Herkese açıktır, Pro istemez.

## Sürüm 19: küçük operasyon

- **Hasta:** `yara` derdi 3. seviyeden sonra klinikte görülür. Yara tüylerin altındadır, büyüteçle bulunur. Kan gösterilmez; kedi operasyon boyunca uyur.
- **Operasyon:** `operasyon.js` adımları, yazıları ve yaranın her andaki görünümünü söyler. Sıra: uyku maskesi, tıraş, temizlik, dört dikiş, boyunluk. Kamera yaraya yaklaşır, aletin ucu parmağın biraz üstünde durur.
- **Tüy:** Tıraş makinesinin geçtiği yerde tüy gerçekten kısalır, altından deri görünür (`cat3d.js`: `shave`, `regrow`).
- **Kontrol:** Kedi boyunluğuyla ve dikişleriyle gelir. Çevresi pembeyse pamukla silinir ve boyunluk kalır. İyileştiyse dikişler makasla tek tek alınır, boyunluk çekilip çıkarılır, kedi silkelenir, pati izi bırakır.
- **Sesler:** Tıraş makinesi, maskedeki hava ve boyunluğun kilidi gerçek kayıttır. İplik sesi üretilir.
- **Yedek:** 3B yoksa operasyon tek dokunuşla biter. Herkese açıktır, Pro istemez.

## Sürüm 20: App Store başvurusu ve kendiliğinden güncelleme

- **Güncelleme:** Uygulama açılışta yeni oyun dosyalarını indirir, hazır olunca "Yeni sürüm var, Güncelle" çubuğu çıkar. Oyun bölünmez, çubuk kapatılabilir, bakım ve mini oyun sırasında görünmez. Ana dala her gönderimde testlerden sonra yayınlanır, Apple incelerken bekler.
- **Başvuru:** `gonder.mjs` sürüm ve abonelikleri birlikte gönderir, eksikte durur. Nöbetçi saatte bir dener.
- **Çocuk ve veli:** Uygulamada hesap açmak da yetişkin sorusu ister. Oyun istatistiğinde kedinin adı gitmez, menüden kapatılınca sunucudaki kayıt silinir. Hesap silmek ve baştan başlamak da bu kaydı siler.
- **Destek sayfası:** `destek.php`; iletişim adresi, geri yükleme, iptal, PIN ve silme yanıtları.
- **Saklama süresi:** 365 günlük silme artık saatlik işte çalışır.

## Sürüm 21: Canlı tanıtım sitesi

- `/` artık tanıtım sitesidir, oyun `/oyun.html` adresindedir. Ana ekrana eklenmiş eski kısayol ve uygulama doğrudan oyunu açar.
- Sayfanın arkasında oyunun gerçek 3B odası durur (`web/site/site.js`, `stage3d.js`). Kart değiştikçe oda değişir: yumurta, mama, tarak, olta, klinik, balkon, oda rengi. Oynamış ziyaretçi kendi kedisini görür; çatlatılan yumurtanın kedisi oyuna taşınır.
- Gizlilik, koşullar ve destek aynı odanın içinde açılır, sayfa yenilenmez (`web/lib/site.php`). Betik olmadan ve uygulamadan (`?uygulama`) yalnızca metin gösterilir.
- Gizlilik sayfasından oyun istatistiği kapatılıp kayıt silinebilir.

## Sürüm 22: hesapsız oyuncular panelde

- **Liste:** Oyuncular sayfası üyeleri ve misafirleri birlikte gösterir; web, iOS ve Android uygulaması, Pro ve ücretsiz olarak süzülür. Misafir ilk açılışta, yumurtası çatlamadan listelenir. Yalnızca tanıtım sayfasına bakan (`played=0`) oyuncu sayılmaz.
- **Misafir:** `devices.num` oyuncu numarasıdır, oyunda Menü'nün altında da yazar. Sayfasında oyun kaydı, ziyaretleri, aboneliği ve Pro işlemleri vardır. Kedinin adı gönderilmez.
- **Pro:** Hesapsız satın alım `subs.device` ile misafire bağlanır. Panelden misafire Pro verilebilir (`devices.pro_until`), oyun bunu `hit` yanıtından öğrenir. Hesap açılınca ya da giriş yapılınca ikisi de hesaba geçer.
- **Gizlilik:** Oyun istatistiğini kapatan listelenmez, satın alımı numaraya bağlanmaz ama çalışır.

## Oyunun adı

- Tam ad "VetEgg: Veterinerlik ve Kedi Bakım Oyunu": sitede, açılış ekranında ve ana ekrana eklemede. App Store adı en çok 30 karakter olduğundan orada ad "VetEgg: Veterinerlik Oyunu", alt başlık "Kedi bakım ve klinik oyunu". Simgenin altında "VetEgg" yazar.
- Apple'ın inceleme sorularının yanıtları `mobil/magaza/apple-yanit.txt` dosyasındadır, notlara buradan yazılır.
