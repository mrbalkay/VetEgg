# VetEgg iPhone ve Android uygulaması

Oyunun kendisi (`../web/index.html`, `web/js`, `web/css`) uygulamaya gömülür, internetsiz de açılır. Hesap ve Pro, `https://vetegg.balkay.net` sunucusuyla çalışır. Satın alma App Store ve Google Play'in kendi penceresinden yapılır.

- Paket kimliği (iki mağazada): `net.balkay.vetegg`
- Abonelik ürünleri: `vetegg_pro_aylik` ve `vetegg_pro_yillik`. Adlar birebir aynı olmalı. Fiyatı mağazada sen belirlersin, uygulama oradan okur.

## 1. Sunucu

Önce siteyi güncelle veya kur (`../README.md`). Mağaza bağlantısı ve saatlik kontrol oradadır.

## 2. App Store Connect

İşlerin tamamını iş akışı yapar. Apple yalnızca şunları API'ye kapalı tutar, bunlar App Store Connect sitesinden açılır:

1. **Uygulama kaydı:** Uygulamalar, +, Yeni uygulama: platform iOS, ad VetEgg, dil Türkçe, paket kimliği `net.balkay.vetegg`, SKU `vetegg-ios`. Kayıt açılınca Run workflow'da platform **ios** seçilir.
2. **In-App Purchase anahtarı:** Users and Access, Integrations, In-App Purchase. Issuer ID, Key ID ve `.p8` içeriği `vetx` panelinde Mağaza sayfasına yapıştırılır. Anahtar bütün hesap için geçerlidir, başka uygulamanda kullandığın burada da olur. Bu yapılmadan iPhone'da Pro satışı kapalı görünür ve başvuru gönderilmez.
3. **App Privacy yanıtları:** aşağıdaki beş veri türü seçilir, hiçbiri izleme (tracking) için değildir, hepsi kullanıcıya bağlıdır. Sonunda **Publish** denmelidir. Aynı yanıtlar uygulamadaki `PrivacyInfo.xcprivacy` dosyasındadır.

   | Veri | Amaç |
   |---|---|
   | User ID | App Functionality |
   | Device ID | Analytics |
   | Gameplay Content | App Functionality, Analytics |
   | Product Interaction | Analytics |
   | Purchase History | App Functionality |
4. **Sözleşme ve beyan:** Business bölümünde ücretli uygulama sözleşmesi, banka ve vergi bilgileri "Active" olmalı. AB satıcı (trader) durumu, yalnızca Türkiye'de satılsa da sorulur.

İş akışının yaptıkları (`magaza.mjs`, tekrar çalıştırmak güvenlidir):

- TestFlight'a derleme, iç test grubu ve hesap sahibini test kullanıcısı olarak ekleme
- Mağaza adı, açıklama, anahtar kelimeler, kategori, yaş derecesi, ekran görüntüleri, gizlilik adresi; uygulama ücretsiz, satış ülkesi Türkiye
- `VetEgg Pro` abonelik grubu, aylık ve yıllık ürünler, fiyat, inceleme görüntüsü. Apple satış yapılmayan ülkeler için de fiyat ister, Türkiye fiyatının karşılıkları girilir; satış yalnızca Türkiye'de açıktır
- Abonelik bildirim adresi ve inceleme iletişim bilgisi (hesaptaki başka bir uygulamadan alınır, günlüğe yazılmaz)

Metinler ve ilk fiyatlar `magaza/metinler.json` içindedir. Fiyat yalnızca ilk kez yazılır, sonra App Store Connect'te değiştirdiğin geçerli kalır. Metinler ise her çalıştırmada bu dosyadan yenilenir. Derleme almadan yalnızca bunları yenilemek için Run workflow'da platform **magaza** seçilir.

### İncelemeye gönderme

`gonder.mjs` sürümü, abonelik grubunu ve iki aboneliği tek başvuruda Apple'a gönderir. Önce sitenin güncel olduğuna, sunucuda satış anahtarının bulunduğuna, derlemenin ve aboneliklerin hazır olduğuna bakar; eksik varsa göndermez, listeler. Sürüm abonelikler olmadan gönderilmez.

- **App Store nöbetçisi** (`nobetci.yml`) saatte bir dener, eksikler tamamlanınca başvuruyu kendisi gönderir. Hemen denemek için Run workflow'da platform **gonder** seçilir.
- Onaylanan sürüm kendiliğinden yayına girer. Nöbetçi, inceleme sırasında bekletilen oyun güncellemesini yayınlar ve kapanır.
- Apple düzeltme isterse nöbetçi hata verip kapanır. Düzeltmeden sonra **gonder** ile yeniden başvurulur.
- Apple ilk abonelikler için site üzerinden başvuruyu anlatır. API kabul etmezse taslak App Store Connect'te durur: App Review sayfasında aboneliklerin de eklendiği görülüp **Submit** denir.

