// App Store Connect'te uygulama kaydından sonraki her şeyi doldurur: mağaza sayfası, yaş derecesi, fiyat,
// abonelikler, ekran görüntüleri, TestFlight test grubu. Tekrar çalıştırmak güvenlidir: olanı yeniden açmaz.
// İncelemeye gönderme ayrı adımdır: gonder.mjs.
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync, readdirSync } from 'node:fs';
import { AscError, EDITABLE, call, die, findApp, get, none, one, patch, post } from './asc.mjs';

const { DERLEME_NO, GITHUB_STEP_SUMMARY, BEKLE = '1500' } = process.env, SITE = 'https://vetegg.balkay.net', BILDIRIM = `${SITE}/api/bildirim.php`, YER = 'TUR', DIL = 'tr';
const metin = JSON.parse(readFileSync(new URL('magaza/metinler.json', import.meta.url), 'utf8'));
// Apple'ın inceleme sorularının yanıtları. Aynı metin App Review sayfasındaki yanıta da yapıştırılır.
const yanit = readFileSync(new URL('magaza/apple-yanit.txt', import.meta.url), 'utf8').trim();
const report = []; let bad = 0;
async function step(name, work) {
  try { const r = await work(); report.push(`✅ ${name}${typeof r === 'string' ? `: ${r}` : ''}`); return r; }
  catch (e) { if (!(e instanceof AscError || e instanceof Todo)) console.error(e.stack?.split('\n')[1] ?? ''); bad++; report.push(`⚠️ ${name}: ${e.message.replace(/\S+@\S+/g, '(e-posta)')}`); }
  finally { console.log(report.at(-1)); }
}
class Todo extends Error {}
const md5 = file => createHash('md5').update(readFileSync(file)).digest('hex');

async function upload(file, type, relationships) { // yer ayır, parçaları yolla, onayla
  const data = readFileSync(file), fileName = file.pathname.split('/').pop(), slot = await post(type, { fileName, fileSize: data.length }, relationships);
  for (const o of slot.attributes.uploadOperations) {
    const r = await fetch(o.url, { method: o.method, headers: Object.fromEntries(o.requestHeaders.map(h => [h.name, h.value])), body: data.subarray(o.offset, o.offset + o.length) });
    if (!r.ok) throw new Todo(`görüntü yüklenemedi (${r.status})`);
  }
  await patch(type, slot.id, { uploaded: true, sourceFileChecksum: createHash('md5').update(data).digest('hex') });
  return slot;
}
const near = (points, want) => points.reduce((a, b) => Math.abs(b.attributes.customerPrice - want) < Math.abs(a.attributes.customerPrice - want) ? b : a);

const app = await findApp().catch(e => die(e.message)); if (!app) die('Uygulama kaydı yok.');
const base = `/v1/apps/${app.id}`;

await step('Uygulama bilgisi', () => patch('apps', app.id, { contentRightsDeclaration: 'DOES_NOT_USE_THIRD_PARTY_CONTENT',
  subscriptionStatusUrl: BILDIRIM, subscriptionStatusUrlVersion: 'V2', subscriptionStatusUrlForSandbox: BILDIRIM, subscriptionStatusUrlVersionForSandbox: 'V2' }));

