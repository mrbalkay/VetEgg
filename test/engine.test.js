import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../web/js/engine.js';

const T0 = 1_000_000_000_000, r = () => 0.5;
const cat = () => { const s = E.newGame(T0, r); while (s.phase === 'egg') E.warmEgg(s); E.nameCat(s, 'Pamuk'); return s; };
const run = (s, min, rnd = r) => { for (let i = 0; i < min * 60; i++) E.tick(s, s.seen + 1000, rnd); return s; };

test('hediye yumurta ısıtılınca çatlar, isim verilince oyun başlar', () => {
  const s = E.newGame(T0, r);
  assert.equal(s.phase, 'egg');
  let n = 0; while (s.phase === 'egg' && n < 50) { E.warmEgg(s); n++; }
  assert.equal(s.phase, 'naming');
  assert.ok(n >= 5 && n <= 20);
  assert.equal(E.nameCat(s, '   ').ok, false);
  assert.equal(E.nameCat(s, '  Pamuk  ').ok, true);
  assert.equal(s.name, 'Pamuk'); assert.equal(s.phase, 'home');
});

test('zamanla acıkır; mama doyurur ve sonra kaka yapar', () => {
  const s = run(cat(), 3); const before = s.stats.tok;
  assert.ok(before < 80);
  assert.ok(E.feed(s, 'kuru').ok); assert.ok(s.stats.tok > before);
  run(s, 2); assert.equal(s.poops, 1);
  const c = s.coins; assert.ok(E.cleanPoop(s).ok);
  assert.equal(s.poops, 0); assert.ok(s.coins > c);
  assert.equal(E.cleanPoop(s).ok, false);
});

test('temizlenmeyen kaka parazite yol açar', () => {
  const s = cat(); s.nextCase = 999; s.poops = 2; run(s, 3);
  assert.equal(s.ill, 'parazit');
});

test('süt ve aşırı mama karın ağrısı yapar', () => {
  const a = cat(); a.pantry.sut = 1; E.feed(a, 'sut'); assert.equal(a.ill, 'mide');
  const b = cat(); b.stats.tok = 95; E.feed(b, 'kuru'); assert.equal(b.ill, null);
  b.stats.tok = 95; E.feed(b, 'kuru'); assert.equal(b.ill, 'mide');
});

test('her hastalık muayene, teşhis ve doğru tedaviyle iyileşir', () => {
  for (const id of Object.keys(E.ILLNESSES)) {
    const s = cat(); s.ill = id; s.stats.saglik = 30; const c = s.coins;
    E.startExam(s);
    assert.equal(E.diagnose(s, id).ok, false, 'muayenesiz teşhis olmaz');
    E.examine(s, 'termometre'); E.examine(s, 'buyutec');
    assert.ok(E.diagnose(s, id).ok); assert.ok(E.treat(s, id).ok);
    assert.equal(s.ill, null); assert.ok(s.stats.saglik > 30); assert.ok(s.coins > c);
  }
});

test('yanlış teşhis ve tedavi zarar vermez, ipucu verir', () => {
  const s = cat(); s.ill = 'pire'; E.startExam(s); E.examine(s, 'termometre'); E.examine(s, 'buyutec');
  const h = s.stats.saglik;
  const w = E.diagnose(s, 'nezle'); assert.equal(w.ok, false); assert.ok(w.msg.length > 10);
  assert.equal(E.diagnose(s, 'saglikli').ok, false);
  assert.ok(E.diagnose(s, 'pire').ok); assert.equal(E.treat(s, 'nezle').ok, false);
  assert.equal(s.stats.saglik, h); assert.equal(s.ill, 'pire');
});

test('parasız oyuncu tıkanmaz', () => {
  const s = cat(); s.coins = 0; s.pantry.yas = 0; s.stats.tok = 10;
  assert.ok(E.feed(s, 'kuru').ok); assert.equal(E.feed(s, 'yas').ok, false);
  s.coins = 0; assert.equal(E.buy(s, 'yas').ok, false);
  s.ill = 'pire'; E.startExam(s); E.examine(s, 'termometre'); E.examine(s, 'buyutec'); E.diagnose(s, 'pire');
  assert.ok(E.treat(s, 'pire').ok); assert.ok(s.coins >= 0);
});

