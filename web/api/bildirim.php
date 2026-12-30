<?php
// Mağaza bildirimleri (yenileme, iptal, iade). İçeriğe güvenilmez: yalnızca hangi aboneliğin mağazaya yeniden sorulacağını söyler.
// Adresler yönetim panelinde, Mağaza sayfasında yazar.
declare(strict_types=1);
require __DIR__ . '/../lib/core.php';
require __DIR__ . '/../lib/market.php';
function end_(int $code): never { http_response_code($code); exit; }
set_exception_handler(function (Throwable $e) { error_log('VetEgg bildirim: ' . $e->getMessage()); end_(500); });

if (!installed()) end_(503);
if ($_SERVER['REQUEST_METHOD'] !== 'POST') end_(405);
$j = json_decode((string)file_get_contents('php://input', false, null, 0, 131072), true);
// Apple'ın adresi App Store Connect'e iş akışıyla yazılır, anahtar taşımaz. Google'ınki anahtarlıdır: jeton doğrudan sorulur.
$keyed = is_string($_GET['k'] ?? null) && hash_equals(hookKey(), $_GET['k']);
if (!$keyed && (isset($_GET['k']) || !is_array($j) || !isset($j['signedPayload']))) end_(403);
if (!is_array($j)) end_(400);
upgrade();

if (isset($j['signedPayload'])) {
  $id = (string)(jwsBody(jwsBody($j['signedPayload'])['data']['signedTransactionInfo'] ?? null)['originalTransactionId'] ?? '');
  $s = q("SELECT * FROM subs WHERE platform='ios' AND original_id=?", [$id])->fetch();
  if ($s && !$keyed && (int)$s['checked'] > time() - 20) end_(503); // art arda sorulmaz, Apple sonra yineler
  // Bilinmeyen abonelik: uygulama henüz bildirmemiştir, birazdan kendisi bildirir.
  end_(!$s || refreshSub($s) ? 200 : 503); // 503: mağaza bildirimi sonra yeniden yollar
}
$d = json_decode((string)base64_decode(is_string($j['message']['data'] ?? null) ? $j['message']['data'] : ''), true);
$t = is_array($d) && is_string($d['subscriptionNotification']['purchaseToken'] ?? null) ? $d['subscriptionNotification']['purchaseToken'] : '';
if ($t === '') end_(200); // deneme bildirimi
$v = askStore('android', $t);
if ($v === 'down') end_(503);
if (is_array($v)) saveSub('android', $v, null, false);
else q("UPDATE subs SET status='expired', renews=0, checked=? WHERE platform='android' AND token_hash=?", [time(), hash('sha256', $t)]);
end_(200);
