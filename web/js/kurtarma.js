// Kurtarılan yavru: kapıya bırakılan minicik bir kedi altı turda büyütülür, tartılır ve ona uyan bir yuvaya gider.
// DOM'suzdur, saat dışarıdan verilir. Yavru ne kadar gecikilirse gecikilsin iyidir: o sırada klinik nöbetçisi bakar.
const H = 3600e3, DAY = 24 * H;
export const AFTER = 3, KEEP = 24; // kaç hasta iyileşince ilk kutu gelir, kaç yuva saklanır
export const NAMES = ['Pıtırcık', 'Limon', 'Çıtır', 'Çakıl', 'Badem', 'Mercan', 'Nohut', 'Zencefil', 'Fıstık', 'Kiraz', 'Poyraz', 'Pofuduk'];
const COATS = ['sari', 'gri', 'smokin', 'krem', 'benekli'];
// age: bu turdaki yaşı, w: gram, ask: [soru, doğru, yanlış, yanlışın nedeni], jobs: elle yapılanlar, tip: turun bilgisi, wait: sonraki tura kaç saat
export const ROUNDS = [
  { age: '5 günlük', w: 150, blind: true, ask: ['Yavru üşümüş. Önce ne yapalım?', 'Önce ısıtalım', 'Hemen süt verelim', 'Üşüyen yavru sütü sindiremez. Önce ısınmalı.'], jobs: ['isit', 'besle', 'tart'], tip: 'Yeni doğan yavru kendi kendine ısınamaz. Annesine ve kardeşlerine sokulur.', wait: 3 },
  { age: '1 haftalık', w: 210, blind: true, ask: ['Biberona ne koyalım?', 'Yavru kedi sütü', 'İnek sütü', 'İnek sütü yavru kedinin karnını ağrıtır. Ona özel süt tozu kullanılır.'], jobs: ['besle', 'sil', 'tart'], tip: 'Yavru kedi tuvaletini ilk haftalarda tek başına yapamaz. Annesi yalayarak yardım eder, biz ıslak pamuk kullanırız.', wait: 5 },
  { age: '10 günlük', w: 270, ask: ['Gözleri açılmaya başlamış. Nasıl yardım edelim?', 'Nemli pamukla nazikçe silelim', 'Parmağımızla açalım', 'Gözler zorla açılmaz, kendi zamanında açılır.'], jobs: ['goz', 'besle', 'tart'], tip: 'Yavru kedilerin gözleri 7-14 günlükken açılır. İlk günler her yavrunun gözü mavidir.', wait: 5 },
  { age: '3 haftalık', w: 400, ask: ['Süt içerken nasıl dursun?', 'Karnının üstünde', 'Sırtüstü', 'Sırtüstü içerse süt ciğerlerine kaçabilir.'], jobs: ['besle', 'sil', 'tart'], tip: 'Yavru sütünü içerken patileriyle yoğurur. Annesinin sütü böyle daha kolay gelir.', wait: 6 },
  { age: '5 haftalık', w: 560, ask: ['Dişleri çıktı! İlk maması nasıl olsun?', 'Yumuşak ve ezilmiş', 'Büyük, sert parçalar', 'Dişleri daha çok küçük. Yumuşak mamayla başlanır.'], jobs: ['mama', 'tart'], tip: 'Dört-beş haftalık yavru yavaş yavaş mamaya geçer. Su kabını da bu günlerde tanır.', wait: 6 },
  { age: '8 haftalık', w: 850, ask: ['Yuvaya hazır mı? Neye bakalım?', 'Sağlığına ve kilosuna', 'Tüylerinin rengine', 'Rengi önemli değil. Sağlıklı ve yeterince büyümüş olmalı.'], jobs: ['dinle', 'tart'], tip: 'Yavru kedi annesinden ve kardeşlerinden en az sekiz hafta ayrılmaz. Oyunu ve kibar ısırmayı onlardan öğrenir.', wait: 0 },
];
// Huy, ona uyan yuva ve yuvadan gelen mektuplar (1, 3 ve 7 gün sonra)
export const TRAITS = {
  oyuncu: { about: 'Kurdeleyi görünce hemen üstüne atlıyor. Çok oyuncu!', home: 'Her akşam oyun oynayan iki kardeş', gone: 'her akşam oyun oynayan iki kardeşle yaşayacak', hint: 'Bol bol oyun oynayacağı bir ev ona daha iyi gelir.', news: ['İlk akşam top peşinde koşmaktan yorulup terliğin içinde uyudu.', 'Kurdeleyi havada yakaladı! Kardeşler alkışladı.', 'Artık her akşam yemekten sonra kapıda oyun bekliyor.'] },
  sakin: { about: 'Kucağa kıvrılıp mırlamayı seviyor. Çok sakin bir kedi.', home: 'Evinde kitap okumayı seven Nermin Teyze', gone: 'kitap okumayı seven Nermin Teyze ile yaşayacak', hint: 'Sessiz, sakin bir ev ona daha iyi gelir.', news: ['İlk gece battaniyenin altına girdi ve hemen mırladı.', 'Kitap okurken sayfanın üstüne oturdu. Kitabı o da sevdi!', 'Sabahları Nermin Teyze uyanana kadar yanında bekliyor.'] },
  merakli: { about: 'Her kutunun içine bakıyor. Çok meraklı!', home: 'Camları fileli, duvarında tırmanma rafları olan ev', gone: 'camları fileli, duvarında tırmanma rafları olan bir evde yaşayacak', hint: 'Tırmanıp keşfedeceği güvenli bir ev ona daha iyi gelir.', news: ['İlk gün evdeki bütün dolapların içine tek tek baktı.', 'En üst rafa çıktı! Şimdi herkese oradan bakıyor.', 'Pencereden kuşları izliyor. File sayesinde güvende.'] },
};
const MAIL = [1, 3, 7];
const int = (v, hi = 1e15) => Number.isFinite(v) ? Math.min(hi, Math.max(0, Math.floor(v))) : 0;
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
export const blank = () => ({ baby: null, next: 0, homes: [], total: 0 });
export function fix(d) {
  const v = blank(), b = d?.baby, good = x => x && COATS.includes(x.c) && own(TRAITS, x.t); v.next = int(d?.next); v.total = int(d?.total, 99999);
  if (good(b)) { const r = int(b.r, ROUNDS.length - 1); v.baby = { c: b.c, t: b.t, n: NAMES.includes(b.n) ? b.n : '', r, s: int(b.s, ROUNDS[r].jobs.length + (r === ROUNDS.length - 1 ? 1 : 0)), at: int(b.at) }; }
  if (Array.isArray(d?.homes)) v.homes = d.homes.filter(x => good(x) && NAMES.includes(x.n)).slice(-KEEP).map(x => ({ c: x.c, t: x.t, n: x.n, at: int(x.at), m: int(x.m, MAIL.length) }));
  v.total = Math.max(v.total, v.homes.length); return v;
}
// Saat geri alınmışsa bekleme en baştaki süreden uzun olmaz.
export function settle(v, now) { const b = v.baby; if (b) b.at = Math.min(b.at, now + 6 * H); v.next = Math.min(v.next, now + 20 * H); for (const h of v.homes) h.at = Math.min(h.at, now); }
// Kapıda kutu var mı, yavru tur bekliyor mu?
export const box = (s, now) => !s.vet.rescue.baby && Object.keys(s.vet.album).length >= AFTER && s.vet.rescue.next <= now;
export const due = (s, now) => box(s, now) || !!s.vet.rescue.baby && s.vet.rescue.baby.at <= now;
export function open(s, now, rnd = Math.random) {
  const v = s.vet.rescue; if (!v.baby) { if (!box(s, now)) return null; const pick = l => l[Math.min(l.length - 1, Math.floor(rnd() * l.length))], last = v.homes.at(-1); v.baby = { c: pick(COATS.filter(c => c !== last?.c)), t: pick(Object.keys(TRAITS).filter(t => t !== last?.t)), n: '', r: 0, s: 0, at: 0 }; }
  return v.baby.at <= now ? v.baby : null;
}
// Dört isim önerisi: son yuvaya gidenlerinkiler önce elenir.
export function names(s) { const used = s.vet.rescue.homes.slice(-8).map(h => h.n), n = s.vet.rescue.total; return [...NAMES.slice(n % NAMES.length), ...NAMES.slice(0, n % NAMES.length)].filter(x => !used.includes(x)).slice(0, 4); }
export function call(s, n) { const b = s.vet.rescue.baby; if (!b || b.n || !NAMES.includes(n)) return false; b.n = n; return true; }
// Sıradaki adım: ad, soru, işlerden biri, tur ya da yuva
export function step(b) { const R = ROUNDS[b.r]; return !b.n ? 'ad' : !b.s ? 'soru' : R.jobs[b.s - 1] ?? (b.r === ROUNDS.length - 1 ? 'yuva' : 'tur'); }
export function ask(s, ok) { const b = s.vet.rescue.baby; if (!b || step(b) !== 'soru') return null; if (ok) b.s = 1; return { ok, msg: ok ? 'Doğru!' : ROUNDS[b.r].ask[3] }; }
export function did(s, job) { const b = s.vet.rescue.baby; if (!b || !b.n || ROUNDS[b.r].jobs[b.s - 1] !== job) return false; b.s++; return true; }
export const blind = b => !!ROUNDS[b.r].blind || b.r === 2 && b.s < 2; // gözleri üçüncü turda, silinince açılır
export const weights = b => ROUNDS.slice(0, b.r + (b.s > ROUNDS[b.r].jobs.length ? 1 : 0)).map(r => r.w); // tartıldığı kilolar
export function endRound(s, now) {
  const b = s.vet.rescue.baby; if (!b || step(b) !== 'tur') return null; const R = ROUNDS[b.r]; b.r++; b.s = 0; b.at = now + R.wait * H; s.coins += 8; return { hours: R.wait, coins: 8, xp: 6, tip: R.tip };
}
export function adopt(s, trait, now) {
  const v = s.vet.rescue, b = v.baby; if (!b || step(b) !== 'yuva' || !own(TRAITS, trait)) return null; if (trait !== b.t) return { ok: false, msg: TRAITS[b.t].hint };
  v.homes.push({ c: b.c, t: b.t, n: b.n, at: now, m: 0 }); v.homes = v.homes.slice(-KEEP); v.total++; v.baby = null; v.next = now + 20 * H; s.coins += 40; return { ok: true, n: b.n, c: b.c, t: b.t, coins: 40, xp: 15, tip: ROUNDS.at(-1).tip };
}
// Yuvadan gelen mektuplar sırayla okunur, her biri bir kez altın verir.
export const arrived = (h, now) => MAIL.filter(d => now - h.at >= d * DAY).length;
export const mail = (s, now) => s.vet.rescue.homes.filter(h => arrived(h, now) > h.m).length;
export function read(s, i, now) { const h = s.vet.rescue.homes[i]; if (!h || arrived(h, now) <= h.m) return null; h.m++; s.coins += 10; return { n: h.n, text: TRAITS[h.t].news[h.m - 1], coins: 10 }; }
export const grown = (h, now) => now - h.at < 2 * DAY ? 'b5' : now - h.at < 10 * DAY ? 'yavru' : 'genc';
// Yavru şu an neyi bekliyor?
const meal = b => ROUNDS[b.r].jobs.findIndex(j => j === 'besle' || j === 'mama');
export const state = b => step(b) === 'yuva' ? 'yuva arıyor' : b.r === ROUNDS.length - 1 ? 'son kontrolünü bekliyor' : meal(b) >= b.s - 1 ? 'acıktı' : 'bakımını bekliyor';
export const later = b => meal(b) < 0 ? 'son kontrolü var' : 'yine acıkacak';
export function when(b, now) { const m = Math.max(1, Math.ceil((b.at - now) / 6e4)); return m < 60 ? `${m} dakika sonra ${later(b)}` : `Yaklaşık ${Math.round(m / 60)} saat sonra ${later(b)}`; }