test('tam ihmalde bile kedi ölmez, değerler sınırda kalır', () => {
  const s = run(cat(), 240);
  for (const v of Object.values(s.stats)) assert.ok(v >= 0 && v <= 100);
  assert.ok(s.stats.saglik >= 10); assert.ok(s.poops <= 3); assert.equal(s.phase, 'home');
});

test('iyi bakım büyümeyi hızlandırır ve yetişkinliğe ulaştırır', () => {
  const bad = cat(), good = cat();
  for (let i = 0; i < 10; i++) {
    for (const k in good.stats) good.stats[k] = 100;
    good.ill = null; good.poops = 0; run(good, 1); run(bad, 1);
  }
  assert.ok(good.growth > bad.growth);
  good.growth = 1000; assert.equal(E.stageOf(good).id, 'yetiskin');
});

test('özenli oyuncu da vaka görür', () => {
  const s = cat(); let seen = false;
  for (let i = 0; i < 12 && !seen; i++) { for (const k in s.stats) s.stats[k] = 90; s.poops = 0; run(s, 1); seen = !!s.ill; }
  assert.ok(seen);
});

test('aşı günü gelince bir kez yapılır', () => {
  const s = cat(); assert.equal(E.vaccinate(s, 'karma1').ok, false);
  s.clock = 1000; s.ill = null; assert.ok(E.vaccinate(s, 'karma1').ok); assert.equal(E.vaccinate(s, 'karma1').ok, false);
  s.ill = 'nezle'; assert.equal(E.vaccinate(s, 'karma2').ok, false, 'hasta kediye aşı yapılmaz');
});

test('uyurken oynanmaz; uyku enerji verir ve kendiliğinden uyanır', () => {
  const s = cat(); s.stats.enerji = 30; E.toggleSleep(s);
  assert.equal(E.play(s, 'top').ok, false); assert.equal(E.feed(s, 'kuru').ok, false);
  run(s, 4); assert.equal(s.asleep, false); assert.ok(s.stats.enerji > 80);
});

test('haftalarca kapalı kalınca düşüş sınırlıdır, kedi hastalanmaz', () => {
  const s = cat(); for (const k in s.stats) s.stats[k] = 90;
  E.tick(s, T0 + 60 * 864e5, r);
  assert.equal(s.ill, null); for (const v of Object.values(s.stats)) assert.ok(v >= 25);
});

test('saat geri alınırsa göstergeler değişmez', () => {
  const s = cat(), b = { ...s.stats }; E.tick(s, T0 - 864e5, r);
  assert.deepEqual(s.stats, b); assert.equal(s.seen, T0 - 864e5);
});

test('kayıt geri yüklenir; bozuk kayıt null döner veya onarılır', () => {
  const s = run(cat(), 2); assert.deepEqual(E.load(JSON.stringify(s)), s);
  for (const bad of ['', '{', 'null', '[]', '5', '{"v":99}', '{"v":1,"phase":"x"}']) assert.equal(E.load(bad), null);
  const f = E.load(JSON.stringify({ ...s, stats: { tok: 'abc', enerji: 9999 }, ill: '__proto__', coins: -5, poops: 1e9, vaccines: null }));
  assert.ok(Object.values(f.stats).every(v => Number.isFinite(v) && v >= 0 && v <= 100));
  assert.equal(f.ill, null); assert.equal(f.coins, 0); assert.equal(f.poops, 3); assert.deepEqual(f.vaccines, []);
});

test('yeni yumurta yalnızca Pro ile, en fazla 4 kedi; altın ortak', () => {
  let s = cat(); s.coins = 33;
  assert.equal(E.newEgg(s, T0, false, r).ok, false);
  for (let i = 0; i < 3; i++) {
    s = E.newEgg(s, T0, true, r).state; assert.equal(s.phase, 'egg'); assert.equal(s.coins, 33);
    while (s.phase === 'egg') E.warmEgg(s); E.nameCat(s, 'Kedi' + i);
  }
  assert.equal(E.newEgg(s, T0, true, r).ok, false); assert.equal(s.den.length, 3);
  s.coins = 50; const w = E.switchCat(s, 0, T0); s = w.state;
  assert.equal(s.name, 'Pamuk'); assert.equal(s.coins, 50); assert.equal(s.den.length, 3);
  assert.ok(s.den.every(c => c.den.length === 0));
  assert.deepEqual(E.load(JSON.stringify(s)), s);
  assert.ok(JSON.stringify(s).length < 12000);
});

