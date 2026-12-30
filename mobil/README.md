# VetEgg iPhone ve Android uygulaması

Oyunun kendisi (`../web/index.html`, `web/js`, `web/css`) uygulamaya gömülür, internetsiz de açılır. Hesap ve Pro, `https://vetegg.balkay.net` sunucusuyla çalışır. Satın alma App Store ve Google Play'in kendi penceresinden yapılır.

- Paket kimliği (iki mağazada): `net.balkay.vetegg`
- Abonelik ürünleri: `vetegg_pro_aylik` ve `vetegg_pro_yillik`. Adlar birebir aynı olmalı. Fiyatı mağazada sen belirlersin, uygulama oradan okur.

## 1. Sunucu

Önce siteyi güncelle veya kur (`../README.md`). Mağaza bağlantısı ve saatlik kontrol oradadır.

## 2. App Store Connect

1. 4. bölümdeki Apple secret'larını girip iOS derlemesini bir kez çalıştır: `net.balkay.vetegg` kimliğini Apple'a kaydeder, uygulama kaydı yoksa durup söyler.
2. App Store Connect'te Uygulamalar, +, Yeni uygulama: platform iOS, ad VetEgg, dil Türkçe, paket kimliği `net.balkay.vetegg`, SKU `vetegg-ios`. Derlemeyi yeniden çalıştır. Ücretli uygulama sözleşmesi, banka ve vergi bilgileri tamam olmalı.
3. Subscriptions bölümünde bir grup aç, iki ürünü aynı seviyede ekle: `vetegg_pro_aylik` (1 month), `vetegg_pro_yillik` (1 year). Fiyat, Türkçe ad ve inceleme ekran görüntüsü gir. İlk abonelikler uygulamanın ilk sürümüyle birlikte incelemeye gönderilir.
4. Users and Access, Integrations, In-App Purchase bölümünde anahtar üret. Issuer ID, Key ID ve `.p8` içeriğini `vetx` panelinde Mağaza sayfasına yapıştır.
5. App Information, App Store Server Notifications: paneldeki bildirim adresini Production ve Sandbox alanlarına Version 2 olarak yaz.
6. Gizlilik adresi `https://vetegg.balkay.net/gizlilik.php`. Açıklama metnine koşullar adresini ekle: `https://vetegg.balkay.net/kosullar.php`. App Privacy: User ID, Gameplay Content, Product Interaction, Purchase History; hiçbiri izleme için değil.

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

## 5. Yayından önce telefonda dene

TestFlight'ta ve Play iç testte para çekilmez. Sırayla: aylık al, Pro açıldı mı; uygulamayı silip kur, Geri yükle; hesap aç, web sitesinde aynı hesapla gir, Pro orada da açık mı; aboneliği iptal et, panelde "yenilenmeyecek" yazıyor mu.
