// Kontrol günü: iyileştirilen hasta birkaç saat sonra yeniden gelir. Çocuk bulguyu öncekiyle karşılaştırır, tedavi sürsün mü bitsin mi karar verir.
// DOM'suzdur, saat dışarıdan verilir. Hasta ne kadar gecikilirse gecikilsin bekler, hiçbir şey kaybolmaz.
const H = 3600e3;
const held = ill => !!(PLANS[ill].long || PLANS[ill].always);
export const ROOM = 4; // aynı anda izlenen hasta
// tool: karşılaştırılan muayene, more: henüz iyileşmedi, well: iyileşti, tip: ne zaman kontrol gerekir, wait: ikinci kontrole kaç saat
export const PLANS = {
  nezle: { tool: 'termometre', more: 'Ateşi 39,3 derece. Düşüyor ama hâlâ biraz yüksek.', well: 'Ateşi 38,5 derece. Tam olması gerektiği gibi.', tip: 'Ateşin düştüğünü elle anlayamayız. Termometreyle yeniden ölçeriz.' },
  parazit: { tool: 'buyutec', more: 'Kuyruğunun altında bir iki parça daha var.', well: 'Kuyruğunun altı tertemiz. Hiç parça kalmamış.', tip: 'Parazit yumurtaları ilk ilaçtan sağ çıkabilir. Bu yüzden ilaç bir süre sonra yeniden verilir.' },
  mide: { tool: 'stetoskop', more: 'Karnı hâlâ biraz gurulduyor.', well: 'Karnından sakin, düzenli sesler geliyor.', tip: 'Karnı ağrıyan kedi önce az az yer. Rahatladıkça eski mamasına döner.' },
  pire: { tool: 'buyutec', more: 'Tüylerin dibinde birkaç siyah nokta daha var.', well: 'Tüylerin arası tertemiz. Tek bir pire yok.', tip: 'Pire yumurtaları evde haftalarca bekler. Bu yüzden damla belli aralıklarla tekrarlanır.' },
  tuy: { tool: 'stetoskop', more: 'Öğürmesi azalmış ama boğazından hâlâ ses geliyor.', well: 'Boğazı rahat, öğürme sesi kalmamış.', tip: 'Her gün birkaç dakika tarama, yutulan tüyü azaltır.' },
  idrar: { tool: 'el', more: 'Karnının altı yumuşamış ama dokununca hâlâ rahatsız.', well: 'Karnının altı yumuşacık, hiç rahatsız olmuyor.', tip: 'Bu sorun geri gelebilir. Su kabı hep dolu olur, kum kabındaki çiş topakları sayılır.' },
  kulak: { tool: 'buyutec', more: 'Kulağında biraz koyu kir daha var.', well: 'Kulağının içi pembe ve temiz.', tip: 'Kaşıntı geçse bile ilaç erken bırakılmaz. Bittiğine veteriner karar verir.' },
  kirik: { tool: 'rontgen', more: 'Kırığın çevresinde bulut gibi yeni kemik oluşmaya başlamış. Ama uçlar henüz birleşmemiş.', well: 'Kemik kaynamış! Kırık yerinde yalnızca küçük bir tümsek kalmış.', tip: 'Kırık yerinde önce yumuşak, sonra sert kemik oluşur. Gerçekte bu haftalar sürer, sargı erken açılmaz.', long: true, wait: 18 },
  yara: { always: true, tool: 'buyutec', more: 'Dikişlerin çevresi hâlâ pembe. İpler biraz daha durmalı.', well: 'Yara kapanmış, çevresi düz ve temiz. Dikişler artık alınabilir.', tip: 'Gerçekte dikişler genellikle 10-14 gün sonra alınır. O güne kadar boyunluk çıkarılmaz.' },
  yutma: { tool: 'rontgen', more: 'Düğme yok. Ama midesi hâlâ biraz şiş görünüyor.', well: 'Midesi bomboş ve rahat. Düğmeden iz yok.', tip: 'Ameliyat ya da işlem geçiren kedi evde sakin tutulur, az az beslenir.' },
  dis: { tool: 'buyutec', more: 'Diş etinin kenarında biraz tabaka daha var.', well: 'Dişleri bembeyaz, diş etleri pembe.', tip: 'Diş taşı temizlense de yeniden oluşur. Düzenli fırçalamak bunu yavaşlatır.' },
  goz: { tool: 'buyutec', more: 'Gözündeki kızarıklık azalmış ama bitmemiş.', well: 'Gözü pırıl pırıl, kızarıklık kalmamış.', tip: 'Göz damlası, göz iyi görünse de veterinerin söylediği güne kadar sürer.' },
  pati: { tool: 'buyutec', more: 'Dikenin yeri hâlâ biraz pembe.', well: 'Patisinde küçük bir iz bile kalmamış.', tip: 'Yara şişer, ısınır ya da akarsa beklenmez, hemen veterinere gösterilir.' },
  alerji: { tool: 'buyutec', more: 'Çenesindeki kızarıklık azalmış ama geçmemiş.', well: 'Çenesi tertemiz, kaşıntısı geçmiş.', tip: 'Özel mama denenirken başka hiçbir şey verilmez. Yoksa neyin dokunduğu anlaşılmaz.' },
};
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const num = (v, hi) => Number.isFinite(v) ? Math.min(hi, Math.max(0, Math.floor(v))) : 0;

