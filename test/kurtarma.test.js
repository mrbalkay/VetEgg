import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../web/js/engine.js';
import * as K from '../web/js/klinik.js';
import * as R from '../web/js/kurtarma.js';

const DAY = '2027-01-02', T0 = Date.parse(DAY), H = 3600e3, r = () => .5;
const fresh = (n = 3) => { const s = E.newGame(T0, r); Object.assign(s, { phase: 'home', name: 'Pamuk' }); K.ready(s, T0, DAY, r); for (const p of K.PATIENTS.slice(0, n)) s.vet.album[p.id] = 1; return s; };
const round = (s, now) => { assert.ok(R.ask(s, true).ok); for (const j of R.ROUNDS[s.vet.rescue.baby.r].jobs) { assert.equal(R.step(s.vet.rescue.baby), j); assert.ok(!R.did(s, 'yok')); assert.ok(R.did(s, j)); } return R.endRound(s, now); };
const raise = (s, now = T0) => { R.open(s, now, r); R.call(s, R.names(s)[0]); for (let i = 0; i < 5; i++) now += round(s, now).hours * H; assert.equal(round(s, now), null); return now; };

test('turlar: gözler açılır, kilo hep artar, adlar hastalarla karışmaz', () => {
  R.ROUNDS.forEach((x, i) => { assert.ok(!i || x.w > R.ROUNDS[i - 1].w); assert.equal(x.jobs.at(-1), 'tart'); assert.equal(x.ask.length, 4); }); assert.ok(R.NAMES.every(n => !K.PATIENTS.some(p => p.name === n))); for (const t of Object.values(R.TRAITS)) assert.equal(t.news.length, 3);
});
test('kutu üç hasta iyileşince gelir', () => { assert.ok(!R.due(fresh(2), T0)); assert.equal(R.open(fresh(2), T0, r), null); const s = fresh(); assert.ok(R.due(s, T0)); const v = K.nurse(s, T0); assert.ok(v.baby); assert.equal(v.cat.name, 'Minik yavru'); assert.equal(R.step(s.vet.rescue.baby), 'ad'); });
test('adım adım: ad, soru, işler; tur bitince beklenir', () => {
  const s = fresh(), b = R.open(s, T0, r); assert.ok(!R.call(s, 'Hayta')); assert.ok(!R.did(s, 'isit')); assert.ok(R.call(s, R.names(s)[1])); assert.ok(!R.call(s, 'Limon')); const w = R.ask(s, false); assert.ok(!w.ok && w.msg); assert.equal(R.step(b), 'soru'); const c = s.coins, x = round(s, T0); assert.deepEqual([x.hours, s.coins - c, b.r, R.step(b)], [3, 8, 1, 'soru']);
  assert.ok(!R.due(s, T0)); assert.equal(R.open(s, T0), null); assert.ok(R.due(s, T0 + 3 * H)); assert.deepEqual(R.weights(b), [150]); assert.ok(R.blind(b)); assert.match(R.when(b, T0), /3 saat/);
});
test('gözler üçüncü turda silinince açılır', () => { const b = { r: 2, s: 1 }; assert.ok(R.blind(b)); b.s = 2; assert.ok(!R.blind(b)); });
test('uyan yuva bulunur, yanlış seçim yalnızca ipucu verir', () => {
  const s = fresh(), now = raise(s), b = s.vet.rescue.baby; assert.equal(R.step(b), 'yuva'); assert.equal(R.weights(b).length, 6); const bad = Object.keys(R.TRAITS).find(t => t !== b.t), c = s.coins; assert.deepEqual(R.adopt(s, bad, now), { ok: false, msg: R.TRAITS[b.t].hint }); assert.equal(s.coins, c); const x = R.adopt(s, b.t, now); assert.ok(x.ok); assert.equal(s.coins, c + 40); assert.equal(R.adopt(s, b.t, now), null);
  assert.ok(!R.due(s, now + 19 * H)); assert.ok(R.due(s, now + 20 * H)); const n = R.open(s, now + 20 * H, r); assert.notEqual(n.c, x.c); assert.ok(!R.names(s).includes(x.n));
});
test('mektuplar 1, 3 ve 7 gün sonra gelir, her biri bir kez okunur', () => {
  const s = fresh(), now = raise(s); R.adopt(s, s.vet.rescue.baby.t, now); const D = 24 * H; assert.equal(R.mail(s, now + D - 1), 0); assert.equal(R.read(s, 0, now), null); assert.equal(R.mail(s, now + D), 1); assert.ok(R.read(s, 0, now + D).text); assert.equal(R.read(s, 0, now + D), null); assert.ok(R.read(s, 0, now + 9 * D)); assert.ok(R.read(s, 0, now + 9 * D)); assert.equal(R.read(s, 0, now + 99 * D), null); assert.equal(R.grown(s.vet.rescue.homes[0], now + 30 * D), 'genc');
});
test('bozuk kayıt onarılır, saat geri alınınca takılmaz', () => {
  for (const bad of [null, 4, [], { baby: { c: 'mor' }, homes: 3 }, { homes: [null, { c: 'gri', t: 'x', n: 'Limon' }] }]) assert.deepEqual(R.fix(bad), R.blank());
  const v = R.fix({ baby: { c: 'gri', t: 'sakin', n: '<b>', r: 99, s: 99, at: 1e14 }, next: 1e14 }); assert.deepEqual([v.baby.n, v.baby.r, v.baby.s], ['', 5, 3]); R.settle(v, T0); assert.equal(v.baby.at, T0 + 6 * H); assert.equal(v.next, T0 + 20 * H);
  const s = fresh(); raise(s); const copy = structuredClone(s.vet.rescue); K.ready(s, T0 + 90 * H, DAY, r); assert.deepEqual(s.vet.rescue, copy);
});
test('ne beklediği doğru söylenir, kilitli tur adımı onarılır', () => {
  const b = { r: 0, s: 1, n: 'Limon' }; assert.equal(R.state(b), 'acıktı'); b.s = 2; assert.equal(R.state(b), 'acıktı'); b.s = 3; assert.equal(R.state(b), 'bakımını bekliyor'); assert.equal(R.state({ r: 5, s: 1, n: 'Limon' }), 'son kontrolünü bekliyor'); assert.equal(R.state({ r: 5, s: 3, n: 'Limon' }), 'yuva arıyor'); assert.match(R.when({ r: 5, s: 0, n: 'Limon', at: 3 * H }, 0), /son kontrolü/);
  const v = R.fix({ baby: { c: 'gri', t: 'sakin', n: 'Limon', r: 0, s: 4, at: 0 } }); assert.equal(R.step(v.baby), 'tart');
});