test('Pro bitince kediler kalır, Pro görünümler gizlenir', () => {
  const s = cat();
  assert.equal(E.setTheme(s, 'deniz', false).ok, false); assert.ok(E.setTheme(s, 'deniz', true).ok);
  assert.ok(E.setLook(s, 'papyon', true).ok); assert.equal(E.setLook(s, 'tasma', true).ok, false);
  assert.equal(E.themeOf(s, false), 'sari'); assert.equal(E.lookOf(s, false), '');
  assert.equal(E.themeOf(s, true), 'deniz'); assert.equal(E.lookOf(s, true), 'papyon');
});

test('ilk sürümün kaydı açılır ve tasması takılı kalır', () => {
  const s = cat(); s.extras = ['tasma']; const { look, theme, den, ...old } = s;
  const n = E.load(JSON.stringify(old)); assert.equal(n.look, 'tasma'); assert.deepEqual(n.den, []);
});

test('su içince çişi gelir, uyurken kum kabına gitmez, kap dolunca tutar', () => {
  const s = cat(); s.nextCase = 999; s.thirst = 60; const c = s.coins;
  assert.equal(E.drink(s).coins, 3); assert.equal(s.coins, c + 3); assert.equal(s.thirst, 0); assert.equal(E.drink(s).ok, false);
  s.asleep = true; s.stats.enerji = 0; run(s, 3); assert.equal(s.pees, 0); s.asleep = false;
  run(s, 2); assert.equal(s.pees, 1); assert.ok(s.bladder < 20);
  s.pees = 3; s.bladder = 100; run(s, 1); assert.equal(s.pees, 3); assert.equal(s.bladder, 100);
});

test('yavru kumu örtmeyi unutabilir; örtülür, temizlenince açık topak kalmaz', () => {
  const s = cat(); s.nextCase = 999; s.bladder = 100; let now = s.seen; E.tick(s, now += 1000, () => 0);
  assert.equal(s.pees, 1); assert.equal(s.bare, true); assert.ok(E.cover(s).ok); assert.equal(s.bare, false); assert.equal(E.cover(s).ok, false);
  s.poops = 1; s.bare = true; assert.equal(E.cleanPoop(s).coins, 5); assert.equal(s.poops, 0); assert.equal(s.pees, 1); assert.equal(s.bare, false);
  assert.equal(E.cleanPoop(s).coins, 3); assert.equal(E.dirt(s), 0); assert.equal(E.cleanPoop(s).ok, false);
  s.growth = 300; s.bladder = 100; E.tick(s, now += 1000, () => 0); assert.equal(s.bare, false); // yetişkin hep örter
});

test('çişi bilmeyen eski ve bozuk kayıtlar açılır', () => {
  const s = cat(), o = JSON.parse(JSON.stringify(s)); for (const k of ['pees', 'bladder', 'thirst', 'bare']) delete o[k];
  const a = E.load(JSON.stringify(o)); assert.equal(a.pees, 0); assert.ok(Number.isFinite(a.bladder + a.thirst)); assert.equal(a.bare, false);
  const b = E.load(JSON.stringify({ ...o, pees: 99, bladder: 'x', thirst: -4, bare: true })); assert.equal(b.pees, 3); assert.ok(Number.isFinite(b.bladder)); assert.equal(b.thirst, 0);
});

test('diş ve tırnak bakımı: gerekince altın verir, direk tırnağı törpüler', () => {
  const s = cat(); s.nextCase = 999; s.plaque = s.claws = 0; run(s, 5); assert.ok(Math.abs(s.plaque - 11) < .5); assert.ok(Math.abs(s.claws - 15) < .5);
  assert.equal(E.brushTeeth(s).ok, false); assert.equal(E.clipClaws(s).ok, false);
  s.plaque = s.claws = 80; const c = s.coins; assert.ok(E.brushTeeth(s).ok); assert.ok(E.clipClaws(s).ok); assert.equal(s.coins, c + 10); assert.equal(s.plaque + s.claws, 0);
  s.extras = ['tirmalama']; run(s, 5); assert.ok(Math.abs(s.claws - 7.5) < .5);
});

