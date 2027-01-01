// Misafir kediler: klinikte iyileşen hastalar eve oyuna gelir, kediler adım adım arkadaş olur.
// DOM'suzdur, zaman ve gün dışarıdan verilir. Arkadaşlık geri gitmez, misafir çağırmamanın cezası yoktur.
export const LEVELS = [
  { at: 0, name: 'Yeni tanıştılar', about: 'Birbirlerine uzaktan bakıyorlar.' }, { at: 4, name: 'Tanıdık', about: 'Burun buruna koklaşıyorlar.' },
  { at: 12, name: 'Arkadaş', about: 'Birlikte koşuyor, kafa tokuşturuyorlar.' }, { at: 24, name: 'Can dostu', about: 'Birbirlerini yalıyor, birlikte uyuyorlar.' },
];
export const MAX = LEVELS.at(-1).at, PAID = 12; // günde ödül veren buluşma adımı
export const ACTS = {
  koku: { name: 'Koku', icon: 'mendil', from: 0, say: '{b} ile {a} birbirinin kokusunu tanıdı.', note: 'Önce koku, sonra tanışma', fact: 'Kediler birbirini önce kokuyla tanır. Yeni bir kedi eve gelince ilk günler ayrı odada durur. Kokuları bir bezle taşınır, sonra yavaş yavaş görüşürler.' },
  odul: { name: 'Ödül', icon: 'tok', from: 0, say: 'İkisi de ödülünü aldı, sıra hiç bozulmadı.', note: 'Herkesin kabı ayrı', fact: 'Yan yana güzel bir şey yiyen kediler birbirini iyi anıyla hatırlar. Ama her kedinin kendi mama kabı, su kabı ve kum kabı olmalıdır.' },
  oyna: { name: 'Oyun', icon: 'tuy', from: 1, tired: 5, say: 'Sırayla avlandılar. Ne güzel oyundu!', note: 'Oyun mu, kavga mı?', fact: 'Oyunda kediler sırayla kovalar, sesleri çıkmaz. Kulaklar yatar, tüyler kabarır, biri hep kaçarsa bu oyun değildir. O zaman araları nazikçe ayrılır, el araya sokulmaz.' },
  sev: { name: 'Sev', icon: 'mutlu', from: 2, say: '{a}, {b} için yalama servisi açtı!', note: 'Dost yıkaması', fact: 'Kediler sevdikleri kedinin başını ve boynunu yalar. Kokuları karışır, aynı aileden olduklarını böyle anlarlar.' },
  uyku: { name: 'Uyku', icon: 'moon', from: 3, say: 'Birlikte uyudular. Artık can dostular.', note: 'Uyku yumağı', fact: 'Kedi uyurken kendini koruyamaz. Bu yüzden yalnızca çok güvendiği kediye sokulup uyur.' },
};
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const int = (v, hi) => Number.isFinite(v) ? Math.floor(Math.min(hi, Math.max(0, v))) : 0;
const fill = (t, s, name) => t.replaceAll('{a}', s.name).replaceAll('{b}', name);

