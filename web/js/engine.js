// VetEgg oyun kuralları. DOM kullanmaz; zaman ve rastgelelik dışarıdan verilir.
// s.clock: oyunun açık kaldığı dakika. Kedi günü 3 oyun dakikasıdır.

export const DAY = 3;
export const STATS = { tok: 'Tokluk', temiz: 'Temizlik', mutlu: 'Mutluluk', enerji: 'Enerji', saglik: 'Sağlık' };
export const COATS = ['sari', 'gri', 'smokin', 'krem', 'benekli'];
export const STAGES = [
  { id: 'yavru', name: 'Yavru', from: 0 },
  { id: 'genc', name: 'Genç', from: 100 },
  { id: 'yetiskin', name: 'Yetişkin', from: 280 },
];

export const WATER = { name: 'Temiz su', note: 'Her zaman var, ücretsiz. En sağlıklı içecek' };
export const FOODS = {
  kuru: { name: 'Kuru mama', tok: 25, mutlu: 0, price: 0, note: 'Her zaman var, ücretsiz' },
  yas: { name: 'Yaş mama', tok: 35, mutlu: 8, price: 12, note: 'Doyurur ve sevindirir' },
  tavuk: { name: 'Haşlanmış tavuk', tok: 20, mutlu: 18, price: 15, note: 'Sade ve kemiksiz ödül' },
  sut: { name: 'Süt', tok: 10, mutlu: 5, price: 5, note: 'Kediler süt sever ama ya karnı?' },
};
export const TOYS = {
  top: { name: 'Yün top', mutlu: 18, price: 0 },
  fare: { name: 'Oyuncak fare', mutlu: 26, price: 40 },
  olta: { name: 'Tüylü olta', mutlu: 34, price: 75 },
};
// Numaralar parmak hareketiyle öğretilir. stage: kedinin öğrenebildiği ilk yaş.
export const TRICKS = {
  pati: { name: 'Pati ver', how: 'Patisine dokun', stage: 'yavru' }, zipla: { name: 'Zıpla', how: 'Parmağını yukarı kaydır', stage: 'yavru' },
  selam: { name: 'Selam ver', how: 'Parmağını sağa sola salla', stage: 'genc' }, yat: { name: 'Yat', how: 'Parmağını aşağı kaydır', stage: 'genc' },
  don: { name: 'Dön', how: 'Parmağınla daire çiz', stage: 'yetiskin' },
};
export const LEARNED = 3, SHOW = 8;
// home: odaya konan eşya, look: kedinin taktığı aksesuar. from: hangi veteriner seviyesinde açıldığı.
export const EXTRAS = {
  tasma: { name: 'Çıngıraklı tasma', price: 60, look: true }, minder: { name: 'Yumuşak yatak', price: 60, home: true }, bayrak: { name: 'Renkli bayraklar', price: 80, home: true, from: 2 }, fular: { name: 'Puantiyeli fular', price: 90, look: true, from: 2 },
  tirmalama: { name: 'Tırmalama direği', price: 120, home: true, from: 3 }, akvaryum: { name: 'Akvaryum', price: 200, home: true, from: 4 }, kep: { name: 'Veteriner kepi', price: 150, look: true, from: 5 }, fener: { name: 'Yıldız fener', price: 260, home: true, from: 6 },
};
export const LOOKS = { tasma: { name: 'Çıngıraklı tasma' }, fular: { name: 'Puantiyeli fular' }, kep: { name: 'Veteriner kepi' }, papyon: { name: 'Papyon', pro: true }, cicek: { name: 'Çiçekli taç', pro: true } };
export const PLACES = ['kum', 'tahta', 'tirmalama', 'minder', 'agac', 'akvaryum', 'fener']; // yeri değişebilen eşyalar
export const THEMES = { sari: { name: 'Güneşli oda' }, deniz: { name: 'Deniz odası', pro: true }, orman: { name: 'Orman odası', pro: true } };
export const CATS = { free: 1, pro: 4 };

export const TOOLS = {
  termometre: { name: 'Termometre', normal: 'Ateşi 38,5 derece. Kediler için normal.' },
  stetoskop: { name: 'Stetoskop', normal: 'Kalbi düzenli atıyor, nefesi temiz.' },
  buyutec: { name: 'Büyüteç', normal: 'Tüyleri parlak, gözleri ve burnu temiz.' },
  el: { name: 'Elle muayene', normal: 'Karnı yumuşak, dokununca rahat.' },
  rontgen: { name: 'Röntgen', from: 2, normal: 'Kemikleri sağlam, karnında yabancı bir şey yok.' }, // yalnızca klinikte
};

