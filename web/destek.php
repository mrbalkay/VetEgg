<?php
declare(strict_types=1);
require __DIR__ . '/lib/core.php';
if (!installed()) { http_response_code(503); exit('Kurulum tamamlanmadı.'); }
header("Content-Security-Policy: default-src 'none'; style-src 'self'; font-src 'self'; base-uri 'none'");
$app = isset($_GET['uygulama']) ? '?uygulama=1' : ''; $mail = setting('contact');
?><!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>VetEgg destek</title><link rel="stylesheet" href="/vetx/style.css"></head>
<body><main class="narrow"><h1>Destek</h1>
<p>Sorun, öneri ve silme istekleri için yaz: <a href="mailto:<?= h($mail) ?>"><?= h($mail) ?></a></p>
<p>VetEgg'i <?= h(setting('owner')) ?> işletir. Yazarken telefonunun modelini ve oyundaki Menü'nün en altında yazan sürüm numarasını eklersen daha çabuk yardımcı oluruz.</p>
<h2>Sık sorulanlar</h2>
<h3>Pro aldım ama açılmadı</h3><p>Menü, Ücretsiz ve Pro, "Satın alımı geri yükle" düğmesine dokun. Telefonda, satın alırken kullanılan mağaza hesabı açık olmalı.</p>
<h3>Aboneliği nasıl iptal ederim?</h3><p>Telefonun ayarlarında mağaza hesabına, sonra Abonelikler'e gir. Oyunda Menü, Ücretsiz ve Pro, "Aboneliği yönet" de aynı yere götürür. Uygulamayı silmek aboneliği iptal etmez.</p>
<h3>PIN'imi unuttum</h3><p>Giriş ekranında "PIN'imi unuttum"a dokun, hesap açarken verilen kurtarma kodunu yaz.</p>
<h3>Hesabımı ve kayıtlarımı nasıl silerim?</h3><p>Menü, Hesabım, "Hesabı sil". Hesabın yoksa Menü'nün altındaki "Her şeyi silip baştan başla" yeterli.</p>
<h3>Gerçek kedim hasta</h3><p>VetEgg bir oyundur. Gerçek bir hayvan hastaysa onu bir veterinere götür.</p>
<p><a href="/gizlilik.php<?= $app ?>">Gizlilik</a>, <a href="/kosullar.php<?= $app ?>">Kullanım koşulları</a></p>
<?php if (!$app): ?><p><a class="btn plain" href="/">Oyuna dön</a></p><?php endif ?></main></body></html>
