<?php
// App Store ve Google Play abonelikleri. Pro'yu yalnızca mağazanın kendi yanıtı açar.
declare(strict_types=1);

const MARKET_KEYS = __DIR__ . '/market-keys.php'; // panelden yazılır, yedeğe ve pakete girmez
const APP_ID = 'net.balkay.vetegg';
const PRODUCTS = ['vetegg_pro_aylik' => 'Aylık', 'vetegg_pro_yillik' => 'Yıllık'];

function marketKeys(): array {
  if (!is_file(MARKET_KEYS)) return [];
  $k = require MARKET_KEYS;
  return is_array($k) ? $k : [];
}
function saveMarketKeys(array $k): void {
  $tmp = __DIR__ . '/market-keys.' . bin2hex(random_bytes(6)) . '.tmp.php';
  $mask = umask(0137);
  $ok = file_put_contents($tmp, "<?php\nreturn " . var_export($k, true) . ";\n", LOCK_EX);
  umask($mask);
  if ($ok === false || !rename($tmp, MARKET_KEYS)) { @unlink($tmp); throw new RuntimeException('lib klasörüne yazılamadı.'); }
  if (function_exists('opcache_invalidate')) @opcache_invalidate(MARKET_KEYS, true);
}
function appleReady(): bool { return isset(marketKeys()['apple']); }
function googleReady(): bool { return isset(marketKeys()['google']); }

function b64u(string $s): string { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }
// Dönüş: [HTTP kodu, çözülmüş JSON]. Bağlantı kurulamazsa kod 0.
function http(string $method, string $url, array $headers, string $body = ''): array {
  $fake = cfg('market_test'); // yalnızca testlerde: mağaza yerine geçen yerel sunucu
  if ($fake !== '') $url = $fake . '/' . substr($url, 8);
  $c = stream_context_create(['http' => ['method' => $method, 'header' => $headers, 'content' => $body, 'timeout' => 12, 'ignore_errors' => true, 'follow_location' => 0]]);
  $r = @file_get_contents($url, false, $c);
  $code = $r !== false && preg_match('#^HTTP/\S+ (\d+)#', $http_response_header[0] ?? '', $m) ? (int)$m[1] : 0;
  $j = $r !== false ? json_decode($r, true) : null;
  return [$code, is_array($j) ? $j : []];
}
// İmzalı metnin gövdesi. İmza denetlenmez: ya doğrudan mağazadan gelmiştir ya da yalnızca hangi aboneliğin sorulacağını söyler.
function jwsBody(mixed $t): array {
  $p = is_string($t) ? explode('.', $t) : [];
  $j = count($p) === 3 ? json_decode((string)base64_decode(strtr($p[1], '-_', '+/')), true) : null;
  return is_array($j) ? $j : [];
}
function isLive(array $v): bool { return in_array($v['status'], ['active', 'grace'], true) && $v['expires'] > time(); }

// Aboneliği mağazaya sorar. Dönüş: bilgi dizisi, 'invalid' (mağaza tanımıyor) veya 'down' (şimdi sorulamadı).
function askStore(string $platform, string $ref): array|string { return $platform === 'ios' ? askApple($ref) : askGoogle($ref); }

