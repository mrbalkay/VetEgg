import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../web/js/engine.js';
import * as K from '../web/js/klinik.js';
import * as B from '../web/js/bahce.js';

const T0 = 1e12, DAY = '2027-01-02', r = () => 0;
const fresh = () => { const s = E.newGame(T0, r); Object.assign(s, { phase: 'home', name: 'Pamuk' }); K.ready(s, T0, DAY, r); return s; };
const grow = (s, i, from) => { let t = from; while (!B.look(s, t)[i].ripe) { assert.ok(B.water(s, i, t).ok); t += B.SEEDS[s.vet.garden.pots[i].id].step; B.tick(s, t); } return t; };

test('ekilen tohum üç sulamada büyür, susuz kalınca yalnızca bekler', () => {
  const s = fresh(); assert.ok(B.sow(s, 0, 'nane').ok); assert.equal(B.sow(s, 0, 'cim').ok, false); assert.equal(B.sow(s, 9, 'cim').ok, false); assert.equal(B.sow(s, 1, '__proto__').ok, false);
  B.tick(s, T0 + 1e9); assert.deepEqual([B.look(s, T0)[0].k, B.look(s, T0)[0].dry], [0, true]);
  assert.ok(B.water(s, 0, T0).ok); assert.equal(B.water(s, 0, T0 + 1).ok, false); assert.ok(Math.abs(B.look(s, T0 + B.SEEDS.nane.step / 2)[0].k - .5) < .01);
  assert.match(B.soon(B.look(s, T0)[0]), /su ister/); B.tick(s, T0 + 1e9); assert.deepEqual([B.look(s, T0)[0].k, B.look(s, T0)[0].dry], [1, true]); // bir sulama bir boy
  assert.equal(B.pick(s, 0).ok, false); grow(s, 0, T0 + 1e9); assert.equal(B.water(s, 0, T0).ok, false);
});
test('son sulamadan sonra su değil hasat beklenir', () => { const s = fresh(); s.vet.garden.pots[0] = { id: 'cim', g: 2, w: 0 }; B.water(s, 0, T0); assert.match(B.soon(B.look(s, T0)[0]), /hazır olur/); });
test('hasat ödül verir; çim yeniden uzar, diğerleri saksıyı boşaltır', () => {
  const s = fresh(), c = s.coins; B.sow(s, 0, 'cim'); B.sow(s, 1, 'aycicek'); grow(s, 0, T0); grow(s, 1, T0);
  const a = B.pick(s, 0), b = B.pick(s, 1); assert.equal(s.coins, c + a.coins + b.coins); assert.equal(s.vet.garden.pots[0].g, 1); assert.equal(s.vet.garden.pots[1], null); assert.equal(B.pick(s, 1).ok, false);
});
test('çim altını günde beş hasatla sınırlı, hasta kediye verilmez', () => {
  const s = fresh(), cut = d => { s.vet.garden.pots[0] = { id: 'cim', g: 3, w: 0 }; return B.pick(s, 0, d).coins; }; assert.deepEqual(Array.from({ length: 7 }, () => cut(DAY)), [4, 4, 4, 4, 4, 0, 0]); assert.equal(cut('2027-01-03'), 4);
  s.ill = 'pire'; s.vet.garden.pots[0] = { id: 'cim', g: 3, w: 0 }; assert.equal(B.pick(s, 0, DAY).ok, false); assert.equal(s.vet.garden.pots[0].g, 3);
});
test('yavru kedi naneyi umursamaz, büyük kedi sever', () => {
  const run = growth => { const s = fresh(); s.growth = growth; s.stats.mutlu = 50; B.sow(s, 2, 'nane'); grow(s, 2, T0); const x = B.pick(s, 2); return [x.kid, s.stats.mutlu]; };
  assert.deepEqual(run(0), [true, 55]); assert.deepEqual(run(E.STAGES.at(-1).from), [false, 70]);
});
test('saat geri alınınca bitki takılı kalmaz', () => { const s = fresh(); B.sow(s, 0, 'cim'); B.water(s, 0, T0); B.tick(s, T0 - 1e9); assert.ok(B.look(s, T0 - 1e9)[0].left <= B.SEEDS.cim.step); });
test('her gün bir yeni bitki sorulur, defter bir kez dolar', () => {
  const s = fresh(), n = Object.keys(B.PLANTS).length; let all = 0;
  for (let d = 0; d < n; d++) { const day = `2027-02-${String(d + 1).padStart(2, '0')}`, id = B.visitor(s, day); assert.ok(id); const x = B.answer(s, day, B.PLANTS[id].safe === (d % 2 === 0)); assert.equal(x.right, d % 2 === 0); all += x.all; assert.equal(B.visitor(s, day), null); assert.equal(B.answer(s, day, true), null); }
  assert.equal(all, 1); assert.equal(B.visitor(s, '2027-03-01'), null);
});
test('bozuk balkon kaydı onarılır, kedi değişince balkon kalır', () => {
  const s = fresh(); s.vet.garden = { pots: [{ id: 'cim', g: 99, w: 'x' }, { id: 'yok' }, 5, { id: 'cim' }], book: { lale: 1, yok: 1 }, day: 4, kept: 'lale' }; K.ready(s, T0, DAY, r);
  assert.deepEqual(s.vet.garden, { pots: [{ id: 'cim', g: 3, w: 0 }, null, null], book: { lale: 1 }, day: '', kept: '', cut: ['', 0] });
  for (const bad of [undefined, null, 3, [], { pots: null, book: [] }]) { s.vet.garden = bad; K.ready(s, T0, DAY, r); assert.deepEqual(s.vet.garden, B.blank()); }
  s.vet.garden.pots[1] = { id: 'nane', g: 2, w: 0 }; const t = E.load(JSON.stringify(E.newEgg(s, T0, true, r).state)); K.ready(t, T0, DAY, r); assert.equal(t.vet.garden.pots[1].g, 2);
});
