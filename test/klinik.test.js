import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../web/js/engine.js';
import * as K from '../web/js/klinik.js';

const T0 = 1_000_000_000_000, MIN = 60e3, DAY = '2026-12-30', r = () => 0.5;
const fresh = () => { const s = E.newGame(T0, r); while (s.phase === 'egg') E.warmEgg(s); E.nameCat(s, 'Pamuk'); return K.ready(s, T0, DAY, r); };
const cure = (s, i = 0) => { const v = K.admit(s, i, r), c = v.cat; E.examine(c, 'el'); E.examine(c, 'buyutec'); const w = E.diagnose(c, v.ill ?? 'saglikli'); assert.ok(w.ok, v.ill); if (v.ill) assert.ok(E.treat(c, v.ill).ok); return K.heal(s, v.id, 0, T0); };

test('ilk hasta hemen gelir ve kolaydır; oda üç kişiliktir', () => {
  const s = fresh(); assert.equal(s.vet.queue.length, 1); assert.equal(s.vet.queue[0].ill, 'pire');
  K.tick(s, T0 + 30e3, DAY, r); assert.equal(s.vet.queue.length, 1);
  K.tick(s, T0 + 6 * 3600e3, DAY, r); assert.equal(s.vet.queue.length, 3); assert.equal(new Set(s.vet.queue.map(q => q.id)).size, 3);
});

test('yumurta aşamasında hasta gelmez', () => { const s = K.ready(E.newGame(T0, r), T0, DAY, r); assert.equal(s.vet.queue.length, 0); });

test('iyileşen hasta albüme girer, altın ve deneyim verir; oda boş kalmaz', () => {
  const s = fresh(), c = s.coins, id = s.vet.queue[0].id, x = cure(s);
  assert.deepEqual([x.stars, x.fresh], [3, true]); assert.equal(s.vet.album[id], 1); assert.equal(s.coins, c + x.coins); assert.equal(s.vet.xp, x.xp); assert.equal(s.vet.n.heal, 1);
  assert.equal(K.heal(s, id, 0, T0), null, 'aynı hasta iki kez sayılmaz');
  K.tick(s, T0 + MIN, DAY, r); assert.ok(s.vet.queue.length >= 1);
});

test('oda doluyken iyileşen hastanın yeri hemen dolmaz', () => {
  const s = fresh(); K.tick(s, T0 + 3600e3, DAY, r); K.heal(s, s.vet.queue[0].id, 0, T0 + 3600e3);
  K.tick(s, T0 + 3600e3 + 1000, DAY, r); assert.equal(s.vet.queue.length, 2); K.tick(s, T0 + 3600e3 + 3 * MIN, DAY, r); assert.equal(s.vet.queue.length, 3);
});

test('yanlışlar yıldızı azaltır ama en az bir yıldız kalır; hasta kendi kediyi etkilemez', () => {
  const s = fresh(), st = structuredClone(s.stats), v = K.admit(s, 0, r); E.examine(v.cat, 'el'); E.examine(v.cat, 'buyutec'); assert.equal(E.diagnose(v.cat, 'nezle').ok, false);
  assert.deepEqual(s.stats, st); assert.equal(s.ill, null); assert.equal(K.heal(s, v.id, 7, T0).stars, 1);
});

test('teşhis seçenekleri doğruyu içerir ve telefona sığar; bilinmeyen hastalık gelmez', () => {
  for (const { n, xp } of K.LEVELS) { const s = fresh(); s.vet.xp = xp; s.vet.album = { tekir: 1 };
    for (let k = 0; k < 40; k++) { s.vet.queue = []; s.vet.next = 0; K.tick(s, T0, DAY); const q = s.vet.queue[0], v = K.admit(s, 0);
      assert.equal(v.opts.length, 5); assert.equal(new Set(v.opts).size, 5); if (q.ill) { assert.ok(v.opts.includes(q.ill)); assert.ok((E.ILLNESSES[q.ill].from ?? 1) <= n); } assert.ok(K.patient(q.id).from <= n); } }
});

test('bütün hastalar iyileştirilince albüm dolar; seviye buna yetişir', () => {
  const s = fresh(); let n = 0, now = T0;
  while (Object.keys(s.vet.album).length < K.PATIENTS.length && n++ < 200) { now += 3 * MIN; K.tick(s, now, DAY); while (s.vet.queue.length) cure(s); }
  assert.ok(n < 60, `${n} tur`); assert.ok(K.levelOf(s).n >= 7); assert.equal(K.nextLevel({ vet: { xp: 1e6 } }), null);
});

