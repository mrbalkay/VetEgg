<?php
// VetEgg yönetim paneli. JavaScript kullanmaz; her değişiklik CSRF anahtarı ister.
declare(strict_types=1);
require __DIR__ . '/../lib/core.php';
require __DIR__ . '/../lib/market.php';
header('Cache-Control: no-store'); header('X-Frame-Options: DENY'); header('X-Content-Type-Options: nosniff'); header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
if (!installed()) { header('Location: /setup.php'); exit; }
set_exception_handler(function (Throwable $e) { error_log('VetEgg panel: ' . $e->getMessage()); http_response_code(500); echo 'Bir sorun oldu. Ayrıntı sunucunun PHP günlüğünde.'; });

upgrade();

const HOURS = 12;
const PAGES = ['ozet' => 'Özet', 'oyuncular' => 'Oyuncular', 'ziyaret' => 'Ziyaretçiler', 'pro' => 'Pro', 'magaza' => 'Mağaza', 'ayarlar' => 'Ayarlar'];
const PLATFORMS = ['ios' => 'iOS', 'android' => 'Android', 'diger' => 'Bilgisayar ve diğer'];

function post(string $k): string { return is_string($_POST[$k] ?? null) ? trim($_POST[$k]) : ''; }
function get(string $k): string { return is_string($_GET[$k] ?? null) ? trim($_GET[$k]) : ''; }
function n(mixed $v): string { return number_format((float)$v, 0, ',', '.'); }
function one(string $sql, array $p = []): int { return (int)q($sql, $p)->fetchColumn(); }
function ago(mixed $t): string {
  $d = time() - (int)$t;
  return $d < 120 ? 'az önce' : ($d < 3600 ? intdiv($d, 60) . ' dk önce' : ($d < 86400 ? intdiv($d, 3600) . ' saat önce' : ($d < 30 * 86400 ? intdiv($d, 86400) . ' gün önce' : date('d.m.Y', (int)$t))));
}
function proText(mixed $t): string { $t = (int)$t; return $t >= FOREVER ? 'Süresiz' : ($t > time() ? date('d.m.Y', $t) . "'e kadar" : 'Yok'); }
const SUB_STATES = ['active' => 'Etkin', 'grace' => 'Ödeme bekleniyor, ek süre', 'expired' => 'Bitti', 'refunded' => 'İade edildi', 'pending' => 'Onay bekliyor'];
function subState(array $b): string { return (isLive($b) ? (SUB_STATES[$b['status']] . ($b['renews'] ? '' : ', yenilenmeyecek')) : ($b['status'] === 'active' || $b['status'] === 'grace' ? 'Bitti' : (SUB_STATES[$b['status']] ?? ''))) . ($b['sandbox'] ? ' (deneme)' : ''); }
// "1ios" gibi: ilk rakam uygulamadan mı, kalanı cihaz türü.
function device(string $x): string { $pf = substr($x, 1); return $x[0] === '1' ? (PLATFORMS[$pf] ?? 'Diğer') . ' uygulaması' : 'Web, ' . ($pf === 'diger' ? 'bilgisayar' : (PLATFORMS[$pf] ?? 'diğer')); }
// Oyuncunun sayfasına bağlantı. k: u üye, m misafir.
function who(array $r): string { return $r['k'] === 'u' ? '<a href="/vetx/?s=oyuncu&amp;id=' . $r['no'] . '">' . h($r['nick']) . '</a>' : '<a href="/vetx/?s=misafir&amp;no=' . $r['no'] . '">Misafir ' . $r['no'] . '</a>'; }
function facts(array $l): string { $o = '<dl class="facts">'; foreach ($l as $k => $v) $o .= "<div><dt>$k</dt><dd>$v</dd></div>"; return $o . '</dl>'; }
function needs(array $st): string {
  $o = '<dl class="bars">';
  foreach (['tok' => 'Tokluk', 'temiz' => 'Temizlik', 'mutlu' => 'Mutluluk', 'enerji' => 'Enerji', 'saglik' => 'Sağlık'] as $k => $t) { $v = is_numeric($st[$k] ?? null) ? (int)max(0, min(100, $st[$k])) : 0; $o .= "<div><dt>$t</dt><dd><i style=\"width:$v%\"></i><span>$v</span></dd></div>"; }
  return $o . '</dl>';
}
function subTable(array $subs): string { return table(['Mağaza', 'Plan', 'Durum', 'Bitiş'], array_map(fn($b) => [PLATFORMS[$b['platform']] ?? '', PRODUCTS[$b['product']] ?? h($b['product']), subState($b), date('d.m.Y', (int)$b['expires'])], $subs), 'Mağazadan alınmış abonelik yok.'); }
function days(int $d): string { return $d === 0 ? 'Süresiz' : "$d gün"; }
function adminCookie(string $v, int $exp): void { setcookie('vetx', $v, ['expires' => $exp, 'path' => '/vetx', 'secure' => isHttps(), 'httponly' => true, 'samesite' => 'Strict']); }
function go(string $url, string $msg = ''): never { if ($msg !== '') setcookie('vetx_msg', $msg, ['path' => '/vetx', 'httponly' => true, 'samesite' => 'Strict', 'secure' => isHttps()]); header("Location: /vetx/$url", true, 303); exit; }
function page(string $title, string $body, bool $nav = true): never {
  global $s;
  $msg = is_string($_COOKIE['vetx_msg'] ?? null) ? $_COOKIE['vetx_msg'] : '';
  if ($msg !== '') setcookie('vetx_msg', '', ['expires' => 1, 'path' => '/vetx']);
  echo '<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>' . h($title) . ' | VetEgg yönetim</title><link rel="icon" href="/icons/icon-192.png"><link rel="stylesheet" href="/vetx/style.css"></head><body>';
  if ($nav) {
    echo '<header class="bar"><a class="brand" href="/vetx/">VetEgg</a><nav>';
    foreach (PAGES as $id => $t) echo '<a href="/vetx/?s=' . $id . '"' . ($id === $s ? ' aria-current="page"' : '') . '>' . $t . '</a>';
    echo '</nav>' . form('cikis', '<button class="btn plain">Çıkış</button>') . '</header>';
  }
  echo '<main' . ($nav ? '' : ' class="narrow"') . '><h1>' . h($title) . '</h1>' . ($msg !== '' ? '<p class="ok" role="status">' . h($msg) . '</p>' : '') . $body . '</main></body></html>';
  exit;
}
function form(string $act, string $inner, string $class = ''): string { global $csrf; return '<form method="post" action="/vetx/" class="' . $class . '"><input type="hidden" name="act" value="' . $act . '"><input type="hidden" name="csrf" value="' . $csrf . '">' . $inner . '</form>'; }
function table(array $head, array $rows, string $empty): string {
  if (!$rows) return "<p class=\"empty\">$empty</p>";
  $o = '<div class="scroll"><table><thead><tr>' . implode('', array_map(fn($t) => "<th scope=\"col\">$t</th>", $head)) . '</tr></thead><tbody>';
  foreach ($rows as $r) $o .= '<tr>' . implode('', array_map(fn($c) => "<td>$c</td>", $r)) . '</tr>';
  return $o . '</tbody></table></div>';
}
function bars(array $rows): string { // [ad => sayı]
  if (!$rows || !array_sum($rows)) return '<p class="empty">Henüz veri yok.</p>';
  $max = max($rows); $o = '<dl class="bars">';
  foreach ($rows as $k => $v) $o .= '<div><dt>' . h($k) . '</dt><dd><i style="width:' . round($v / $max * 100, 1) . '%"></i><span>' . n($v) . '</span></dd></div>';
  return $o . '</dl>';
}
// Günlük tekil ziyaretçi sütunları. Üzerine gelince veya odaklanınca değer görünür; tablo hali altındadır.
function daily(int $days): string {
  $from = date('Y-m-d', strtotime('-' . ($days - 1) . ' days'));
  $got = []; foreach (q('SELECT day, COUNT(*) u, SUM(views) v FROM visits WHERE day>=? GROUP BY day', [$from]) as $r) $got[$r['day']] = $r;
  $list = []; for ($i = $days - 1; $i >= 0; $i--) { $d = date('Y-m-d', strtotime("-$i days")); $list[$d] = [(int)($got[$d]['u'] ?? 0), (int)($got[$d]['v'] ?? 0)]; }
  $max = max(1, ...array_column($list, 0)); $step = max(1, intdiv($days, 6)); $o = '<div class="plot"><span class="max">' . n($max) . '</span><div class="cols">'; $i = 0; $rows = [];
  foreach ($list as $d => [$u, $v]) {
    $lab = date('d.m', strtotime($d)); $side = $i > $days / 2 ? ' left' : '';
    $o .= "<div class=\"col$side\" tabindex=\"0\" aria-label=\"$lab: " . n($u) . ' ziyaretçi"><b style="height:' . round($u / $max * 100, 1) . "%\"></b><em>$lab<br><strong>" . n($u) . '</strong> ziyaretçi<br>' . n($v) . ' açılış</em>' . (($days - 1 - $i) % $step === 0 ? "<small>$lab</small>" : '') . '</div>';
    $i++; $rows[] = [date('d.m.Y', strtotime($d)), n($u), n($v)];
  }
  return $o . '</div></div><details><summary>Tablo olarak göster</summary>' . table(['Gün', 'Ziyaretçi', 'Açılış'], array_reverse($rows), '') . '</details>';
}