export function fix(d, known) {
  const out = {}; for (const id of known) { const c = own(d ?? {}, id) ? d[id] : null; if (c && own(PLANS, c.ill) && (held(c.ill) || Object.keys(out).length < ROOM)) out[id] = { ill: c.ill, at: num(c.at, 1e15), n: num(c.n, 1), slow: c.slow === true }; } return out;
}
export const fixPrints = (d, known) => Object.fromEntries(known.filter(id => own(d ?? {}, id) && own(PLANS, d[id])).map(id => [id, d[id]]));
// Saat geri alınmışsa bekleme en baştaki süreden uzun olmaz.
export function settle(s, now) { for (const c of Object.values(s.vet.care)) c.at = Math.min(c.at, now + hours(c) * H); }
const hours = c => c.n ? PLANS[c.ill].wait ?? 6 : 3;
// Hasta iyileşti: kontrole çağrılır. Yer doluysa çağrılmaz. Dönen değer: kaç saat sonra, 0 ise kontrol yok.
export function plan(s, id, ill, now, rnd = Math.random) {
  const all = s.vet.care; if (!own(PLANS, ill) || all[id] || !held(ill) && Object.keys(all).length >= ROOM) return 0; // sargısı ya da dikişi kalan her zaman izlenir
  const c = all[id] = { ill, at: 0, n: 0, slow: !!PLANS[ill].long || rnd() < .3 }; c.at = now + hours(c) * H; return hours(c);
}
export const due = (s, now) => Object.keys(s.vet.care).filter(id => s.vet.care[id].at <= now).sort((a, b) => s.vet.care[a].at - s.vet.care[b].at);
export const later = (s, now) => Object.keys(s.vet.care).filter(id => s.vet.care[id].at > now).sort((a, b) => s.vet.care[a].at - s.vet.care[b].at);
export const well = c => !(c.slow && !c.n);
export const sees = c => PLANS[c.ill][well(c) ? 'well' : 'more'];
export function when(c, now) { const m = Math.max(1, Math.ceil((c.at - now) / 6e4)); return m < 60 ? `${m} dakika sonra gelecek` : `Yaklaşık ${Math.round(m / 60)} saat sonra gelecek`; }
// Kararın doğruluğu: bitti mi, sürsün mü?
export function judge(c, end) {
  if (end === well(c)) return { ok: true, msg: end ? 'Doğru karar! Tedavisi bitti.' : 'Doğru karar! Biraz daha bakıma ihtiyacı var.' };
  return { ok: false, msg: end ? 'Tam değil. Bulguyu bir daha oku: her şey düzelmiş mi?' : 'Tam değil. Bulguyu bir daha oku: geriye bir sorun kalmış mı?' };
}
// Kontrol bitti. Sürecekse yeni gün verilir; bittiyse hasta duvara pati izini bırakır.
export function finish(s, id, now) {
  const v = s.vet, c = own(v.care, id) ? v.care[id] : null; if (!c || c.at > now) return null; const end = well(c);
  if (!end) { c.n = 1; c.at = now + hours(c) * H; s.coins += 6; return { end, hours: hours(c), coins: 6, xp: 4, fresh: false, page: 0 }; }
  const fresh = !v.prints[id]; delete v.care[id]; v.prints[id] = c.ill; const n = Object.keys(v.prints).length, page = fresh && n % 6 === 0 ? n : 0, coins = 10 + (fresh ? 8 : 0) + (page ? 30 : 0);
  s.coins += coins; return { end, hours: 0, coins, xp: 6 + (fresh ? 4 : 0), fresh, page };
}
