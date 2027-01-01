// Veterinerlik kariyeri: klinik hastaları, seviye, günlük görevler, albüm, mini oyun ödülü. DOM kullanmaz.
// Hepsi s.vet içindedir ve kediler arasında ortaktır. Gün kaçırmanın cezası yoktur.
import * as E from './engine.js';
import * as B from './bahce.js';
import * as F from './arkadas.js';
import * as C from './kontrol.js';
import * as R from './kurtarma.js';

export const LEVELS = [
  [0, 'Stajyer'], [30, 'Veteriner yardımcısı'], [80, 'Genç veteriner'], [150, 'Veteriner'], [250, 'Usta veteriner'],
  [380, 'Kedi uzmanı'], [540, 'Klinik şefi'], [730, 'Başhekim'], [960, 'Profesör'], [1250, 'Kedilerin efsanesi'],
].map(([xp, name], i) => ({ n: i + 1, xp, name }));

const P = (id, name, coat, stage, from, about) => ({ id, name, coat, stage, from, about });
export const PATIENTS = [
  P('tekir', 'Tekir', 'sari', 'yetiskin', 1, 'Mahallenin en hızlı ağaç tırmanıcısı.'), P('boncuk', 'Boncuk', 'gri', 'yavru', 1, 'Terlik gördü mü dayanamaz.'),
  P('zeytin', 'Zeytin', 'smokin', 'genc', 1, 'Hep takım elbiseyle gezer gibi.'), P('misket', 'Misket', 'benekli', 'yavru', 1, 'Yuvarlanan her şeyin peşinde.'),
  P('latte', 'Latte', 'krem', 'yetiskin', 1, 'Kahve kokusuna uyanır.'), P('minnos', 'Minnoş', 'gri', 'yetiskin', 1, 'Kucaktan inmek istemez.'),
  P('findik', 'Fındık', 'sari', 'yavru', 1, 'Kutulara sığmayı çok sever.'), P('karamel', 'Karamel', 'benekli', 'genc', 1, 'Perdelerin arkasına saklanır.'),
  P('duman', 'Duman', 'gri', 'genc', 2, 'Sessizce gelir, kimse duymaz.'), P('penguen', 'Penguen', 'smokin', 'yavru', 2, 'Suyla oynamaya bayılır.'), P('sultan', 'Sultan', 'krem', 'genc', 2, 'Evin padişahı o.'),
  P('portakal', 'Portakal', 'sari', 'genc', 3, 'Güneşli köşe onundur.'), P('ponpon', 'Ponpon', 'benekli', 'yetiskin', 3, 'Kuyruğunu yastık yapar.'), P('gece', 'Gece', 'smokin', 'yetiskin', 3, 'Gece koşusunu hiç kaçırmaz.'),
  P('bulut', 'Bulut', 'gri', 'yavru', 4, 'Pencereden kuşları sayar.'), P('safran', 'Safran', 'sari', 'yetiskin', 4, 'Mutfağın müfettişi.'), P('sutlac', 'Sütlaç', 'krem', 'yavru', 4, 'Uyurken gülümser.'),
  P('korsan', 'Korsan', 'benekli', 'genc', 5, 'Tek gözünü kısıp bakar.'), P('kaptan', 'Kaptan', 'smokin', 'genc', 5, 'Balıkçı teknesinde yaşar.'), P('gumus', 'Gümüş', 'gri', 'yetiskin', 5, 'Kütüphanede kitap bekler.'),
  P('lokum', 'Lokum', 'krem', 'yetiskin', 6, 'Herkesle hemen arkadaş olur.'), P('simit', 'Simit', 'sari', 'yavru', 6, 'Kıvrılınca tam bir halka.'),
  P('yildiz', 'Yıldız', 'smokin', 'yetiskin', 7, 'Çatıdan yıldızları izler.'), P('efe', 'Efe', 'benekli', 'yetiskin', 7, 'Mahallenin koruyucusu.'),
];
export const patient = id => PATIENTS.find(p => p.id === id);