const info = await step('Mağaza kategorisi ve adı', async () => {
  const i = (await get(`${base}/appInfos`)).find(x => EDITABLE.includes(x.attributes.state)); if (!i) throw new Todo('düzenlenebilir bilgi yok, sürüm incelemede olabilir');
  await patch('appInfos', i.id, undefined, { primaryCategory: one('appCategories', 'GAMES'), primarySubcategoryOne: one('appCategories', 'GAMES_SIMULATION'), primarySubcategoryTwo: one('appCategories', 'GAMES_FAMILY') });
  const l = (await get(`/v1/appInfos/${i.id}/appInfoLocalizations?limit=50`)).find(x => x.attributes.locale === DIL), a = { name: metin.ad, subtitle: metin.altbaslik, privacyPolicyUrl: `${SITE}/gizlilik.php` };
  l ? await patch('appInfoLocalizations', l.id, a) : await post('appInfoLocalizations', { ...a, locale: DIL }, { appInfo: one('appInfos', i.id) });
  return i;
});
// Yanıtlar oyunun içeriğine göredir: şiddet, kumar, sohbet, reklam, konum yok.
if (info?.id) await step('Yaş derecesi', async () => {
  const d = await get(`/v1/appInfos/${info.id}/ageRatingDeclaration`), a = {};
  for (const k of ['alcoholTobaccoOrDrugUseOrReferences', 'contests', 'gamblingSimulated', 'gunsOrOtherWeapons', 'medicalOrTreatmentInformation', 'profanityOrCrudeHumor', 'sexualContentGraphicAndNudity', 'sexualContentOrNudity', 'horrorOrFearThemes', 'matureOrSuggestiveThemes', 'violenceCartoonOrFantasy', 'violenceRealisticProlongedGraphicOrSadistic', 'violenceRealistic']) a[k] = 'NONE';
  for (const k of ['advertising', 'gambling', 'healthOrWellnessTopics', 'lootBox', 'messagingAndChat', 'ageAssurance', 'unrestrictedWebAccess', 'userGeneratedContent', 'parentalControls', 'datingAndRelationships', 'sharedLocation', 'socialMedia', 'socialMediaAgeRestricted']) a[k] = false;
  await patch('ageRatingDeclarations', d.id, a);
});

await step('Uygulama fiyatı', async () => {
  const old = await none(`${base}/appPriceSchedule`); if (old && (await none(`/v1/appPriceSchedules/${old.id}/manualPrices?limit=1`))?.length) return 'zaten var';
  const p = (await get(`${base}/appPricePoints?filter[territory]=${YER}&limit=200`)).find(x => +x.attributes.customerPrice === 0);
  await post('appPriceSchedules', undefined, { app: one('apps', app.id), baseTerritory: one('territories', YER), manualPrices: { data: [{ type: 'appPrices', id: '${ucretsiz}' }] } },
    [{ type: 'appPrices', id: '${ucretsiz}', attributes: { startDate: null }, relationships: { appPricePoint: one('appPricePoints', p.id) } }]);
  return 'ücretsiz';
});
await step('Satış ülkesi', async () => {
  if (await none(`${base}/appAvailabilityV2`)) return 'zaten var';
  // Apple bütün ülkeleri tek istekte ister: Türkiye açık, kalanı kapalı.
  const all = (await get('/v1/territories?limit=200')).map(t => t.id); if (!all.includes(YER)) throw new Todo('ülke listesi okunamadı');
  await post('appAvailabilities', { availableInNewTerritories: false }, { app: one('apps', app.id), territoryAvailabilities: { data: all.map(t => ({ type: 'territoryAvailabilities', id: `\${${t}}` })) } },
    all.map(t => ({ type: 'territoryAvailabilities', id: `\${${t}}`, attributes: { available: t === YER }, relationships: { territory: one('territories', t) } })));
  return 'Türkiye';
});