function appleJwt(array $k): ?string {
  $head = b64u(json_encode(['alg' => 'ES256', 'kid' => $k['key_id'], 'typ' => 'JWT'])) . '.'
    . b64u(json_encode(['iss' => $k['issuer'], 'iat' => time(), 'exp' => time() + 1200, 'aud' => 'appstoreconnect-v1', 'bid' => APP_ID]));
  if (!@openssl_sign($head, $der, $k['key'], OPENSSL_ALGO_SHA256)) return null;
  // OpenSSL'in DER imzası, JWT'nin istediği 64 baytlık r||s biçimine çevrilir.
  $at = 2; $sig = '';
  for ($i = 0; $i < 2; $i++) { $n = ord($der[$at + 1]); $sig .= str_pad(ltrim(substr($der, $at + 2, $n), "\0"), 32, "\0", STR_PAD_LEFT); $at += 2 + $n; }
  return $head . '.' . b64u($sig);
}
function askApple(string $id): array|string {
  if (!preg_match('/^\d{1,40}$/D', $id)) return 'invalid';
  $k = marketKeys()['apple'] ?? null; $jwt = $k ? appleJwt($k) : null;
  if ($jwt === null) return 'down';
  $seen = [];
  // TestFlight ve Apple incelemesi deneme (sandbox) ortamında alır; gerçek ortam tanımazsa oraya da sorulur.
  foreach (['api.storekit.itunes.apple.com' => 0, 'api.storekit-sandbox.itunes.apple.com' => 1] as $host => $sandbox) {
    [$code, $j] = http('GET', "https://$host/inApps/v1/subscriptions/$id", ["Authorization: Bearer $jwt"]);
    $seen[] = $code;
    if ($code === 200) return parseApple($j, $sandbox);
    // Uygulama daha yayımlanmadıysa gerçek ortam 401 verir.
    if (!in_array($code, [400, 401, 404], true)) break;
  }
  if ($seen[count($seen) - 1] === 404 || $seen[count($seen) - 1] === 400) return 'invalid';
  error_log('VetEgg: App Store yanıtı ' . implode(', ', $seen));
  return 'down';
}
function parseApple(array $j, int $sandbox): array|string {
  if (($j['bundleId'] ?? '') !== APP_ID) return 'invalid';
  $best = null;
  foreach ((array)($j['data'] ?? []) as $g) foreach ((array)($g['lastTransactions'] ?? []) as $t) {
    $i = jwsBody($t['signedTransactionInfo'] ?? null); $r = jwsBody($t['signedRenewalInfo'] ?? null);
    if (!isset(PRODUCTS[$i['productId'] ?? ''])) continue;
    // 1 etkin, 2 bitti, 3 ödeme yeniden deneniyor, 4 ek süre, 5 iade
    $st = isset($i['revocationDate']) ? 'refunded' : ([1 => 'active', 4 => 'grace', 5 => 'refunded'][$t['status'] ?? 0] ?? 'expired');
    $exp = $st === 'grace' && isset($r['gracePeriodExpiresDate']) ? $r['gracePeriodExpiresDate'] : ($i['expiresDate'] ?? 0);
    $v = ['original_id' => (string)($t['originalTransactionId'] ?? $i['originalTransactionId'] ?? ''), 'product' => $i['productId'], 'status' => $st, 'expires' => intdiv((int)$exp, 1000),
      'renews' => (int)(($r['autoRenewStatus'] ?? 0) === 1), 'sandbox' => $sandbox, 'token' => '', 'linked' => ''];
    if ($v['original_id'] !== '' && (!$best || [isLive($v), $v['expires']] > [isLive($best), $best['expires']])) $best = $v;
  }
  return $best ?? 'invalid';
}

