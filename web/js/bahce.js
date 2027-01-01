// Balkon: saksılar, sulama, hasat ve bitki defteri. DOM kullanmaz. Hepsi s.vet.garden içindedir, kediler arasında ortaktır.
// Bitkiler gerçek saatle büyür. Susuz kalan bitki solmaz, yalnızca bekler.
import { stageOf } from './engine.js';

const MIN = 60e3;
export const POTS = 3, GROWN = 3; // üç sulamada olgunlaşır
export const SEEDS = {
  cim: { name: 'Kedi çimi', step: MIN, time: 'Yaklaşık 3 dakikada büyür', note: 'Kediler kemirmeyi sever', coins: 4, xp: 1, pick: 'Kedine ver' },
  nane: { name: 'Kedi nanesi', step: 10 * MIN, time: 'Yaklaşık yarım saatte büyür', note: 'Kokusu büyük kedileri neşelendirir', coins: 12, xp: 4, pick: 'Koklat' },
  aycicek: { name: 'Ayçiçeği', step: 60 * MIN, time: 'Yaklaşık 3 saatte açar', note: 'Çekirdeğini kuşlar sever', coins: 25, xp: 8, pick: 'Çekirdeğini topla' },
};
const L = (name, safe, about) => ({ name, safe, about });
export const PLANTS = {
  zambak: L('Zambak', false, 'Kediler için en tehlikeli çiçektir. Poleni bile böbreklerini hasta eder. Kedili eve hiç girmez.'),
  gerbera: L('Gerbera', true, 'Renkli bir papatyaya benzer. Kedili evde vazoya konabilir.'),
  lale: L('Lale', false, 'En zararlı yeri toprağın altındaki soğanıdır. Kediler toprağı eşelerken bulabilir.'),
  menekse: L('Afrika menekşesi', true, 'Yaprakları kadife gibidir. Kediye zarar vermez.'),
  aloe: L('Aloe vera', false, 'İnsan kremlerinde kullanılır, ama yaprağını ısıran kedinin karnı bozulur.'),
  kurdele: L('Kurdele çiçeği', true, 'Sallanan yaprakları kedilere oyuncak gibi gelir. Zararsızdır.'),
  nergis: L('Nergis', false, 'Mis gibi kokar, ama soğanı da çiçeği de kediyi hasta eder.'),
  gul: L('Gül', true, 'Zehirli değildir. Yine de dikeni patiye batabilir.'),
  zakkum: L('Zakkum', false, 'Yol kenarlarında çok görülür. Her yeri zehirlidir, kalbe zarar verir.'),
  feslegen: L('Fesleğen', true, 'Mutfaktaki fesleğen kediye zarar vermez.'),
  deve: L('Deve tabanı', false, 'Yaprağını çiğneyen kedinin ağzı yanar ve şişer.'),
  biberiye: L('Biberiye', true, 'Kokusu güçlüdür, zehirli değildir. Kediler çoğu zaman yanından geçer gider.'),
};
export const RULE = 'Kedin zararlı ya da bilmediğin bir bitkiyi yerse, hatta yalarsa, hemen bir yetişkine söyle. Hasta görünmese bile veterineri arayın.';

const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), no = msg => ({ ok: false, msg });
export const blank = () => ({ pots: Array(POTS).fill(null), book: {}, day: '', kept: '', cut: ['', 0] }); // cut: o gün ödül veren çim hasadı, kept: balkonda kalan son güvenli bitki
// Kayıttan geleni onarır. Saksı: { id, g: tamamlanan büyüme, w: sulandıysa sonraki büyümenin zamanı, yoksa 0 }
export function fix(d) {
  const g = blank(); if (!d || typeof d !== 'object') return g;
  for (let i = 0; i < POTS; i++) { const p = d.pots?.[i]; if (own(SEEDS, p?.id)) g.pots[i] = { id: p.id, g: Number.isFinite(p.g) ? Math.min(GROWN, Math.max(0, Math.floor(p.g))) : 0, w: Number.isFinite(p.w) && p.w > 0 ? p.w : 0 }; }
  for (const id in PLANTS) if (own(d.book ?? {}, id) && d.book[id]) g.book[id] = 1;
  if (/^\d{4}-\d\d-\d\d$/.test(d.day)) g.day = d.day;
  if (Array.isArray(d.cut) && /^\d{4}-\d\d-\d\d$/.test(d.cut[0]) && Number.isFinite(d.cut[1])) g.cut = [d.cut[0], Math.max(0, Math.floor(d.cut[1]))];
  if (own(PLANTS, d.kept) && PLANTS[d.kept].safe) g.kept = d.kept; return g;
}
export function tick(s, now) {
  for (const p of s.vet.garden.pots) if (p?.w) {
    const { step } = SEEDS[p.id]; if (p.w > now + step) p.w = now + step; // cihazın saati geri alınmış
    if (now >= p.w) { p.g = Math.min(GROWN, p.g + 1); p.w = 0; }
  }
}
// Sahnenin ve balonun gördüğü hali. k: 0-3 arası boy
export const look = (s, now) => s.vet.garden.pots.map(p => p && { id: p.id, k: Math.min(GROWN, p.g + (p.w ? Math.max(0, 1 - (p.w - now) / SEEDS[p.id].step) : 0)), dry: !p.w && p.g < GROWN, ripe: p.g >= GROWN, left: p.w ? Math.max(0, p.w - now) : 0, last: !!p.w && p.g === GROWN - 1 });
// Büyüyen bitki ne zaman ne ister?
export const soon = p => `${wait(p.left)} ${p.last ? 'hazır olur' : 'su ister'}.`;
export function wait(ms) { const m = Math.ceil(ms / MIN); return m < 2 ? 'Bir dakika içinde' : m < 60 ? `${m} dakika sonra` : 'Bir saat sonra'; }