export const ILLNESSES = {
  nezle: {
    name: 'Nezle', sign: 'hapşırıyor',
    find: { termometre: 'Ateşi 39,8 derece. Biraz yüksek.', stetoskop: 'Burnu tıkalı, nefesi hırıltılı.', buyutec: 'Gözleri sulu, burnu akıyor.' },
    cure: 'Burun temizliği ve sıcak yatak', hint: 'Ateş, sulu göz ve akan buruna dikkat et.',
    learn: 'Yorgun kediler daha kolay hastalanır. Uyku ve karma aşı kediyi korur.',
  },
  parazit: {
    name: 'Bağırsak paraziti', sign: 'karnı şiş, iştahı tuhaf',
    find: { stetoskop: 'Bağırsağından guruldama geliyor.', buyutec: 'Kuyruğunun altında pirinç tanesi gibi parçalar var.', el: 'Karnı şiş ama yumuşak.' },
    cure: 'Parazit ilacı', hint: 'Kuyruk altındaki parçalar ve şiş karın önemli ipuçları.',
    learn: 'Kum kabını temiz tutmak paraziti önler. Temizlikten sonra ellerini yıka.',
  },
  mide: {
    name: 'Karın ağrısı', sign: 'karnını tutup miyavlıyor',
    find: { stetoskop: 'Karnı çok yüksek sesle gurulduyor.', el: 'Karnı gergin. Dokununca çekiliyor.' },
    cure: 'Hafif yemek ve bol su', hint: 'Karnına dokununca ne yaptığına bak. Tüylerinde sorun var mı?',
    learn: 'Çoğu yetişkin kedi sütü sindiremez. Kedi için en iyi içecek temiz sudur.',
  },
  pire: {
    name: 'Pire', sign: 'durmadan kaşınıyor',
    find: { buyutec: 'Tüylerin arasında zıplayan siyah noktalar var!', el: 'Sırtına dokununca kaşınmaya başlıyor.' },
    cure: 'Pire damlası', hint: 'Büyüteçle tüylerin arasına bak.',
    learn: 'Pireler evdeki yatak ve halıya da geçer. Onları da temizlemek gerekir.',
  },
  tuy: {
    name: 'Tüy yumağı', sign: 'öğürüyor',
    find: { stetoskop: 'Ciğerleri temiz ama boğazından öğürme sesi geliyor.', buyutec: 'Tüyleri dolaşık, dilinde tüyler var.' },
    cure: 'Malt macunu ve tarama', hint: 'Dolaşık tüyler ve dilindeki tüyler ne anlatıyor?',
    learn: 'Kediler yalanırken tüy yutar. Düzenli taramak yumağı azaltır.',
  },
  // Yalnızca klinikte, seviye yükseldikçe görülenler
  idrar: {
    name: 'İdrar yolu sorunu', from: 3, sign: 'kum kabına sık gidiyor ama az çiş yapıyor',
    find: { termometre: 'Ateşi 38,7 derece. Normal.', el: 'Karnının alt kısmı sert. Dokununca miyavlıyor.' },
    cure: 'Tedavi ve bol su', hint: 'Kum kabında ne oluyor? Karnının altına da bak.',
    learn: 'Kum kabına gidip çiş yapamayan kedi beklemez, hemen veterinere götürülür. Bol su içmek bu sorunu azaltır.',
  },
  kulak: {
    name: 'Kulak uyuzu', from: 2, sign: 'başını sallayıp kulağını kaşıyor',
    find: { buyutec: 'Kulağının içinde kahve telvesi gibi koyu kir var.', el: 'Kulağına dokununca başını kaçırıyor.' },
    cure: 'Kulak temizliği ve damlası', hint: 'Büyüteç kulağın içinde ne gösterdi?',
    learn: 'Kulak uyuzu kediden kediye geçer. Evdeki diğer kediler de kontrol edilmeli.',
  },
  kirik: {
    name: 'Kırık bacak', from: 2, sign: 'ön patisini yere basamıyor',
    find: { rontgen: 'Ön bacağındaki kemik ikiye ayrılmış. Kırık!', buyutec: 'Patisinde diken ya da yara yok.', el: 'Karnı rahat ama bacağı şiş. Dokununca çekiyor.' },
    cure: 'Bacağı sargıya almak', hint: 'Kemiğin içini hangi alet gösterir?',
    learn: 'Kırık kemiği röntgen gösterir. Pencereye ve balkona takılan tel, kedileri düşmekten korur.',
  },
  yara: {
    name: 'Yan tarafında yara', from: 3, sign: 'yan tarafını durmadan yalıyor',
    find: { buyutec: 'Tüylerinin altında küçük, açık bir yara var.', termometre: 'Ateşi 38,8 derece. Normal.' },
    cure: 'Yarayı dikip boyunluk takmak', hint: 'Yaladığı yerde tüylerin altına yakından bak.',
    learn: 'Kedi yarasını yalarsa dikişi açılabilir. Boyunluk bunu önler. Açık yara evde tedavi edilmez, veterinere gösterilir.',
  },
  yutma: {
    name: 'Düğme yutmuş', from: 4, sign: 'kusuyor, mamasına dokunmuyor',
    find: { rontgen: 'Midesinde yuvarlak, delikli bir şey var. Bu bir düğme!', stetoskop: 'Karnından çok az ses geliyor.', el: 'Karnına dokununca huzursuz oluyor.' },
    cure: 'Düğmeyi ince kıskaçla çıkarmak', hint: 'Karnının içini hangi alet gösterir?',
    learn: 'Düğme, ip ve lastik kediler için tehlikelidir. Küçük şeyleri ortada bırakma. Yutan kedi hemen veterinere götürülür.',
  },
  dis: {
    name: 'Diş taşı', from: 3, sign: 'maması ağzından düşüyor',
    find: { buyutec: 'Dişlerinde sarı kahverengi bir tabaka var.', el: 'Yanağına dokununca ağzını kaçırıyor.' },
    cure: 'Diş temizliği', hint: 'Ağzında ne gördün? Karnında bir sorun yok.',
    learn: 'Kedilerin dişleri de fırçalanır. Kediye özel macun gerekir, insan macunu zararlıdır.',
  },
  goz: {
    name: 'Göz iltihabı', from: 4, sign: 'gözünü kısıyor, gözü sulanıyor',
    find: { termometre: 'Ateşi 38,6 derece. Normal.', buyutec: 'Bir gözü kızarmış ve çapaklı. Burnu temiz.' },
    cure: 'Göz temizliği ve göz damlası', hint: 'Gözü sulu ama ateşi ve burnu nasıl?',
    learn: 'Göz ilaçlarını yalnızca veteriner seçer. Yanlış damla göze zarar verebilir.',
  },
  pati: {
    name: 'Patide diken', from: 5, sign: 'topallıyor, patisini yalıyor',
    find: { buyutec: 'Ön patisinde küçücük bir diken görünüyor!', el: 'Karnı rahat ama patisine dokununca çekiliyor.' },
    cure: 'Dikeni çıkarıp patiyi temizlemek', hint: 'Yürüyüşüne ve patisine dikkat et.',
    learn: 'Topallayan kedinin patisine nazikçe bakılır. Derine batan şeyi veteriner çıkarır.',
  },
  alerji: {
    name: 'Mama alerjisi', from: 6, sign: 'yüzünü ve boynunu kaşıyor',
    find: { buyutec: 'Çenesinde kızarıklık var ama pire yok.', el: 'Boynuna dokununca kaşınıyor.', stetoskop: 'Karnı biraz gurulduyor.' },
    cure: 'Veterinerin seçtiği özel mama', hint: 'Kaşınıyor ama pire yok. Yediği bir şey dokunuyor olabilir mi?',
    learn: 'Kediler uzun süredir yedikleri bir mamaya bile alerji geliştirebilir. Hangisinin dokunduğunu veteriner bulur.',
  },
};

