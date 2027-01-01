// TestFlight'tan önce App Store Connect hazırlığı: anahtarları dener, paket kimliğini gerekirse kaydeder,
// uygulama kaydının açıldığını denetler. NOBETCI=1 ise kayıt yokken hata vermez, yalnızca sonucu yazar.
import { appendFileSync, writeFileSync } from 'node:fs';
import { ID, die, findApp, findBundle, get, keyText, post } from './asc.mjs';

const { TEAM = '', NOBETCI, GITHUB_ENV, GITHUB_OUTPUT, RUNNER_TEMP } = process.env;
const out = (k, v) => { console.log(`${k}: ${v}`); if (GITHUB_OUTPUT) appendFileSync(GITHUB_OUTPUT, `${k}=${v}\n`); };
try {
  let bundle = await findBundle();
  if (!bundle) { bundle = await post('bundleIds', { identifier: ID, name: 'VetEgg', platform: 'IOS' }); console.log(`Paket kimliği kaydedildi: ${ID}`); }
  const app = await findApp();
  if (NOBETCI) {
    out('kayit', app ? 'var' : 'yok'); out('derleme', app && (await get(`/v1/builds?filter[app]=${app.id}&limit=1`)).length ? 'var' : 'yok'); process.exit(0);
  }
  if (!app) die(`App Store Connect'te uygulama kaydı yok. Apple bunu API'ye kapalı tutuyor, bir kez elle açılır: Uygulamalar > + > Yeni uygulama: iOS, ad VetEgg, dil Türkçe, paket kimliği ${ID}, SKU vetegg-ios. Sonra Run workflow'da platform ios seçilir.`);
  console.log('Uygulama kaydı bulundu.');
  const team = TEAM.trim() || bundle.attributes.seedId;
  if (!team) die('Takım kimliği okunamadı; IOS_TEAM_ID secret\'ını ekle.');
  console.log(`::add-mask::${team}`);
  if (GITHUB_ENV) { appendFileSync(GITHUB_ENV, `TEAM=${team}\n`); writeFileSync(`${RUNNER_TEMP}/AuthKey.p8`, keyText + '\n', { mode: 0o600 }); }
} catch (e) {
  die(e.status === 403 ? `App Store Connect izin vermedi (anahtarın rolü Admin olmalı, bekleyen sözleşme varsa onaylanmalı). ${e.message}` : `App Store Connect ${e.message}`);
}