const version = await step('Sürüm sayfası', async () => {
  const all = await get(`${base}/appStoreVersions?filter[platform]=IOS&limit=50`); let v = all.find(x => EDITABLE.includes(x.attributes.appVersionState));
  if (!v && all.length) throw new Todo('düzenlenebilir sürüm yok');
  v ??= await post('appStoreVersions', { platform: 'IOS', versionString: '1.0' }, { app: one('apps', app.id) });
  await patch('appStoreVersions', v.id, { releaseType: 'AFTER_APPROVAL', copyright: `${new Date().getFullYear()} VetEgg` });
  const l = (await get(`/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations?limit=50`)).find(x => x.attributes.locale === DIL), a = { description: metin.aciklama.join('\n'), keywords: metin.anahtar, promotionalText: metin.tanitim, supportUrl: `${SITE}/destek.php` };
  const loc = l ? await patch('appStoreVersionLocalizations', l.id, a) : await post('appStoreVersionLocalizations', { ...a, locale: DIL }, { appStoreVersion: one('appStoreVersions', v.id) });
  return { ...v, loc: (loc ?? l).id };
});
if (version?.loc) for (const [kind, prefix] of [['APP_IPHONE_67', 'iphone'], ['APP_IPAD_PRO_3GEN_129', 'ipad']]) await step(`Ekran görüntüleri (${prefix})`, async () => {
  const files = readdirSync(new URL('magaza/', import.meta.url)).filter(f => f.startsWith(prefix)).sort();
  const set = (await get(`/v1/appStoreVersionLocalizations/${version.loc}/appScreenshotSets?limit=50`)).find(x => x.attributes.screenshotDisplayType === kind)
    ?? await post('appScreenshotSets', { screenshotDisplayType: kind }, { appStoreVersionLocalization: one('appStoreVersionLocalizations', version.loc) });
  // Depodaki dosyayla birebir aynı olanlar kalır; değişen, kaldırılan ve yüklenememiş olanlar silinip yenisi yüklenir.
  const ids = {}; let fresh = 0;
  for (const x of await get(`/v1/appScreenshotSets/${set.id}/appScreenshots?limit=50`)) {
    const { fileName: f, sourceFileChecksum: sum, assetDeliveryState: st } = x.attributes;
    if (files.includes(f) && !ids[f] && sum === md5(new URL(`magaza/${f}`, import.meta.url)) && st?.state !== 'FAILED') ids[f] = x.id;
    else await call('DELETE', `/v1/appScreenshots/${x.id}`);
  }
  for (const f of files) if (!ids[f]) { ids[f] = (await upload(new URL(`magaza/${f}`, import.meta.url), 'appScreenshots', { appScreenshotSet: one('appScreenshotSets', set.id) })).id; fresh++; }
  await call('PATCH', `/v1/appScreenshotSets/${set.id}/relationships/appScreenshots`, { data: files.map(f => ({ type: 'appScreenshots', id: ids[f] })) }); // sıra dosya adına göre
  return `${files.length} görüntü, ${fresh} yeni`;
});