export const VACCINES = {
  karma1: { name: 'Karma aşı, 1. doz', day: 2 },
  karma2: { name: 'Karma aşı, 2. doz', day: 4, after: 'karma1' },
  kuduz: { name: 'Kuduz aşısı', day: 6 },
};

const clamp = (v, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const yes = (msg, extra) => ({ ok: true, msg, ...extra });
const no = msg => ({ ok: false, msg });
const add = (s, k, n) => { s.stats[k] = clamp(s.stats[k] + n, k === 'saglik' ? 10 : 0); };
export const dirt = s => s.poops + s.pees; // kum kabında temizlenecek topak sayısı
export const smelly = s => s.poops > 0 || s.pees > 1;
const earn = (s, n) => { s.coins += n; };

export const dayOf = s => Math.floor(s.clock / DAY) + 1;
export const stageOf = s => STAGES.findLast(x => s.growth >= x.from);
export const vaccineDue = s => Object.keys(VACCINES).find(id => !s.vaccines.includes(id) && dayOf(s) >= VACCINES[id].day);

export function newGame(now, rnd = Math.random) {
  return {
    v: 1, phase: 'egg', warmth: 0, name: '', coat: COATS[Math.floor(rnd() * COATS.length)],
    stats: { tok: 60, temiz: 90, mutlu: 70, enerji: 85, saglik: 90 },
    clock: 0, seen: now, growth: 0, coins: 20, asleep: false,
    poops: 0, pees: 0, bladder: 40, thirst: 20, bare: false, plaque: 20, claws: 25, mud: 15, tricks: {}, showBest: 0, digest: [], filth: 0, overfed: 0, tired: 0, tangle: 0,
    ill: null, nextCase: 4 + rnd() * 2, exam: null, checkup: 0, cured: 0,
    pantry: { yas: 1, tavuk: 0, sut: 0 }, toys: ['top'], extras: [], place: { dik: {}, yatay: {} }, vaccines: [],
    look: '', theme: 'sari', fav: false, den: [], vet: null,
  };
}

export function warmEgg(s) {
  if (s.phase !== 'egg') return no('');
  s.warmth = clamp(s.warmth + 9);
  if (s.warmth >= 100) s.phase = 'naming';
  return yes('');
}

export function nameCat(s, name) {
  const n = String(name).trim().slice(0, 14);
  if (s.phase !== 'naming' || !n) return no('Yavruna bir isim yaz.');
  s.name = n; s.phase = 'home';
  return yes(`Hoş geldin, ${n}!`);
}

function sicken(s, id) {
  if (s.ill || s.exam) return;
  s.ill = id; s.filth = s.overfed = s.tired = s.tangle = 0;
}

export function tick(s, now, rnd = Math.random) {
  const min = (now - s.seen) / 60000;
  s.seen = now;
  if (s.phase !== 'home' || !(min > 0)) return;
  if (min > 1.5) return away(s, min);

  s.clock += min;
  add(s, 'tok', -(s.asleep ? 1.5 : 4) * min);
  add(s, 'temiz', -(1.5 + (s.poops * 4 + s.pees * 1.5) * (s.bare ? 1.5 : 1)) * min);
  add(s, 'mutlu', -(s.asleep ? 0 : 3 + (s.ill ? 3 : 0)) * min);
  add(s, 'enerji', (s.asleep ? 25 : -2.5) * min);
  if (s.asleep && s.stats.enerji >= 100) s.asleep = false;

  if (!s.asleep) s.mud = clamp(s.mud + 2 * min); s.plaque = clamp(s.plaque + 2.2 * min); s.claws = clamp(s.claws + (s.extras.includes('tirmalama') ? 1.5 : 3) * min); // tırmalama direği tırnakları törpüler
  // Kum kabı: uyurken gitmez. Kap doluysa çişini tutar ve huzursuz olur. Yavrular üstünü örtmeyi bazen unutur.
  s.thirst = clamp(s.thirst + (s.asleep ? 3 : 7) * min); s.bladder = clamp(s.bladder + (s.asleep ? 3 : 9) * min);
  if (!s.asleep) {
    const went = () => { s.bare = rnd() < { yavru: .4, genc: .15 }[stageOf(s).id]; };
    while (s.digest.length && s.digest[0] <= s.clock) { s.digest.shift(); if (s.poops < 3) { s.poops++; went(); } }
    if (s.bladder >= 100) { if (s.pees < 3) { s.pees++; s.bladder = 0; went(); } else add(s, 'mutlu', -3 * min); }
  }

  // Bakım eksikleri birikir ve belirli bir hastalığa dönüşür.
  s.filth = s.poops ? s.filth + s.poops * min : 0;
  const shield = s.vaccines.includes('karma1') ? 0.4 : 1;
  s.tired = s.stats.enerji < 15 ? s.tired + min * shield : 0;
  s.tangle += min;
  if (!s.ill && !s.exam) {
    if (s.filth >= 5) sicken(s, 'parazit');
    else if (s.tired >= 2) sicken(s, 'nezle');
    else if (s.tangle >= 12) sicken(s, 'tuy');
    else if (s.clock >= s.nextCase) sicken(s, ['pire', 'nezle', 'tuy'][Math.floor(rnd() * 3)]);
  }

  const { tok, temiz, mutlu, enerji } = s.stats, care = (tok + temiz + mutlu + enerji) / 400;
  add(s, 'saglik', (s.ill ? -4 : care > 0.5 ? 5 : care < 0.25 ? -3 : 0) * min);
  if (!s.ill) s.growth += (3 + (care > 0.5 ? care * 12 : 0)) * min;
}

// Oyun kapalıyken: yavaş, sınırlı düşüş. Hastalık başlamaz.
function away(s, min) {
  const drop = Math.min(40, min * 0.08);
  for (const k of ['tok', 'temiz', 'mutlu']) s.stats[k] = Math.max(Math.min(s.stats[k], 25), s.stats[k] - drop);
  add(s, 'enerji', min * 0.5);
  s.asleep = false;
  s.thirst = Math.max(s.thirst, Math.min(70, s.thirst + min * .5));
  if (min > 60) { if (!s.poops) { s.poops = 1; s.digest = []; } if (!s.pees) { s.pees = 1; s.bladder = 30; } }
}

const busy = s => s.phase !== 'home' ? no('Önce yavrun yumurtadan çıkmalı.') : s.asleep ? no(`${s.name} uyuyor. Önce uyandır.`) : null;

export function drink(s) {
  const b = busy(s); if (b) return b;
  if (s.thirst < 20) return no(`${s.name} şu an susamadı.`);
  const coins = s.thirst >= 55 ? 3 : 0;
  s.thirst = 0; s.bladder = clamp(s.bladder + 45); add(s, 'mutlu', 4); earn(s, coins);
  return yes(`${s.name} kana kana su içti. Birazdan kum kabına gider.`, { coins });
}
export function cover(s) {
  const b = busy(s); if (b) return b;
  if (!s.bare || !dirt(s)) return no('Kum zaten örtülü.');
  s.bare = false; add(s, 'mutlu', 4); add(s, 'temiz', 4); earn(s, 3);
  return yes('Örttün! Kediler kokularını saklamak için üstünü kumla örter.', { coins: 3 });
}

export function feed(s, id) {
  const b = busy(s); if (b) return b;
  if (!has(FOODS, id)) return no('Böyle bir mama yok.');
  const f = FOODS[id];
  if (f.price && !s.pantry[id]) return no(`${f.name} kalmadı. Dükkândan alabilirsin.`);
  if (f.price) s.pantry[id]--;
  const full = s.stats.tok >= 85, hungry = s.stats.tok < 60;
  add(s, 'tok', f.tok); add(s, 'mutlu', f.mutlu);
  if (s.digest.length < 3) s.digest.push(s.clock + 1.2);
  const wet = id === 'yas' || id === 'sut'; s.thirst = clamp(s.thirst + (wet ? -20 : 15)); if (wet) s.bladder = clamp(s.bladder + 15);
  if (id === 'sut' && !s.ill) { sicken(s, 'mide'); return yes(`${s.name} sütü içti ama karnı ağrımaya başladı.`); }
  if (full) {
    if (++s.overfed >= 2) { sicken(s, 'mide'); return yes(`Çok fazla oldu! ${s.name} karnını tutuyor.`); }
    return yes(`${s.name} zaten toktu. Biraz daha yerse karnı ağrır.`);
  }
  s.overfed = 0;
  if (hungry) earn(s, 3);
  return yes(`${s.name} afiyetle yedi.`, { coins: hungry ? 3 : 0 });
}

export function cleanPoop(s) {
  if (s.phase !== 'home') return no('');
  if (!dirt(s)) return no('Kum kabı tertemiz.');
  const big = s.poops > 0, coins = big ? 5 : 3;
  if (big) s.poops--; else s.pees--;
  add(s, 'temiz', big ? 22 : 10); earn(s, coins); s.bare = false;
  return yes(dirt(s) ? 'Biri gitti, devam et!' : 'Kum kabı tertemiz oldu. Ellerini yıkamayı unutma!', { coins });
}

export function play(s, id) {
  const b = busy(s); if (b) return b;
  if (!has(TOYS, id) || !s.toys.includes(id)) return no('Bu oyuncak sende yok.');
  if (s.stats.enerji < 15) return no(`${s.name} çok yorgun. Uyuması gerek.`);
  if (s.ill) return no(`${s.name} kendini iyi hissetmiyor. Önce muayene et.`);
  const bored = s.stats.mutlu < 80;
  add(s, 'mutlu', TOYS[id].mutlu); add(s, 'enerji', -12); add(s, 'tok', -4);
  if (bored) earn(s, 3);
  return yes(`${s.name} çok eğlendi!`, { coins: bored ? 3 : 0 });
}

export function brush(s) {
  const b = busy(s); if (b) return b;
  const due = s.tangle >= 2;
  s.tangle = 0;
  if (!due) return yes(`${s.name} zaten pırıl pırıl.`);
  add(s, 'temiz', 15); add(s, 'mutlu', 5); earn(s, 3);
  return yes('Tüyleri yumuşacık oldu.', { coins: 3 });
}

// Banyo: kedi kendini temizler, yalnızca iyice kirlenince yıkanır. Hasta kedi yıkanmaz.
export const MUDDY = 70;
export function bathe(s, washed = false) { // washed: yıkanmış kedi araya hastalık girse de temizdir
  const b = busy(s); if (b) return b;
  if (s.ill && !washed) return no(`${s.name} hasta. Hasta kedi yıkanmaz, önce iyileşsin.`);
  if (s.mud < 40 && !washed) return no(`${s.name} tertemiz. Kediler kendini yalayarak temizler, sık yıkanmaz.`);
  s.mud = 0; s.stats.temiz = 100; add(s, 'mutlu', 5); earn(s, 8);
  return yes('Mis gibi oldu! Suyu ılık olmalı, kulağına su kaçmamalı.', { coins: 8 });
}
export function brushTeeth(s) {
  const b = busy(s); if (b) return b;
  if (s.plaque < 35) return no(`${s.name} için dişler tertemiz. Biraz sonra yine bak.`);
  s.plaque = 0; add(s, 'saglik', 4); earn(s, 5);
  return yes('Dişleri parladı! Kedilere özel macun kullanılır, insan macunu onlara zararlıdır.', { coins: 5 });
}
export function clipClaws(s) {
  const b = busy(s); if (b) return b;
  if (s.claws < 40) return no('Tırnakları kısa, kesmeye gerek yok.');
  s.claws = 0; add(s, 'saglik', 4); earn(s, 5);
  return yes('Tırnakları kısaldı! Yalnızca şeffaf ucu kesilir, pembe yer canını acıtır.', { coins: 5 });
}

export const canLearn = (s, id) => has(TRICKS, id) && STAGES.indexOf(stageOf(s)) >= STAGES.findIndex(x => x.id === TRICKS[id].stage);
export const learned = s => Object.keys(TRICKS).filter(id => s.tricks[id] >= LEARNED);
function fit(s) {
  const b = busy(s); if (b) return b;
  if (s.stats.enerji < 15) return no(`${s.name} çok yorgun. Uyuması gerek.`);
  return s.ill ? no(`${s.name} kendini iyi hissetmiyor. Önce muayene et.`) : null;
}
export function teach(s, id) {
  const b = fit(s); if (b) return b;
  if (!canLearn(s, id)) return no('Bunu öğrenmek için biraz büyümeli.');
  const was = s.tricks[id] ?? 0, name = TRICKS[id].name;
  add(s, 'enerji', -8); add(s, 'tok', -2); add(s, 'mutlu', 6);
  if (was >= LEARNED) return yes(`${name}: ${s.name} hiç unutmamış!`);
  s.tricks[id] = was + 1; earn(s, 4);
  return yes(was + 1 < LEARNED ? `Güzel ders! ${name} için ${LEARNED - was - 1} ders kaldı.` : `${s.name} artık biliyor: ${name}! Kediler bağırınca değil, ödülle öğrenir.`, { coins: 4 });
}
export function startShow(s) {
  const b = fit(s); if (b) return b;
  if (learned(s).length < 2) return no('Gösteri için iki numara öğrenmeli.');
  add(s, 'enerji', -15); add(s, 'tok', -4); add(s, 'mutlu', 10);
  return yes('');
}
// Arka arkaya aynı numara gelmez.
export function program(s, rnd = Math.random) {
  const all = learned(s), list = [];
  while (list.length < SHOW) { const pool = all.filter(id => id !== list.at(-1)); list.push(pool[Math.floor(rnd() * pool.length)]); }
  return list;
}

// Her kedinin en çok sevdiği bir okşanma yeri vardır. Adından ve renginden çıkar, hiç değişmez.
export const SPOTS = { cene: 'çenesinin altı', yanak: 'yanakları', kulak: 'kulaklarının arası', sirt: 'omuzları' };
export const favOf = s => Object.keys(SPOTS)[([...s.name + s.coat].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7) >>> 6) % 4];
export function sweet(s) {
  if (busy(s) || s.fav) return no('');
  s.fav = true; add(s, 'mutlu', 10);
  return yes(`Buldun! ${s.name} için en güzel yer ${SPOTS[favOf(s)]}.`);
}

