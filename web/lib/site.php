<?php
declare(strict_types=1);
// Gizlilik, koşullar ve destek sayfalarının ortak çerçevesi. Üst çubuk ve oda index.html ile aynıdır (test/site.test.js denetler).
// Uygulamadan açılınca (?uygulama) yalnızca metin gösterilir: oda, oyun bağlantısı ve betik yoktur.
function inApp(): bool { return isset($_GET['uygulama']); }
function link_(string $page): string { return '/' . $page . '.php' . (inApp() ? '?uygulama=1' : ''); }
// Açılır başlık. Betik olmadan da çalışır; uygulamada hepsi açık gelir.
function soru(string $title, string $html, bool $open = false): string {
  return '<details class="kart"' . ($open || inApp() ? ' open' : '') . '><summary><h2>' . h($title) . '</h2></summary><div>' . $html . '</div></details>';
}
function site(string $id, string $title, string $desc, string $body): never {
  header("Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
  $app = inApp(); $links = '';
  foreach (['destek' => 'Destek', 'gizlilik' => 'Gizlilik', 'kosullar' => 'Koşullar'] as $p => $name) $links .= '<a href="' . link_($p) . '"' . ($p === $id ? ' aria-current="page"' : '') . ">$name</a>";
  ?><!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title><?= h($title) ?></title>
<meta name="description" content="<?= h($desc) ?>">
<link rel="icon" href="/icons/icon-192.png">
<link rel="stylesheet" href="/css/font.css">
<link rel="stylesheet" href="/site/site.css?v=28">
<?php if (!$app): ?><script type="module" src="/site/site.js?v=28"></script>
<?php endif ?></head>
<body data-sayfa="<?= h($id) ?>"<?= $app ? ' class="sade"' : '' ?>>
<?php if (!$app): ?><a class="atla" href="#sayfa">İçeriğe geç</a>
<header id="ust"><a class="marka" href="/">VetEgg</a>
<nav aria-label="Sayfalar"><?= $links ?></nav>
<button id="ses" type="button" hidden>Sesi kapat</button><a class="dugme" href="/oyun.html">Oyna</a></header>
<div id="sahne" aria-label="Kedinin odası"><div id="bos"><div id="dunya"></div><p id="soz" role="status" hidden></p><div id="is" hidden><i><b></b></i><button type="button" data-kendi>Kendiliğinden</button><button type="button" data-birak>Bırak</button></div></div></div>
<?php endif ?><main id="sayfa" tabindex="-1">
<?= $body ?>
</main>
<footer><?= $links ?></footer>
</body>
</html>
<?php exit;
}
