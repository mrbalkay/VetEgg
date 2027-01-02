#!/usr/bin/env bash
# VetEgg'i Hestia panelli sunucuya kurar; yeniden çalıştırınca günceller. root ile çalıştır.
#   bash hestia.sh [HESTIA_KULLANICISI] [ALAN_ADI]
# Kullanıcı verilmezse alan adının, yoksa üst alan adının sahibi kullanılır.
set -euo pipefail
export HESTIA="${HESTIA:-/usr/local/hestia}"
V="$HESTIA/bin"; DOMAIN="${2:-vetegg.balkay.net}"
SOURCE="${VETEGG_KAYNAK:-https://codeload.github.com/mrbalkay/VetEgg/tar.gz/refs/heads/claude/beautiful-archimedes-17f0qs}"
say() { printf '\n== %s\n' "$*"; }
die() { printf '\nDURDU: %s\n' "$*" >&2; exit 1; }

[ "$(id -u)" = 0 ] || die "root ile çalıştır (başına sudo yaz)."
[ -x "$V/v-add-web-domain" ] || die "Bu sunucuda Hestia bulunamadı ($V)."
OWNER="$("$V/v-search-domain-owner" "$DOMAIN" web 2>/dev/null || true)"
U="${1:-$OWNER}"; [ -n "$U" ] || U="$("$V/v-search-domain-owner" "${DOMAIN#*.}" web 2>/dev/null || true)"
[ -n "$U" ] || die "Hestia kullanıcısı bulunamadı. Komutun sonuna ekle: bash hestia.sh KULLANICI"
[ -z "$OWNER" ] || [ "$OWNER" = "$U" ] || die "$DOMAIN zaten $OWNER kullanıcısında."
id "$U" >/dev/null 2>&1 || die "$U adında bir kullanıcı yok."
ROOT="/home/$U/web/$DOMAIN/public_html"; CONF="/home/$U/conf/web/$DOMAIN"

if [ -z "$OWNER" ]; then
  say "$DOMAIN, $U kullanıcısına ekleniyor"
  "$V/v-add-web-domain" "$U" "$DOMAIN" "" yes none
fi
# Klasörde başka bir site varsa üzerine yazma (Hestia'nın örnek dosyaları dışında)
if [ ! -f "$ROOT/lib/core.php" ]; then
  other="$(find "$ROOT" -mindepth 1 -maxdepth 1 ! -name index.html ! -name robots.txt ! -name .well-known ! -name cgi-bin -printf '%f ' 2>/dev/null || true)"
  [ -z "$other" ] || die "$ROOT boş değil: $other"
fi

say "Dosyalar indiriliyor"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
curl -fsSL "$SOURCE" -o "$T/p.tgz"
mkdir "$T/x"; tar -xzf "$T/p.tgz" -C "$T/x" --strip-components=1
[ -f "$T/x/web/lib/core.php" ] || die "İndirilen paket eksik."
[ ! -f "$ROOT/lib/config.php" ] || rm "$T/x/web/setup.php"  # kurulu sitede sihirbaza gerek yok
# Dosyalar Hestia kullanıcısının olur: PHP de o kullanıcıyla çalışır
tar -C "$T/x/web" -cf - . | runuser -u "$U" -- tar -C "$ROOT" --no-same-permissions --no-overwrite-dir -xf -

say "nginx ayarı"
for f in nginx.conf_vetegg nginx.ssl.conf_vetegg; do
  sed "s#@KOK@#$ROOT#g" "$T/x/web/kurulum/hestia-nginx.conf" > "$CONF/$f"
  chown "root:$U" "$CONF/$f"; chmod 640 "$CONF/$f"
done
if ! nginx -t 2> "$T/nginx"; then
  cat "$T/nginx" >&2; rm -f "$CONF/nginx.conf_vetegg" "$CONF/nginx.ssl.conf_vetegg"
  die "nginx ayarı kabul edilmedi, geri alındı."
fi
systemctl reload nginx

if ! grep -q '"SSL": "yes"' <<<"$("$V/v-list-web-domain" "$U" "$DOMAIN" json)"; then
  say "HTTPS sertifikası alınıyor"
  if "$V/v-add-letsencrypt-domain" "$U" "$DOMAIN"; then "$V/v-add-web-domain-ssl-force" "$U" "$DOMAIN"; "$V/v-restart-web"; systemctl reload nginx
  else echo "UYARI: Sertifika alınamadı. $DOMAIN DNS kaydı bu sunucuya bakmalı; düzelince bu betiği yeniden çalıştır." >&2; fi
fi

if ! grep -qF "$ROOT/lib/cron.php" <<<"$("$V/v-list-cron-jobs" "$U" json)"; then
  say "Saatlik abonelik kontrolü ekleniyor"
  "$V/v-add-cron-job" "$U" 7 '*' '*' '*' '*' "/usr/bin/php $ROOT/lib/cron.php >/dev/null 2>&1"
fi

# Önbellek ayarı gerçekten geçerli mi?
if ! curl -sI -m 10 --resolve "$DOMAIN:443:$(hostname -I | awk '{print $1}')" "https://$DOMAIN/js/app.js" | grep -qi 'cache-control: no-cache'; then
  echo "UYARI: nginx önbellek ayarı siteye işlememiş ($CONF/nginx.ssl.conf_vetegg). Bu satırı geliştiriciye ilet." >&2
fi

if [ -f "$ROOT/lib/config.php" ]; then say "VetEgg güncel: https://$DOMAIN"; exit 0; fi

if grep -qF "\"${U}_vetegg\"" <<<"$("$V/v-list-databases" "$U" json)"; then
  PASS="(daha önce oluşturuldu; hatırlamıyorsan Hestia > DB bölümünden yeni parola ver)"
else
  say "Veritabanı oluşturuluyor"
  PASS="Vg7$(openssl rand -hex 14)"
  "$V/v-add-database" "$U" vetegg vetegg "$PASS"
fi
CODE="$(runuser -u "$U" -- php -r 'require $argv[1]."/lib/core.php"; $f=$argv[1]."/lib/setup-key.php";
  if (!is_file($f)) { file_put_contents($f, "<?php exit; // Kurulum kodu: ".dashed(randomCode(12))."\n", LOCK_EX); chmod($f, 0640); }
  preg_match("/kodu: (\S+)/", file_get_contents($f), $m); echo $m[1];' "$ROOT")"
cat <<SON

============================================================
Dosyalar hazır. Şimdi tarayıcıda aç: https://$DOMAIN/setup.php

  Kurulum kodu        : $CODE
  MySQL sunucusu      : localhost
  Port                : 3306
  Veritabanı          : ${U}_vetegg
  Kullanıcı           : ${U}_vetegg
  Parola              : $PASS

Bu bilgileri kimseyle paylaşma.
============================================================
SON