export function pet(s) {
  if (busy(s)) return no('');
  add(s, 'mutlu', 0.5);
  return yes('');
}

export function toggleSleep(s) {
  if (s.phase !== 'home') return no('');
  if (!s.asleep && s.stats.enerji > 92) return no(`${s.name} hiç uykulu değil.`);
  s.asleep = !s.asleep;
  return yes(s.asleep ? `İyi uykular, ${s.name}.` : `Günaydın, ${s.name}!`);
}

export function startExam(s) {
  const b = busy(s); if (b) return b;
  s.exam = { tools: [], wrong: 0, dx: null };
  return yes('');
}
export const endExam = s => { s.exam = null; };

export function examine(s, tool) {
  if (!s.exam || !has(TOOLS, tool)) return no('');
  if (!s.exam.tools.includes(tool)) s.exam.tools.push(tool);
  return yes(finding(s, tool));
}
export const finding = (s, tool) => ILLNESSES[s.ill]?.find[tool] ?? TOOLS[tool].normal;

export function diagnose(s, id) {
  if (!s.exam) return no('');
  if (s.exam.tools.length < 2) return no('Karar vermeden önce en az iki muayene yap.');
  if (id !== (s.ill ?? 'saglikli')) {
    s.exam.wrong++;
    return no(s.ill ? `Tam değil. İpucu: ${ILLNESSES[s.ill].hint}` : 'Tam değil. İpucu: Bulguların hepsi normal görünüyor mu?');
  }
  s.exam.dx = id;
  if (id !== 'saglikli') return yes('Doğru teşhis! Şimdi tedaviyi seç.');
  const pay = s.checkup < dayOf(s) ? 5 : 0;
  s.checkup = dayOf(s); s.exam = null; earn(s, pay);
  return yes(`${s.name} sapasağlam!`, { coins: pay, done: true });
}

