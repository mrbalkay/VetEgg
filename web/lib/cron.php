<?php
// Saatte bir çalışır: bildirimi kaçan abonelikleri mağazaya yeniden sorar.
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require __DIR__ . '/core.php';
require __DIR__ . '/market.php';
if (!installed()) exit("Kurulum tamamlanmadı.\n");
upgrade();
$lock = fopen(sys_get_temp_dir() . '/vetegg-cron-' . substr(hookKey(), 0, 8) . '.lock', 'c');
if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) exit("Önceki çalışma sürüyor.\n");
$now = time(); $ok = $no = 0;
foreach (q("SELECT * FROM subs WHERE status IN ('active','grace','pending') AND (expires<? OR checked<?) ORDER BY checked LIMIT 500", [$now + 3600, $now - 86400])->fetchAll() as $s) refreshSub($s) ? $ok++ : $no++;
forgetOld();
setSetting('cron_at', (string)$now);
echo date('c') . " $ok abonelik soruldu, $no abonelikte mağazaya ulaşılamadı\n";