test('banyo: yalnızca çamurluyken, hasta kedi yıkanmaz, uyurken kirlenmez', () => {
  const s = cat(); s.nextCase = 999; s.mud = 0; run(s, 5); assert.ok(Math.abs(s.mud - 10) < .5); assert.equal(E.bathe(s).ok, false);
  s.mud = 80; s.ill = 'pire'; assert.equal(E.bathe(s).ok, false); assert.equal(s.mud, 80);
  s.ill = null; s.stats.temiz = 20; const c = s.coins, r = E.bathe(s); assert.ok(r.ok); assert.equal(s.coins, c + 8); assert.deepEqual([s.mud, s.stats.temiz], [0, 100]); assert.equal(E.bathe(s).ok, false);
  s.ill = 'tuy'; s.mud = 90; assert.ok(E.bathe(s, true).ok); assert.equal(s.mud, 0); s.ill = null;
  s.asleep = true; s.stats.enerji = 10; run(s, 1); assert.equal(s.mud, 0);
  const o = JSON.parse(JSON.stringify(s)); delete o.mud; assert.equal(E.load(JSON.stringify(o)).mud, 15); assert.equal(E.load(JSON.stringify({ ...o, mud: 'x' })).mud, 15); assert.equal(E.load(JSON.stringify({ ...o, mud: 999 })).mud, 100);
});

test('numaralar yaşla açılır, üç derste öğrenilir, gösteri iki numara ister', () => {
  const s = cat(); s.stats.enerji = 100; assert.equal(E.teach(s, 'don').ok, false); assert.equal(E.teach(s, '__proto__').ok, false); assert.equal(E.startShow(s).ok, false);
  for (let i = 0; i < 3; i++) assert.equal(E.teach(s, 'pati').coins, 4);
  assert.deepEqual(E.learned(s), ['pati']); assert.equal(E.teach(s, 'pati').coins, undefined); s.stats.enerji = 100;
  for (let i = 0; i < 3; i++) E.teach(s, 'zipla');
  s.stats.enerji = 14; assert.equal(E.startShow(s).ok, false); s.stats.enerji = 50; assert.equal(E.startShow(s).ok, true); assert.equal(s.stats.enerji, 35);
  const p = E.program(s); assert.equal(p.length, E.SHOW); p.forEach((t, i) => assert.ok(E.learned(s).includes(t) && t !== p[i - 1]));
  const f = E.load(JSON.stringify({ ...s, tricks: { pati: 99, zipla: 'x', kötü: 3 }, showBest: 50, plaque: null })); assert.deepEqual(f.tricks, { pati: 3 }); assert.equal(f.showBest, 8); assert.ok(Number.isFinite(f.plaque));
});

test('her kedinin değişmeyen bir sevdiği yer vardır, bir kez bulunur ve kayıtta kalır', () => {
  const s = cat(), f = E.favOf(s); assert.ok(f in E.SPOTS); assert.equal(E.favOf(E.load(JSON.stringify(s))), f);
  assert.equal(new Set('Boncuk Pamuk Mırnav Tekir Duman Limon Zeytin Karamel Şeker Paşa'.split(' ').map(name => E.favOf({ name, coat: 'sari' }))).size, 4);
  s.stats.mutlu = 50; assert.equal(E.sweet(s).ok, true); assert.equal(s.stats.mutlu, 60); assert.equal(E.sweet(s).ok, false); assert.equal(s.stats.mutlu, 60); assert.equal(E.load(JSON.stringify(s)).fav, true);
  const u = cat(); u.asleep = true; assert.equal(E.sweet(u).ok, false); assert.equal(u.fav, false);
});

test('eşyaların yeri saklanır, bozuk yerler atılır, kediler arasında ortaktır', () => {
  const s = cat(); s.place.dik.kum = [1.2, .5]; s.place.yatay.agac = [99, -99];
  const r = E.load(JSON.stringify(s)); assert.deepEqual(r.place, { dik: { kum: [1.2, .5] }, yatay: { agac: [5, -3] } });
  assert.deepEqual(E.load(JSON.stringify({ ...s, place: { dik: { kum: ['a', 1], yok: [1, 1], minder: [1] }, yatay: [] } })).place, { dik: {}, yatay: {} });
  const { place, ...old } = s; assert.deepEqual(E.load(JSON.stringify(old)).place, { dik: {}, yatay: {} });
  const next = E.newEgg(s, T0, true, () => 0).state; assert.deepEqual(next.place, s.place);
});