$s = isset(PAGES[get('s')]) ? get('s') : (in_array(get('s'), ['oyuncu', 'misafir'], true) ? 'oyuncular' : 'ozet');
$csrf = '';
$tok = hash('sha256', is_string($_COOKIE['vetx'] ?? null) ? $_COOKIE['vetx'] : '');
$admin = isset($_COOKIE['vetx']) ? q('SELECT a.*, s.csrf FROM admins a JOIN admin_sessions s ON s.admin_id=a.id WHERE s.token=? AND s.expires>?', [$tok, time()])->fetch() : null;

// Giriş
if (!$admin) {
  $err = '';
  if ($_SERVER['REQUEST_METHOD'] === 'POST' && post('act') === 'giris') {
    if (overLimit('vetx', 20, 900)) $err = 'Çok fazla deneme yapıldı. 15 dakika sonra yine dene.';
    else {
      $a = q('SELECT * FROM admins WHERE name=?', [substr(post('name'), 0, 40)])->fetch() ?: null;
      $r = guarded('admins', $a, 'pass', is_string($_POST['pass'] ?? null) ? $_POST['pass'] : '');
      if ($r === 'ok') {
        $t = bin2hex(random_bytes(32)); $exp = time() + HOURS * 3600;
        q('DELETE FROM admin_sessions WHERE expires<=?', [time()]);
        q('INSERT INTO admin_sessions(token,admin_id,csrf,expires) VALUES(?,?,?,?)', [hash('sha256', $t), $a['id'], bin2hex(random_bytes(32)), $exp]);
        forgetOld();
        adminCookie($t, $exp); go('');
      }
      $err = $r === 'locked' ? 'Çok fazla yanlış deneme oldu. 15 dakika sonra yine dene.' : 'Yönetici adı veya parola yanlış.';
    }
  }
  page('Yönetici girişi', ($err ? '<p class="err" role="alert">' . h($err) . '</p>' : '') . '<form method="post" action="/vetx/" class="form"><input type="hidden" name="act" value="giris">
    <label for="name">Yönetici adı</label><input id="name" name="name" autocomplete="username" required><label for="pass">Parola</label><input id="pass" name="pass" type="password" autocomplete="current-password" required><button class="btn">Giriş yap</button></form>', false);
}
$csrf = $admin['csrf'];

// Değişiklikler
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  if (post('act') === 'giris') go('');
  if (!hash_equals($csrf, post('csrf'))) { http_response_code(403); page('İşlem yapılmadı', '<p>Sayfanın süresi dolmuş. Geri dönüp yeniden dene.</p>'); }
  $id = (int)post('id'); $u = $id ? q('SELECT u.* FROM users u WHERE u.id=?', [$id])->fetch() : null;
  if ($id && !$u) go('?s=oyuncular', 'Bu oyuncu artık yok.');
  $no = (int)post('no'); $g = $no ? q('SELECT id FROM devices WHERE num=? AND user_id IS NULL', [$no])->fetchColumn() : null;
  if ($no && !$g) go("?s=misafir&no=$no");
  $back = "?s=oyuncu&id=$id"; $d = filter_var(post('days'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 0, 'max_range' => 3650]]);
  switch (post('act')) {
    case 'cikis': q('DELETE FROM admin_sessions WHERE token=?', [$tok]); adminCookie('', 1); go('');
    case 'pro-ver': if (!$u || $d === false) go($back, 'Gün sayısı 0 ile 3650 arasında olmalı.'); addPro($id, $d); go($back, 'Pro eklendi: ' . days($d) . '.');
    case 'pro-al': if ($u) q('UPDATE users SET pro_until=0 WHERE id=?', [$id]); go($back, 'Verilen Pro kapatıldı.');
    case 'misafir-pro-ver': if (!$g || $d === false) go("?s=misafir&no=$no", 'Gün sayısı 0 ile 3650 arasında olmalı.'); addPro($no, $d, true); go("?s=misafir&no=$no", 'Pro eklendi: ' . days($d) . '.');
    case 'misafir-pro-al': if ($g) q('UPDATE devices SET pro_until=0 WHERE num=?', [$no]); go("?s=misafir&no=$no", 'Verilen Pro kapatıldı.');
    case 'misafir-sil': if ($g) forgetDevice($g); go('?s=oyuncular', "Misafir $no silindi.");
    case 'kilit-ac': if ($u) q('UPDATE users SET fails=0, locked=0 WHERE id=?', [$id]); go($back, 'PIN kilidi açıldı.');
    case 'kurtarma':
      if (!$u) go('?s=oyuncular');
      $c = randomCode(12); q('UPDATE users SET rec=?, fails=0, locked=0 WHERE id=?', [password_hash($c, PASSWORD_DEFAULT), $id]);
      $s = 'oyuncular';
      page('Yeni kurtarma kodu', '<p><strong>' . h($u['nick']) . '</strong> için kod:</p><p class="code">' . dashed($c) . '</p><p>Bir daha gösterilmez ve eski kod artık çalışmaz. Oyuncu bunu Giriş yap, PIN\'imi unuttum bölümüne yazıp yeni PIN seçer. Vermeden önce hesabın gerçekten o kişiye ait olduğundan emin ol.</p><p><a class="btn" href="/vetx/' . h($back) . '">Oyuncuya dön</a></p>');
    case 'oyuncu-sil':
      if (!$u) go('?s=oyuncular');
      if (post('nick') !== $u['nick']) go($back, 'Silinmedi: takma ad aynı yazılmalı.');
      q('UPDATE codes SET used_nick=? WHERE used_nick=?', ['(silindi)', $u['nick']]);
      q('DELETE FROM users WHERE id=?', [$id]); go('?s=oyuncular', 'Oyuncu silindi.');
    case 'kod-uret':
      $k = filter_var(post('count'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 100]]);
      if ($k === false || $d === false) go('?s=pro', 'Adet 1-100, gün 0-3650 arasında olmalı.');
      preg_match('/^.{0,60}/us', post('note'), $m);
      for ($i = 0; $i < $k; $i++) q('INSERT INTO codes(code,days,note,created) VALUES(?,?,?,?)', [randomCode(12), $d, $m[0] ?? '', time()]);
      go('?s=pro', "$k kod üretildi.");
    case 'kod-sil': q('DELETE FROM codes WHERE code=? AND used_at=0', [post('code')]); go('?s=pro', 'Kod silindi.');
    case 'uygulama':
      $a = ['app_ios' => post('ios'), 'app_android' => post('android')];
      foreach (['app_ios' => 'https://apps.apple.com/', 'app_android' => 'https://play.google.com/'] as $k => $start) if ($a[$k] !== '' && (!filter_var($a[$k], FILTER_VALIDATE_URL) || !str_starts_with($a[$k], $start))) go('?s=magaza', "Kaydedilmedi: adres $start ile başlamalı.");
      foreach ($a as $k => $v) setSetting($k, $v); go('?s=magaza', 'Uygulama sayfaları kaydedildi.');
    case 'apple':
      $k = ['issuer' => post('issuer'), 'key_id' => post('key_id'), 'key' => str_replace("\r", '', post('key'))];
      if (!preg_match('/^[0-9a-f-]{36}$/Di', $k['issuer']) || !preg_match('/^[A-Z0-9]{10}$/D', $k['key_id'])) go('?s=magaza', 'Kaydedilmedi: Issuer ID veya Key ID hatalı.');
      if (appleJwt($k) === null) go('?s=magaza', 'Kaydedilmedi: .p8 dosyasının tamamını, BEGIN ve END satırlarıyla yapıştır.');
      saveMarketKeys(['apple' => $k] + marketKeys()); go('?s=magaza', 'Apple anahtarı kaydedildi. Şimdi bağlantıyı dene.');
    case 'google':
      $j = json_decode(post('json'), true);
      if (!is_array($j) || !is_string($j['client_email'] ?? null) || !is_string($j['private_key'] ?? null) || !@openssl_pkey_get_private($j['private_key'])) go('?s=magaza', 'Kaydedilmedi: hizmet hesabının JSON dosyasının tamamını yapıştır.');
      saveMarketKeys(['google' => ['client_email' => $j['client_email'], 'private_key' => $j['private_key']]] + marketKeys()); go('?s=magaza', 'Google anahtarı kaydedildi. Şimdi bağlantıyı dene.');
    case 'anahtar-sil':
      $k = marketKeys(); unset($k[post('which')]); saveMarketKeys($k); if (post('which') === 'google') setSetting('google_token', ''); go('?s=magaza', 'Anahtar silindi. Bu mağazada satış kapandı.');
    case 'magaza-dene':
      // Var olmayan bir satın alım sorulur: mağaza "böyle bir kayıt yok" derse anahtar çalışıyordur.
      $ios = post('which') === 'apple'; $r = $ios ? askStore('ios', '1') : askStore('android', 'deneme.' . bin2hex(random_bytes(20)));
      go('?s=magaza', $r === 'invalid' ? ($ios ? 'Apple' : 'Google Play') . ' bağlantısı çalışıyor.' : ($ios ? 'Apple anahtarı kabul etmedi ya da ulaşılamadı. Issuer ID, Key ID ve .p8 aynı hesaptan ve In-App Purchase türünde olmalı.' : 'Google anahtarı kabul etmedi ya da ulaşılamadı. Android Publisher API açık mı, hizmet hesabı Play Console\'da yetkili mi? Yetki vermek bir gün sürebilir.'));
    case 'site':
      if (post('owner') === '' || !filter_var(post('contact'), FILTER_VALIDATE_EMAIL)) go('?s=ayarlar', 'Kaydedilmedi: ad ve geçerli bir e-posta yaz.');
      setSetting('owner', substr(post('owner'), 0, 200)); setSetting('contact', post('contact')); go('?s=ayarlar', 'Kaydedildi.');
    case 'parola':
      $new = is_string($_POST['new'] ?? null) ? $_POST['new'] : '';
      if (strlen($new) < 12 || $new !== ($_POST['new2'] ?? '')) go('?s=ayarlar', 'Değişmedi: yeni parola en az 12 karakter olmalı ve iki kutuda aynı yazılmalı.');
      if (guarded('admins', $admin, 'pass', is_string($_POST['old'] ?? null) ? $_POST['old'] : '') !== 'ok') go('?s=ayarlar', 'Değişmedi: şimdiki parola yanlış.');
      q('UPDATE admins SET pass=? WHERE id=?', [password_hash($new, PASSWORD_DEFAULT), $admin['id']]);
      q('DELETE FROM admin_sessions WHERE admin_id=? AND token<>?', [$admin['id'], $tok]); go('?s=ayarlar', 'Parola değişti, diğer oturumlar kapatıldı.');
  }
  go('');
}