export function treat(s, id) {
  if (!s.exam?.dx || !s.ill) return no('');
  if (id !== s.ill) { s.exam.wrong++; return no(`Bu tedavi ${ILLNESSES[s.ill].name.toLocaleLowerCase('tr')} için uygun değil. Bir daha düşün.`); }
  // Karın ağrısına oyuncu yol açar; süt içirip altın kazanmak kârlı olmasın.
  const pay = id === 'mide' ? 5 : Math.max(10, 30 - s.exam.wrong * 5), learn = ILLNESSES[id].learn;
  s.ill = null; s.exam = null; s.cured++; s.filth = s.overfed = s.tired = s.tangle = 0;
  s.nextCase = s.clock + 5 + (s.cured % 3) * 1.5;
  add(s, 'saglik', 35); add(s, 'mutlu', 15); earn(s, pay);
  return yes(`${s.name} iyileşti!`, { coins: pay, learn, done: true });
}

export function vaccinate(s, id) {
  const b = busy(s); if (b) return b;
  if (!has(VACCINES, id) || s.vaccines.includes(id)) return no('Bu aşı zaten yapıldı.');
  const v = VACCINES[id];
  if (dayOf(s) < v.day) return no(`Bu aşının günü ${v.day}. gün.`);
  if (v.after && !s.vaccines.includes(v.after)) return no('Önce 1. doz yapılmalı.');
  if (s.ill) return no('Hasta kediye aşı yapılmaz. Önce iyileştir.');
  s.vaccines.push(id); add(s, 'saglik', 10); earn(s, 15);
  return yes(`${s.name} cesurdu! Aşısı yapıldı.`, { coins: 15 });
}