// Abonelikler
const group = await step('Abonelik grubu', async () => {
  const g = (await get(`${base}/subscriptionGroups?limit=200`)).find(x => x.attributes.referenceName === 'VetEgg Pro') ?? await post('subscriptionGroups', { referenceName: 'VetEgg Pro' }, { app: one('apps', app.id) });
  if (!(await get(`/v1/subscriptionGroups/${g.id}/subscriptionGroupLocalizations?limit=50`)).some(x => x.attributes.locale === DIL)) await post('subscriptionGroupLocalizations', { name: 'VetEgg Pro', locale: DIL }, { subscriptionGroup: one('subscriptionGroups', g.id) });
  return g;
});
if (group?.id) for (const u of metin.abonelikler) {
  const sub = await step(`Abonelik ${u.kimlik}`, async () => {
    const s = (await get(`/v1/subscriptionGroups/${group.id}/subscriptions?limit=50`)).find(x => x.attributes.productId === u.kimlik)
      ?? await post('subscriptions', { productId: u.kimlik, name: u.ad, subscriptionPeriod: u.sure, groupLevel: 1, familySharable: false, reviewNote: metin.incelemeNotu }, { group: one('subscriptionGroups', group.id) });
    if (!(await get(`/v1/subscriptions/${s.id}/subscriptionLocalizations?limit=50`)).some(x => x.attributes.locale === DIL)) await post('subscriptionLocalizations', { name: u.ad, description: u.aciklama, locale: DIL }, { subscription: one('subscriptions', s.id) });
    if (s.attributes.reviewNote !== metin.incelemeNotu) await patch('subscriptions', s.id, { reviewNote: metin.incelemeNotu });
    return s;
  });
  if (!sub?.id) continue;
  await step(`${u.kimlik} satış ülkesi`, async () => {
    if (await none(`/v1/subscriptions/${sub.id}/subscriptionAvailability`)) return 'zaten var';
    await post('subscriptionAvailabilities', { availableInNewTerritories: false }, { subscription: one('subscriptions', sub.id), availableTerritories: { data: [{ type: 'territories', id: YER }] } }); return 'Türkiye';
  });
  // Var olan fiyata dokunulmaz; sonradan App Store Connect'te değiştirilen fiyat geçerli kalır.
  await step(`${u.kimlik} fiyatı`, async () => {
    if ((await get(`/v1/subscriptions/${sub.id}/prices?filter[territory]=${YER}&limit=1`)).length) return 'zaten var';
    const p = near(await get(`/v1/subscriptions/${sub.id}/pricePoints?filter[territory]=${YER}&limit=8000`), u.fiyat);
    await post('subscriptionPrices', { startDate: null }, { subscription: one('subscriptions', sub.id), territory: one('territories', YER), subscriptionPricePoint: one('subscriptionPricePoints', p.id) }); return `${p.attributes.customerPrice} TL`;
  });
  // Apple, satış yalnızca Türkiye'de açık olsa da her ülkede fiyat ister; yoksa abonelik "MISSING_METADATA" kalır ve gönderilemez.
  // Türkiye fiyatının Apple'ın hesapladığı karşılıkları girilir, satış yeri değişmez.
  await step(`${u.kimlik} diğer ülke fiyatları`, async () => {
    const all = await get(`/v1/subscriptions/${sub.id}/prices?include=territory,subscriptionPricePoint&limit=200`), has = new Set(all.map(x => x.relationships.territory.data.id));
    const base = all.find(x => x.relationships.territory.data.id === YER)?.relationships.subscriptionPricePoint.data.id; if (!base) throw new Todo('Türkiye fiyatı okunamadı');
    const todo = (await get(`/v1/subscriptionPricePoints/${base}/equalizations?include=territory&filter[planType]=UPFRONT&limit=8000`)).filter((x, i, l) => { const t = x.relationships.territory.data.id; return !has.has(t) && l.findIndex(y => y.relationships.territory.data.id === t) === i; }), n = todo.length;
    await Promise.all(Array.from({ length: 4 }, async () => { for (let p; (p = todo.pop());) await post('subscriptionPrices', { startDate: null }, { subscription: one('subscriptions', sub.id), territory: one('territories', p.relationships.territory.data.id), subscriptionPricePoint: one('subscriptionPricePoints', p.id) }); }));
    return `${has.size + n} ülke, ${n} yeni`;
  });
  await step(`${u.kimlik} inceleme görüntüsü`, async () => {
    const file = new URL('magaza/pro.jpg', import.meta.url), old = await none(`/v1/subscriptions/${sub.id}/appStoreReviewScreenshot`);
    if (old?.attributes.sourceFileChecksum === md5(file) && old.attributes.assetDeliveryState?.state !== 'FAILED') return 'zaten var';
    if (old) await call('DELETE', `/v1/subscriptionAppStoreReviewScreenshots/${old.id}`);
    await upload(file, 'subscriptionAppStoreReviewScreenshots', { subscription: one('subscriptions', sub.id) });
  });
}

