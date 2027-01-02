<?php
// VetEgg oyun servisi. Çağrı: POST api/?a=<işlem>, gövde JSON. Oturum HttpOnly çerezde tutulur.
declare(strict_types=1);
require __DIR__ . '/../lib/core.php';
require __DIR__ . '/../lib/market.php';

const SESSION_DAYS = 180;
const MAX_SAVE = 16384;
// Mağaza uygulamasının içindeki sayfa bu adreslerden açılır. Çerez taşınamadığı için oturum anahtarını başlıkta gönderir.
const APP_ORIGINS = ['capacitor://localhost', 'https://localhost'];

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Vary: Origin');
function inApp(): bool { return in_array($_SERVER['HTTP_ORIGIN'] ?? '', APP_ORIGINS, true); }
if (inApp()) {
  header('Access-Control-Allow-Origin: ' . $_SERVER['HTTP_ORIGIN']);
  header('Access-Control-Allow-Headers: Content-Type, X-Vetegg-Token');
  header('Access-Control-Max-Age: 86400');
  if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
}

function out(int $code, array $body): never {
  http_response_code($code);
  echo json_encode($body, JSON_UNESCAPED_UNICODE);
  exit;
}
function fail(int $code, string $msg): never { out($code, ['ok' => false, 'msg' => $msg]); }
set_exception_handler(function (Throwable $e) {
  error_log('VetEgg: ' . $e->getMessage());
  fail(500, 'Sunucuda bir sorun oldu. Biraz sonra yine dene.');
});
function limit(string $what, int $max, int $seconds): void {
  if (overLimit($what, $max, $seconds)) fail(429, 'Çok fazla deneme yapıldı. Biraz bekleyip yine dene.');
}

$in = [];
function str(string $k): string { global $in; return is_string($in[$k] ?? null) ? trim($in[$k]) : ''; }
function nick(): string {
  $n = str('nick');
  if (!preg_match('/^[A-Za-z0-9ÇĞİÖŞÜçğıöşü_-]{3,16}$/Du', $n)) fail(400, 'Takma ad 3-16 karakter olmalı; harf ve rakam kullan, boşluk bırakma.');
  return $n;
}
// "Işık", "ışık" ve "IŞIK" aynı ad sayılır.
function nickKey(string $n): string {
  return strtolower(strtr($n, ['İ' => 'i', 'I' => 'i', 'ı' => 'i', 'Ç' => 'ç', 'Ğ' => 'ğ', 'Ö' => 'ö', 'Ş' => 'ş', 'Ü' => 'ü']));
}
function newPin(): string {
  $p = str('pin');
  if (!preg_match('/^\d{6}$/D', $p)) fail(400, 'PIN 6 rakam olmalı.');
  if (preg_match('/^(\d)\1{5}$/', $p) || str_contains('0123456789', $p) || str_contains('9876543210', $p)) fail(400, 'Bu PIN çok kolay tahmin edilir. Başka bir PIN seç.');
  return $p;
}
// $old: sunucudaki kayıt. Eski sürüm uygulama klinik ilerlemesini (vet) bilmez ve göndermez; silinmesin diye eskisinden taşınır.
function save(?string $old = null): string {
  global $in;
  $s = $in['save'] ?? null;
  $o = $old !== null && is_array($s) ? json_decode($old, true) : null;
  if (is_array($o)) { // öğrenilen numaralar da, bekleyen kedilerinki dahil, ad ve renkle eşleşen kediye taşınır
    $den = fn($c) => is_array($c['den'] ?? null) ? array_filter($c['den'], 'is_array') : [];
    $pool = [$o, ...array_values($den($o))];
    $keep = function (array $c) use (&$pool): array {
      foreach ($pool as $i => $p) if (($p['name'] ?? '') === ($c['name'] ?? null) && ($p['coat'] ?? '') === ($c['coat'] ?? null)) {
        unset($pool[$i]);
        if (!array_key_exists('tricks', $c) && is_array($p['tricks'] ?? null)) { $c['tricks'] = (object) $p['tricks']; $c['showBest'] = $p['showBest'] ?? 0; }
        if (!array_key_exists('fav', $c) && ($p['fav'] ?? false) === true) $c['fav'] = true;
        if (!array_key_exists('mud', $c) && is_numeric($p['mud'] ?? null)) $c['mud'] = $p['mud'];
        break;
      }
      return $c;
    };
    $s = $keep($s);
    foreach ($den($s) as $i => $c) $s['den'][$i] = $keep($c);
  }
  foreach (['cases', 'signs', 'photos', 'garden', 'friends', 'care', 'prints', 'rescue'] as $k) if (is_array($o['vet'][$k] ?? null) && is_array($s['vet'] ?? null) && !array_key_exists($k, $s['vet']) && ($s['vet']['xp'] ?? 0) >= ($o['vet']['xp'] ?? 0)) $s['vet'][$k] = (object) $o['vet'][$k]; // hastalık defteri, kedi dili, albüm, balkon, arkadaşlar, kontroller ve kurtarılan yavru; deneyimi azalmışsa baştan başlamıştır
  if (is_array($o['vet']['photos'] ?? null) && is_array($s['vet']['photos'] ?? null) && ($s['vet']['xp'] ?? 0) >= ($o['vet']['xp'] ?? 0)) $s['vet']['photos'] = (object) ($s['vet']['photos'] + $o['vet']['photos']); // eski sürüm yeni anları tanımaz, albümden düşürmesin
  if (is_array($o) && !array_key_exists('vet', $s)) {
    $ids = fn($v) => is_array($v) ? array_filter($v, 'is_string') : [];
    if (is_array($o['vet'] ?? null)) { $s['vet'] = $o['vet']; $s['extras'] = array_values(array_unique([...$ids($s['extras'] ?? null), ...$ids($o['extras'] ?? null)])); }
  }
  if (is_array($o['place'] ?? null) && is_array($s) && !array_key_exists('place', $s)) $s['place'] = $o['place']; // eski uygulama eşyaların yerini bilmez
  $t = is_array($s) && ($s['v'] ?? null) === 1 ? json_encode($s, JSON_UNESCAPED_UNICODE | JSON_PRESERVE_ZERO_FRACTION) : false;
  if ($t === false || strlen($t) > MAX_SAVE) fail(400, 'Oyun kaydı okunamadı.');
  return $t;
}
function check(?array $u, string $field, string $given, string $wrong): void {
  match (guarded('users', $u, $field, $given)) {
    'ok' => null,
    'locked' => fail(429, 'Çok fazla yanlış deneme oldu. 15 dakika sonra yine dene.'),
    'no' => fail(403, $wrong),
  };
}
function findUser(string $nick): ?array { return strlen($nick) > 64 ? null : (q('SELECT * FROM users WHERE nick_key=?', [nickKey($nick)])->fetch() ?: null); }