export const TASKS = {
  heal: { name: 'Klinikte hasta iyileştir', icon: 'klinik', open: 'clinic' }, feed: { name: 'Acıkınca kedini doyur', icon: 'tok', do: 'food' },
  brush: { name: 'Kedini tara', icon: 'comb', do: 'brush' }, play: { name: 'Canı sıkılınca kedinle oyna', icon: 'top', do: 'toy' },
  clean: { name: 'Kum kabını temizle', icon: 'scoop', do: 'clean' }, check: { name: 'Kendi kedini muayene et', icon: 'stetoskop', do: 'exam' },
  catch: { name: 'Mama yağmurunda puan topla', icon: 'balik', open: 'rain' },
};
// Kedi dili: kedinin kendiliğinden yaptığı hareketler. Çocuk hareketi görür, anlamını bulur, sayfası açılır.
export const SIGNS = {
  kirp: { name: 'Yavaş göz kırpma', sees: 'sana bakıp gözlerini yavaşça kırpıyor', means: 'Sana güveniyorum, seni seviyorum.', wrong: ['Gözüme toz kaçtı.', 'Sana kızdım.'], tip: 'Sen de yavaşça göz kırparsan onun dilinde "ben de seni" demiş olursun.', reply: 'Sen de yavaşça göz kırptın. Çok sevindi!' },
  kuyruk: { name: 'Dik kuyruk', sees: 'kuyruğunu havaya dikmiş geliyor', means: 'Merhaba! Seni gördüğüme sevindim.', wrong: ['Korkuyorum, uzak dur.', 'Kuyruğum ağrıyor.'], tip: 'Yavru kediler annelerini de kuyruklarını dikerek karşılar.', reply: 'Ona merhaba dedin!' },
  yala: { name: 'Yalanma', sees: 'patisini yalayıp yüzünü siliyor', means: 'Temizleniyorum, keyfim yerinde.', wrong: ['Patim çok lezzetli.', 'Bana banyo yaptır.'], tip: 'Kediler günün büyük bölümünü tüylerine bakarak geçirir. Bir yerini hiç durmadan yalıyorsa veterinere gösterilir.', reply: 'Temizliği bitene kadar bekledin. Aferin!' },
  gerin: { name: 'Gerinme', sees: 'ön patilerini uzatıp geriniyor', means: 'Rahatım, kaslarımı açıyorum.', wrong: ['Kavga etmek istiyorum.', 'Karnım ağrıyor.'], tip: 'Kediler uyuduktan sonra kaslarını uyandırmak için gerinir.', reply: 'Sen de gerindin. Oh!' },
  yogur: { name: 'Yoğurma', sees: 'patileriyle sırayla yeri yoğuruyor', means: 'Çok mutluyum, kendimi güvende hissediyorum.', wrong: ['Hamur açmak istiyorum.', 'Burası çok pis.'], tip: 'Yavruyken süt gelsin diye annelerinin karnını böyle iterlerdi. Büyüyünce de mutluyken yaparlar.', reply: 'Mırıltısını dinledin.' },
  somun: { name: 'Somun oturuşu', sees: 'patilerini altına topladı', means: 'Dinleniyorum, birazdan kalkabilirim.', wrong: ['Patilerimi kaybettim.', 'Oyun oynayalım!'], tip: 'Patilerini altına alan kedi hem ısınır hem dinlenir.', reply: 'Sessizce yanında oturdun.' },
  gobek: { name: 'Göbeğini açma', sees: 'yan yatıp göbeğini gösterdi', means: 'Sana güveniyorum. Ama göbeğime dokunma!', wrong: ['Göbeğimi gıdıkla.', 'Hastayım, beni kaldır.'], tip: 'Göbeği en korunmasız yeridir. Güvendiği için gösterir, dokunulunca çoğu kedi irkilir. Başını okşa.', reply: 'Göbeğine değil, başına dokundun. Doğru olan bu!' },
  pencere: { name: 'Kuş izleme', sees: 'kuşu gördü, çenesi titriyor', means: 'Bir av gördüm, çok heyecanlıyım!', wrong: ['Üşüdüm, titriyorum.', 'Dişlerimi fırçala.'], tip: 'Bu sese çatırdama denir. Evde oltayla oynamak avcılık isteğini giderir.', reply: 'Kuşu birlikte izlediniz.' },
  tirmala: { name: 'Tırmalama', sees: 'tırmalama yerini tırmalıyor', means: 'Tırnaklarıma bakıyorum, kokumu bırakıyorum.', wrong: ['Eşyaları bozmak istiyorum.', 'Buradan çıkmak istiyorum.'], tip: 'Patilerinin altında koku bezleri vardır. Tırmalayan kediye kızılmaz, tırmalama yeri verilir.', reply: 'Tırmalama yerini kullandığı için onu övdün.' },
  yeter: { name: 'Geriye yatan kulaklar', sees: 'kulaklarını yatırdı, kuyruğunu sallıyor', means: 'Bu kadar sevme yeter, biraz ara ver.', wrong: ['Daha hızlı okşa!', 'Çok neşeliyim.'], tip: 'Bu işareti görünce elini çek. Kediler tırmalamadan önce çoğu zaman böyle uyarır.', reply: 'Elini çektin. Seni anladığın için rahatladı.' },
};
// Fotoğraf albümü: kedinin o an ne yaptığını sahne söyler, her an bir kez ödül verir.
export const SHOTS = {
  poz: { name: 'Poz veriyor', page: 0, hint: 'Otururken çek' }, uyku: { name: 'Mışıl mışıl', page: 0, hint: 'Uyurken çek' }, mama: { name: 'Nyam nyam', page: 0, hint: 'Mamasını yerken çek' },
  mir: { name: 'Mır mır', page: 0, hint: 'Okşarken ya da hemen ardından çek' }, somun: { name: 'Kedi somunu', page: 0, hint: 'Patilerini altına alınca çek' },
  tirmala: { name: 'Hart hart', page: 1, hint: 'Tırmalarken çek' }, agac: { name: 'Zirvede', page: 1, hint: 'Kedi ağacının tepesinde çek' }, minder: { name: 'Minder keyfi', page: 1, hint: 'Minderinde çek' },
  pencere: { name: 'Kuş gözcüsü', page: 1, hint: 'Kuşa bakarken çek' }, yogur: { name: 'Hamur ustası', page: 1, hint: 'Patileriyle yoğururken çek' },
  av: { name: 'Uçan kedi', page: 2, hint: 'Oyunda zıpladığı an çek' }, numara: { name: 'Yıldız kedi', page: 2, hint: 'Numara yaparken çek' }, gerin: { name: 'Uzadıkça uzar', page: 2, hint: 'Gerinirken çek' },
  kuyruk: { name: 'Selam kuyruğu', page: 2, hint: 'Kuyruğu dikken çek' }, gobek: { name: 'Göbek açık', page: 2, hint: 'Göbeğini açınca çek' },
  kopuk: { name: 'Köpük canavarı', page: 3, hint: 'Köpük içindeyken çek' }, silkele: { name: 'Su fıskiyesi', page: 3, hint: 'Banyoda silkelenirken çek' }, kirp: { name: 'Kedi öpücüğü', page: 3, hint: 'Yavaşça göz kırparken çek' },
  yala: { name: 'Süslenme vakti', page: 3, hint: 'Yalanırken çek' }, yeter: { name: 'Yeter ama!', page: 3, hint: 'Kulaklarını yatırınca çek' },
  yanyana: { name: 'Yan yana', page: 4, hint: 'Misafir kediyle otururken çek' }, tanis: { name: 'Merhaba burnu', page: 4, hint: 'Burun buruna koklaşırken çek' }, yaris: { name: 'Pati takımı', page: 4, hint: 'Misafirle tüy avlarken çek' },
  dostyala: { name: 'Dost yıkaması', page: 4, hint: 'Arkadaşını yalarken çek' }, yumak: { name: 'Uyku yumağı', page: 4, hint: 'Can dostuyla uyurken çek' },
};
export const PAGES = ['Evde bir gün', 'Kedi keyfi', 'Hareketli anlar', 'Yakalaması zor', 'İki kedi'];
export const onPage = (s, i) => Object.keys(SHOTS).filter(id => SHOTS[id].page === i && s.vet.photos[id]).length;
const info = d => ({ t: int(d.t, 1e15), n: String(d.n ?? '').slice(0, 14), d: Math.max(1, int(d.d, 99999)), y: String(d.y ?? '').slice(0, 10) });
// Yeni an albüme girer. Çekilmiş anın fotoğrafı ancak istenirse değişir (swap).
export function snap(s, id, now, swap = false) {
  if (!own(SHOTS, id)) return null; const c = s.vet.photos, fresh = !c[id]; if (!fresh && !swap) return { fresh, page: -1, coins: 0, xp: 0, up: 0 };
  c[id] = info({ t: now, n: s.name, d: E.dayOf(s), y: E.stageOf(s).name }); if (!fresh) return { fresh, page: -1, coins: 0, xp: 0, up: 0 };
  const i = SHOTS[id].page, full = onPage(s, i) === Object.values(SHOTS).filter(x => x.page === i).length, coins = full ? 25 : 5; s.coins += coins; return { fresh, page: full ? i : -1, all: Object.keys(c).length === Object.keys(SHOTS).length, coins, ...gain(s, full ? 8 : 3) };
}
const POOL = [['feed', 2], ['brush', 1], ['play', 2], ['clean', 2], ['check', 1], ['catch', 15]];
const WAIT = 3 * 60e3, SOON = 60e3, ROOM = 3;