test('her seviye bir şey açar ya da unvan verir; açılmayan eşya alınamaz', () => {
  for (let n = 2; n <= 7; n++) assert.ok(K.unlocks(n).length, n);
  const s = fresh(); s.coins = 999; assert.equal(E.buy(s, 'akvaryum', 1).ok, false); assert.equal(s.coins, 999); assert.ok(E.buy(s, 'akvaryum', 4).ok); assert.ok(E.buy(s, 'fular', 2).ok); assert.equal(s.look, 'fular');
  assert.equal(E.setLook(s, 'kep', true).ok, false);
  const t = E.load(JSON.stringify(s)); assert.deepEqual(t.extras, ['akvaryum', 'fular']); assert.equal(t.look, 'fular');
});

test('günlük görevler: ilerler, ödül bir kez alınır, üçü bitince hediye açılır', () => {
  const s = fresh(); assert.deepEqual(s.vet.tasks.map(t => t[0]), ['brush', 'heal', 'feed']); assert.equal(K.claimable(s), false); assert.equal(K.claim(s, 0).ok, false);
  s.stats.tok = 40; K.cared(s, 'feed', E.feed(s, 'kuru')); K.cared(s, 'brush', E.brush(s)); cure(s);
  assert.equal(K.openGift(s, r).ok, false); for (const i of [0, 1, 2]) { assert.ok(K.claim(s, i).ok, i); assert.equal(K.claim(s, i).ok, false); }
  assert.ok(K.claimable(s)); const g = K.openGift(s, r); assert.ok(g.ok); assert.equal(s.vet.stamps, 1); assert.equal(K.openGift(s, r).ok, false); assert.equal(K.claimable(s), false);
});

test('gereksiz bakım görev ve deneyim saymaz', () => {
  const s = fresh(); s.stats.tok = 80; K.cared(s, 'feed', E.feed(s, 'kuru')); assert.equal(s.vet.n.feed, 0); assert.equal(s.vet.xp, 0);
});

test('yeni gün görevleri yeniler, damga silinmez; saat geri alınınca yenilenmez', () => {
  const s = fresh(); s.vet.stamps = 6; s.vet.n.heal = 1; K.tick(s, T0, '2026-12-29', r); assert.equal(s.vet.n.heal, 1);
  s.vet.day = '2031-01-01'; K.tick(s, T0, DAY, r); assert.equal(s.vet.day, DAY);
  const seen = new Set();
  for (let d = 1; d < 29; d++) { K.tick(s, T0, `2027-02-${String(d).padStart(2, '0')}`, r); assert.equal(s.vet.tasks.length, 3); assert.equal(new Set(s.vet.tasks.map(t => t[0])).size, 3); assert.equal(s.vet.n.heal, 0); s.vet.tasks.forEach(t => seen.add(t[0])); }
  assert.equal(seen.size, Object.keys(K.TASKS).length, [...seen].join()); assert.equal(s.vet.stamps, 6);
  s.vet.got = [true, true, true]; const c = s.coins; assert.match(K.openGift(s, r).msg, /Damga kartın doldu/); assert.equal(s.coins, c + 70);
});

test('mama yağmuru: enerji harcar, altını sınırlı, rekoru saklar, yorgun kedi oynamaz', () => {
  const s = fresh(), e = s.stats.enerji, c = s.coins, p = K.startRain(s), x = (s.stats.enerji = Math.min(e - 12, s.stats.enerji), s.ill = 'pire', K.endRain(s, 500, p.coins)); assert.ok(x.record); assert.ok(x.coins <= 15); assert.equal(s.coins, c + x.coins); assert.equal(s.stats.enerji, e - 12); assert.equal(s.vet.best, 500);
  assert.equal(K.endRain(s, 3).record, false); s.ill = null; s.stats.enerji = 5; const d = s.coins; assert.equal(K.startRain(s).ok, false); assert.equal(s.coins, d);
});

test('gece yarısı: biten görevlerin ödülü ve hediye kaybolmaz, bitmeyen verilmez', () => {
  const s = fresh(); Object.assign(s.vet.n, { brush: 1, heal: 1, feed: 1 }); const c = s.coins; K.tick(s, T0, '2026-12-31', r); assert.equal(s.vet.stamps, 1); assert.equal(s.coins - c, s.vet.late); assert.equal(s.vet.late, 50); assert.deepEqual(s.vet.got, [false, false, false]);
  const q = fresh(), d = q.coins; K.tick(q, T0, '2026-12-31', r); assert.equal(q.coins, d); assert.equal(q.vet.late, undefined);
});

