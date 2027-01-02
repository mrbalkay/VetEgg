<?php
// VetEgg kurulumu. Bir kez çalışır; bitince kendini siler ve ayar dosyası varken açılmaz.
declare(strict_types=1);
require __DIR__ . '/lib/core.php';
header('Cache-Control: no-store'); header('X-Frame-Options: DENY'); header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; style-src 'self'; font-src 'self'; form-action 'self'; base-uri 'none'");

const KEY_FILE = __DIR__ . '/lib/setup-key.php';
$done = false; $removed = false; $err = [];
$need = [
  'PHP 8.1 veya üstü (şu an ' . PHP_VERSION . ')' => PHP_VERSION_ID >= 80100,
  'PHP pdo_mysql eklentisi' => extension_loaded('pdo_mysql'),
  'lib klasörüne yazma izni' => installed() || is_writable(__DIR__ . '/lib'),
];
$ready = !in_array(false, $need, true);
$f = ['db_host' => '127.0.0.1', 'db_port' => '3306', 'db_name' => 'vetegg', 'db_user' => 'vetegg', 'admin' => '', 'owner' => '', 'contact' => ''];
foreach ($f as $k => $v) if (is_string($_POST[$k] ?? null)) $f[$k] = trim($_POST[$k]);

if (!installed() && $ready) {
  // Siteyi senden önce bulan biri kurulumu ele geçiremesin: kod yalnızca sunucudan okunur.
  if (!is_file(KEY_FILE)) { file_put_contents(KEY_FILE, "<?php exit; // Kurulum kodu: " . dashed(randomCode(12)) . "\n", LOCK_EX); @chmod(KEY_FILE, 0640); }
  preg_match('/kodu: (\S+)/', (string)file_get_contents(KEY_FILE), $m);
  $key = cleanCode($m[1] ?? '');

  if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $s = fn(string $k) => is_string($_POST[$k] ?? null) ? $_POST[$k] : '';
    if ($key === '' || !hash_equals($key, cleanCode($s('key')))) { sleep(1); $err[] = 'Kurulum kodu yanlış.'; }
    if (!preg_match('/^[A-Za-z0-9._-]{3,40}$/D', $f['admin'])) $err[] = 'Yönetici adı 3-40 karakter olmalı; harf, rakam, nokta ve tire kullan.';
    if (strlen($s('pass')) < 12) $err[] = 'Yönetici parolası en az 12 karakter olmalı.';
    if ($s('pass') !== $s('pass2')) $err[] = 'Parolalar aynı değil.';
    if (!filter_var($f['contact'], FILTER_VALIDATE_EMAIL)) $err[] = 'İletişim e-postasını kontrol et.';
    if ($f['owner'] === '' || strlen($f['owner']) > 200) $err[] = 'Site sahibinin adını yaz.';
    if (!preg_match('/^[A-Za-z0-9.:_-]+$/D', $f['db_host']) || !preg_match('/^[A-Za-z0-9_$-]+$/D', $f['db_name']) || !ctype_digit($f['db_port'])) $err[] = 'Veritabanı adresi, portu veya adı geçersiz.';
    if (!$err) {
      $c = ['db_host' => $f['db_host'], 'db_port' => $f['db_port'], 'db_name' => $f['db_name'], 'db_user' => $f['db_user'], 'db_pass' => $s('db_pass'), 'secret' => bin2hex(random_bytes(32))];
      try {
        $db = connect($c);
        foreach (require __DIR__ . '/lib/schema.php' as $sql) $db->exec($sql);
        $hash = password_hash($s('pass'), PASSWORD_DEFAULT);
        $db->prepare('INSERT INTO admins(name,pass) VALUES(?,?) ON DUPLICATE KEY UPDATE pass=?, fails=0, locked=0')->execute([$f['admin'], $hash, $hash]);
        foreach (['owner', 'contact'] as $k) $db->prepare('INSERT INTO settings(k,v) VALUES(?,?) ON DUPLICATE KEY UPDATE v=?')->execute([$k, $f[$k], $f[$k]]);
        $db->prepare('INSERT INTO settings(k,v) VALUES(?,?) ON DUPLICATE KEY UPDATE v=?')->execute(['schema', SCHEMA, SCHEMA]);
        $tmp = CONFIG . '.tmp';
        if (file_put_contents($tmp, "<?php\nreturn " . var_export($c, true) . ";\n", LOCK_EX) === false) throw new RuntimeException('Ayar dosyası yazılamadı.');
        chmod($tmp, 0640); rename($tmp, CONFIG);
        @unlink(KEY_FILE); $removed = @unlink(__FILE__); $done = true;
      } catch (PDOException $e) {
        error_log('VetEgg kurulum: ' . $e->getMessage());
        $err[] = match ((int)($e->errorInfo[1] ?? $e->getCode())) {
          1045, 1698 => 'MySQL kullanıcı adı veya parolası yanlış.',
          1044, 1142 => 'Bu MySQL kullanıcısının veritabanında yetkisi yok.',
          1049 => 'Bu adda bir veritabanı yok. Önce veritabanını oluştur.',
          2002, 2003, 2005 => 'MySQL sunucusuna ulaşılamadı. Adresi ve portu kontrol et.',
          default => 'Veritabanı hatası: ' . $e->getMessage(),
        };
      } catch (Throwable $e) { $err[] = $e->getMessage(); }
    }
  }
} elseif (installed()) http_response_code(403);

