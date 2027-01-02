// Uygulamayı Apple'ın incelemesine gönderir: sürüm, abonelik grubu ve iki abonelik tek gönderimde birlikte gider.
// Eksik varsa göndermez, neyin eksik olduğunu yazar. Tekrar çalıştırmak güvenlidir: yarım kalan gönderimi tamamlar, gönderilmişi yeniden göndermez.
// KIP=durum yalnızca durumu okur, KIP=nobet reddedilmiş sürümü kendiliğinden yeniden göndermez.
import { appendFileSync } from 'node:fs';
import { EDITABLE, die, findApp, get, one, patch, post } from './asc.mjs';

const { KIP = '', GITHUB_OUTPUT, GITHUB_STEP_SUMMARY, VETEGG_SITE: SITE = 'https://vetegg.balkay.net' } = process.env;
const DONE = ['ACCEPTED', 'APPROVED'], WAITS = ['WAITING_FOR_REVIEW', 'IN_REVIEW', 'ACCEPTED', 'PENDING_APPLE_RELEASE', 'PENDING_DEVELOPER_RELEASE', 'PROCESSING_FOR_DISTRIBUTION', 'WAITING_FOR_EXPORT_COMPLIANCE'];
// durum: eksik, gonderildi, incelemede, yayinda, ret
function end(durum, lines = []) {
  const t = [`App Store: ${durum}`, ...lines.map(l => `- ${l}`)].join('\n'); console.log(t);
  if (GITHUB_OUTPUT) appendFileSync(GITHUB_OUTPUT, `durum=${durum}\n`);
  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `## ${t}\n`);
  if (['eksik', 'ret'].includes(durum) && !KIP) { console.log('::error::İncelemeye gönderilmedi, nedeni yukarıda.'); process.exit(1); }
  process.exit(0);
}
// Sunucu hazır değilse inceleyen kişi Pro'yu satın alamaz, başvuru reddedilir.
async function site() {
  const bad = [], t = { signal: AbortSignal.timeout(20000) };
  try {
    const r = await (await fetch(`${SITE}/api/?a=ping`, { ...t, method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).json();
    if (r.market?.ios !== true) bad.push('Sunucuda App Store satışı kapalı: vetx paneli, Mağaza sayfasına In-App Purchase anahtarı girilmeli.');
  } catch { bad.push(`${SITE} yanıt vermiyor.`); }
  for (const f of ['destek.php', 'gizlilik.php', 'kosullar.php']) if (!(await fetch(`${SITE}/${f}`, t).catch(() => null))?.ok) bad.push(`${f} sayfası sitede yok: site güncellenmeli.`);
  return bad;
}
// Apple neyin eksik olduğunu söylemez; parçaların durumu yazılır ki eksik olan bulunsun.
async function parts(id) {
  const q = async (name, path, f) => { try { const d = await get(`/v1/subscriptions/${id}/${path}`); return `${name}: ${f(d)}`; } catch (e) { return `${name}: ${e.status === 404 ? 'yok' : e.message}`; } };
  const st = l => l.map(x => `${x.attributes.locale ?? ''} ${x.attributes.state ?? '?'}`.trim()).join(', ') || 'yok';
  return (await Promise.all([q('metin', 'subscriptionLocalizations?limit=50', st), q('taslak', 'versions?limit=50', st), q('fiyat', 'prices?limit=200', l => `${l.length} ülke`),
    q('görüntü', 'appStoreReviewScreenshot', d => `${d.attributes.assetDeliveryState?.state} ${(d.attributes.assetDeliveryState?.errors ?? []).map(e => e.code).join()}`.trim()), q('satış yeri', 'subscriptionAvailability', () => 'var'),
  ])).join('; ');
}
try {
  const app = await findApp(); if (!app) end('eksik', ['Uygulama kaydı yok.']);
  const versions = await get(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=50`), state = v => v.attributes.appVersionState;
  const v = versions.find(x => EDITABLE.includes(state(x)));
  if (versions.some(x => WAITS.includes(state(x)))) end('incelemede');
  const live = versions.some(x => state(x) === 'READY_FOR_DISTRIBUTION');
  if (KIP === 'durum' && live) end('yayinda');
  if (!v) end(live ? 'yayinda' : 'eksik', live ? [] : ['Gönderilecek sürüm sayfası yok.']);
  if (KIP && ['REJECTED', 'METADATA_REJECTED', 'DEVELOPER_REJECTED', 'INVALID_BINARY'].includes(state(v))) end('ret', ['Ayrıntı App Store Connect, App Review sayfasında. Düzelttikten sonra platform "gonder" ile yeniden gönderilir.']);
  if (KIP === 'durum') end('eksik');

  const bad = await site(), items = [['appStoreVersion', 'appStoreVersions', v.id]];
  const build = await get(`/v1/appStoreVersions/${v.id}/build`).catch(() => null);
  const last = (await get(`/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=1`))[0];
  if (build?.attributes.processingState !== 'VALID') bad.push('Sürüm sayfasına hazır bir derleme bağlı değil.');
  else if (last && last.id !== build.id) bad.push('Sürüm sayfasında eski derleme bağlı: platform "ios" ya da "magaza" yeniden çalıştırılmalı.');
  const group = (await get(`/v1/apps/${app.id}/subscriptionGroups?limit=200`)).find(x => x.attributes.referenceName === 'VetEgg Pro');
  const subs = group ? (await get(`/v1/subscriptionGroups/${group.id}/subscriptions?limit=50`)).filter(x => x.attributes.productId.startsWith('vetegg_pro_')) : [];
  if (subs.length !== 2) bad.push('İki abonelik App Store Connect\'te bulunamadı.');
  // Onaylı olmayan her aboneliğin ve grubun taslak sürümü gönderime eklenir.
  const draft = async (path, kind, type, name) => {
    const all = await get(`${path}/versions?limit=50`), d = all.find(x => !DONE.includes(x.attributes.state) && x.attributes.state !== 'REPLACED_WITH_NEW_VERSION');
    if (d) items.push([kind, type, d.id]); else if (!all.some(x => DONE.includes(x.attributes.state))) bad.push(`${name}: gönderilecek taslak yok.`);
  };
  for (const s of subs) {
    if (s.attributes.state === 'MISSING_METADATA') bad.push(`${s.attributes.productId}: bilgileri eksik (MISSING_METADATA). ${await parts(s.id)}`);
    await draft(`/v1/subscriptions/${s.id}`, 'subscriptionVersion', 'subscriptionVersions', s.attributes.productId);
  }
  if (group) await draft(`/v1/subscriptionGroups/${group.id}`, 'subscriptionGroupVersion', 'subscriptionGroupVersions', 'Abonelik grubu');
  if (bad.length) end('eksik', bad);

  // Açık taslak varsa o kullanılır; API taslak silemediği için her çalıştırmada yenisi açılmaz.
  const open = s => get(`/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&filter[state]=${s}&limit=10`);
  if ((await open('WAITING_FOR_REVIEW,IN_REVIEW,CANCELING,COMPLETING')).length) end('incelemede');
  // Reddedilen gönderim: düzeltmeden sonra elle çalıştırılınca aynı gönderim, sorunlu parçaları "çözüldü" denip yeniden gider.
  const old = (await open('UNRESOLVED_ISSUES'))[0];
  if (old) {
    const hint = 'Önceki gönderimde çözülmemiş sorun var, App Store Connect, App Review sayfasından yanıtlanmalı.'; if (KIP) end('ret', [hint]);
    try {
      for (const x of await get(`/v1/reviewSubmissions/${old.id}/items?limit=50`)) if (x.attributes?.state === 'REJECTED') await patch('reviewSubmissionItems', x.id, { resolved: true });
      await patch('reviewSubmissions', old.id, { submitted: true });
    } catch (e) { end('ret', [hint, `Apple: ${e.message}`]); }
    end('gonderildi', ['Düzeltilen gönderim yeniden incelemede.']);
  }
  await patch('appStoreVersions', v.id, { releaseType: 'AFTER_APPROVAL' }); // onaylanınca kendiliğinden yayına girsin
  const sub = (await open('READY_FOR_REVIEW'))[0] ?? await post('reviewSubmissions', { platform: 'IOS' }, { app: one('apps', app.id) });
  const kinds = 'appStoreVersion,subscriptionVersion,subscriptionGroupVersion';
  const inside = async () => new Set((await get(`/v1/reviewSubmissions/${sub.id}/items?include=${kinds}&limit=50`)).filter(x => x.attributes?.state !== 'REMOVED').flatMap(x => Object.values(x.relationships ?? {}).map(r => r.data?.id).filter(Boolean)));
  let has = await inside();
  for (const [kind, type, id] of items) if (!has.has(id)) {
    try { await post('reviewSubmissionItems', undefined, { reviewSubmission: one('reviewSubmissions', sub.id), [kind]: one(type, id) }); }
    catch (e) { bad.push(`${{ appStoreVersion: 'Sürüm', subscriptionVersion: 'Abonelik', subscriptionGroupVersion: 'Abonelik grubu' }[kind]} gönderime eklenemedi. Apple: ${e.message}`); }
  }
  has = await inside();
  // Sürüm tek başına gönderilmez: abonelikler incelenmeden uygulama onaylansa Pro satılamazdı.
  if (!bad.length && !items.every(([, , id]) => has.has(id))) bad.push('Gönderimdeki parçalar tam görünmüyor.');
  if (bad.length) end('eksik', bad);
  await patch('reviewSubmissions', sub.id, { submitted: true }).catch(e => end('eksik', [`Apple göndermeyi kabul etmedi: ${e.message}`]));
  end('gonderildi', [`${items.length} parça incelemede: sürüm ${v.attributes.versionString} ve abonelikler. Onaylanınca kendiliğinden yayına girer.`]);
} catch (e) { die(`App Store Connect ${e.message}`); }