function googleToken(array $k): ?string {
  $c = json_decode(setting('google_token'), true); $who = hash('sha256', $k['client_email'] . $k['private_key']);
  if (is_array($c) && ($c['who'] ?? '') === $who && ($c['exp'] ?? 0) > time() + 60) return $c['t'];
  $aud = 'https://oauth2.googleapis.com/token';
  $head = b64u(json_encode(['alg' => 'RS256', 'typ' => 'JWT'])) . '.' . b64u(json_encode(['iss' => $k['client_email'], 'scope' => 'https://www.googleapis.com/auth/androidpublisher', 'aud' => $aud, 'iat' => time(), 'exp' => time() + 3600]));
  if (!@openssl_sign($head, $sig, $k['private_key'], OPENSSL_ALGO_SHA256)) return null;
  [$code, $j] = http('POST', $aud, ['Content-Type: application/x-www-form-urlencoded'], http_build_query(['grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer', 'assertion' => $head . '.' . b64u($sig)]));
  if ($code !== 200 || !is_string($j['access_token'] ?? null)) { error_log("VetEgg: Google anahtarı kabul edilmedi ($code)"); return null; }
  setSetting('google_token', json_encode(['who' => $who, 't' => $j['access_token'], 'exp' => time() + (int)($j['expires_in'] ?? 3600)]));
  return $j['access_token'];
}
const PLAY = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/' . APP_ID . '/purchases/';
function askGoogle(string $token): array|string {
  if (!preg_match('/^[A-Za-z0-9._:-]{10,2000}$/D', $token)) return 'invalid';
  $k = marketKeys()['google'] ?? null; $a = $k ? googleToken($k) : null;
  if ($a === null) return 'down';
  [$code, $j] = http('GET', PLAY . 'subscriptionsv2/tokens/' . rawurlencode($token), ["Authorization: Bearer $a"]);
  if (in_array($code, [400, 404, 410], true)) return 'invalid';
  if ($code !== 200) { error_log("VetEgg: Google Play yanıtı $code"); return 'down'; }
  $v = parseGoogle($j, $token);
  // Onaylanmayan satın alımı Google üç gün içinde iade eder.
  if (is_array($v) && isLive($v) && ($j['acknowledgementState'] ?? '') === 'ACKNOWLEDGEMENT_STATE_PENDING')
    http('POST', PLAY . 'subscriptions/' . $v['product'] . '/tokens/' . rawurlencode($token) . ':acknowledge', ["Authorization: Bearer $a", 'Content-Type: application/json'], '{}');
  return $v;
}
function parseGoogle(array $j, string $token): array|string {
  $best = null;
  foreach ((array)($j['lineItems'] ?? []) as $l) if (isset(PRODUCTS[$l['productId'] ?? '']) && (!$best || strtotime($l['expiryTime'] ?? '') > strtotime($best['expiryTime'] ?? ''))) $best = $l;
  if (!$best) return 'invalid';
  $order = (string)($j['latestOrderId'] ?? '');
  return ['original_id' => $order !== '' ? preg_replace('/\.\.\d+$/', '', $order) : 't:' . hash('sha256', $token), 'product' => $best['productId'],
    // İptal edilen abonelik ödenen dönemin sonuna kadar geçerlidir.
    'status' => ['SUBSCRIPTION_STATE_ACTIVE' => 'active', 'SUBSCRIPTION_STATE_CANCELED' => 'active', 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD' => 'grace', 'SUBSCRIPTION_STATE_PENDING' => 'pending'][$j['subscriptionState'] ?? ''] ?? 'expired',
    'expires' => (int)strtotime($best['expiryTime'] ?? ''), 'renews' => (int)($best['autoRenewingPlan']['autoRenewEnabled'] ?? false), 'sandbox' => (int)isset($j['testPurchase']),
    'token' => $token, 'linked' => (string)($j['linkedPurchaseToken'] ?? '')];
}

// Aboneliği yazar. Sahipsizse hesaba bağlar; başka hesaptaysa yalnızca $move ile taşır.
// $device: satın alan cihazın kaydı; hesabı olmayanın aboneliği panelde bununla bulunur.
function saveSub(string $platform, array $v, ?int $userId, bool $move, ?string $device = null): void {
  $hash = $v['token'] !== '' ? hash('sha256', $v['token']) : ''; $now = time();
  $old = $v['linked'] !== '' ? hash('sha256', $v['linked']) : '';
  // Google'da yeniden abone olunca yeni jeton gelir: sahibi eskisinden devralınır, eskisi kapanır.
  if ($old !== '') {
    $was = q('SELECT user_id, device FROM subs WHERE platform=? AND token_hash=?', [$platform, $old])->fetch() ?: [];
    $userId ??= $was['user_id'] ?? null; $device ??= $was['device'] ?? null;
    if (isLive($v)) q("UPDATE subs SET status='expired', renews=0 WHERE platform=? AND token_hash=? AND original_id<>?", [$platform, $old, $v['original_id']]);
  }
  q('INSERT INTO subs(user_id,platform,original_id,product,status,expires,renews,sandbox,token_hash,token,created,checked,device) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)
     ON DUPLICATE KEY UPDATE user_id=' . ($move ? 'COALESCE(?,user_id)' : 'COALESCE(user_id,?)') . ', product=?, status=?, expires=?, renews=?, sandbox=?, token_hash=?, token=?, checked=?, device=' . ($move ? 'COALESCE(?,device)' : 'COALESCE(device,?)'),
    [$userId, $platform, $v['original_id'], $v['product'], $v['status'], $v['expires'], $v['renews'], $v['sandbox'], $hash, $v['token'], $now, $now, $device,
     $userId, $v['product'], $v['status'], $v['expires'], $v['renews'], $v['sandbox'], $hash, $v['token'], $now, $device]);
}
// Kayıtlı aboneliği yeniden sorar. Mağazaya ulaşılamazsa kayıt değişmez ve false döner.
function refreshSub(array $s): bool {
  $v = askStore($s['platform'], $s['platform'] === 'ios' ? $s['original_id'] : $s['token']);
  if ($v === 'down') return false;
  if ($v === 'invalid') q("UPDATE subs SET status='expired', renews=0, checked=? WHERE id=?", [time(), $s['id']]);
  else saveSub($s['platform'], $v, null, false);
  return true;
}
// Mağaza bildirim adresini yalnızca mağaza bilsin diye eklenen anahtar.
function hookKey(): string { return substr(hash_hmac('sha256', 'magaza-bildirimi', cfg('secret')), 0, 32); }