function input(string $id, string $label, string $attrs = '', string $help = ''): void {
  global $f;
  echo '<label for="' . $id . '">' . h($label) . '</label><input id="' . $id . '" name="' . $id . '" required ' . $attrs . ' value="' . h($f[$id] ?? '') . '">' . ($help ? '<small>' . h($help) . '</small>' : '');
}
?><!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>VetEgg kurulumu</title><link rel="stylesheet" href="/vetx/style.css"></head>
<body><main class="narrow"><h1>VetEgg kurulumu</h1>
<?php if ($done): ?>
  <p class="ok">Kurulum tamamlandı.</p>
  <p><?= $removed ? 'setup.php güvenlik için silindi.' : 'setup.php silinemedi. Artık çalışmaz, ama sunucudan elle silmen iyi olur.' ?></p>
  <p><a class="btn" href="/vetx/">Yönetim paneline gir</a> <a class="btn plain" href="/oyun.html">Oyunu aç</a></p>
<?php elseif (installed()): ?>
  <p>Kurulum zaten yapılmış. Bu sayfa artık çalışmaz; setup.php dosyasını silebilirsin.</p>
<?php else: ?>
  <ul class="checks"><?php foreach ($need as $t => $ok) echo '<li>' . ($ok ? '<b class="yes">Tamam</b> ' : '<b class="no">Eksik</b> ') . h($t) . '</li>'; ?></ul>
  <?php if (!$ready): ?>
    <p>Eksikleri giderip sayfayı yenile. Yazma izni için sunucuda:</p><pre>sudo chown -R www-data:www-data <?= h(__DIR__ . '/lib') ?></pre>
  <?php else: foreach ($err as $e) echo '<p class="err" role="alert">' . h($e) . '</p>'; ?>
  <form method="post" class="form">
    <h2>Kurulum kodu</h2><p>Sunucunun sahibi olduğunu doğrulamak için bu komutun gösterdiği kodu yaz:</p><pre>sudo cat <?= h(KEY_FILE) ?></pre>
    <?php input('key', 'Kod', 'autocomplete="off"') ?>
    <h2>MySQL</h2>
    <?php input('db_host', 'Sunucu'); input('db_port', 'Port', 'inputmode="numeric"'); input('db_name', 'Veritabanı adı'); input('db_user', 'Kullanıcı'); ?>
    <label for="db_pass">Parola</label><input id="db_pass" name="db_pass" type="password" autocomplete="off">
    <h2>Yönetici</h2>
    <?php input('admin', 'Yönetici adı', 'autocomplete="username"'); input('pass', 'Parola', 'type="password" minlength="12" autocomplete="new-password"', 'En az 12 karakter'); input('pass2', 'Parola, yeniden', 'type="password" minlength="12" autocomplete="new-password"'); ?>
    <h2>Gizlilik sayfası</h2>
    <?php input('owner', 'Site sahibi', '', 'Kişi veya şirket adı. Herkese açık gizlilik sayfasında görünür.'); input('contact', 'İletişim e-postası', 'type="email"', 'Herkese açık gizlilik sayfasında görünür.'); ?>
    <button class="btn">Kur</button>
  </form>
<?php endif; endif ?></main></body></html>