const blank = () => ({ xp: 0, album: {}, queue: [], next: 0, day: '', tasks: [], n: {}, got: [], gift: false, stamps: 0, best: 0, cases: {}, signs: {}, photos: {}, garden: B.blank(), friends: F.blank(), care: {}, prints: {}, rescue: R.blank() });
const int = (v, hi = 1e9) => Number.isFinite(v) ? Math.floor(Math.min(hi, Math.max(0, v))) : 0;
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);

export const levelOf = s => LEVELS.findLast(l => s.vet.xp >= l.xp);
export const nextLevel = s => LEVELS[levelOf(s).n] ?? null;
export const illsFor = n => Object.keys(E.ILLNESSES).filter(id => (E.ILLNESSES[id].from ?? 1) <= n);
export function unlocks(n) {
  return [...Object.values(E.TOOLS).filter(t => t.from === n).map(t => `Yeni alet: ${t.name}`), ...Object.values(E.ILLNESSES).filter(i => i.from === n).map(i => `Yeni hastalık: ${i.name}`), ...Object.values(E.EXTRAS).filter(i => i.from === n).map(i => `Dükkânda: ${i.name}`),
    ...(PATIENTS.some(p => p.from === n && n > 1) ? [`${PATIENTS.filter(p => p.from === n).length} yeni hasta`] : [])];
}

