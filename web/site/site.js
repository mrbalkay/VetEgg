// Tanıtım sitesi. Oyunun gerçek odası ve kedisi sayfanın arkasında yaşar; sayfalar değişince oda yerinde kalır.
import * as E from '../js/engine.js';
import * as store from '../js/store.js';
import * as snd from '../js/sound.js';

const $ = id => document.getElementById(id), body = document.body;
const saved = store.read(), mine = saved?.phase === 'home' ? saved : null; // oynamış ziyaretçi kendi kedisini görür
const cat = { coat: saved?.coat ?? E.COATS[Math.random() * E.COATS.length | 0], stage: mine ? E.stageOf(mine).id : 'yavru', look: mine ? E.lookOf(mine, store.isPro()) : '', egg: !saved || saved.phase === 'egg', warm: 0 };
let G = null, oda = '', renk = mine ? E.themeOf(mine, store.isPro()) : 'sari', sarili = false, busy = false, timer = 0;
let pots = [{ id: 'cim', k: 3, ripe: true }, { id: 'nane', k: 1, dry: true }, { id: 'aycicek', k: 3, ripe: true }];

// Her oda: sahnenin durumu, balondaki söz ve varsa elle yapılan iş.
const ODA = {
  yumurta: { soz: () => cat.egg ? 'Yumurtaya dokun, ısınsın' : mine ? `${mine.name} seni tanıdı. Okşasana!` : 'Merhaba! Adımı oyunda sen koy.' },
  mama: { soz: () => 'Acıktı. Kabı boş.', is: ['pour', { food: 'kuru' }, 'Paketi kabın üstünde tut'] },
  tara: { soz: () => 'Tüyleri karışmış', is: ['brush', {}, 'Tarağı tüylerin üstünde gezdir'], son: 'Pırıl pırıl oldu!' },
  oyun: { soz: () => 'Oyun oynamak istiyor', is: ['olta', {}, 'Oltayı salla, tüyleri kovalasın'], son: 'Yakaladı!' },
  klinik: { ton: 'klinik', soz: () => sarili ? 'Artık daha rahat. Teşekkür ederim!' : 'Bacağı ağrıyor', is: ['tedavi', { act: 'sar', tool: 'sargi', spot: 'leg', need: 4 }, 'Sargıyı bacağının çevresinde döndür'] },
  balkon: { ton: 'balkon', soz: () => 'Kelebeğe dokun, peşinden zıplasın' },
  oda: { soz: () => 'Odasını değiştirebilirsin' },
  son: { soz: () => 'Sevilmeyi bekliyor' },
  destek: { ton: 'klinik', soz: () => 'Nasıl yardım edelim?' },
  gizlilik: { soz: () => 'Şşt, uyuyor. Sırların burada güvende.' },
  kosullar: { ton: 'balkon', soz: () => 'Kısa tuttuk, okuması kolay' },
};
function durum(id) {
  const klinik = id === 'klinik', balkon = ODA[id].ton === 'balkon';
  return { phase: id === 'yumurta' && cat.egg ? 'egg' : 'home', warmth: cat.warm, coat: klinik ? 'gri' : cat.coat, stage: klinik ? 'genc' : cat.stage, mood: klinik && !sarili ? 'sad' : 'happy', ill: klinik && !sarili ? 'kirik' : null, poops: 0, pees: 0, bare: false, asleep: id === 'gizlilik', tangle: id === 'tara' ? 6 : 0, mud: 0,
    look: klinik ? '' : cat.look, theme: ODA[id].ton === 'klinik' ? 'klinik' : renk, clinic: klinik || balkon || id === 'destek', yard: balkon, pals: null, fav: '', signs: [], who: klinik ? 'hasta' : id === 'destek' ? 'destek' : '', trace: '', cast: klinik && sarili, mend: '', op: '', home: ['minder', 'bayrak', 'akvaryum'], place: {} };
}
const soz = t => { $('soz').textContent = t; $('soz').hidden = !t; };
function ciz() { if (!G) return; if (durum(oda).yard) G.garden(pots, null, 11); G.set(durum(oda)); body.dataset.ton = ODA[oda].ton ?? (renk === 'sari' ? '' : renk); }
function git(id) {
  if (!G || id === oda) return; birak(); G.finishMeal(); G.unwrap();
  if (oda && id !== 'yumurta') cat.egg = false; // aşağı inen ziyaretçi yumurtada takılmasın
  oda = id; ciz(); soz(ODA[id].soz());
}