test('şu an yapılamayan görev nedenini söyler, bakmak kediyi değiştirmez', () => {
  const s = fresh(); s.vet.tasks = [['feed', 1], ['play', 1], ['clean', 1]]; Object.assign(s.stats, { tok: 62, mutlu: 90, enerji: 80 }); s.poops = 0; const was = JSON.stringify(s);
  for (const i of [0, 1, 2]) assert.ok(K.waiting(s, i)); assert.equal(JSON.stringify(s), was);
  Object.assign(s.stats, { tok: 50, mutlu: 60 }); s.poops = 1; for (const i of [0, 1, 2]) assert.equal(K.waiting(s, i), '');
});

test('ilk hastadan sonrakiler hep pireli değildir', () => { const ills = new Set(); for (let k = 0; k < 30; k++) { const s = fresh(); K.tick(s, T0 + 3600e3, DAY); s.vet.queue.slice(1).forEach(q => ills.add(q.ill)); } assert.ok(ills.size > 2); });

test('kariyer kaydedilir, kediler arasında ortaktır; eski ve bozuk kayıt onarılır', () => {
  const s = fresh(); cure(s); const t = K.ready(E.load(JSON.stringify(s)), T0, DAY, r); assert.deepEqual(t.vet, K.tick(s, T0, DAY, r).vet);
  const n = E.newEgg(s, T0, true, r).state; assert.equal(n.vet.xp, t.vet.xp); assert.equal(n.den[0].vet, null); n.phase = 'naming'; E.nameCat(n, 'Boncuk'); const b = E.switchCat(n, 0, T0).state; assert.equal(b.vet.xp, t.vet.xp); assert.ok(E.load(JSON.stringify(b)).vet);
  const old = JSON.parse(JSON.stringify(s)); delete old.vet; assert.equal(K.ready(E.load(JSON.stringify(old)), T0, DAY, r).vet.queue.length, 1);
  for (const vet of [7, 'x', [], { xp: -5, album: { yok: 9, tekir: 99 }, queue: [{ id: 'yok' }, null, { id: 'tekir', ill: 'x' }], tasks: [['yok', 1]], day: 5, n: null, next: 'a' }, { xp: NaN, album: null, queue: {}, next: 9e15, tasks: [['heal', 1], ['heal', 1], ['feed', 1]], day: DAY, got: null }]) {
    const k = K.ready(E.load(JSON.stringify({ ...old, vet })), T0, DAY, r).vet; assert.equal(k.xp, 0); assert.equal(k.tasks.length, 3); assert.ok(k.queue.length >= 1 && k.queue.length <= 3); assert.ok(!k.album.yok); assert.ok((k.album.tekir ?? 0) <= 3);
  }
});

test('en dolu kayıt sunucu sınırının altında kalır', () => {
  const s = fresh(); s.vet.xp = 99999; for (const p of K.PATIENTS) s.vet.album[p.id] = 3; K.tick(s, T0 + 1e9, DAY); s.extras = Object.keys(E.EXTRAS); let t = s; for (let i = 0; i < 3; i++) { t = E.newEgg(t, T0, true, r).state; t.phase = 'naming'; E.nameCat(t, 'Pamukkkkkkkkk'); }
  assert.ok(JSON.stringify(t).length < 12000, JSON.stringify(t).length);
});

test('hiç numara yapılmadan bırakılan gösteri oyun görevine sayılmaz', () => {
  const s = fresh(), n = s.vet.n.play; K.endShow(s, 0); assert.equal(s.vet.n.play, n); K.endShow(s, 1); assert.equal(s.vet.n.play, n + 1);
});

test('gösteri altın, deneyim ve rekor verir; diş bakımı görev sayacını bozmaz', () => {
  const s = fresh(), c = s.coins, xp = s.vet.xp, r = K.endShow(s, 6); assert.equal(s.coins, c + 12); assert.equal(s.vet.xp, xp + 6); assert.ok(r.record); assert.equal(K.endShow(s, 5).record, false); assert.equal(s.showBest, 6); assert.equal(K.endShow(s, 9).score, 8);
  s.plaque = 90; const n = JSON.stringify(s.vet.n); assert.equal(K.cared(s, 'teeth', E.brushTeeth(s)).xp, 2); assert.equal(JSON.stringify(s.vet.n), n);
});

