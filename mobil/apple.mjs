// TestFlight'tan önce App Store Connect hazırlığı: anahtarları dener, paket kimliğini gerekirse kaydeder,
// uygulama kaydının açıldığını denetler. Depo herkese açık: günlüğe anahtar ya da kimlik yazılmaz.
import { createPrivateKey, sign } from 'node:crypto';
import { appendFileSync, writeFileSync } from 'node:fs';

const { KEY = '', KEY_ID = '', ISSUER = '', TEAM = '', GITHUB_ENV, RUNNER_TEMP, ASC_ADRES = 'https://api.appstoreconnect.apple.com' } = process.env;
const ID = 'net.balkay.vetegg';
const die = m => { console.log(`::error::${m}`); process.exit(1); };
const missing = Object.entries({ APP_STORE_CONNECT_API_KEY: KEY, APP_STORE_CONNECT_KEY_ID: KEY_ID, APP_STORE_CONNECT_ISSUER_ID: ISSUER }).filter(([, v]) => !v.trim()).map(([k]) => k);
if (missing.length) die(`GitHub Secrets eksik: ${missing.join(', ')} (mobil/README.md, 4. bölüm)`);

let key; try { key = createPrivateKey(KEY.trim()); } catch { die('APP_STORE_CONNECT_API_KEY okunamadı. .p8 dosyasının tamamını, BEGIN ve END satırlarıyla yapıştır.'); }
const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'), now = Math.floor(Date.now() / 1000);
const head = `${b({ alg: 'ES256', kid: KEY_ID.trim(), typ: 'JWT' })}.${b({ iss: ISSUER.trim(), iat: now, exp: now + 600, aud: 'appstoreconnect-v1' })}`;
const jwt = `${head}.${sign('sha256', Buffer.from(head), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
async function asc(path, body) {
  const r = await fetch(ASC_ADRES + path, { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) die('App Store Connect anahtarı kabul edilmedi. Key ID, Issuer ID ve .p8 aynı anahtara ait olmalı.');
  if (r.status === 403) die(`App Store Connect izin vermedi (anahtarın rolü Admin olmalı, bekleyen sözleşme varsa onaylanmalı): ${j.errors?.[0]?.title ?? ''}`);
  if (!r.ok) die(`App Store Connect ${r.status}: ${j.errors?.[0]?.detail ?? ''}`);
  return j.data;
}

// Filtre benzer kimlikleri de getirebilir, birebir eşleşen aranır.
let bundle = (await asc(`/v1/bundleIds?filter[identifier]=${ID}&limit=200`)).find(x => x.attributes.identifier === ID);
if (!bundle) {
  bundle = await asc('/v1/bundleIds', { data: { type: 'bundleIds', attributes: { identifier: ID, name: 'VetEgg', platform: 'IOS' } } });
  console.log(`Paket kimliği kaydedildi: ${ID}`);
} else console.log(`Paket kimliği kayıtlı: ${ID}`);

const app = (await asc(`/v1/apps?filter[bundleId]=${ID}&limit=200`)).find(x => x.attributes.bundleId === ID);
if (!app) die(`App Store Connect'te uygulama kaydı yok. Uygulamalar > + > Yeni uygulama: platform iOS, ad VetEgg, dil Türkçe, paket kimliği ${ID}, SKU vetegg-ios. Sonra bu iş akışını yeniden çalıştır.`);
console.log('Uygulama kaydı bulundu.');

const team = TEAM.trim() || bundle.attributes.seedId;
if (!team) die('Takım kimliği okunamadı; IOS_TEAM_ID secret\'ını ekle.');
console.log(`::add-mask::${team}`);
if (GITHUB_ENV) { appendFileSync(GITHUB_ENV, `TEAM=${team}\n`); writeFileSync(`${RUNNER_TEMP}/AuthKey.p8`, KEY.trim() + '\n', { mode: 0o600 }); }