/* ---------- Elle yapılan işler ---------- */
function birak() { clearTimeout(timer); if (!busy) return; busy = false; G.cancel(); $('is').hidden = true; for (const b of document.querySelectorAll('[data-yap]')) b.disabled = false; }
function yap(id) {
  if (!G) return; if (oda !== id) git(id); birak(); snd.pop(560);
  if (id === 'balkon') { if (G.yardBusy) return; const i = pots.findIndex(p => p.dry); if (i < 0) return soz('Hepsi suyunu içti. Gerisi zamana kalmış!'); soz('Su geliyor…'); return G.pour(i); }
  if (id === 'klinik' && sarili) { sarili = false; G.unwrap(); ciz(); }
  const [kind, opt, hint] = ODA[id].is; G.finishMeal(); busy = true; $('is').hidden = false; $('is').querySelector('b').style.width = 0; $('is').querySelector('[data-kendi]').disabled = false; soz(hint);
  for (const b of document.querySelectorAll('[data-yap]')) b.disabled = true;
  G.start(kind, { ...opt, onDone: () => { birak(); bitti(id); } });
}
function bitti(id) {
  if (id === 'mama') { soz('Çıtır çıtır…'); return G.eat('kuru', () => oda === 'mama' && soz('Oh, karnı doydu!')); }
  if (id === 'klinik') { sarili = true; ciz(); } G.cheer('happy', 3); G.sparkle(); snd.trill(); soz(ODA[id].son ?? ODA[id].soz());
}
function isit() {
  if (!cat.egg || oda !== 'yumurta') return; cat.warm = Math.min(100, cat.warm + 17); G.tapEgg(cat.warm);
  if (cat.warm < 100) return soz(cat.warm < 50 ? 'Bir daha! Daha çok ısınsın' : 'İçinden ses geliyor…');
  cat.egg = false; ciz(); soz(ODA.yumurta.soz()); $('baslik') && ($('baslik').textContent = 'Kedin çıktı, adını koy'); $('oyna') && ($('oyna').textContent = 'Kedimi büyüt');
  // Çıkan kedi oyuna taşınır: oyun açılınca aynı yavru adını bekler. Kayıtlı kedi ya da hesap varsa dokunulmaz.
  if (store.read()?.phase !== 'home' && store.read()?.phase !== 'naming' && !store.cloud.nick) store.write({ ...(saved ?? E.newGame(Date.now())), coat: cat.coat, warmth: 100, phase: 'naming' }, false);
}

/* ---------- Sayfalar ---------- */
// Ekranın ortasına en yakın kart, odanın ne göstereceğini seçer.
function bak() {
  if (body.dataset.sayfa !== 'tanitim') return git(body.dataset.sayfa);
  const top = innerWidth < 860 ? $('sahne').getBoundingClientRect().bottom : 64, mid = top + (innerHeight - top) * .45; let best = null, d = Infinity;
  for (const k of document.querySelectorAll('[data-oda]')) { const r = k.getBoundingClientRect(), x = r.top > mid ? r.top - mid : r.bottom < mid ? mid - r.bottom : 0; if (x < d) { d = x; best = k; } }
  if (best) git(scrollY < 40 ? 'yumurta' : best.dataset.oda);
}
function hazirla() {
  for (const a of document.querySelectorAll('#ust nav a, footer a')) new URL(a.href).pathname === location.pathname ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  if (mine && $('baslik')) { $('baslik').textContent = `${mine.name} seni bekliyor`; $('oyna').textContent = 'Oyuna dön'; }
  for (const b of document.querySelectorAll('[data-renk]')) b.setAttribute('aria-pressed', b.dataset.renk === renk);
  magaza(); sayac();
}
function magaza() {
  const el = document.querySelector('[data-magaza]'), { ios, android } = store.cloud.apps; if (!el || !(ios || android)) return; el.textContent = '';
  for (const [url, name] of [[ios, 'App Store\'dan indir'], [android, 'Google Play\'den indir']]) if (url) { const a = document.createElement('a'); a.href = url; a.textContent = name; el.append(a, ' '); }
}
// Gizlilik sayfasındaki anahtar, oyundaki "Oyun istatistiği" ile aynıdır.
function sayac() {
  const el = $('sayac'); if (!el) return; const on = store.shares(); el.hidden = false; el.querySelector('p').textContent = on ? 'Bu tarayıcıda oyun istatistiği açık.' : 'Bu tarayıcıda oyun istatistiği kapalı, sunucuda kaydın tutulmaz.'; el.querySelector('button').textContent = on ? 'Kapat ve kaydımı sil' : 'Yeniden aç';
}
const ic = u => u.origin === location.origin && /^\/(index\.html|(destek|gizlilik|kosullar)\.php)?$/.test(u.pathname);
let nav = 0;
async function ac(url, back) {
  const n = ++nav; let d;
  try { const r = await fetch(url, { headers: { Accept: 'text/html' } }); if (!r.ok) throw 0; d = new DOMParser().parseFromString(await r.text(), 'text/html'); if (!d.getElementById('sayfa')) throw 0; } catch { location.href = url; return; }
  if (n !== nav) return; if (!back) { history.replaceState({ y: scrollY }, ''); history.pushState({ y: 0 }, '', url); }
  $('sayfa').replaceChildren(...d.getElementById('sayfa').childNodes); document.title = d.title; body.dataset.sayfa = d.body.dataset.sayfa; hazirla();
  scrollTo(0, back ? history.state?.y ?? 0 : 0); $('sayfa').focus({ preventScroll: true }); bak();
}
history.scrollRestoration = 'manual'; addEventListener('popstate', () => { if (!location.hash) ac(location.href, true); });