export function buy(s, id, level = 10) {
  const it = has(FOODS, id) ? FOODS[id] : has(TOYS, id) ? TOYS[id] : has(EXTRAS, id) ? EXTRAS[id] : null;
  if (!it || !it.price) return no('Bu satılık değil.');
  if (s.toys.includes(id) || s.extras.includes(id)) return no('Bu zaten sende var.');
  if ((it.from ?? 1) > level) return no(`${it.from}. seviyede açılır.`);
  if (s.coins < it.price) return no(`${it.price - s.coins} altın daha gerekiyor.`);
  s.coins -= it.price;
  if (has(FOODS, id)) s.pantry[id]++; else (has(TOYS, id) ? s.toys : s.extras).push(id);
  if (it.look) s.look = id;
  return yes(`${it.name} alındı.`);
}

export function setLook(s, id, pro) {
  if (id && !has(LOOKS, id)) return no('');
  if (id && LOOKS[id].pro && !pro) return no('Bu aksesuar Pro ile gelir.');
  if (has(EXTRAS, id) && !s.extras.includes(id)) return no('Bunu dükkândan alabilirsin.');
  s.look = id;
  return yes('');
}
export function setTheme(s, id, pro) {
  if (!has(THEMES, id)) return no('');
  if (THEMES[id].pro && !pro) return no('Bu oda Pro ile gelir.');
  s.theme = id;
  return yes('');
}
// Pro bittiyse Pro görünümler gizlenir, seçim kayıtta kalır.
export const lookOf = (s, pro) => s.look && (pro || !LOOKS[s.look].pro) ? s.look : '';
export const themeOf = (s, pro) => pro || !THEMES[s.theme].pro ? s.theme : 'sari';