test('hastalık defteri: ilk iyileştirme sayfa açar ve fazladan deneyim verir, sağlıklı kedi sayfa açmaz', () => {
  const s = fresh(); assert.deepEqual(s.vet.cases, {}); s.vet.queue = [{ id: 'tekir', ill: 'pire' }, { id: 'boncuk', ill: 'pire' }, { id: 'duman', ill: null }];
  const a = K.heal(s, 'tekir', 0, T0), b = K.heal(s, 'boncuk', 0, T0), c = K.heal(s, s.vet.queue[0].id, 0, T0);
  assert.deepEqual([a.page, b.page, c.page], [true, false, false]); assert.equal(a.xp, b.xp + 5); assert.deepEqual(s.vet.cases, { pire: 2 });
  assert.equal(K.noted(s, '__proto__'), false); assert.equal(K.noted(s, null), false);
});

test('bozuk defter onarılır', () => {
  const s = fresh(); s.vet.cases = { pire: 3, kulak: 'x', olmayan: 4, goz: -2, mide: 1e12 }; K.ready(s, T0, DAY, r); assert.deepEqual(s.vet.cases, { pire: 3, mide: 9999 });
  s.vet.cases = null; K.ready(s, T0, DAY, r); assert.deepEqual(s.vet.cases, {});
});

test('röntgen ve yeni hastalıklar seviyeyle açılır; röntgen ikisini de gösterir', () => {
  assert.equal(E.TOOLS.rontgen.from, 2); assert.equal(E.ILLNESSES.kirik.from, 2); assert.equal(E.ILLNESSES.yutma.from, 4); assert.ok(K.unlocks(2).some(x => x.includes(E.TOOLS.rontgen.name)));
  for (const id of ['kirik', 'yutma']) assert.notEqual(E.finding({ ill: id }, 'rontgen'), E.TOOLS.rontgen.normal, id);
});

test('fotoğraf albümü: her an bir kez ödül verir, sayfa dolunca büyük ödül, bozuk kayıt onarılır', () => {
  const s = fresh(), c = s.coins, a = K.snap(s, 'poz', 5), b = K.snap(s, 'poz', 9); assert.deepEqual([a.fresh, a.coins, a.page, b.fresh, b.coins, b.xp], [true, 5, -1, false, 0, 0]); assert.equal(s.coins, c + 5); assert.equal(s.vet.photos.poz.t, 5);
  K.snap(s, 'poz', 9, true); assert.equal(s.vet.photos.poz.t, 9); assert.equal(s.coins, c + 5); assert.equal(K.snap(s, '__proto__', 1), null); assert.equal(K.snap(s, 'gizli', 1), null);
  const ids = Object.keys(K.SHOTS).filter(id => id !== 'poz'), all = ids.map(id => K.snap(s, id, 7)); assert.equal(ids.length, 24); assert.equal(all.filter(x => x.page >= 0).length, 5); assert.deepEqual(all.map(x => x.all).filter(Boolean), [true]); assert.equal(s.coins, c + 20 * 5 + 5 * 25);
  for (let i = 0; i < 5; i++) assert.equal(K.onPage(s, i), 5);
  s.vet.photos = { poz: { t: 3, n: 'x'.repeat(40), d: 'a', y: 4 }, av: 7, yok: { t: 1 }, uyku: null }; K.ready(s, T0, DAY, r); assert.deepEqual(s.vet.photos, { poz: { t: 3, n: 'x'.repeat(14), d: 1, y: '4' } });
});

test('kedi dili: ilk doğru cevap sayfa açar, on sayfa bir kez ödül verir', () => {
  const s = fresh(), c = s.coins, a = K.caught(s, 'kirp'), b = K.caught(s, 'kirp'); assert.deepEqual([a.page, a.coins, a.xp, b.page, b.coins, b.xp], [true, 5, 5, false, 0, 0]); assert.equal(s.coins, c + 5);
  assert.equal(K.caught(s, 'constructor'), null); const ids = Object.keys(K.SIGNS).filter(id => id !== 'kirp'), all = ids.map(id => K.caught(s, id)); assert.equal(ids.length, 9); assert.deepEqual(all.map(x => x.all), [...Array(8).fill(false), true]); assert.equal(all.at(-1).coins, 55);
  assert.equal(K.caught(s, ids[0]).all, false); for (const g of Object.values(K.SIGNS)) assert.ok(g.wrong.length === 2 && !g.wrong.includes(g.means));
  s.vet.signs = { kirp: 'x', yala: 2, yok: 3 }; K.ready(s, T0, DAY, r); assert.deepEqual(s.vet.signs, { yala: 2 });
});