// Kayıttan geleni onarır; eski kayıtlarda kariyer yoktur, baştan başlar.
export function ready(s, now, today, rnd = Math.random) {
  const d = s.vet && typeof s.vet === 'object' ? s.vet : {}, v = s.vet = blank();
  for (const k of ['xp', 'stamps', 'best']) v[k] = int(d[k]);
  for (const p of PATIENTS) if (own(d.album ?? {}, p.id)) v.album[p.id] = Math.max(1, int(d.album[p.id], 3));
  for (const id in E.ILLNESSES) if (own(d.cases ?? {}, id) && int(d.cases[id])) v.cases[id] = int(d.cases[id], 9999);
  for (const id in SIGNS) if (own(d.signs ?? {}, id) && int(d.signs[id])) v.signs[id] = int(d.signs[id], 9999);
  for (const id in SHOTS) if (own(d.photos ?? {}, id) && int(d.photos[id]?.t, 1e15)) v.photos[id] = info(d.photos[id]);
  v.care = C.fix(d.care, PATIENTS.map(p => p.id)); v.prints = C.fixPrints(d.prints, PATIENTS.map(p => p.id)); C.settle(s, now);
  v.rescue = R.fix(d.rescue);
  v.friends = F.fix(d.friends, PATIENTS.map(p => p.id)); v.garden = B.fix(d.garden); B.tick(s, now);
  if (Array.isArray(d.queue)) for (const q of d.queue) if (patient(q?.id) && !v.care[q.id] && (q.ill === null || own(E.ILLNESSES, q.ill)) && !v.queue.some(x => x.id === q.id) && v.queue.length < ROOM) v.queue.push({ id: q.id, ill: q.ill });
  v.next = Number.isFinite(d.next) ? d.next : 0;
  if (Array.isArray(d.tasks)) v.tasks = d.tasks.filter(t => Array.isArray(t) && own(TASKS, t[0]) && int(t[1]) > 0).slice(0, 3).map(([k, n]) => [k, int(n, 99)]);
  if (v.tasks.length === 3 && /^\d{4}-\d\d-\d\d$/.test(d.day)) { v.day = d.day; v.gift = d.gift === true; v.got = v.tasks.map((_, i) => d.got?.[i] === true); for (const k in TASKS) v.n[k] = int(d.n?.[k], 9999); } else v.tasks = [];
  return tick(s, now, today, rnd);
}