function cookie(string $v, int $exp): void {
  setcookie('vetegg', $v, ['expires' => $exp, 'path' => '/', 'secure' => isHttps(), 'httponly' => true, 'samesite' => 'Strict']);
}
// Tarayıcıda anahtar yalnızca HttpOnly çerezdedir; uygulamaya yanıtın içinde verilir.
function openSession(int $id): array {
  $t = bin2hex(random_bytes(32)); $exp = time() + SESSION_DAYS * 86400;
  q('DELETE FROM sessions WHERE expires<=?', [time()]);
  q('INSERT INTO sessions(token,user_id,expires) VALUES(?,?,?)', [hash('sha256', $t), $id, $exp]);
  if (inApp()) return ['token' => $t];
  cookie($t, $exp); return [];
}
function rawToken(): string { $t = inApp() ? ($_SERVER['HTTP_X_VETEGG_TOKEN'] ?? '') : ($_COOKIE['vetegg'] ?? ''); return is_string($t) ? $t : ''; }
function token(): string { return hash('sha256', rawToken()); }
function maybeMe(): ?array { return rawToken() !== '' ? (q('SELECT u.*, ' . PRO_SQL . ' pro FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token=? AND s.expires>?', [token(), time()])->fetch() ?: null) : null; }
function me(): array { return maybeMe() ?? fail(401, 'Oturumun kapandı. Yeniden giriş yap.'); }
function view(array $u): array { return ['ok' => true, 'nick' => $u['nick'], 'rev' => (int)$u['rev'], 'pro' => (int)($u['pro'] ?? proUntil((int)$u['id'])), 'save' => json_decode($u['save'])]; }
// Cihazın gönderdiği rastgele numaranın karılmış hali; sunucuda yalnızca bu durur.
function deviceId(): string {
  if (!preg_match('/^[a-f0-9]{32}$/D', str('device'))) fail(400, 'Cihaz numarası geçersiz.');
  return hash_hmac('sha256', str('device'), cfg('secret'));
}
function progressSet(array $sum): string { return implode(',', array_map(fn($k) => "$k=?", array_keys($sum))); }

