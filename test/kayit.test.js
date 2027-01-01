// store.js: istatistik kapatılınca cihaz kaydının silinmesi ve başka cihazdan gelen kaydın korunması. Sunucu sahtedir.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const disk = new Map(), calls = []; let online = true, slow = null, n = 0;
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, String(v)), removeItem: k => disk.delete(k) } });
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: 'iPhone', maxTouchPoints: 5 } });
globalThis.window = { Capacitor: { isNativePlatform: () => true } }; globalThis.document = { referrer: '' };
globalThis.fetch = async (u, o) => {
  const a = new URL(u, 'http://x').searchParams.get('a'); if (!online) throw new Error('yok');
  if (a === 'hit' && slow) await slow; calls.push([a, JSON.parse(o.body)]);
  return { status: 200, json: async () => ({ ok: true, app: 'vetegg', market: {} }) };
};
const E = await import('../web/js/engine.js'), open = () => import(`../web/js/store.js?${++n}`), names = () => calls.map(c => c[0]), wait = () => new Promise(ok => setTimeout(ok, 20));
const cat = { ...E.newGame(0), phase: 'home', name: 'Pamuk' };

test('bildirimde kedinin adı yoktur; kapatılınca kayıt silinir ve bildirim durur', async () => {
  const s = await open(); await s.connect(); s.hit(cat); await wait(); const id = calls.at(-1)[1].device; assert.doesNotMatch(JSON.stringify(calls), /Pamuk/);
  s.share(false); await s.forgetDevice(); assert.deepEqual(calls.at(-1), ['forget', { device: id }]); const k = calls.length;
  s.hit(cat); await wait(); assert.equal(calls.length, k); s.share(true); s.hit(cat); await wait(); assert.notEqual(calls.at(-1)[1].device, id);
});
test('internet yokken istenen silme unutulmaz, sonraki açılışta yapılır', async () => {
  const s = await open(); await s.connect(); s.hit(cat); await wait(); const id = calls.at(-1)[1].device;
  online = false; await s.forgetDevice(); online = true; calls.length = 0;
  const t = await open(); await t.connect(); await wait(); assert.deepEqual(calls.at(-1), ['forget', { device: id }]); assert.equal(disk.has('vetegg.silinecek'), false);
});
test('yoldaki bildirim silmeden önce biter', async () => {
  const s = await open(); await s.connect(); await wait(); calls.length = 0; let go; slow = new Promise(ok => { go = ok; });
  s.hit(cat); const f = s.forgetDevice(); await wait(); assert.deepEqual(names(), []); go(); await f; slow = null; assert.deepEqual(names(), ['hit', 'forget']);
});