// Hesap sahibinin iletişim bilgisi App Store Connect'ten okunur, hiçbir yere yazılmaz.
const owner = (await get('/v1/users?filter[roles]=ACCOUNT_HOLDER&limit=1').catch(() => []))[0]?.attributes;
await step('İnceleme iletişimi', async () => {
  if (!version?.id) throw new Todo('sürüm yok'); const old = await none(`/v1/appStoreVersions/${version.id}/appStoreReviewDetail`); let c = null;
  if (old?.attributes.contactPhone) { if (old.attributes.notes?.trim() !== yanit) await patch('appStoreReviewDetails', old.id, { notes: yanit }); return 'zaten var, notlar güncel'; }
  for (const a of await get('/v1/apps?limit=50')) { if (a.id === app.id) continue; const d = (await none(`/v1/apps/${a.id}/betaAppReviewDetail`))?.attributes; if (d?.contactPhone && d.contactEmail) { c = d; break; } }
  const a = { contactFirstName: c?.contactFirstName ?? owner?.firstName, contactLastName: c?.contactLastName ?? owner?.lastName, contactEmail: c?.contactEmail ?? owner?.username, ...(c && { contactPhone: c.contactPhone }), demoAccountRequired: false, notes: yanit };
  old ? await patch('appStoreReviewDetails', old.id, a) : await post('appStoreReviewDetails', a, { appStoreVersion: one('appStoreVersions', version.id) });
  if (!c) throw new Todo('telefon numarası bulunamadı, inceleme öncesi girilmeli'); return 'diğer uygulamadaki bilgiler kullanıldı';
});

// TestFlight
await step('TestFlight test grubu', async () => {
  const g = (await get(`${base}/betaGroups?limit=200`)).find(x => x.attributes.isInternalGroup) ?? await post('betaGroups', { name: 'VetEgg ekibi', isInternalGroup: true, hasAccessToAllBuilds: true, feedbackEnabled: true }, { app: one('apps', app.id) });
  if (!(await get(`${base}/betaAppLocalizations?limit=50`)).some(x => x.attributes.locale === DIL && x.attributes.description)) {
    const l = (await get(`${base}/betaAppLocalizations?limit=50`)).find(x => x.attributes.locale === DIL), a = { description: metin.tanitim, privacyPolicyUrl: `${SITE}/gizlilik.php`, ...(owner && { feedbackEmail: owner.username }) };
    l ? await patch('betaAppLocalizations', l.id, a) : await post('betaAppLocalizations', { ...a, locale: DIL }, { app: one('apps', app.id) });
  }
  if (!owner) throw new Todo('hesap sahibi okunamadı, test kullanıcısı eklenemedi');
  if ((await get(`/v1/betaTesters?filter[betaGroups]=${g.id}&limit=200`)).some(x => x.attributes.email?.toLowerCase() === owner.username.toLowerCase())) return 'hesap sahibi zaten ekli';
  const known = (await get(`/v1/betaTesters?filter[email]=${encodeURIComponent(owner.username)}&limit=1`))[0]; // başka uygulamada test kullanıcısı olabilir
  if (known) await call('POST', `/v1/betaGroups/${g.id}/relationships/betaTesters`, { data: [{ type: 'betaTesters', id: known.id }] });
  else await post('betaTesters', { email: owner.username, firstName: owner.firstName, lastName: owner.lastName }, { betaGroups: { data: [{ type: 'betaGroups', id: g.id }] } }); return 'hesap sahibi eklendi';
});
if (DERLEME_NO) await step(`Derleme ${DERLEME_NO}`, async () => { // Apple'ın işlemesi 5-20 dakika sürebilir
  for (const end = Date.now() + BEKLE * 1000; ;) {
    const b = (await get(`/v1/builds?filter[app]=${app.id}&filter[version]=${DERLEME_NO}&limit=1`))[0], st = b?.attributes.processingState;
    if (st === 'VALID') { if (version?.id) await patch('appStoreVersions', version.id, undefined, { build: one('builds', b.id) }); return 'TestFlight\'ta hazır'; }
    if (st === 'FAILED' || st === 'INVALID') throw new Todo(`Apple derlemeyi kabul etmedi (${st})`);
    if (Date.now() > end) throw new Todo('Apple hâlâ işliyor, bitince TestFlight\'a kendiliğinden düşer'); await new Promise(ok => setTimeout(ok, 30000));
  }
});
if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `## App Store Connect\n\n${report.map(r => `- ${r}`).join('\n')}\n`);
console.log(bad ? `::warning::${bad} adım tamamlanmadı, ayrıntı yukarıda.` : 'Hepsi tamam.');
