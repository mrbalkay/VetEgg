import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../web/js/engine.js';
import * as K from '../web/js/klinik.js';
import * as F from '../web/js/arkadas.js';

const DAY = '2027-01-02', T0 = Date.parse(DAY), r = () => .5;
const fresh = () => { const s = E.newGame(T0, r); Object.assign(s, { phase: 'home', name: 'Pamuk', coat: 'sari' }); K.ready(s, T0, DAY, r); s.vet.album = { tekir: 1, latte: 2 }; return s; };
const P = id => `sari:Pamuk/${id}`; const day = n => `2027-01-${String(n).padStart(2, '0')}`;

test('arkadaşlık günler içinde ilerler, yeni oyunlar sırayla açılır', () => {
  const s = fresh(); assert.equal(F.share(s, 'tekir', 'Tekir', 'uyku', DAY).ok, false); let d = 2; const ups = [];
  while (F.points(s, 'tekir') < F.MAX) { assert.ok(d < 9, 'bir haftada can dostu olunur'); for (let a; (a = F.next(s, 'tekir', day(d)));) { s.stats.enerji = 90; const x = F.share(s, 'tekir', 'Tekir', a, day(d)); assert.ok(x.ok); if (x.up) ups.push(x.up); } d++; }
  assert.deepEqual(ups, [1, 2, 3]); assert.ok(d > 4, 'tek günde bitmez'); assert.equal(F.best(s), 1); assert.equal(Object.keys(s.vet.friends.notes).length, 5);
});
test('aynı adım aynı gün bir kez ödül verir, tekrar oynanabilir', () => {
  const s = fresh(), a = F.share(s, 'tekir', 'Tekir', 'koku', DAY), c = s.coins, b = F.share(s, 'tekir', 'Tekir', 'koku', DAY);
  assert.deepEqual([a.first, a.page, a.coins, b.ok, b.first, b.coins, b.xp], [true, true, 8, true, false, 0, 0]); assert.equal(s.coins, c); assert.equal(F.points(s, 'tekir'), 2); assert.match(a.msg, /Tekir ile Pamuk/);
});
test('günlük ödül sınırlıdır, arkadaşlık yine de ilerler', () => {
  const s = fresh(), give = p => ['koku', 'odul'].map(a => F.share(s, p.id, p.name, a, DAY)); for (const p of K.PATIENTS.slice(0, 6)) assert.ok(give(p).every(x => x.coins >= 3));
  const q = K.PATIENTS[11], x = F.share(s, q.id, q.name, 'koku', DAY); assert.deepEqual([x.coins, x.xp, x.first], [0, 0, true]); assert.equal(F.points(s, q.id), 2); assert.equal(F.share(s, q.id, q.name, 'koku', day(3)).coins, 13, 'ertesi gün ödül ve yeni düzey');
});
test('yorgun, hasta, uyuyan ya da aşısız kedi misafir ağırlamaz', () => {
  const s = fresh(); s.stats.enerji = 80; assert.equal(F.why(s), ''); assert.match(F.why(s, true), /aşı/); s.stats.enerji = 9; assert.match(F.why(s), /yorgun/); s.vet.friends.p[P('tekir')] = 12; assert.equal(F.share(s, 'tekir', 'Tekir', 'oyna', DAY).ok, false); s.ill = 'pire'; assert.match(F.why(s), /hasta/); s.asleep = true; assert.match(F.why(s), /uyuyor/);
});
test('günde bir davet önerilir, yarım kalan arkadaşlık öne geçer', () => {
  const s = fresh(), ids = ['tekir', 'latte']; assert.equal(F.wants(s, ids, DAY), 'tekir'); s.vet.friends.p[P('latte')] = 6; assert.equal(F.wants(s, ids, DAY), 'latte'); F.share(s, 'latte', 'Latte', 'koku', DAY); assert.equal(F.wants(s, ids, DAY), null); assert.equal(F.wants(s, ids, day(3)), 'latte');
  s.vet.friends.p = { [P('tekir')]: F.MAX, [P('latte')]: F.MAX }; assert.equal(F.wants(s, ids, day(3)), null); assert.equal(F.wants(s, [], day(3)), null);
});
test('bozuk kayıt onarılır, her kedi misafirle kendi başına tanışır', () => {
  const s = fresh(); s.vet.friends = { p: { [P('tekir')]: 999, [P('yok')]: 4, [P('latte')]: 'x', tekir: 3 }, notes: { koku: 1, yok: 1 }, day: 'x', did: { [P('tekir')]: ['koku'] }, paid: -4 }; K.ready(s, T0, DAY, r); assert.deepEqual(s.vet.friends, { ...F.blank(), p: { [P('tekir')]: F.MAX }, notes: { koku: 1 } });
  s.vet.friends = { ...F.blank(), p: { [P('latte')]: 2 }, day: DAY, did: { [P('latte')]: ['odul', 'yok', 'koku', 'koku'] }, paid: 2 }; K.ready(s, T0, DAY, r); assert.deepEqual(s.vet.friends.did, { [P('latte')]: ['koku', 'odul'] });
  for (const bad of [undefined, null, 3, [], { p: null, did: 5 }]) { s.vet.friends = bad; K.ready(s, T0, DAY, r); assert.deepEqual(s.vet.friends, F.blank()); }
  s.vet.friends.p[P('tekir')] = 6; s.vet.friends.notes.koku = 1; const t = E.load(JSON.stringify(E.newEgg(s, T0, true, r).state)); Object.assign(t, { name: 'Boncuk', coat: 'gri', phase: 'home' }); K.ready(t, T0, DAY, r);
  assert.deepEqual([F.points(t, 'tekir'), F.met(t), t.vet.friends.notes.koku], [0, 0, 1], 'yeni kedi baştan tanışır, defter kalır'); F.share(t, 'tekir', 'Tekir', 'koku', DAY); assert.equal(F.points(t, 'tekir'), 2); assert.equal(F.points(E.switchCat(t, 0, T0).state, 'tekir'), 6);
});
test('yorgun kediye yormayan adım önerilir', () => {
  const s = fresh(); s.vet.friends.p[P('tekir')] = 12; F.share(s, 'tekir', 'Tekir', 'koku', DAY); F.share(s, 'tekir', 'Tekir', 'odul', DAY); assert.equal(F.next(s, 'tekir', DAY), 'oyna'); s.stats.enerji = 8; assert.equal(F.next(s, 'tekir', DAY), 'sev'); assert.match(F.share(s, 'tekir', 'Tekir', 'sev', DAY).msg, /^Pamuk, Tekir için/);
});
