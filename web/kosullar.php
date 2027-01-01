<?php
declare(strict_types=1);
require __DIR__ . '/lib/core.php';
if (!installed()) { http_response_code(503); exit('Kurulum tamamlanmadı.'); }
header("Content-Security-Policy: default-src 'none'; style-src 'self'; font-src 'self'; base-uri 'none'");
?><!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>VetEgg kullanım koşulları</title><link rel="stylesheet" href="/vetx/style.css"></head>
<body><main class="narrow"><h1>Kullanım koşulları</h1>
<p>VetEgg'i <?= h(setting('owner')) ?> işletir. Sorular için: <?= h(setting('contact')) ?></p>
<h2>Oyun</h2><p>VetEgg bir oyundur, veteriner tavsiyesi vermez. Gerçek bir hayvan hastaysa bir veterinere götürün. Oyunu oynamak, kediyi beslemek ve iyileştirmek ücretsizdir.</p>
<h2>VetEgg Pro</h2>
<ul><li>Pro, aylık veya yıllık bir aboneliktir. Mobil uygulamada, telefonunuzun uygulama mağazası hesabından alınır. Fiyat, satın almadan önce uygulamada görünür.</li>
<li>Abonelik, dönem bitmeden en az 24 saat önce iptal edilmezse aynı süreyle kendiliğinden yenilenir ve mağaza hesabınızdan ücret alınır.</li>
<li>İptal ve plan değişikliği telefonunuzdaki mağazanın abonelikler ekranından yapılır. İptal edince Pro, ödenmiş dönemin sonuna kadar sürer. Uygulamayı veya oyun hesabını silmek aboneliği iptal etmez.</li>
<li>Ödeme ve iade işlemlerini satın aldığınız mağaza yürütür.</li>
<li>Pro bitince kediler silinmez ve kilitlenmez; yalnızca yeni yumurta, Pro odaları ve Pro aksesuarları kapanır.</li>
<li>18 yaşından küçükler satın almayı velisiyle yapmalıdır.</li></ul>
<h2>Hesap</h2><p>PIN ve kurtarma kodunu saklamak hesap sahibinin sorumluluğundadır. Hakaret içeren takma adlar ve hizmeti bozmaya çalışan hesaplar kapatılabilir.</p>
<h2>Sesler</h2><p>Kedi, mama, su ve kum sesleri, kamu malı gerçek kayıtlardır. Kayıtlar <a href="https://zenodo.org/records/4060432">FSD50K</a> kümesinden ve Freesound'dan alınıp kesilmiştir (Fonseca ve ark., <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>). <a href="/ses/KAYNAKLAR.md">Kaydedenlerin listesi</a></p>
<p><a href="/destek.php<?= isset($_GET['uygulama']) ? '?uygulama=1' : '' ?>">Destek</a>, <a href="/gizlilik.php<?= isset($_GET['uygulama']) ? '?uygulama=1' : '' ?>">Gizlilik</a></p>
<?php if (!isset($_GET['uygulama'])): ?><p><a class="btn plain" href="/">Oyuna dön</a></p><?php endif ?></main></body></html>