$today = date('Y-m-d'); $now = time();
$dayStart = strtotime('today');

if (get('s') === 'misafir') {
  $d = q('SELECT d.*, ' . GUEST_PRO_SQL . ' pro, u.nick FROM devices d LEFT JOIN users u ON u.id=d.user_id WHERE d.num=?', [(int)get('no')])->fetch();
  if (!$d) go('?s=oyuncular', 'Bu misafirin kaydı artık yok.');
  if ($d['user_id']) go('?s=oyuncu&id=' . $d['user_id'], "Misafir {$d['num']} hesap açtı ya da giriş yaptı: {$d['nick']}.");
  $no = '<input type="hidden" name="no" value="' . (int)$d['num'] . '">'; $det = json_decode((string)$d['detail'], true) ?: []; $vet = fn(string $k) => n($det['vet'][$k] ?? 0);
  $v = q('SELECT COUNT(*) gun, COALESCE(SUM(views),0) ac, MAX(source) src FROM visits WHERE device=?', [$d['id']])->fetch();
  $subs = q('SELECT * FROM subs WHERE device=? AND user_id IS NULL ORDER BY expires DESC LIMIT 10', [$d['id']])->fetchAll();
  page('Misafir ' . $d['num'], '<p><a href="/vetx/?s=oyuncular">Tüm oyuncular</a></p><p>Hesap açmadan oynuyor. Hesap açarsa bu kayıt ve Pro\'su hesabına geçer.</p>'
    . facts(['Nereden' => device($d['app'] . $d['platform']) . (!$d['app'] && $d['installed'] ? ', ana ekranda' : ''), 'İlk görülme' => date('d.m.Y', (int)$d['first_seen']), 'Son görülme' => ago($d['last_seen']), 'Oynadığı gün' => n($v['gun']), 'Açılış' => n($v['ac']), 'Geldiği site' => $v['src'] ? h($v['src']) : 'Doğrudan', 'Pro' => proText($d['pro'])])
    . '<div class="two"><section><h2>Oyun kaydı</h2>' . facts(['Evre' => STAGE_NAMES[$d['stage']], 'Kedi günü' => n($d['game_day']), 'Kedi sayısı' => n($d['cats']), 'Altın' => n($d['coins']), 'İyileşme' => n($d['cured']), 'Aşı' => n($d['vaccines']) . '/3'] + (isset($det['vet']) ? ['Klinik puanı' => $vet('xp'), 'İyileşen hasta türü' => $vet('album') . '/24', 'Günlük hediye' => $vet('stamps'), 'Mini oyun rekoru' => $vet('best')] : []))
    . '<h2>Mağaza aboneliği</h2>' . subTable($subs) . '</section><section><h2>Son kayıttaki durumu</h2>' . (isset($det['stats']) && $d['stage'] ? needs($det['stats']) : '<p class="empty">' . ($d['stage'] ? 'Oyunun eski sürümü bu bilgiyi göndermiyor.' : 'Yumurta henüz çatlamadı.') . '</p>') . '</section></div>
    <h2>İşlemler</h2><div class="acts">' . form('misafir-pro-ver', $no . '<label for="days">Pro ekle (gün, 0 = süresiz)</label><span class="row"><input id="days" name="days" type="number" min="0" max="3650" value="30" required><button class="btn">Ekle</button></span>')
    . ($d['pro_until'] > $now ? form('misafir-pro-al', $no . '<button class="btn plain">Verilen Pro\'yu kapat</button>') : '') . '<p class="hint">Oyuncunun ekranına, oyunu bir sonraki açışında yansır.</p>
    <details><summary>Kaydı sil</summary><p>Ziyaretleri, ilerlemesi ve panelden verilen Pro silinir. Mağaza aboneliği sürer. Verilen Pro oyuncunun ekranından, oyunu bir sonraki açışında kalkar. Kişi oyunu yeniden açarsa yeni numarayla listelenir; kedisi kendi cihazında kalır.</p>' . form('misafir-sil', $no . '<button class="btn danger">Kaydı sil</button>') . '</details></div>');
}

if (get('s') === 'oyuncu') {
  $u = q('SELECT u.*, ' . PRO_SQL . ' pro FROM users u WHERE u.id=?', [(int)get('id')])->fetch();
  if (!$u) go('?s=oyuncular', 'Bu oyuncu artık yok.');
  $id = '<input type="hidden" name="id" value="' . (int)$u['id'] . '">'; $save = json_decode($u['save'], true); $stats = is_array($save['stats'] ?? null) ? $save['stats'] : [];
  $dev = q('SELECT num, platform, app, installed, last_seen FROM devices WHERE user_id=? ORDER BY last_seen DESC LIMIT 20', [$u['id']])->fetchAll();
  $subs = q('SELECT * FROM subs WHERE user_id=? ORDER BY expires DESC LIMIT 10', [$u['id']])->fetchAll();
  $cats = [[h($u['cat'] ?: 'İsimsiz') . ' (etkin)', STAGE_NAMES[$u['stage']], n($u['game_day']) . '. gün', n($u['cured']), n($u['vaccines']) . '/3']];
  foreach (is_array($save['den'] ?? null) ? array_slice($save['den'], 0, 3) : [] as $c) { $x = summary(is_array($c) ? $c : null); $cats[] = [h($x['cat'] ?: 'İsimsiz'), STAGE_NAMES[$x['stage']], n($x['game_day']) . '. gün', n($x['cured']), n($x['vaccines']) . '/3']; }
  $vet = function (string $k) use ($save) { $v = is_array($save['vet'] ?? null) ? ($save['vet'][$k] ?? 0) : 0; return n(is_array($v) ? min(24, count($v)) : (is_numeric($v) ? (int)max(0, min(1e9, $v)) : 0)); };
  page($u['nick'], '<p><a href="/vetx/?s=oyuncular">Tüm oyuncular</a></p><dl class="facts"><div><dt>Üyelik</dt><dd>' . date('d.m.Y', (int)$u['created']) . '</dd></div><div><dt>Son görülme</dt><dd>' . ago($u['seen']) . '</dd></div><div><dt>Altın</dt><dd>' . n($u['coins']) . '</dd></div><div><dt>Pro</dt><dd>' . proText($u['pro']) . '</dd></div><div><dt>Klinik puanı</dt><dd>' . $vet('xp') . '</dd></div><div><dt>İyileşen hasta türü</dt><dd>' . $vet('album') . '/24</dd></div><div><dt>Günlük hediye</dt><dd>' . $vet('stamps') . '</dd></div><div><dt>Mini oyun rekoru</dt><dd>' . $vet('best') . '</dd></div></dl>
    <div class="two"><section><h2>Kediler</h2>' . table(['Ad', 'Evre', 'Kedi günü', 'İyileşme', 'Aşı'], $cats, '') . '<h2>Cihazlar</h2>' . table(['Oyuncu numarası', 'Nereden', 'Son görülme'], array_map(fn($d) => [$d['num'], device($d['app'] . $d['platform']) . (!$d['app'] && $d['installed'] ? ', ana ekranda' : ''), ago($d['last_seen'])], $dev), 'Cihaz bilgisi yok.') . '<h2>Mağaza aboneliği</h2>' . subTable($subs) . '</section>
    <section><h2>Son kayıttaki durumu</h2>' . needs($stats) . '</section></div>
    <h2>İşlemler</h2><div class="acts">' . form('pro-ver', $id . '<label for="days">Pro ekle (gün, 0 = süresiz)</label><span class="row"><input id="days" name="days" type="number" min="0" max="3650" value="30" required><button class="btn">Ekle</button></span>')
    . ($u['pro_until'] > $now ? form('pro-al', $id . '<button class="btn plain">Verilen Pro\'yu kapat</button>') : '') . ($u['locked'] > $now ? form('kilit-ac', $id . '<button class="btn plain">PIN kilidini aç</button>') : '')
    . '<details><summary>Yeni kurtarma kodu üret</summary><p>Eski kod geçersiz olur. PIN\'ini ve kodunu kaybeden oyuncu için kullan.</p>' . form('kurtarma', $id . '<button class="btn plain">Kodu üret</button>') . '</details>
    <details><summary>Oyuncuyu sil</summary><p>Hesap ve oyun kaydı kalıcı olarak silinir.</p>' . form('oyuncu-sil', $id . '<label for="nick">Onaylamak için takma adı yaz: ' . h($u['nick']) . '</label><span class="row"><input id="nick" name="nick" autocomplete="off" required><button class="btn danger">Kalıcı olarak sil</button></span>') . '</details></div>');
}

if ($s === 'ozet') {
  $tv = one('SELECT COUNT(*) FROM visits WHERE day=?', [$today]); $yv = one('SELECT COUNT(*) FROM visits WHERE day=?', [date('Y-m-d', strtotime('-1 day'))]);
  $guests = one('SELECT COUNT(*) FROM devices WHERE user_id IS NULL AND played=1'); $members = one('SELECT COUNT(*) FROM users');
  $ios = one("SELECT COUNT(*) FROM devices WHERE installed>0 AND platform='ios'"); $and = one("SELECT COUNT(*) FROM devices WHERE installed>0 AND platform='android'"); $inst = one('SELECT COUNT(*) FROM devices WHERE installed>0');
  $pro = one('SELECT COUNT(*) FROM users u WHERE ' . PRO_SQL . '>?', [$now]); $gpro = one('SELECT COUNT(*) FROM devices d WHERE d.user_id IS NULL AND ' . GUEST_PRO_SQL . '>?', [$now]); $live = one("SELECT COUNT(*) FROM subs WHERE status IN ('active','grace') AND sandbox=0 AND expires>?", [$now]); $new = one('SELECT COUNT(*) FROM users WHERE created>=?', [$dayStart]);
  $tile = fn($t, $v, $x) => "<div><dt>$t</dt><dd>" . n($v) . "</dd><small>$x</small></div>";
  // İlerleme: üyeler hesabından, misafirler cihazından sayılır.
  $st = [0, 0, 0, 0]; foreach (q('SELECT stage, COUNT(*) c FROM (SELECT stage FROM users UNION ALL SELECT stage FROM devices WHERE user_id IS NULL AND played=1) t GROUP BY stage') as $r) $st[$r['stage']] = (int)$r['c'];
  page('Özet', '<dl class="tiles">' . $tile('Bugünkü ziyaretçi', $tv, 'Dün ' . n($yv)) . $tile('Oyuncu', $members + $guests, n($members) . ' üye (bugün ' . n($new) . ' yeni), ' . n($guests) . ' misafir') . $tile('Uygulama kurulumu', $inst, n($ios) . ' iOS, ' . n($and) . ' Android') . $tile('Pro oyuncu', $pro + $gpro, n($pro) . ' üye, ' . n($gpro) . ' misafir, ' . n($live) . ' mağaza aboneliği') . '</dl>
    <h2>Son 30 günde günlük ziyaretçi</h2>' . daily(30) . '<div class="two"><section><h2>Oyuncular nereye kadar geldi?</h2>' . bars(['Siteyi açtı' => array_sum($st) + one('SELECT COUNT(*) FROM devices WHERE user_id IS NULL AND played=0'), 'Oyunu açtı' => array_sum($st), 'Kedisi çıktı' => $st[1] + $st[2] + $st[3], 'Genç kediye ulaştı' => $st[2] + $st[3], 'Yetişkin kediye ulaştı' => $st[3]]) . '</section>
    <section><h2>Son görülen oyuncular</h2>' . table(['Oyuncu', 'Kedi', 'Son görülme'], array_map(fn($u) => [who($u), ($u['cat'] !== '' ? h($u['cat']) . ', ' : '') . STAGE_NAMES[$u['stage']], ago($u['seen'])], q("(SELECT 'u' k, id no, nick, cat, stage, seen FROM users ORDER BY seen DESC LIMIT 8) UNION ALL (SELECT 'm', num, '', '', stage, last_seen FROM devices WHERE user_id IS NULL AND played=1 ORDER BY last_seen DESC LIMIT 8) ORDER BY seen DESC LIMIT 8")->fetchAll()), 'Henüz oyuncu yok.') . '</section></div>');
}

if ($s === 'oyuncular') {
  // Üyeler ve hesap açmadan oynayanlar tek listede. Misafirin kaydı cihazından gelir.
  $pick = fn(string $k, array $ok) => isset($ok[get($k)]) ? get($k) : '';
  $kinds = ['' => 'Tümü', 'uye' => 'Üyeler', 'misafir' => 'Misafirler']; $places = ['' => 'Her yerden', 'ios' => 'iOS uygulaması', 'android' => 'Android uygulaması', 'web' => 'Web']; $plans = ['' => 'Pro ve ücretsiz', 'pro' => 'Yalnızca Pro', 'yok' => 'Yalnızca ücretsiz'];
  $kind = $pick('tur', $kinds); $place = $pick('yer', $places); $plan = $pick('plan', $plans); $find = preg_match('/^.{0,40}/us', get('q'), $m) ? $m[0] : ''; $p = max(1, min(100000, (int)get('p'))); $per = 50; $off = ($p - 1) * $per;
  $at = ['' => '1', 'ios' => "x.app=1 AND x.platform='ios'", 'android' => "x.app=1 AND x.platform='android'", 'web' => 'x.app=0'][$place];
  $like = '%' . addcslashes($find, '%_\\') . '%'; $num = preg_match('/^\D*(\d{1,9})$/u', $find, $m) ? (int)$m[1] : 0; $part = []; $arg = [];
  if ($kind !== 'misafir') {
    $part[] = "SELECT 'u' k, u.id no, u.nick, u.cat, u.cats, u.stage, u.game_day, u.cured, u.coins, u.seen, " . PRO_SQL . " pro, (SELECT GROUP_CONCAT(DISTINCT x.app, x.platform ORDER BY x.app DESC) FROM devices x WHERE x.user_id=u.id) dev
      FROM users u WHERE (u.nick LIKE ? OR u.cat LIKE ? OR EXISTS(SELECT 1 FROM devices x WHERE x.user_id=u.id AND x.num=?))" . ($place ? " AND EXISTS(SELECT 1 FROM devices x WHERE x.user_id=u.id AND $at)" : '');
    array_push($arg, $like, $like, $num);
  }
  if ($kind !== 'uye') {
    $part[] = "SELECT 'm' k, d.num no, '' nick, '' cat, d.cats, d.stage, d.game_day, d.cured, d.coins, d.last_seen seen, " . GUEST_PRO_SQL . " pro, CONCAT(d.app, d.platform) dev FROM devices d WHERE d.user_id IS NULL AND d.played=1" . ($find !== '' ? ' AND d.num=?' : '') . ($place ? ' AND ' . str_replace('x.', 'd.', $at) : '');
    if ($find !== '') $arg[] = $num;
  }
  $from = '(' . implode(' UNION ALL ', $part) . ') t' . ($plan ? ' WHERE pro' . ($plan === 'pro' ? '>' : '<=') . $now : '');
  $total = one("SELECT COUNT(*) FROM $from", $arg);
  $rows = array_map(fn($r) => [who($r), $r['pro'] > $now ? '<strong>' . proText($r['pro']) . '</strong>' : 'Ücretsiz', implode('<br>', array_map(fn($x) => device($x), array_filter(explode(',', (string)$r['dev'])))) ?: 'Bilinmiyor',
      ($r['cat'] !== '' ? h($r['cat']) . ', ' : '') . STAGE_NAMES[$r['stage']] . ($r['cats'] > 1 ? ' +' . ($r['cats'] - 1) : ''), $r['stage'] ? n($r['game_day']) . '. gün' : '', n($r['cured']), n($r['coins']), ago($r['seen'])],
    q("SELECT * FROM $from ORDER BY seen DESC, k, no LIMIT ? OFFSET ?", [...$arg, $per, $off])->fetchAll());
  $url = fn(array $x) => '/vetx/?' . h(http_build_query(array_filter($x + ['s' => 'oyuncular', 'tur' => $kind, 'yer' => $place, 'plan' => $plan, 'q' => $find], fn($v) => $v !== '')));
  $tabs = '<p class="tabs">'; foreach ($kinds as $k => $v) $tabs .= '<a href="' . $url(['tur' => $k]) . '"' . ($k === $kind ? ' aria-current="page"' : '') . ">$v</a>"; $tabs .= '</p>';
  $select = function (string $name, string $label, array $o, string $on) { $r = "<select name=\"$name\" aria-label=\"$label\">"; foreach ($o as $k => $v) $r .= "<option value=\"$k\"" . ($k === $on ? ' selected' : '') . ">$v</option>"; return $r . '</select>'; };
  $any = $find !== '' || $place !== '' || $plan !== '';
  page('Oyuncular', $tabs . '<form class="find" action="/vetx/"><input type="hidden" name="s" value="oyuncular"><input type="hidden" name="tur" value="' . $kind . '"><input name="q" aria-label="Takma ad, kedi adı veya oyuncu numarası ara" placeholder="Ad veya oyuncu numarası" value="' . h($find) . '">' . $select('yer', 'Nereden oynuyor', $places, $place) . $select('plan', 'Plan', $plans, $plan) . '<button class="btn">Göster</button></form>'
    . table(['Oyuncu', 'Plan', 'Nereden', 'Kedi', 'Kedi günü', 'İyileşme', 'Altın', 'Son görülme'], $rows, $any ? 'Bu seçime uyan oyuncu yok.' : 'Henüz oyuncu yok.')
    . '<p class="pager">' . ($p > 1 ? '<a class="btn plain" href="' . $url(['p' => $p - 1]) . '">Önceki</a>' : '') . ($off + $per < $total ? '<a class="btn plain" href="' . $url(['p' => $p + 1]) . '">Sonraki</a>' : '') . ' Toplam ' . n($total) . '</p>'
    . '<p class="hint">Misafir, hesap açmadan oynayan kişidir; oyunu web, iOS ya da Android\'de ilk açışında kendiliğinden listelenir. Aynı kişi iki cihazdan oynarsa iki misafir görünür; ikisinde de aynı hesaba girerse tek üye olur. Oyuncu kendi numarasını oyunda Menü\'nün altında görür; üye de numarasıyla aranabilir. Oyun istatistiğini kapatanlar listelenmez.</p>');
}

if ($s === 'ziyaret') {
  $r = in_array(get('gun'), ['7', '30', '90'], true) ? (int)get('gun') : 30; $from = date('Y-m-d', strtotime('-' . ($r - 1) . ' days')); $since = strtotime($from);
  $tabs = '<p class="tabs">'; foreach ([7, 30, 90] as $d) $tabs .= "<a href=\"/vetx/?s=ziyaret&amp;gun=$d\"" . ($d === $r ? ' aria-current="page"' : '') . ">Son $d gün</a>"; $tabs .= '</p>';
  $src = []; foreach (q("SELECT IF(source='','Doğrudan',source) s, COUNT(DISTINCT device) c FROM visits WHERE day>=? GROUP BY s ORDER BY c DESC LIMIT 10", [$from]) as $x) $src[$x['s']] = (int)$x['c'];
  $pf = []; foreach (q('SELECT platform, COUNT(DISTINCT device) c FROM visits WHERE day>=? GROUP BY platform ORDER BY c DESC', [$from]) as $x) $pf[PLATFORMS[$x['platform']] ?? 'Diğer'] = (int)$x['c'];
  $in = []; foreach (q('SELECT platform, COUNT(*) c FROM devices WHERE installed>=? AND installed>0 GROUP BY platform ORDER BY c DESC', [$since]) as $x) $in[PLATFORMS[$x['platform']] ?? 'Diğer'] = (int)$x['c'];
  $uniq = one('SELECT COUNT(DISTINCT device) FROM visits WHERE day>=?', [$from]); $views = one('SELECT SUM(views) FROM visits WHERE day>=?', [$from]); $fresh = one('SELECT COUNT(*) FROM devices WHERE first_seen>=?', [$since]);
  page('Ziyaretçiler', $tabs . '<dl class="tiles three"><div><dt>Tekil ziyaretçi</dt><dd>' . n($uniq) . '</dd></div><div><dt>İlk kez gelen</dt><dd>' . n($fresh) . '</dd></div><div><dt>Oyun açılışı</dt><dd>' . n($views) . '</dd></div></dl><h2>Günlük ziyaretçi</h2>' . daily($r)
    . '<div class="two"><section><h2>Nereden geldiler?</h2>' . bars($src) . '</section><section><h2>Hangi cihazla?</h2>' . bars($pf) . '<h2>Uygulama kurulumu</h2>' . bars($in) . '</section></div><p class="hint">Sayım cihaz başınadır; aynı kişi iki cihazdan girerse iki sayılır. Botlar çoğunlukla sayılmaz.</p>');
}

if ($s === 'pro') {
  $codes = q('SELECT * FROM codes ORDER BY used_at>0, created DESC LIMIT 300')->fetchAll();
  $mem = q("SELECT * FROM (SELECT 'u' k, u.id no, u.nick, u.pro_until, " . PRO_SQL . " pro FROM users u UNION ALL SELECT 'm', d.num, '', d.pro_until, " . GUEST_PRO_SQL . ' FROM devices d WHERE d.user_id IS NULL) t WHERE pro>? ORDER BY pro LIMIT 200', [$now])->fetchAll();
  page('Pro', '<p>Pro, iPhone ve Android uygulamasında mağaza aboneliği olarak satılır. Kodlar hediye içindir ve yalnızca web sitesinde kullanılır.</p>
    <section><h2>Hediye kodu üret</h2>' . form('kod-uret', '<label for="count">Adet</label><input id="count" name="count" type="number" min="1" max="100" value="1" required><label for="cdays">Süre (gün, 0 = süresiz)</label><input id="cdays" name="days" type="number" min="0" max="3650" value="365" required><label for="note">Not</label><input id="note" name="note" maxlength="60" placeholder="Kime, ne için"><button class="btn">Üret</button>', 'form') . '</section>
    <h2>Kodlar</h2>' . table(['Kod', 'Süre', 'Not', 'Durum', ''], array_map(fn($c) => ['<code>' . dashed($c['code']) . '</code>', days((int)$c['days']), h($c['note']), $c['used_at'] ? h($c['used_nick']) . ' kullandı, ' . date('d.m.Y', (int)$c['used_at']) : 'Kullanılmadı', $c['used_at'] ? '' : form('kod-sil', '<input type="hidden" name="code" value="' . h($c['code']) . '"><button class="link">Sil</button>')], $codes), 'Henüz kod yok.') . '
    <h2>Pro oyuncular</h2>' . table(['Oyuncu', 'Süre', 'Kaynak'], array_map(fn($m) => [who($m), proText($m['pro']), $m['pro'] > $m['pro_until'] ? 'Mağaza' : ($m['k'] === 'u' ? 'Kod veya panel' : 'Panel')], $mem), 'Henüz Pro oyuncu yok.'));
}

if ($s === 'magaza') {
  $url = (isHttps() ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? '') . '/api/bildirim.php?k=' . hookKey(); $cron = (int)setting('cron_at');
  $box = fn(string $w, bool $on, string $f) => $on ? '<p class="ok">Anahtar kayıtlı, satış açık.</p>' . form('magaza-dene', '<input type="hidden" name="which" value="' . $w . '"><button class="btn">Bağlantıyı dene</button>') . '<details><summary>Anahtarı değiştir veya sil</summary>' . $f . form('anahtar-sil', '<input type="hidden" name="which" value="' . $w . '"><button class="btn danger">Anahtarı sil, satışı kapat</button>') . '</details>' : '<p>Anahtar yok. Uygulamada Pro satışı kapalı görünür.</p>' . $f;
  $subs = q('SELECT b.*, u.nick, d.num FROM subs b LEFT JOIN users u ON u.id=b.user_id LEFT JOIN devices d ON d.id=b.device ORDER BY b.created DESC LIMIT 200')->fetchAll();
  $cnt = fn(string $w) => one("SELECT COUNT(*) FROM subs WHERE status IN ('active','grace') AND sandbox=0 AND expires>? AND $w", [$now]);
  page('Mağaza', '<dl class="tiles"><div><dt>Etkin abonelik</dt><dd>' . n($cnt('1')) . '</dd></div><div><dt>App Store</dt><dd>' . n($cnt("platform='ios'")) . '</dd></div><div><dt>Google Play</dt><dd>' . n($cnt("platform='android'")) . '</dd></div><div><dt>Yıllık plan</dt><dd>' . n($cnt("product='vetegg_pro_yillik'")) . '</dd></div></dl>'
    . ($cron > $now - 3 * 3600 ? '' : '<p class="err">Saatlik abonelik kontrolü ' . ($cron ? ago($cron) . ' çalıştı, sonra durdu' : 'hiç çalışmadı') . '. Kurulumu README dosyasındaki “Mağaza satışı” bölümünde.</p>')
    . '<h2>Abonelikler</h2>' . table(['Oyuncu', 'Mağaza', 'Plan', 'Durum', 'Bitiş', 'Başlangıç'], array_map(fn($b) => [$b['nick'] !== null || $b['num'] ? who(['k' => $b['nick'] !== null ? 'u' : 'm', 'no' => $b['nick'] !== null ? $b['user_id'] : $b['num'], 'nick' => $b['nick']]) : 'Hesapsız', PLATFORMS[$b['platform']] ?? '', PRODUCTS[$b['product']] ?? h($b['product']), subState($b), date('d.m.Y', (int)$b['expires']), date('d.m.Y', (int)$b['created'])], $subs), 'Henüz abonelik yok.')
    . '<div class="two"><section><h2>App Store</h2>' . $box('apple', appleReady(), form('apple', '<label for="issuer">Issuer ID</label><input id="issuer" name="issuer" autocomplete="off" required><label for="key_id">Key ID</label><input id="key_id" name="key_id" maxlength="10" autocomplete="off" required><label for="key">.p8 dosyasının içeriği</label><textarea id="key" name="key" rows="5" autocomplete="off" spellcheck="false" required></textarea><button class="btn">Kaydet</button>', 'form')) . '</section>
    <section><h2>Google Play</h2>' . $box('google', googleReady(), form('google', '<label for="json">Hizmet hesabı JSON dosyasının içeriği</label><textarea id="json" name="json" rows="5" autocomplete="off" spellcheck="false" required></textarea><button class="btn">Kaydet</button>', 'form')) . '</section></div>
    <h2>Bildirim adresi</h2><p>Yenileme, iptal ve iadeyi mağazalar buraya bildirir. App Store Connect\'e iş akışı yazar. Google\'da Pub/Sub push aboneliğine bunu yaz. Kimseyle paylaşma.</p><p class="hook"><code>' . h($url) . '</code></p>
    <h2>Uygulama sayfaları</h2><p>Yayına girince adresleri yaz; web sitesi Pro için ziyaretçiyi buraya yönlendirir.</p>' . form('uygulama', '<label for="ios">App Store adresi</label><input id="ios" name="ios" type="url" placeholder="https://apps.apple.com/" value="' . h(setting('app_ios')) . '"><label for="android">Google Play adresi</label><input id="android" name="android" type="url" placeholder="https://play.google.com/" value="' . h(setting('app_android')) . '"><button class="btn">Kaydet</button>', 'form'));
}

page('Ayarlar', '<div class="two"><section><h2>Gizlilik sayfası</h2>' . form('site', '<label for="owner">Site sahibi</label><input id="owner" name="owner" value="' . h(setting('owner')) . '" required><label for="contact">İletişim e-postası</label><input id="contact" name="contact" type="email" value="' . h(setting('contact')) . '" required><button class="btn">Kaydet</button>', 'form') . '<p><a href="/gizlilik.php">Gizlilik sayfasını gör</a></p></section>
  <section><h2>Parolayı değiştir</h2>' . form('parola', '<label for="old">Şimdiki parola</label><input id="old" name="old" type="password" autocomplete="current-password" required><label for="new">Yeni parola</label><input id="new" name="new" type="password" minlength="12" autocomplete="new-password" required><label for="new2">Yeni parola, yeniden</label><input id="new2" name="new2" type="password" minlength="12" autocomplete="new-password" required><button class="btn">Parolayı değiştir</button>', 'form') . '</section></div>');