// Dün biten ama alınmayan ödüller gün dönünce kendiliğinden verilir.
function settle(s, rnd) {
  const was = s.coins; s.vet.tasks.forEach((_, i) => claim(s, i)); openGift(s, rnd); return s.coins - was;
}
const hash = t => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
// Yeni gün gelince görevler yenilenir, bekleme odasına hasta gelir. today: 'YYYY-AA-GG', cihazın kendi günü.
export function tick(s, now, today, rnd = Math.random) {
  const v = s.vet; C.settle(s, now); R.settle(v.rescue, now);
  const ahead = (Date.parse(v.day) - Date.parse(today)) / 864e5 > 2; // saat ileri alınıp düzeltilmişse görevler takılı kalmasın
  if (today > v.day || ahead) {
    const late = v.day ? settle(s, rnd) : 0; if (late) v.late = late; // app.js oyuncuya söyler
    const first = !v.day, h = hash(today), rest = [...POOL], a = rest.splice(h % rest.length, 1)[0], b = rest[(h >>> 5) % rest.length];
    v.day = today; v.tasks = first ? [['brush', 1], ['heal', 1], ['feed', 1]] : [['heal', 2], a, b];
    v.n = Object.fromEntries(Object.keys(TASKS).map(k => [k, 0])); v.got = [false, false, false]; v.gift = false;
  }
  if (s.phase !== 'home') return s;
  if (v.next > now + WAIT) v.next = now; // cihazın saati geri alınmış
  if (!v.next) v.next = now;
  while (v.queue.length < ROOM && v.next <= now) { arrive(s, rnd); v.next += v.queue.length > 1 ? WAIT : SOON; if (v.queue.length === ROOM) v.next = Math.max(v.next, now); }
  return s;
}
function arrive(s, rnd) {
  const v = s.vet, n = levelOf(s).n, seen = p => v.album[p.id] ?? 0, free = PATIENTS.filter(p => p.from <= n && !v.care[p.id] && !v.queue.some(q => q.id === p.id));
  const low = Math.min(...free.map(seen)), pick = free.filter(p => seen(p) === low), p = pick[Math.floor(rnd() * pick.length)];
  // Hiç hasta görmemiş oyuncuya kolay bir vaka gelir. Sonra ara sıra yalnızca kontrole gelen olur, defterde olmayan hastalık daha sık gelir.
  const all = illsFor(n), fresh = all.filter(id => !v.cases[id]), ill = !Object.keys(v.album).length && !v.queue.length ? 'pire' : rnd() < .12 ? null : rnd() < .5 && fresh.length ? fresh[Math.floor(rnd() * fresh.length)] : all[Math.floor(rnd() * all.length)];
  v.queue.push({ id: p.id, ill });
}

