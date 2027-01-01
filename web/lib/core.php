<?php
// Ortak sunucu kodu: ayar, veritabanı, deneme sınırı, oyun özeti.
declare(strict_types=1);
ini_set('display_errors', '0');
date_default_timezone_set('Europe/Istanbul');

const CONFIG = __DIR__ . '/config.php';
const LOCK_AFTER = 5;
const LOCK_SECONDS = 900;
const FOREVER = 4102444800; // 2100: süresiz Pro
const SCHEMA = 3; // lib/schema.php sürümü
// Üyenin Pro bitişi: kod ya da panelden verilen süre ile mağaza aboneliğinden hangisi geçse o. Tablo adı u olmalı.
const PRO_SQL = "GREATEST(u.pro_until, COALESCE((SELECT MAX(b.expires) FROM subs b WHERE b.user_id=u.id AND b.status IN ('active','grace')),0))";
const STAGE_NAMES = [0 => 'Yumurta', 1 => 'Yavru', 2 => 'Genç', 3 => 'Yetişkin'];

function installed(): bool { return is_file(CONFIG); }
function cfg(string $k): string { static $c; $c ??= require CONFIG; return (string)($c[$k] ?? ''); }

function connect(array $c): PDO {
  return new PDO("mysql:host={$c['db_host']};port={$c['db_port']};dbname={$c['db_name']};charset=utf8mb4", $c['db_user'], $c['db_pass'], [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false, PDO::MYSQL_ATTR_FOUND_ROWS => true, PDO::ATTR_TIMEOUT => 5]);
}
function db(): PDO { static $db; return $db ??= connect(require CONFIG); }
function q(string $sql, array $p = []): PDOStatement {
  $s = db()->prepare($sql);
  foreach ($p as $i => $v) $s->bindValue($i + 1, $v, is_int($v) ? PDO::PARAM_INT : ($v === null ? PDO::PARAM_NULL : PDO::PARAM_STR));
  $s->execute();
  return $s;
}
function setting(string $k): string { return (string)(q('SELECT v FROM settings WHERE k=?', [$k])->fetchColumn() ?: ''); }
function setSetting(string $k, string $v): void { q('INSERT INTO settings(k,v) VALUES(?,?) ON DUPLICATE KEY UPDATE v=?', [$k, $v, $v]); }

// Paket güncellenince eksik tabloları ekler.
function upgrade(): void {
  if ((int)setting('schema') >= SCHEMA) return;
  foreach (require __DIR__ . '/schema.php' as $sql) db()->exec($sql);
  // 3: cihaz kaydı silinirken bütün ziyaretler taranmasın
  if (!q("SHOW INDEX FROM visits WHERE Key_name='device'")->fetch()) try { db()->exec('ALTER TABLE visits ADD KEY device(device)'); } catch (PDOException $e) { if (($e->errorInfo[1] ?? 0) !== 1061) throw $e; } // 1061: aynı anda gelen başka istek ekledi
  setSetting('schema', (string)SCHEMA);
}
function proUntil(int $userId): int { return (int)q('SELECT ' . PRO_SQL . ' FROM users u WHERE u.id=?', [$userId])->fetchColumn(); }

// Aynı adresten gelen istekleri sayar. IP yerine gizli anahtarla karılmış izi tutulur.
function overLimit(string $what, int $max, int $seconds): bool {
  $k = hash_hmac('sha256', $what . '|' . ($_SERVER['REMOTE_ADDR'] ?? ''), cfg('secret'));
  if (random_int(1, 20) === 1) q('DELETE FROM hits WHERE reset_at<=?', [time()]);
  q('INSERT INTO hits(k,n,reset_at) VALUES(?,1,?) ON DUPLICATE KEY UPDATE n=IF(reset_at<=?,1,n+1), reset_at=IF(n=1,?,reset_at)', [$k, time() + $seconds, time(), time() + $seconds]);
  return q('SELECT n FROM hits WHERE k=?', [$k])->fetchColumn() > $max;
}

// PIN/parola doğrular. Hak önce düşer; aynı anda gelen denemeler sınırı aşamaz.
// Dönüş: 'ok', 'no' veya 'locked'. MySQL SET ifadelerini soldan sağa işler, sıra önemlidir.
function guarded(string $table, ?array $row, string $field, string $given): string {
  if (!$row) { password_hash('x', PASSWORD_DEFAULT); return 'no'; } // süre farkı adın varlığını ele vermesin
  $now = time();
  $n = q("UPDATE $table SET fails=IF(locked>0,1,fails+1), locked=IF(fails>=?,?,0) WHERE id=? AND locked<=?", [LOCK_AFTER, $now + LOCK_SECONDS, $row['id'], $now])->rowCount();
  if (!$n) return 'locked';
  if (!password_verify($given, $row[$field])) return 'no';
  q("UPDATE $table SET fails=0, locked=0 WHERE id=?", [$row['id']]);
  return 'ok';
}

function randomCode(int $len): string {
  $abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; $c = '';
  for ($i = 0; $i < $len; $i++) $c .= $abc[random_int(0, strlen($abc) - 1)];
  return $c;
}
function cleanCode(string $c): string { return strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $c)); }
function dashed(string $c): string { return implode('-', str_split($c, 4)); }
function isHttps(): bool { return ($_SERVER['HTTPS'] ?? 'off') !== 'off' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'; }
function h(mixed $v): string { return htmlspecialchars((string)$v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }

// Oyun kaydından paneldeki ilerleme sütunlarını çıkarır. Kayıt oyuncudan gelir, güvenilmez.
function summary(?array $s): array {
  $int = fn($v) => is_int($v) || is_float($v) ? (int)max(0, min(1e9, $v)) : 0;
  $home = ($s['phase'] ?? '') === 'home'; $g = $int($s['growth'] ?? 0);
  $name = is_string($s['name'] ?? null) ? $s['name'] : '';
  if (preg_match('/^.{0,14}/us', $name, $m)) $name = $m[0]; else $name = '';
  return ['cat' => $name, 'stage' => !$home ? 0 : ($g >= 280 ? 3 : ($g >= 100 ? 2 : 1)), 'game_day' => intdiv($int($s['clock'] ?? 0), 3) + 1,
    'cured' => $int($s['cured'] ?? 0), 'coins' => $int($s['coins'] ?? 0), 'vaccines' => is_array($s['vaccines'] ?? null) ? min(3, count($s['vaccines'])) : 0,
    'cats' => 1 + (is_array($s['den'] ?? null) ? min(3, count($s['den'])) : 0)];
}
// Gizlilik sayfasında söz verilen silme. Saatlik işte ve yönetici girişinde çalışır.
function forgetOld(): void {
  q('DELETE FROM devices WHERE last_seen<?', [time() - 365 * 86400]);
  q('DELETE FROM visits WHERE day<?', [date('Y-m-d', time() - 365 * 86400)]);
}
function addPro(int $userId, int $days): void {
  if ($days === 0) q('UPDATE users SET pro_until=? WHERE id=?', [FOREVER, $userId]);
  else q('UPDATE users SET pro_until=LEAST(?,GREATEST(pro_until,?)+?) WHERE id=?', [FOREVER, time(), $days * 86400, $userId]);
}