export function sow(s, i, id) {
  const { pots } = s.vet.garden; if (!(i in pots) || pots[i] || !own(SEEDS, id)) return no('');
  pots[i] = { id, g: 0, w: 0 }; return { ok: true, msg: `${SEEDS[id].name} ekildi. Şimdi sulayalım.` };
}
export function water(s, i, now) {
  const p = s.vet.garden.pots[i]; if (!p) return no('Önce bir tohum ek.'); if (p.g >= GROWN) return no('Büyümesi bitti, toplayabilirsin.'); if (p.w) return no('Toprağı hâlâ nemli. Çok su da köke iyi gelmez.');
  p.w = now + SEEDS[p.id].step; return { ok: true, xp: 1, msg: p.g ? 'Oh, suyunu içti!' : 'Tohum suyu içti. Birazdan filizlenir.' };
}
export const PAID = 5; // günde bu kadar çim hasadı altın verir, sonrası yalnızca keyif
export function pick(s, i, today = '') {
  if (s.ill) return no(`${s.name} hasta. Önce iyileşsin.`);
  const g = s.vet.garden, { pots } = g, p = pots[i]; if (!p || p.g < GROWN) return no('Daha büyümesi gerek.');
  let { coins, xp } = SEEDS[p.id]; const id = p.id, n = s.name, kid = stageOf(s).id === 'yavru', add = v => { s.stats.mutlu = Math.min(100, s.stats.mutlu + v); };
  if (id === 'cim') { p.g = 1; p.w = 0; } else pots[i] = null; // kesilen çim yeniden uzar
  if (id === 'cim') { if (g.cut[0] !== today) g.cut = [today, 0]; if (++g.cut[1] > PAID) coins = xp = 0; }
  s.coins += coins; add(id === 'nane' && !kid ? 20 : id === 'cim' ? 8 : 5);
  return { ok: true, id, coins, xp, kid, msg: id === 'cim' ? `${n} çimi kemirdi. Çim yeniden uzar, sulamaya devam et.` : id === 'aycicek' ? `Çekirdekleri kuşlara bıraktın. ${n} onları izlemeye bayıldı!` : kid ? `${n} kokladı, hiç umursamadı. Yavrular kedi nanesinden etkilenmez, büyüyünce yine dene.` : `${n} kedi nanesine bayıldı! Azı yeter. Mutfaktaki nane başka bir bitkidir, kediye verilmez.` };
}

// Her gün bir bitki gelir. Defterde olmayanlar sırayla sorulur, hepsi bitince yenisi gelmez.
export const visitor = (s, today) => s.vet.garden.day === today ? null : Object.keys(PLANTS).find(id => !s.vet.garden.book[id]) ?? null;
export function answer(s, today, safe) {
  const g = s.vet.garden, id = visitor(s, today); if (!id) return null; const right = PLANTS[id].safe === safe;
  g.book[id] = 1; g.day = today; if (PLANTS[id].safe) g.kept = id; const all = Object.keys(g.book).length === Object.keys(PLANTS).length, coins = (right ? 8 : 4) + (all ? 50 : 0); s.coins += coins;
  return { id, right, all, coins, xp: right ? 5 : 3 };
}
export const ready = (s, today) => look(s, 0).filter(p => p?.ripe).length + (visitor(s, today) ? 1 : 0);