// Klinikteki hasta, kuralları kendi kedininkiyle aynı olan geçici bir kedidir. Seçenekler telefona sığsın diye altıdır.
export function admit(s, i, rnd = Math.random) {
  const q = s.vet.queue[i]; if (!q) return null;
  const p = patient(q.id), cat = E.newGame(0, () => 0), others = illsFor(levelOf(s).n).filter(id => id !== q.ill), opts = q.ill ? [q.ill] : [];
  while (opts.length < 5 && others.length) opts.push(others.splice(Math.floor(rnd() * others.length), 1)[0]);
  const all = Object.keys(E.ILLNESSES); opts.sort((a, b) => all.indexOf(a) - all.indexOf(b));
  Object.assign(cat, { phase: 'home', name: p.name, coat: p.coat, growth: E.STAGES.find(x => x.id === p.stage).from, ill: q.ill, exam: { tools: [], wrong: 0, dx: null }, checkup: 1 });
  return { id: q.id, ill: q.ill, cat, opts };
}
// Kontrole gelen hasta: sağlıklı görünür, yalnızca sargısı ve röntgeni önceki derdini anlatır.
export function recall(s, id, now) {
  const c = s.vet.care[id], p = patient(id); if (!c || !p || c.at > now) return null; const cat = E.newGame(0, () => 0);
  Object.assign(cat, { phase: 'home', name: p.name, coat: p.coat, growth: E.STAGES.find(x => x.id === p.stage).from, ill: null, checkup: 1 });
  return { id, ill: null, cat, opts: [], back: { ...c }, trace: C.well(c) || C.PLANS[c.ill].tool === 'rontgen' ? '' : c.ill, cast: c.ill === 'kirik', undo: { kirik: 'sargi', yara: 'dikis' }[c.ill] ?? '', op: c.ill === 'yara' ? C.well(c) ? 'iyi' : 'pembe' : '', mend: c.ill === 'kirik' ? C.well(c) ? 'kaynak' : 'yeni' : '' };
}
// Kurtarılan yavru sahneye gelir
export function nurse(s, now) {
  const b = R.open(s, now); if (!b) return null; const cat = E.newGame(0, () => 0); Object.assign(cat, { phase: 'home', name: b.n || 'Minik yavru', coat: b.c, ill: null }); return { id: 'minik', ill: null, cat, opts: [], baby: true };
}
export function recheck(s, id, now) { const r = C.finish(s, id, now); if (!r) return null; count(s, 'heal'); const x = gain(s, r.xp); return { ...r, up: x.up }; }
export function heal(s, id, wrong, now, rnd = Math.random) {
  const v = s.vet, i = v.queue.findIndex(q => q.id === id); if (i < 0) return null;
  const { ill } = v.queue[i], stars = Math.max(1, 3 - wrong), fresh = !v.album[id], full = v.queue.length === ROOM, lv = levelOf(s).n;
  v.queue.splice(i, 1); v.album[id] = Math.min(3, (v.album[id] ?? 0) + 1); if (full) v.next = now + WAIT; if (!v.queue.length) v.next = Math.min(v.next, now + SOON);
  const coins = (ill ? 8 + lv : 5) + stars * 2 + (fresh ? 10 : 0); s.coins += coins; count(s, 'heal'); const page = noted(s, ill), back = C.plan(s, id, ill, now, rnd);
  return { stars, back, fresh, page, coins, ...gain(s, (ill ? 6 : 3) + stars * 3 + (page ? 5 : 0)) };
}
// Hastalık defteri: iyileştirilen her hastalık bir sayfa açar. Yeni sayfaysa true döner.
export function noted(s, ill) { if (!own(E.ILLNESSES, ill)) return false; const c = s.vet.cases, is = !c[ill]; c[ill] = (c[ill] ?? 0) + 1; return is; }

// Hareketin anlamı bulundu. İlk seferde sayfa açılır, on sayfa tamamlanınca bir kez ödül gelir.
export function caught(s, id) {
  if (!own(SIGNS, id)) return null; const c = s.vet.signs, page = !c[id]; c[id] = (c[id] ?? 0) + 1; if (!page) return { page, all: false, coins: 0, xp: 0, up: 0 };
  const all = Object.keys(c).length === Object.keys(SIGNS).length, coins = all ? 55 : 5; s.coins += coins; return { page, all, coins, ...gain(s, 5) };
}

