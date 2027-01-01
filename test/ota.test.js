// OTA: sahte Capacitor ile uygulama açılışları. Her açılış modülü baştan yükler.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const KABUK = 'abcdefabcdef', SHA = 'a'.repeat(64);
let disk, calls, manifest, failSet, failDownload, last, offer, n = 0;
beforeEach(() => { disk = new Map(); calls = []; manifest = { no: 12, sha256: SHA }; failSet = failDownload = false; });
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: k => disk.delete(k) } });
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: 'iPhone', maxTouchPoints: 5 } });

const plugins = {
  CapacitorUpdater: {
    set: async o => { calls.push(['set', o.id]); if (failSet) throw new Error('yok'); },
    notifyAppReady: async () => { calls.push(['ready']); },
    download: async o => { calls.push(['download', o]); if (failDownload) throw new Error('checksum'); return { id: `p${parseInt(o.version)}` }; },
  },
  CapacitorHttp: { get: async o => { calls.push(['get', o.url]); return manifest ? { status: 200, data: manifest } : { status: 404, data: 'Not Found' }; } },
};
// store.js pencereyi bir kez okur; bütün açılışlar uygulama içindedir.
globalThis.window = { Capacitor: { isNativePlatform: () => true, registerPlugin: k => plugins[k] } };
async function open(no, kabuk = KABUK) {
  calls = []; window.VETEGG_SURUM = { no, kabuk, iz: 'aaaa' };
  const ota = await import(`../web/js/ota.js?${++n}`);
  const moved = await ota.apply();
  assert.equal(ota.surum, no);
  last = ota; offer = null; if (!moved) { await ota.ready(); offer = await ota.check(0); }
  return moved;
}
const names = () => calls.map(c => c[0]);

test('yeni sürüm iner, sonraki açılışta uygulanır, sonra yeniden inmez', async () => {
  assert.equal(await open(10), false);
  assert.deepEqual(names(), ['ready', 'get', 'download']);
  assert.match(calls[1][1], /\/guncelleme-abcdefabcdef\.json$/);
  assert.equal(calls[2][1].checksum, SHA); assert.match(calls[2][1].url, /vetegg-12\.zip$/);
  assert.equal(await open(10), true); assert.deepEqual(calls, [['set', 'p12']]);
  assert.equal(await open(12), false); assert.deepEqual(names(), ['ready', 'get']);
});
test('açılamayıp geri alınan sürüm bir daha denenmez, düzeltilmişi denenir', async () => {
  await open(10); await open(10);
  assert.equal(await open(10), false); assert.deepEqual(names(), ['ready', 'get']);
  manifest = { no: 13, sha256: SHA };
  await open(10); assert.equal(await open(10), true); assert.deepEqual(calls, [['set', 'p13']]);
});
test('mağazadan daha yeni sürüm ya da başka kabuk gelince inmiş paket uygulanmaz', async () => {
  await open(10); assert.equal(await open(20), false); assert.ok(!names().includes('set'));
  disk.clear(); await open(10); assert.equal(await open(11, 'ffffffffffff'), false); assert.ok(!names().includes('set'));
});
test('paket silinmişse, indirme bozuksa ya da güncelleme yoksa oyun açılır', async () => {
  await open(10); failSet = true; assert.equal(await open(10), false); assert.ok(names().includes('ready'));
  disk.clear(); failDownload = true; assert.equal(await open(10), false); assert.equal(disk.size, 0);
  manifest = null; assert.equal(await open(10), false); assert.deepEqual(names(), ['ready', 'get']);
});
test('eski, aynı veya bozuk bilgi dosyası indirme başlatmaz', async () => {
  for (const m of [{ no: 10, sha256: SHA }, { no: 9, sha256: SHA }, { no: 12, sha256: 'x' }, { no: '12', sha256: SHA }]) { manifest = m; await open(10); assert.ok(!names().includes('download')); }
});
test('bilgisayarda derlenen uygulamada OTA kapalıdır', async () => { await open(0); assert.deepEqual(calls, []); });
test('paket inince haber verilir, Güncelle ile hemen geçilir', async () => {
  await open(10); assert.equal(offer, true); calls = []; assert.equal(await last.apply(), true); assert.deepEqual(calls, [['set', 'p12']]);
});
test('uygulamaya dönüşte sık sorulmaz, internet yokken beklenmez, inmiş paket ikinci kez inmez', async () => {
  await open(10); calls = []; assert.equal(await last.check(60e3), false); assert.deepEqual(calls, []);
  assert.equal(await last.check(21 * 60e3), true); assert.deepEqual(names(), ['get']);
  disk.clear(); failDownload = true; await open(10); assert.equal(offer, false); failDownload = false; assert.equal(await last.check(5e3), true);
});
test('aynı dosyaları taşıyan güncelleme inmez', async () => { manifest = { no: 12, sha256: SHA, iz: 'aaaa' }; await open(10); assert.deepEqual(names(), ['ready', 'get']); assert.equal(offer, false); });
test('aynı anda iki kez bakılırsa tek indirme olur', async () => { await open(20); manifest = { no: 22, sha256: SHA }; calls = []; const r = await Promise.all([last.check(9e9), last.check(9e9)]); assert.deepEqual([r, names()], [[true, true], ['get', 'download']]); });