// Birden çok kedi: etkin kedi s, diğerleri s.den içinde. Altın ve eşyalar ortaktır.
const SHARED = ['coins', 'pantry', 'toys', 'extras', 'theme', 'place', 'vet'];
function handOver(from, to, den) {
  for (const k of SHARED) to[k] = from[k];
  from.exam = null; from.asleep = false; from.den = []; from.vet = null;
  to.den = den;
  return to;
}
export function newEgg(s, now, pro, rnd = Math.random) {
  if (s.phase !== 'home') return no('Önce bu yumurtayla ilgilen.');
  if (s.den.length + 1 >= (pro ? CATS.pro : CATS.free)) return no(pro ? `En fazla ${CATS.pro} kedin olabilir.` : 'Yeni yumurta Pro ile gelir.');
  return yes('Yeni bir yumurta!', { state: handOver(s, newGame(now, rnd), [...s.den, s]) });
}
export function switchCat(s, i, now) {
  const next = s.den[i];
  if (!next) return no('');
  const den = s.den.map((c, n) => n === i ? s : c), to = handOver(s, next, den);
  tick(to, now);
  return yes(to.name ? `${to.name} seni özlemiş!` : '', { state: to });
}

// Kaydı doğrular. Okunamıyorsa null, eksik alanlar varsa onarılmış durum döner.
export function load(json) {
  let d; try { d = JSON.parse(json); } catch { return null; }
  return restore(d, true);
}
function restore(d, top) {
  if (!d || d.v !== 1 || !['egg', 'naming', 'home'].includes(d.phase)) return null;
  const s = newGame(0, () => 0);
  const num = (v, def, lo = 0, hi = 1e9) => Number.isFinite(v) ? clamp(v, lo, hi) : def;
  const list = (v, src) => Array.isArray(v) ? [...new Set(v)].filter(x => has(src, x)) : [];
  s.phase = d.phase; s.name = String(d.name ?? '').slice(0, 14);
  if (s.phase === 'home' && !s.name) s.phase = 'naming';
  if (COATS.includes(d.coat)) s.coat = d.coat;
  for (const k in s.stats) s.stats[k] = num(d.stats?.[k], s.stats[k], k === 'saglik' ? 10 : 0, 100);
  for (const k of ['clock', 'growth', 'coins', 'filth', 'overfed', 'tired', 'tangle', 'checkup', 'cured', 'nextCase']) s[k] = num(d[k], s[k]);
  s.seen = num(d.seen, 0, 0, 1e15);
  s.warmth = num(d.warmth, 0, 0, 100); s.poops = Math.floor(num(d.poops, 0, 0, 3)); s.pees = Math.floor(num(d.pees, 0, 0, 3));
  s.fav = d.fav === true;
  for (const o of ['dik', 'yatay']) for (const id of PLACES) { const p = d.place?.[o]?.[id]; if (Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])) s.place[o][id] = [clamp(p[0], -5, 5), clamp(p[1], -3, 2)]; }
  s.bladder = num(d.bladder, s.bladder, 0, 100); s.thirst = num(d.thirst, s.thirst, 0, 100); s.bare = d.bare === true && dirt(s) > 0;
  s.mud = num(d.mud, s.mud, 0, 100); s.plaque = num(d.plaque, s.plaque, 0, 100); s.claws = num(d.claws, s.claws, 0, 100); s.showBest = Math.floor(num(d.showBest, 0, 0, SHOW));
  for (const id in TRICKS) { const n = Math.floor(num(d.tricks?.[id], 0, 0, LEARNED)); if (n) s.tricks[id] = n; }
  s.digest = Array.isArray(d.digest) ? d.digest.filter(Number.isFinite).slice(0, 3) : [];
  for (const k in s.pantry) s.pantry[k] = Math.floor(num(d.pantry?.[k], 0, 0, 999));
  s.toys = [...new Set(['top', ...list(d.toys, TOYS)])];
  s.extras = list(d.extras, EXTRAS); s.vaccines = list(d.vaccines, VACCINES);
  s.ill = has(ILLNESSES, d.ill) ? d.ill : null; s.asleep = d.asleep === true;
  if (top && d.vet && typeof d.vet === 'object') s.vet = d.vet; // klinik.js onarır
  s.look = has(LOOKS, d.look) ? d.look : d.look === undefined && s.extras.includes('tasma') ? 'tasma' : '';
  if (has(THEMES, d.theme)) s.theme = d.theme;
  if (top && Array.isArray(d.den)) s.den = d.den.slice(0, CATS.pro - 1).map(c => restore(c, false)).filter(Boolean);
  return s;
}
