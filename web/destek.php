<?php
declare(strict_types=1);
require __DIR__ . '/lib/core.php';
require __DIR__ . '/lib/site.php';
if (!installed()) { http_response_code(503); exit('Kurulum tamamlanmadı.'); }
$mail = h(setting('contact'));
site('destek', 'VetEgg destek', 'VetEgg hakkında sık sorulanlar ve iletişim.',
  '<section class="kart bas"><h1>Destek</h1><p>Sorun, öneri ve silme istekleri için bize yaz. Telefonunun modelini ve oyundaki Menü\'nün en altında yazan oyuncu ve sürüm numarasını eklersen daha çabuk yardımcı oluruz.</p>'
  . '<p class="dugmeler"><a class="dugme buyuk" href="mailto:' . $mail . '">E-posta yaz</a><span>' . $mail . '</span></p><p>VetEgg\'i ' . h(setting('owner')) . ' işletir.</p></section>'
  . soru('Pro aldım ama açılmadı', '<p>Menü, Ücretsiz ve Pro, "Satın alımı geri yükle" düğmesine dokun. Telefonda, satın alırken kullanılan mağaza hesabı açık olmalı.</p>', true)
  . soru('Aboneliği nasıl iptal ederim?', '<p>Telefonun ayarlarında mağaza hesabına, sonra Abonelikler\'e gir. Oyunda Menü, Ücretsiz ve Pro, "Aboneliği yönet" de aynı yere götürür. Uygulamayı silmek aboneliği iptal etmez.</p>')
  . soru('PIN\'imi unuttum', '<p>Giriş ekranında "PIN\'imi unuttum"a dokun, hesap açarken verilen kurtarma kodunu yaz.</p>')
  . soru('Hesabımı ve kayıtlarımı nasıl silerim?', '<p>Menü, Hesabım, "Hesabı sil". Hesabın yoksa Menü\'nün altındaki "Her şeyi silip baştan başla" yeterli.</p>')
  . soru('Gerçek kedim hasta', '<p>VetEgg bir oyundur. Gerçek bir hayvan hastaysa onu bir veterinere götür.</p>'));