export function gain(s, n) { const was = levelOf(s).n; s.vet.xp += n; const lv = levelOf(s).n; return { xp: n, up: lv > was ? lv : 0 }; }
export function count(s, kind, n = 1) { s.vet.n[kind] = kind === 'catch' ? Math.max(s.vet.n[kind], n) : s.vet.n[kind] + n; }
export const progress = (s, i) => { const [k, need] = s.vet.tasks[i]; return Math.min(need, s.vet.n[k]); };
export const taskDone = (s, i) => progress(s, i) >= s.vet.tasks[i][1];
// Görev şu an yapılamıyorsa nedenini söyler; oyuncu boşuna uğraşmaz, tok kedisini doyurmaz.
export function waiting(s, i) {
  const k = s.vet.tasks[i][0], c = structuredClone(s); if (k === 'heal') return '';
  if (s.asleep) return 'Kedin uyuyor';
  if (k === 'feed') return E.feed(c, 'kuru').coins ? '' : 'Şu an tok, acıkınca gel';
  if (k === 'play') return E.play(c, 'top').coins ? '' : s.stats.mutlu >= 80 ? 'Şu an keyfi yerinde' : 'Önce dinlenip iyileşmeli';
  if (k === 'clean') return E.dirt(s) ? '' : 'Kum kabı şu an temiz';
  return k === 'catch' && !E.play(c, 'top').ok ? 'Önce dinlenip iyileşmeli' : '';
}
export const claimable = s => s.vet.tasks.some((_, i) => taskDone(s, i) && !s.vet.got[i]) || giftReady(s);
export const giftReady = s => !s.vet.gift && s.vet.got.every(Boolean) && s.vet.got.length === 3;
export function claim(s, i) {
  const v = s.vet; if (!v.tasks[i] || v.got[i] || !taskDone(s, i)) return { ok: false, msg: '' };
  v.got[i] = true; s.coins += 10; return { ok: true, msg: 'Görev tamam!', coins: 10, ...gain(s, 5) };
}
export function openGift(s, rnd = Math.random) {
  if (!giftReady(s)) return { ok: false, msg: '' };
  const v = s.vet, food = rnd() < .5 ? 'yas' : 'tavuk'; v.gift = true; v.stamps++; s.pantry[food]++;
  const week = v.stamps % 7 === 0, coins = week ? 70 : 20; s.coins += coins;
  return { ok: true, coins, ...gain(s, 10), msg: `Kutudan ${coins} altın ve ${E.FOODS[food].name.toLocaleLowerCase('tr')} çıktı!${week ? ' Damga kartın doldu, 50 altın da hediye!' : ''}` };
}

// Mini oyun kediyle oynamak sayılır: enerji harcar, o yüzden üst üste sınırsız altın vermez. Bedel başta ödenir; kedi oyun sürerken yorulsa ya da hastalansa da ödül kaybolmaz.
export function startRain(s) { const r = E.play(s, 'top'); if (r.coins) count(s, 'play'); return r; }
export function endRain(s, score, paid = 0) {
  const v = s.vet, record = score > v.best, extra = Math.min(12, Math.floor(score / 4)); v.best = Math.max(v.best, score); s.coins += extra; count(s, 'catch', score);
  return { ok: true, score, record, coins: paid + extra, ...gain(s, Math.min(6, Math.floor(score / 6))) };
}
// Kedi gösterisi: bedeli (enerji) startShow'da ödenir. score: zamanında yapılan numara sayısı.
export function endShow(s, score) {
  score = Math.max(0, Math.min(E.SHOW, score));
  const record = score > s.showBest, coins = score * 2; s.showBest = Math.max(s.showBest, score); s.coins += coins; if (score) count(s, 'play');
  return { ok: true, score, record, coins, ...gain(s, score) };
}
// Kendi kedisine yaptığı, gerçekten gereken bakım da deneyim kazandırır.
export function cared(s, kind, r) { if (!r.ok || (kind === 'brush' || kind === 'check' ? false : !r.coins)) return { xp: 0, up: 0 }; if (own(TASKS, kind)) count(s, kind); return gain(s, r.coins ? 2 : 0); }
