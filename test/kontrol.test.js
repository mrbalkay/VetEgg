import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../web/js/engine.js';
import * as K from '../web/js/klinik.js';
import * as C from '../web/js/kontrol.js';

const DAY = '2027-01-02', T0 = Date.parse(DAY), H = 3600e3, r = () => .5;
const fresh = () => { const s = E.newGame(T0, r); Object.assign(s, { phase: 'home', name: 'Pamuk' }); return K.ready(s, T0, DAY, r); };
const cure = (s, id, ill, now = T0, rnd = r) => { s.vet.queue = [{ id, ill }]; return K.heal(s, id, 0, now, rnd); };

test('her hastalığın kontrol planı vardır, alet hastalığın bulgusunu gösterir', () => {
  assert.deepEqual(Object.keys(C.PLANS).sort(), Object.keys(E.ILLNESSES).sort()); for (const [id, p] of Object.entries(C.PLANS)) assert.ok(E.TOOLS[p.tool] && E.ILLNESSES[id].find[p.tool] && p.more !== p.well, id);
});
test('iyileşen hasta üç saat sonra gelir, taburcu olunca pati izi bırakır', () => {
  const s = fresh(), x = cure(s, 'tekir', 'pire'); assert.equal(x.back, 3); assert.deepEqual([C.due(s, T0), C.later(s, T0)], [[], ['tekir']]); assert.equal(K.recall(s, 'tekir', T0), null); assert.equal(K.recheck(s, 'tekir', T0), null);
  const now = T0 + 3 * H, v = K.recall(s, 'tekir', now); assert.equal(v.cat.ill, null); assert.equal(v.cast, false); assert.ok(C.judge(v.back, true).ok); assert.ok(!C.judge(v.back, false).ok);
  const c = s.coins, y = K.recheck(s, 'tekir', now); assert.deepEqual([y.end, y.fresh, y.coins, s.coins - c, s.vet.prints.tekir], [true, true, 18, 18, 'pire']); assert.equal(K.recheck(s, 'tekir', now), null, 'iki kez ödül olmaz'); assert.deepEqual(s.vet.care, {});
});
test('kırık hemen bitmez: önce sargı yenilenir, sonra açılır', () => {
  const s = fresh(); cure(s, 'tekir', 'kirik'); let now = T0 + 3 * H, v = K.recall(s, 'tekir', now); assert.deepEqual([v.cast, v.mend, C.judge(v.back, true).ok], [true, 'yeni', false]); const a = K.recheck(s, 'tekir', now); assert.deepEqual([a.end, a.hours], [false, 18]);
  now += 18 * H; v = K.recall(s, 'tekir', now); assert.equal(v.mend, 'kaynak'); assert.ok(C.judge(v.back, true).ok); assert.ok(K.recheck(s, 'tekir', now).end);
});
test('bazen tedavi sürer, en çok bir kez uzar', () => {
  const s = fresh(); cure(s, 'tekir', 'nezle', T0, () => .1); let now = T0 + 9 * H; assert.equal(C.sees(s.vet.care.tekir), C.PLANS.nezle.more); assert.equal(K.recheck(s, 'tekir', now).hours, 6); assert.equal(C.sees(s.vet.care.tekir), C.PLANS.nezle.well); assert.ok(K.recheck(s, 'tekir', now + 6 * H).end);
});
test('en çok dört hasta izlenir, kontroldeki kedi yeni hasta olarak gelmez', () => {
  const s = fresh(); for (const id of ['tekir', 'boncuk', 'zeytin', 'misket', 'latte']) cure(s, id, 'pire'); assert.equal(Object.keys(s.vet.care).length, 4); assert.equal(s.vet.care.latte, undefined); assert.equal(cure(s, 'minnos', null).back, 0); assert.equal(cure(s, 'latte', 'kirik').back, 3, 'kırık her zaman izlenir'); assert.equal(C.fix(s.vet.care, K.PATIENTS.map(p => p.id)).latte.ill, 'kirik');
  s.vet.queue = []; s.vet.next = 0; for (let i = 0; i < 9; i++) K.tick(s, T0 + i * H, DAY, Math.random); assert.equal(s.vet.queue.length, 3); assert.ok(s.vet.queue.every(q => !s.vet.care[q.id]));
});
test('altı pati izinde hediye gelir, aynı kedi izi yineler ama ödülü yinelemez', () => {
  const s = fresh(), ids = K.PATIENTS.slice(0, 6).map(p => p.id); let now = T0, last; for (const id of ids) { cure(s, id, 'pire', now); now += 3 * H; last = K.recheck(s, id, now); } assert.deepEqual([last.page, last.coins], [6, 48]);
  cure(s, 'tekir', 'mide', now); const y = K.recheck(s, 'tekir', now + 3 * H); assert.deepEqual([y.fresh, y.page, y.coins, s.vet.prints.tekir], [false, 0, 10, 'mide']);
});
test('bozuk kayıt onarılır, saat geri alınınca kontrol takılmaz', () => {
  const s = fresh(); for (const bad of [null, 3, [], { tekir: 4, yok: { ill: 'pire' }, latte: { ill: 'x' } }]) { s.vet.care = s.vet.prints = bad; K.ready(s, T0, DAY, r); assert.deepEqual([s.vet.care, s.vet.prints], [{}, {}]); }
  s.vet.care = { tekir: { ill: 'pire', at: T0 + 900 * H, n: 7, slow: 1 } }; s.vet.prints = { latte: 'goz', tekir: 'yok' }; K.ready(s, T0, DAY, r); assert.deepEqual(s.vet.care.tekir, { ill: 'pire', at: T0 + 6 * H, n: 1, slow: false }); assert.deepEqual(s.vet.prints, { latte: 'goz' });
  assert.match(C.when({ at: T0 + 90e3 }, T0), /2 dakika/); assert.match(C.when({ at: T0 + 3 * H }, T0), /3 saat/);
});
