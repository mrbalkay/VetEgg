<?php
declare(strict_types=1);
require __DIR__ . '/lib/core.php';
require __DIR__ . '/lib/site.php';
if (!installed()) { http_response_code(503); exit('Kurulum tamamlanmadı.'); }
site('gizlilik', 'VetEgg gizlilik', 'VetEgg neyi saklar, neyi saklamaz, kayıtlar nasıl silinir.',
  '<section class="kart bas"><h1>Gizlilik</h1><p>Oyun hesap açmadan, hiçbir bilgi yazmadan oynanır. Reklam ve izleme aracı yoktur.</p>'
  . '<p>VetEgg\'i ' . h(setting('owner')) . ' işletir. Sorular ve silme istekleri için: ' . h(setting('contact')) . '</p>'
  . (inApp() ? '' : '<div id="sayac" hidden><p role="status"></p><button class="dugme" type="button" data-sayac></button></div>') . '</section>'
  . soru('Ne saklıyoruz?', '<ul><li><strong>Herkes için:</strong> uygulamaya veya tarayıcıya verilen rastgele bir numara, sunucunun verdiği sıralı oyuncu numarası, cihaz türü, web mi uygulama mı olduğu, ziyaret günü, hangi siteden gelindiği ve sayılarla oyun ilerlemesi (kedinin evresi, ihtiyaçları, altın, klinik puanı gibi) ve varsa bizim verdiğimiz hediye Pro\'nun bitişi. Kedinin adı gönderilmez. Bunlarla kaç kişinin oynadığını ve oyunun nerede zor geldiğini görürüz, yardım isteyen oyuncuyu Menü\'de yazan numarasından buluruz. Menü\'deki "Oyun istatistiği" kapatılırsa gönderim durur ve sunucudaki kayıt silinir.</li>
<li><strong>Hesap açanlar için ek olarak:</strong> takma ad, geri çevrilemez biçimde saklanan PIN ve kurtarma kodu, oyun kaydı, Pro süresi.</li>
<li><strong>Pro alanlar için:</strong> mağazanın verdiği abonelik numarası, alınan plan, durumu ve bitiş tarihi. Abonelik hesaba, hesap yoksa oyuncu numarasına bağlanır; oyun istatistiği kapalıysa numaraya bağlanmaz. Ödemeyi telefonun uygulama mağazası alır; kart bilgisi ve mağaza hesabındaki ad bize gelmez.</li>
<li><strong>Güvenlik için:</strong> art arda yanlış denemeleri durdurmak üzere IP adresinin geri çevrilemez bir izi. En fazla bir saat kullanılır, sonra silinir. Web sunucusunun kendi erişim günlüklerinde de IP adresi bulunabilir.</li></ul>', true)
  . soru('Ne saklamıyoruz?', '<p>Gerçek ad, e-posta, telefon, yaş, konum istemeyiz. Reklam ve üçüncü taraf izleme aracı kullanmayız. Oyuncular birbirleriyle yazışamaz.</p>')
  . soru('Uygulama güncellemeleri', '<p>Mobil uygulama açılışta oyunun yeni sürümü var mı diye GitHub\'a bakar ve varsa indirir. GitHub bu sırada, her indirmede olduğu gibi, IP adresini görür. Oyuna veya oyuncuya ait bilgi gönderilmez.</p>')
  . soru('Ne kadar süre?', '<p>Ziyaret kayıtları ve 365 gün hiç görünmeyen cihazların kayıtları 365 gün sonra silinir. Menü\'deki "Her şeyi silip baştan başla" bu cihazın sunucudaki kaydını da siler; varsa aboneliğin bu kayıtla bağı kalkar, oyun yeniden açılınca yeni numaraya bağlanır. Hesap, oyundaki Menü, Hesabım bölümünden istendiği an silinebilir. Hesap silinince abonelik kaydının hesapla bağı kalkar; abonelik mağazadan ayrıca iptal edilmelidir.</p>')
  . soru('Çerez', '<p>Web sitesinde yalnızca hesabına giriş yapanlarda, oturumu açık tutan zorunlu bir çerez kullanırız. Oyun kaydı ve cihaz numarası tarayıcının veya uygulamanın kendi deposunda durur.</p>')
  . soru('Çocuklar ve veliler', '<p>Oyun, hesap açmadan ve hiçbir bilgi yazmadan oynanır. Uygulamada hesap açmak ve satın almak için yetişkin sorusu çıkar. Takma ad olarak gerçek ad yazılmamalıdır.</p>
<p>Çocuğun adına bilgi almak veya kayıtlarını sildirmek isteyen veliler yukarıdaki adrese yazabilir.</p>'));
