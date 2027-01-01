<?php
declare(strict_types=1);
require __DIR__ . '/lib/core.php';
if (!installed()) { http_response_code(503); exit('Kurulum tamamlanmadı.'); }
header("Content-Security-Policy: default-src 'none'; style-src 'self'; font-src 'self'; base-uri 'none'");
?><!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>VetEgg gizlilik</title><link rel="stylesheet" href="/vetx/style.css"></head>
<body><main class="narrow"><h1>Gizlilik</h1>
<p>VetEgg'i <?= h(setting('owner')) ?> işletir. Sorular ve silme istekleri için: <?= h(setting('contact')) ?></p>
<h2>Ne saklıyoruz?</h2>
<ul><li><strong>Herkes için:</strong> uygulamaya veya tarayıcıya verilen rastgele bir numara, cihaz türü, ziyaret günü, hangi siteden gelindiği ve sayılarla oyun ilerlemesi (kedinin evresi, altın gibi). Kedinin adı gönderilmez. Bunlarla kaç kişinin oynadığını ve oyunun nerede zor geldiğini görürüz. Menü'deki "Oyun istatistiği" kapatılırsa gönderim durur ve sunucudaki kayıt silinir.</li>
<li><strong>Hesap açanlar için ek olarak:</strong> takma ad, geri çevrilemez biçimde saklanan PIN ve kurtarma kodu, oyun kaydı, Pro süresi.</li>
<li><strong>Pro alanlar için:</strong> mağazanın verdiği abonelik numarası, alınan plan, durumu ve bitiş tarihi. Ödemeyi telefonun uygulama mağazası alır; kart bilgisi ve mağaza hesabındaki ad bize gelmez.</li>
<li><strong>Güvenlik için:</strong> art arda yanlış denemeleri durdurmak üzere IP adresinin geri çevrilemez bir izi. En fazla bir saat kullanılır, sonra silinir. Web sunucusunun kendi erişim günlüklerinde de IP adresi bulunabilir.</li></ul>
<h2>Ne saklamıyoruz?</h2><p>Gerçek ad, e-posta, telefon, yaş, konum istemeyiz. Reklam ve üçüncü taraf izleme aracı kullanmayız. Oyuncular birbirleriyle yazışamaz.</p>
<h2>Uygulama güncellemeleri</h2><p>Mobil uygulama açılışta oyunun yeni sürümü var mı diye GitHub'a bakar ve varsa indirir. GitHub bu sırada, her indirmede olduğu gibi, IP adresini görür. Oyuna veya oyuncuya ait bilgi gönderilmez.</p>
<h2>Ne kadar süre?</h2><p>Ziyaret kayıtları ve 365 gün hiç görünmeyen cihazların kayıtları 365 gün sonra silinir. Menü'deki "Her şeyi silip baştan başla" bu cihazın sunucudaki kaydını da siler. Hesap, oyundaki Menü, Hesabım bölümünden istendiği an silinebilir. Hesap silinince abonelik kaydının hesapla bağı kalkar; abonelik mağazadan ayrıca iptal edilmelidir.</p>
<h2>Çerez</h2><p>Web sitesinde yalnızca hesabına giriş yapanlarda, oturumu açık tutan zorunlu bir çerez kullanırız. Oyun kaydı ve cihaz numarası tarayıcının veya uygulamanın kendi deposunda durur.</p>
<h2>Çocuklar ve veliler</h2><p>Oyun, hesap açmadan ve hiçbir bilgi yazmadan oynanır. Uygulamada hesap açmak ve satın almak için yetişkin sorusu çıkar. Takma ad olarak gerçek ad yazılmamalıdır.</p>
<p>Çocuğun adına bilgi almak veya kayıtlarını sildirmek isteyen veliler yukarıdaki adrese yazabilir.</p>
<p><a href="/destek.php<?= isset($_GET['uygulama']) ? '?uygulama=1' : '' ?>">Destek</a>, <a href="/kosullar.php<?= isset($_GET['uygulama']) ? '?uygulama=1' : '' ?>">Kullanım koşulları</a></p>
<?php if (!isset($_GET['uygulama'])): ?><p><a class="btn plain" href="/">Oyuna dön</a></p><?php endif ?></main></body></html>