// Arkadaşlık iki kedi arasındadır: evdeki her kedi misafirle baştan tanışır. Kedinin adı ve rengi hiç değişmez.
const pair = (s, id) => `${s.coat}:${s.name}/${id}`, guestOf = k => k.slice(k.lastIndexOf('/') + 1), mine = s => Object.entries(s.vet.friends.p).filter(([k]) => k === pair(s, guestOf(k)));
export const blank = () => ({ p: {}, notes: {}, day: '', did: {}, paid: 0 });
export function fix(d, known) {
  const f = blank(); if (!d || typeof d !== 'object') return f;
  const keys = o => Object.keys(o && typeof o === 'object' ? o : {}).filter(k => k.includes('/') && k.length < 80 && known.includes(guestOf(k))).slice(0, 200);
  for (const k of keys(d.p)) if (Number.isFinite(d.p[k])) f.p[k] = int(d.p[k], MAX);
  for (const a in ACTS) if (own(d.notes ?? {}, a) && d.notes[a]) f.notes[a] = 1;
  if (/^\d{4}-\d\d-\d\d$/.test(d.day)) { f.day = d.day; f.paid = int(d.paid, 999); for (const k of keys(d.did)) if (Array.isArray(d.did[k])) f.did[k] = Object.keys(ACTS).filter(a => d.did[k].includes(a)); }
  return f;
}
export const points = (s, id) => s.vet.friends.p[pair(s, id)] ?? 0;
export const levelOf = n => LEVELS.findLastIndex(l => n >= l.at);
export const level = (s, id) => levelOf(points(s, id));
export const met = s => mine(s).length;
export const best = s => mine(s).filter(([, n]) => n >= MAX).length;
export const did = (s, id, today) => s.vet.friends.day === today ? s.vet.friends.did[pair(s, id)] ?? [] : [];
export const open = (s, id, act) => level(s, id) >= ACTS[act].from;
// Bugün bu arkadaşla sıradaki yeni adım
export const next = (s, id, today) => Object.keys(ACTS).find(a => open(s, id, a) && !did(s, id, today).includes(a) && !(ACTS[a].tired && s.stats.enerji < 10)) ?? null;

// Misafir gelebilir mi? Gerçekte de önce aşı ve sağlık gelir.
export function why(s, due = false) {
  if (s.asleep) return `${s.name} uyuyor. Uyanınca çağıralım.`;
  if (s.ill) return `${s.name} hasta. Önce iyileşsin, sonra arkadaş çağırırız.`;
  if (due) return `${s.name} için aşı günü geldi. Önce aşısını olsun, sonra arkadaş çağıralım.`;
  if (s.stats.enerji < 15) return `${s.name} çok yorgun. Biraz uyusun, sonra çağıralım.`;
  return '';
}
// Çağrılmak isteyen: bugün görüşülmemiş, can dostu olmaya en yakın arkadaş
export function wants(s, ids, today) {
  const free = ids.filter(id => !did(s, id, today).length); if (!free.length || s.vet.friends.day === today && Object.keys(s.vet.friends.did).some(k => k === pair(s, guestOf(k)))) return null;
  const going = free.filter(id => points(s, id) && points(s, id) < MAX), from = going.length ? going : free.filter(id => points(s, id) < MAX);
  return from.sort((a, b) => points(s, b) - points(s, a))[0] ?? null;
}
// Bir buluşma adımı bitti. Aynı adım aynı arkadaşla günde bir kez arkadaşlığı ilerletir, yine de istendiği kadar yapılır.
export function share(s, id, name, act, today) {
  if (!own(ACTS, act) || !open(s, id, act)) return { ok: false, msg: 'Bunun için biraz daha yakın arkadaş olmalılar.' };
  const A = ACTS[act], f = s.vet.friends; if (A.tired && s.stats.enerji < 10) return { ok: false, msg: `${s.name} yoruldu. Biraz dinlensinler.` };
  if (f.day !== today) { f.day = today; f.did = {}; f.paid = 0; }
  const list = f.did[pair(s, id)] ??= [], first = !list.includes(act), was = level(s, id), had = points(s, id);
  s.stats.mutlu = Math.min(100, s.stats.mutlu + (first ? 8 : 3)); if (A.tired) s.stats.enerji = Math.max(0, s.stats.enerji - A.tired);
  let coins = 0, xp = 0; if (first) { list.push(act); f.p[pair(s, id)] = Math.min(MAX, had + 2); if (++f.paid <= PAID) { coins += 3; xp += 2; } }
  const now = level(s, id), up = now > was ? now : 0; if (up) { coins += up === 3 ? 30 : 10; xp += up === 3 ? 10 : 4; }
  const page = !f.notes[act]; if (page) { f.notes[act] = 1; coins += 5; xp += 3; }
  s.coins += coins; return { ok: true, first, up, page, coins, xp, msg: fill(A.say, s, name) };
}
