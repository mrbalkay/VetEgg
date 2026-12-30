<?php
// VetEgg üyelik ve kayıt servisi. Tek dosya, SQLite. Gerekenler: PHP 8+, pdo_sqlite.
// Çağrı: POST api/?a=<işlem>, gövde JSON. Oturum HttpOnly çerezde tutulur.
declare(strict_types=1);
ini_set('display_errors', '0');

const SESSION_DAYS = 180;
const LOCK_AFTER = 5;          // yanlış PIN hakkı
const LOCK_SECONDS = 900;
const MAX_SAVE = 8192;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function out(int $code, array $body): never {
  http_response_code($code);
  echo json_encode($body, JSON_UNESCAPED_UNICODE);
  exit;
}
function fail(int $code, string $msg, array $more = []): never { out($code, ['ok' => false, 'msg' => $msg] + $more); }
set_exception_handler(function (Throwable $e) {
  error_log('VetEgg: ' . $e->getMessage());
  fail(500, 'Sunucuda bir sorun oldu. Biraz sonra yine dene.');
});

// Dosya adı rastgeledir: .htaccess'i tanımayan sunucularda da tahmin edilip indirilemez.
function dbFile(): string {
  $dir = getenv('VETEGG_DATA') ?: __DIR__ . '/data';
  $lock = fopen("$dir/.lock", 'c');
  if (!$lock) throw new RuntimeException("$dir yazılabilir değil");
  flock($lock, LOCK_EX);
  $file = glob("$dir/vetegg-*.sqlite")[0] ?? null;
  if (!$file) { $file = "$dir/vetegg-" . bin2hex(random_bytes(16)) . '.sqlite'; touch($file); chmod($file, 0600); }
  flock($lock, LOCK_UN);
  return $file;
}
function db(): PDO {
  static $db;
  if ($db) return $db;
  $db = new PDO('sqlite:' . dbFile(), null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
  $db->exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON');
  $db->exec('CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, nick_key TEXT UNIQUE NOT NULL, nick TEXT NOT NULL, pin TEXT NOT NULL, rec TEXT NOT NULL,
      fails INTEGER NOT NULL DEFAULT 0, locked INTEGER NOT NULL DEFAULT 0, rev INTEGER NOT NULL DEFAULT 1, save TEXT NOT NULL, saved_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS hits(k TEXT PRIMARY KEY, n INTEGER NOT NULL, reset INTEGER NOT NULL)');
  return $db;
}
function q(string $sql, array $p = []): PDOStatement {
  $s = db()->prepare($sql);
  // Sayılar sayı olarak bağlanmalı; metin bağlanırsa SQLite karşılaştırmaları yanlış çıkar.
  foreach ($p as $i => $v) $s->bindValue($i + 1, $v, is_int($v) ? PDO::PARAM_INT : PDO::PARAM_STR);
  $s->execute();
  return $s;
}

// Aynı adresten gelen istek sayısını sınırlar. IP açık yazılmaz.
function limit(string $what, int $max, int $seconds): void {
  $k = hash_hmac('sha256', $what . '|' . ($_SERVER['REMOTE_ADDR'] ?? ''), basename(dbFile()));
  q('DELETE FROM hits WHERE reset<=?', [time()]);
  q('INSERT INTO hits VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1', [$k, time() + $seconds]);
  if (q('SELECT n FROM hits WHERE k=?', [$k])->fetchColumn() > $max) fail(429, 'Çok fazla deneme yapıldı. Biraz bekleyip yine dene.');
}

$in = [];
function str(string $k): string { global $in; return is_string($in[$k] ?? null) ? trim($in[$k]) : ''; }
function nick(): string {
  $n = str('nick');
  if (!preg_match('/^[A-Za-z0-9ÇĞİÖŞÜçğıöşü_-]{3,16}$/u', $n)) fail(400, 'Takma ad 3-16 karakter olmalı; harf ve rakam kullan, boşluk bırakma.');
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
function save(): string {
  global $in;
  $s = $in['save'] ?? null;
  $t = is_array($s) && ($s['v'] ?? null) === 1 ? json_encode($s, JSON_UNESCAPED_UNICODE | JSON_PRESERVE_ZERO_FRACTION) : false;
  if ($t === false || strlen($t) > MAX_SAVE) fail(400, 'Oyun kaydı okunamadı.');
  return $t;
}
function newCode(): string {
  $abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; $c = '';
  for ($i = 0; $i < 12; $i++) $c .= $abc[random_int(0, strlen($abc) - 1)];
  return $c;
}

// Hakkı doğrulamadan önce düşer; aynı anda gönderilen denemeler sınırı aşamaz.
function verify(?array $u, string $field, string $given): bool {
  if (!$u) { password_hash('x', PASSWORD_DEFAULT); return false; } // süre farkı adın varlığını ele vermesin
  $now = time();
  $n = q('UPDATE users SET locked=CASE WHEN locked=0 AND fails+1>=? THEN ? ELSE 0 END, fails=CASE WHEN locked>0 THEN 1 ELSE fails+1 END WHERE id=? AND locked<=?',
    [LOCK_AFTER, $now + LOCK_SECONDS, $u['id'], $now])->rowCount();
  if (!$n) fail(429, 'Çok fazla yanlış deneme oldu. 15 dakika sonra yine dene.');
  if (!password_verify($given, $u[$field])) return false;
  q('UPDATE users SET fails=0, locked=0 WHERE id=?', [$u['id']]);
  return true;
}
function findUser(string $nick): ?array { return q('SELECT * FROM users WHERE nick_key=?', [nickKey($nick)])->fetch() ?: null; }

function cookie(string $v, int $exp): void {
  $https = ($_SERVER['HTTPS'] ?? 'off') !== 'off' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
  setcookie('vetegg', $v, ['expires' => $exp, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
}
function openSession(int $id): void {
  $t = bin2hex(random_bytes(32)); $exp = time() + SESSION_DAYS * 86400;
  q('DELETE FROM sessions WHERE expires<=?', [time()]);
  q('INSERT INTO sessions VALUES(?,?,?)', [hash('sha256', $t), $id, $exp]);
  cookie($t, $exp);
}
function token(): string { return hash('sha256', is_string($_COOKIE['vetegg'] ?? null) ? $_COOKIE['vetegg'] : ''); }
function me(): array {
  $u = q('SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token=? AND s.expires>?', [token(), time()])->fetch();
  if (!$u) fail(401, 'Oturumun kapandı. Yeniden giriş yap.');
  return $u;
}
function view(array $u): array { return ['ok' => true, 'nick' => $u['nick'], 'rev' => (int)$u['rev'], 'save' => json_decode($u['save'])]; }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail(405, 'Yalnızca POST.');
// JSON türü zorunlu: başka sitelerdeki formlar bu istekleri taklit edemez.
if (!str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) fail(415, 'JSON bekleniyor.');
$raw = file_get_contents('php://input', false, null, 0, MAX_SAVE * 2 + 1);
$in = strlen($raw) > MAX_SAVE * 2 ? null : json_decode($raw, true, 16);
if (!is_array($in)) fail(400, 'İstek okunamadı.');

switch ($_GET['a'] ?? '') {
  case 'ping': db(); out(200, ['ok' => true, 'app' => 'vetegg']);

  case 'register':
    $n = nick(); $p = newPin(); $s = save();
    limit('register', 60, 3600);
    $code = newCode();
    $st = q('INSERT INTO users(nick_key,nick,pin,rec,save,saved_at) VALUES(?,?,?,?,?,?) ON CONFLICT(nick_key) DO NOTHING',
      [nickKey($n), $n, password_hash($p, PASSWORD_DEFAULT), password_hash($code, PASSWORD_DEFAULT), $s, time()]);
    if (!$st->rowCount()) fail(409, 'Bu takma ad alınmış. Başka bir tane dene.');
    openSession((int)db()->lastInsertId());
    out(200, view(findUser($n)) + ['code' => $code]);

  case 'login':
    limit('login', 60, 900);
    $u = findUser(str('nick'));
    if (!verify($u, 'pin', str('pin'))) fail(403, 'Takma ad veya PIN yanlış.');
    openSession((int)$u['id']);
    out(200, view($u));

  case 'recover':
    limit('login', 60, 900);
    $p = newPin(); $u = findUser(str('nick'));
    if (!verify($u, 'rec', strtoupper(preg_replace('/[^A-Za-z0-9]/', '', str('code'))))) fail(403, 'Takma ad veya kurtarma kodu yanlış.');
    $code = newCode();
    q('UPDATE users SET pin=?, rec=? WHERE id=?', [password_hash($p, PASSWORD_DEFAULT), password_hash($code, PASSWORD_DEFAULT), $u['id']]);
    q('DELETE FROM sessions WHERE user_id=?', [$u['id']]);
    openSession((int)$u['id']);
    out(200, view($u) + ['code' => $code]);

  case 'me': out(200, view(me()));

  case 'save':
    // rev eskiyse başka cihazda daha yeni kayıt vardır; üzerine yazılmaz.
    $u = me(); $s = save();
    $n = q('UPDATE users SET save=?, saved_at=?, rev=rev+1 WHERE id=? AND rev=?', [$s, time(), $u['id'], (int)($in['rev'] ?? 0)])->rowCount();
    if (!$n) out(409, ['ok' => false] + view(me()));
    out(200, ['ok' => true, 'rev' => (int)$in['rev'] + 1]);

  case 'logout':
    q('DELETE FROM sessions WHERE token=?', [token()]); cookie('', 1);
    out(200, ['ok' => true]);

  case 'delete':
    $u = me();
    if (!verify($u, 'pin', str('pin'))) fail(403, 'PIN yanlış.');
    q('DELETE FROM users WHERE id=?', [$u['id']]); cookie('', 1);
    out(200, ['ok' => true]);

  default: fail(404, 'Böyle bir işlem yok.');
}