## 3. Google Play Console

1. `net.balkay.vetegg` paketiyle uygulamayı oluştur. Abonelik ekleyebilmek için önce bir AAB'yi iç teste yükle (4. adım).
2. Monetize, Subscriptions: iki aboneliği aynı ürün kimlikleriyle ekle, her birine kendiliğinden yenilenen bir temel plan (aylık, yıllık) tanımla ve etkinleştir.
3. Google Cloud'da Google Play Android Developer API'yi aç, hizmet hesabı oluştur, JSON anahtarını indir. Play Console, Users and permissions bölümünde bu hesabı davet et: finansal verileri görme ve siparişleri/abonelikleri yönetme izni. JSON'u `vetx` panelinde Mağaza sayfasına yapıştır.
4. Bildirimler için Pub/Sub'da bir konu aç, `google-play-developer-notifications@system.gserviceaccount.com` hesabına Publisher rolü ver, paneldeki adrese push aboneliği kur. Konu adını Play Console, Monetization setup bölümüne yaz ve deneme bildirimi gönder.
5. Hedef kitle çocukları içeriyorsa Families politikası formunu doldur. Uygulamada reklam ve izleme yoktur, satın almadan önce yetişkin sorusu çıkar.

## 4. Derleme

GitHub'da Actions, **Uygulama (iOS, Android)**, Run workflow. iOS doğrudan TestFlight'a gider, Android paketi çalıştırmanın Artifacts bölümünden inip Play Console'a yüklenir. Gerekenler, Settings, Secrets and variables, Actions bölümünde:

| Secret | Ne |
|---|---|
| `APP_STORE_CONNECT_API_KEY`, `APP_STORE_CONNECT_KEY_ID`, `APP_STORE_CONNECT_ISSUER_ID` | App Store Connect API anahtarı (Admin). 2. bölümdeki In-App Purchase anahtarından ayrıdır |
| `IOS_TEAM_ID` | İsteğe bağlı: takım kimliği, verilmezse Apple'dan okunur |
| `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` | Google Play yükleme anahtarı |

Anahtarları hiçbir zaman depoya koyma; depo herkese açıktır.

Bilgisayarda çalıştırmak için (Node 24, Android Studio veya Xcode gerekir):

```bash
cd mobil && npm ci && npm run hazirla
```

```bash
npx cap open android
```

Yeni sürümde `android/app/build.gradle` içindeki `versionName` ile Xcode projesindeki `MARKETING_VERSION` artırılır; derleme numarası kendiliğinden artar.

## 5. Mağazasız güncelleme (OTA)

Yalnızca `web/js`, `web/css`, `web/index.html` gibi oyun dosyaları değiştiyse mağaza beklenmez: ana dala gönderilen her değişiklik testlerden geçince kendiliğinden yayınlanır. Elle yayınlamak için Run workflow, platform **guncelleme**. Sunucu tarafı da değiştiyse önce siteyi güncelle.

- Paket, deponun `guncelleme` adlı GitHub sürümüne yüklenir. Uygulama açılışta ve öne gelince bakar, arka planda indirir, hazır olunca üstte **Yeni sürüm var** çubuğunu gösterir. Güncelle'ye basılınca oyun kaydedilip yeni sürümle açılır; çubuk kapatılırsa bir sonraki açılışta geçilir.
- Apple uygulamayı incelerken kendiliğinden yayın durur, onaydan sonra nöbetçi yayınlar.
- Apple kuralı (2.5.2): bu yolla düzeltme, içerik ve küçük iyileştirme gönderilir. Yeni satın alma, yeni veri toplama, izin ya da oyunun amacını değiştiren bölüm mağaza sürümüyle gider.
- Yeni sürüm 20 saniyede açılmazsa uygulama eskisine kendisi döner ve o sürümü bir daha denemez. Düzeltip yeniden yayınlamak yeterli.
- Güncelleme yalnızca aynı eklentilerle ve aynı `capacitor.config.json` ile derlenmiş uygulamalara gider ("kabuk" izi). Bunlar veya `ios/`, `android/` değişirse yeni mağaza sürümü gerekir.
- `@capgo/capacitor-updater` yalnızca indirme ve geçiş için kullanılır; Capgo'nun sunucusuna ve istatistiğine bağlanmaz.

## 6. Yayından önce telefonda dene

TestFlight'ta ve Play iç testte para çekilmez. Sırayla: aylık al, Pro açıldı mı; uygulamayı silip kur, Geri yükle; hesap aç, web sitesinde aynı hesapla gir, Pro orada da açık mı; aboneliği iptal et, panelde "yenilenmeyecek" yazıyor mu.