if (!installed()) fail(503, 'Kurulum tamamlanmadı.');
upgrade();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail(405, 'Yalnızca POST.');
// JSON türü zorunlu: başka sitelerdeki formlar bu istekleri taklit edemez.
if (!str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) fail(415, 'JSON bekleniyor.');
$raw = file_get_contents('php://input', false, null, 0, MAX_SAVE * 2 + 1);
$in = strlen($raw) > MAX_SAVE * 2 ? null : json_decode($raw, true, 16);
if (!is_array($in)) fail(400, 'İstek okunamadı.');

switch ($_GET['a'] ?? '') {
  case 'ping': out(200, ['ok' => true, 'app' => 'vetegg', 'market' => ['ios' => appleReady(), 'android' => googleReady()],
    'apps' => ['ios' => setting('app_ios'), 'android' => setting('app_android')]]);

  // Ziyaret ve ilerleme bildirimi. Hesabı olmayan oyuncu da panelde bununla listelenir.
  case 'hit':
    $id = deviceId(); limit('hit', 3000, 3600); $now = time();
    $pf = in_array(str('platform'), ['ios', 'android'], true) ? str('platform') : 'diger';
    $inst = ($in['installed'] ?? false) === true ? $now : 0; $uid = maybeMe()['id'] ?? null;
    $sv = is_array($in['save'] ?? null) ? $in['save'] : null; $sum = summary($sv) + ['app' => (int)inApp(), 'detail' => detail($sv)];
    $play = ($in['site'] ?? false) === true ? 0 : 1; // tanıtım sayfasına bakan henüz oyuncu değildir
    $set = 'played=GREATEST(played,?), user_id=?, last_seen=?, installed=IF(installed=0,?,installed),' . progressSet($sum); $vals = [$play, $uid, $now, $inst, ...array_values($sum)];
    // Önce güncelleme denenir: her bildirimde ekleme denense oyuncu numaraları boşa harcanırdı.
    if (!q("UPDATE devices SET $set WHERE id=?", [...$vals, $id])->rowCount()) q('INSERT INTO devices(id,played,user_id,platform,installed,first_seen,last_seen,' . implode(',', array_keys($sum)) . ') VALUES(?,?,?,?,?,?,?' . str_repeat(',?', count($sum)) . ')
       ON DUPLICATE KEY UPDATE ' . $set, [$id, $play, $uid, $pf, $inst, $now, $now, ...array_values($sum), ...$vals]);
    $open = ($in['open'] ?? false) === true ? 1 : 0;
    $src = strtolower(str('source')); if (!preg_match('/^[a-z0-9.-]{1,80}$/D', $src)) $src = '';
    q('INSERT INTO visits(day,device,views,source,platform) VALUES(?,?,?,?,?) ON DUPLICATE KEY UPDATE views=views+?', [date('Y-m-d'), $id, $open, $src, $pf, $open]);
    if ($uid) claimGuest($id, (int)$uid);
    $d = q('SELECT num, pro_until FROM devices WHERE id=?', [$id])->fetch() ?: ['num' => 0, 'pro_until' => 0];
    out(200, ['ok' => true, 'no' => (int)$d['num'], 'gift' => (int)$d['pro_until']] + ($uid ? ['pro' => proUntil((int)$uid)] : []));

  // Misafir "her şeyi sil" dediğinde ya da hesap silinince: bu cihazın ziyaret ve ilerleme kaydı da gider.
  case 'forget':
    $id = deviceId(); limit('forget', 60, 3600); forgetDevice($id);
    out(200, ['ok' => true]);

  case 'register':
    $n = nick(); $p = newPin(); $s = save();
    limit('register', 60, 3600);
    if (findUser($n)) fail(409, 'Bu takma ad alınmış. Başka bir tane dene.');
    $code = randomCode(12); $sum = summary($in['save']);
    try {
      q('INSERT INTO users(nick_key,nick,pin,rec,save,created,seen,' . implode(',', array_keys($sum)) . ') VALUES(?,?,?,?,?,?,?' . str_repeat(',?', count($sum)) . ')',
        [nickKey($n), $n, password_hash($p, PASSWORD_DEFAULT), password_hash($code, PASSWORD_DEFAULT), $s, time(), time(), ...array_values($sum)]);
    } catch (PDOException $e) {
      if (($e->errorInfo[1] ?? 0) === 1062) fail(409, 'Bu takma ad alınmış. Başka bir tane dene.');
      throw $e;
    }
    $t = openSession((int)db()->lastInsertId());
    out(200, view(findUser($n)) + ['code' => $code] + $t);

  case 'login':
    limit('login', 60, 900);
    $u = findUser(str('nick'));
    check($u, 'pin', str('pin'), 'Takma ad veya PIN yanlış.');
    out(200, openSession((int)$u['id']) + view($u));

  case 'recover':
    limit('login', 60, 900);
    $p = newPin(); $u = findUser(str('nick'));
    check($u, 'rec', cleanCode(str('code')), 'Takma ad veya kurtarma kodu yanlış.');
    $code = randomCode(12);
    q('UPDATE users SET pin=?, rec=? WHERE id=?', [password_hash($p, PASSWORD_DEFAULT), password_hash($code, PASSWORD_DEFAULT), $u['id']]);
    q('DELETE FROM sessions WHERE user_id=?', [$u['id']]);
    out(200, openSession((int)$u['id']) + view($u) + ['code' => $code]);

  case 'me':
    $u = me();
    if ($u['seen'] < time() - 300) q('UPDATE users SET seen=? WHERE id=?', [time(), $u['id']]);
    out(200, view($u));

  case 'save':
    // rev eskiyse başka cihazda daha yeni kayıt vardır; üzerine yazılmaz.
    $u = me(); $s = save($u['save']); $sum = summary($in['save']); $rev = is_int($in['rev'] ?? null) ? $in['rev'] : 0;
    $n = q('UPDATE users SET save=?, seen=?, rev=rev+1,' . progressSet($sum) . ' WHERE id=? AND rev=?', [$s, time(), ...array_values($sum), $u['id'], $rev])->rowCount();
    if (!$n) out(409, ['ok' => false] + view(me()));
    out(200, ['ok' => true, 'rev' => $rev + 1, 'pro' => (int)$u['pro']]);

  // Uygulama içi satın alma. Uygulamanın dediğine güvenilmez; durum mağazaya sorulur. Hesap zorunlu değildir.
  // device: istatistiği kapatmamış cihaz gönderir; hesabı olmayanın satın alımı misafir kaydına yazılır.
  // move: kişi Satın al ya da Geri yükle dedi, abonelik şimdiki hesaba taşınabilir.
  case 'market':
    limit('market', 60, 3600);
    $pf = str('platform'); $ref = str('ref'); $u = maybeMe();
    if (!in_array($pf, ['ios', 'android'], true)) fail(400, 'Mağaza bilinmiyor.');
    $v = askStore($pf, $ref);
    if ($v === 'invalid') fail(400, 'Mağaza bu satın alımı tanımadı.');
    if ($v === 'down') fail(502, 'Mağazaya şu an ulaşılamıyor. Biraz sonra Geri yükle ile yine dene; ödemen kaybolmaz.');
    $dev = str('device') !== '' ? deviceId() : null; $now = time();
    if ($dev && !q('SELECT 1 FROM devices WHERE id=?', [$dev])->fetch()) q('INSERT IGNORE INTO devices(id,user_id,platform,app,installed,first_seen,last_seen,played) VALUES(?,?,?,?,?,?,?,1)', [$dev, $u['id'] ?? null, $pf, (int)inApp(), $now, $now, $now]);
    saveSub($pf, $v, $u ? (int)$u['id'] : null, ($in['move'] ?? false) === true, $dev);
    out(200, ['ok' => true, 'until' => isLive($v) ? $v['expires'] : 0] + ($u ? ['pro' => proUntil((int)$u['id'])] : []));

  case 'redeem':
    // Mağaza kuralları uygulama içinde kodla Pro açmaya izin vermez.
    if (inApp()) fail(403, 'Hediye kodu yalnızca web sitesinde kullanılır.');
    $u = me(); limit('redeem', 15, 900);
    $c = cleanCode(str('code'));
    db()->beginTransaction();
    $n = q('UPDATE codes SET used_at=?, used_nick=? WHERE code=? AND used_at=0', [time(), $u['nick'], $c])->rowCount();
    if ($n) addPro((int)$u['id'], (int)q('SELECT days FROM codes WHERE code=?', [$c])->fetchColumn());
    db()->commit();
    if (!$n) fail(403, 'Bu kod geçersiz veya daha önce kullanılmış.');
    out(200, ['ok' => true, 'pro' => (int)me()['pro']]);

  case 'logout':
    q('DELETE FROM sessions WHERE token=?', [token()]); cookie('', 1);
    out(200, ['ok' => true]);

  case 'delete':
    $u = me();
    check($u, 'pin', str('pin'), 'PIN yanlış.');
    q('UPDATE codes SET used_nick=? WHERE used_nick=?', ['(silindi)', $u['nick']]);
    q('DELETE FROM users WHERE id=?', [$u['id']]); cookie('', 1);
    out(200, ['ok' => true]);

  default: fail(404, 'Böyle bir işlem yok.');
}