addEventListener('click', e => {
  const b = e.target.closest('a, button'); if (!b) return;
  if (b.matches('a')) { const u = new URL(b.href, location.href); if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || b.target || u.hash || !ic(u)) return; e.preventDefault(); if (u.pathname !== location.pathname) { snd.pop(480); ac(u.href); } else scrollTo({ top: 0 }); return; }
  const d = b.dataset;
  if (d.yap) yap(d.yap);
  else if (d.renk) { renk = d.renk; git('oda'); ciz(); snd.pop(520); G?.cheer('happy', 1.5); for (const x of document.querySelectorAll('[data-renk]')) x.setAttribute('aria-pressed', x === b); }
  else if ('kendi' in d) { b.disabled = true; G.auto(); }
  else if ('birak' in d) { birak(); soz(ODA[oda].soz()); }
  else if ('sayac' in d) { const on = !store.shares(); store.share(on); if (!on) store.forgetDevice(); sayac(); snd.pop(on ? 560 : 320); }
  else if (b.id === 'ses') sesYaz(snd.toggle());
});
// Başlık açılınca kedi de kulak kabartır.
document.addEventListener('toggle', e => { if (e.target.matches?.('details') && e.target.open && G && oda && oda !== 'gizlilik') G.cheer('happy', .8); }, true);
for (const t of ['pointerdown', 'keydown', 'touchend', 'click']) addEventListener(t, snd.unlock, { capture: true, passive: true });
const sesYaz = on => { $('ses').textContent = on ? 'Sesi kapat' : 'Sesi aç'; };
addEventListener('scroll', () => { clearTimeout(timer); timer = setTimeout(bak, 120); }, { passive: true }); addEventListener('resize', bak);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => { /* site onsuz da çalışır */ }); // dosyaların yenisi gelsin
hazirla(); store.connect().then(ok => { magaza(); if (ok) store.hit(saved ?? E.newGame(Date.now()), { open: true, site: true }); });
try {
  if (!document.createElement('canvas').getContext('webgl2')) throw 0;
  const { createStage } = await import('../js/stage3d.js'), bos = () => {};
  G = createStage($('dunya'), { onManual: () => { $('is').querySelector('[data-kendi]').disabled = false; }, onEgg: isit, onTray: bos, onPet: bos, onPot: (i, pour) => { if (pour && !G.yardBusy) G.pour(i); else if (!pour) soz(['Kedi çimi', 'Kedi nanesi', 'Ayçiçeği'][i] ?? 'Burada bir misafir bitki büyür'); },
    onWater: i => { pots = pots.map((p, j) => j === i ? { ...p, k: 2, dry: false } : p); ciz(); soz('Oh, suyunu içti! Bak, büyüdü.'); snd.trill(); },
    onProgress: v => { $('is').querySelector('b').style.width = `${Math.round(v * 100)}%`; }, onGrab: () => soz('Elini yakaladı! Başını okşa.'), onSweet: yes => yes && soz('En sevdiği yer orası!') });
  $('ses').hidden = false; sesYaz(snd.enabled()); bak();
} catch (e) { if (e) console.warn('Oda açılamadı', e); body.classList.add('sade'); $('ses').hidden = true; }
