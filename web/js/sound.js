// Kedi, mama, su, kum ve eşya sesleri gerçek kayıttır (ses/KAYNAKLAR.md). Kayıt inene kadar ve arayüz seslerinde WebAudio üretir.
import { DOSYA, KAYIT, MIRLAMA } from './sesler.js';

const LOUD = 1.3, IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
let ac, out, echo, noiseBuf, purrNode, on = true;
try { on = localStorage.getItem('vetegg.ses') !== '0'; } catch { /* özel pencere */ }
export const enabled = () => on;
export function toggle() { on = !on; try { localStorage.setItem('vetegg.ses', on ? '1' : '0'); } catch { /* özel pencere */ } if (on && used) { stale = true; since = Infinity; wake(); } else if (out) out.gain.setTargetAtTime(0, ac.currentTime, .03); return on; } // açınca bağlantı da yenilenir

// Ses bağlantısı. Telefon, arka plana geçen uygulamanın bağlantısını keser; dönüşte "çalışıyor" görünüp sessiz kalabilir.
// Bu yüzden gizlenince kapatılır, dönüşte yenisi kurulur. Çözülmüş kayıtlar (buf) saklanır, yeniden inmez.
// iPhone: WebKit ses oturumunun açık olduğunu sanıp yeniden istemeyebilir. Türünü değiştirip eski bağlantıyı kapatmak bunu sıfırlar.
const session = type => { if (IOS && navigator.audioSession) try { navigator.audioSession.type = type; } catch { /* eski sürüm */ } };
function build() {
  const AC = window.AudioContext ?? window.webkitAudioContext; if (!AC) return;
  session('auto'); drop(); session('ambient'); const c = ac = new AC(); stale = false; out = c.createGain(); out.gain.value = on ? LOUD : 0;
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; out.connect(comp).connect(c.destination);
  noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // Küçük, sıcak bir oda yankısı
  const ir = c.createBuffer(2, c.sampleRate * .7, c.sampleRate);
  for (let k = 0; k < 2; k++) { const x = ir.getChannelData(k); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 4; }
  const cv = c.createConvolver(); cv.buffer = ir; echo = c.createGain(); echo.gain.value = .22; echo.connect(cv).connect(out);
  c.onstatechange = () => { if (c === ac && c.state === 'interrupted') { doubt(c); away = IOS && used; } }; // telefon araması, alarm
}
function drop() {
  const c = ac; clearTimeout(probe); probe = 0; if (!c) return; ac = out = echo = purrNode = undefined; for (const k in when) delete when[k]; // yeni bağlantının saati sıfırdan başlar
  c.onstatechange = null; try { c.close()?.catch?.(() => {}); } catch { /* zaten kapanmış */ }
}
let used = false, stale = false, since = 0, probe = 0, away = false, rise = 0;
const doubt = c => { stale = true; since = c.currentTime; };
// Uyandırır ve gerçekten işleyip işlemediğine bakar: durumu "running" olmalı, saati ilerlemeli. Olmadıysa again kadar yeniden kurar, yetmezse sonraki dokunuşta kurulur.
function wake(again = 0) {
  if (!used || document.hidden) return; if (ac && stale && ac.state === 'running' && ac.currentTime > since) stale = false; // geç açıldı ama çalışıyor, bozma
  if (!ac || stale) build(); if (!ac) return;
  const c = ac; if (c.state !== 'running') try { c.resume()?.catch?.(() => {}); } catch { /* sonraki dokunuşta */ }
  if (probe && !again) return; clearTimeout(probe); const t = c.currentTime;
  probe = setTimeout(() => { probe = 0; if (c !== ac || document.hidden || c.state === 'running' && c.currentTime > t) return; doubt(c); if (again > 0) wake(again - 1); }, again ? 1000 : 2500); // kablosuz kulaklık geç açılabilir
}
// Tarayıcılar sesi ancak ilk dokunuştan sonra açar.
// iPhone'da dönüşten sonraki ilk dokunuş bağlantıyı bir kez daha yeniler: sessiz kalan bağlantı dışarıdan anlaşılmaz.
export function unlock() { used = true; clearTimeout(rise); rise = 0; const fresh = away; if (away) { away = false; if (ac) { stale = true; since = Infinity; } } wake(fresh ? 1 : 0); if (ac) load(); }
const sleep = () => { clearTimeout(probe); clearTimeout(rise); probe = rise = 0; away = IOS && used; drop(); };
// iPhone'da sayfa, uygulama etkinleşmeden 0,3-0,7 saniye önce görünür. O anda kurulan bağlantı sessiz kalır, bu yüzden beklenir.
const back = () => { if (document.hidden || rise) return; if (away && (!ac || stale)) rise = setTimeout(() => { rise = 0; wake(3); }, 1000); else wake(3); };
document.addEventListener('visibilitychange', () => document.hidden ? sleep() : back());
document.addEventListener('resume', back); // uygulama kabuğu öne gelince
addEventListener('pageshow', back); addEventListener('focus', back);
// Kayıtların hepsi tek dosyada. Kod çözücüler başa farklı boşluk ekler, gerçek başlangıç dosyanın başındaki işaretten bulunur.
let buf, zero = 0, busy, retry = 0;
async function load() {
  if (buf || busy || Date.now() < retry) return; busy = true;
  try {
    const a = await fetch(new URL('../' + DOSYA, import.meta.url)); if (!a.ok && a.status) throw 0; // iPhone uygulaması ses dosyasını durum kodu olmadan (0) verir
    // Ayrı bir çözücü: oyun o sırada arka plana geçip bağlantıyı kapatsa da çözme yarım kalmaz
    const OC = window.OfflineAudioContext ?? window.webkitOfflineAudioContext, b = await new OC(1, 1, 44100).decodeAudioData(await a.arrayBuffer()), d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * .3); let top = 0;
    for (let i = 0; i < n; i++) if (Math.abs(d[i]) > top) { top = Math.abs(d[i]); zero = i / b.sampleRate; }
    buf = b;
  } catch { retry = Date.now() + 5000; } // internet yok: sonraki dokunuşlarda yine denenir
  busy = false;
}
const live = () => ac && on && ac.state === 'running';
const r = (a, b) => a + Math.random() * (b - a);

function env(vol, t, a, len, wet = .5) {
  const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  g.connect(out); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w).connect(echo); }
  return g;
}
function tone(f, len, { type = 'sine', vol = .2, to = f, at = 0, a = .008, wet = .6 } = {}) {
  const t = ac.currentTime + at, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  o.connect(env(vol, t, a, len, wet)); o.start(t); o.stop(t + len + .05);
}
function hiss(len, { f = 2000, q = 1, vol = .2, at = 0, a = .004, type = 'bandpass', to = f, wet = .2 } = {}) {
  const t = ac.currentTime + at, n = ac.createBufferSource(), b = ac.createBiquadFilter(); n.buffer = noiseBuf; b.type = type; b.Q.value = q;
  b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); n.connect(b).connect(env(vol, t, a, len, wet)); n.start(t, Math.random()); n.stop(t + len + .05);
}
// Kedi sesi: testere dişi + ağız biçimini veren iki süzgeç
function voice(notes, len, { vol = .2, mouth = [[700, 1400], [1100, 2300], [600, 1300]], at = 0, rough = 0 } = {}) {
  const t = ac.currentTime + at, o = ac.createOscillator(), o2 = ac.createOscillator(), mix = ac.createGain(), g = env(vol, t, len * .18, len); o.type = 'sawtooth'; o2.type = 'triangle';
  notes.forEach((f, i) => { const at = t + len * i / (notes.length - 1); for (const x of [o, o2]) i ? x.frequency.linearRampToValueAtTime(f, at) : x.frequency.setValueAtTime(f, t); });
  const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = rough || 6; vg.gain.value = notes[0] * (rough ? .05 : .012); vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
  mix.gain.value = .35; o.connect(mix); o2.connect(mix);
  [0, 1].forEach(k => { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 3; mouth.forEach((m, i) => { const at = t + len * i / (mouth.length - 1); i ? b.frequency.linearRampToValueAtTime(m[k], at) : b.frequency.setValueAtTime(m[k], t); }); mix.connect(b).connect(g); });
  for (const x of [o, o2, vib]) { x.start(t); x.stop(t + len + .05); }
}
const play = f => (...a) => { if (live()) f(...a); };
// Kaydın bir çeşidini çalar; aynısı art arda gelmez. gap: bu kadar saniye geçmeden yenisi başlamaz. Kayıt yoksa false döner.
const last = {}, when = {};
function rec(name, { vol = 1, rate = 1, at = 0, wet = .12, gap = 0, spread = .05 } = {}) {
  if (!buf || !KAYIT[name]) return false;
  const t = ac.currentTime + at; if (gap && t - (when[name] ?? -9) < gap) return true; when[name] = t;
  const list = KAYIT[name]; let i = Math.floor(Math.random() * list.length); if (i === last[name]) i = (i + 1) % list.length; last[name] = i;
  const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = buf; n.playbackRate.value = rate * r(1 - spread, 1 + spread); g.gain.value = vol * .8;
  n.connect(g).connect(out); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w).connect(echo); }
  n.start(t, zero + list[i][0], list[i][1]); return true;
}
let size = 1; // yavru 1.35, yetişkin 1: küçük kedi daha ince miyavlar
export const setVoice = v => { size = v; };

export const meow = play(() => { if (rec('miyav', { rate: size })) return; const b = r(500, 580) * size; voice([b, b * 1.45, b * 1.3, b * .85], r(.45, .62), { vol: .26 }); });
export const mew = play(() => { if (rec('kisa', { rate: size * 1.04, vol: .8 })) return; const b = r(640, 760) * size; voice([b, b * 1.3, b * 1.1], .22, { vol: .2 }); });
export const sadMeow = play(() => { if (rec('uzgun', { rate: size, vol: .8 })) return; const b = 480 * size; voice([b * 1.2, b * 1.1, b * .7], .8, { vol: .2 }); });
export const trill = play(() => { if (rec('mir', { rate: size * .95 })) return; const b = r(420, 480) * size; voice([b, b * 1.2, b * 1.7], .34, { vol: .42, rough: 28 }); });
const nyam = i => { const b = (i % 2 ? 390 : 450) * size; voice([b * .9, b * 1.15, b * .8], .22, { vol: .34, mouth: [[380, 900], [900, 1700], [350, 800]], at: .05 }); };
export const bite = play(i => rec('kitir', { rate: 1.05 }) || nyam(i));
export const chew = play((soft, i) => { if (rec(soft ? 'sapir' : 'kitir', { rate: .9 + size * .1 }) && (i % 6 !== 5 || rec('mir', { rate: size, vol: .4, at: .1 }))) return;
  if (soft) { hiss(.09, { f: 900, to: 420, q: 2, vol: .3 }); tone(300, .07, { to: 150, vol: .14 }); }
  else for (let k = 0; k < 4; k++) hiss(r(.018, .04), { f: r(1800, 4200), q: 2.5, vol: r(.18, .38), at: k * r(.02, .035) });
  nyam(i);
  if (i % 4 === 3) [0, 1].forEach(k => tone([784, 988, 1175][(i >> 2) % 3] * (k ? 1.5 : 1), .3, { vol: .06, at: .12 + k * .09 }));
});
export const lap = play(i => { if (rec('lik', { rate: 1 + size * .12 })) return; tone(520 + (i % 3) * 60, .08, { to: 980, vol: .2 }); hiss(.06, { f: 1400, to: 2600, q: 3, vol: .22 }); if (i % 3 === 2) nyam(i); });
export const lick = play(() => { if (rec('yala', { rate: .9 + size * .1, vol: .9 })) return; hiss(.1, { f: 1500, to: 2400, q: 2, vol: .12, a: .03 }); });
export const yum = play(() => { trill(); [523, 659, 784, 1047].forEach((f, i) => tone(f, .5, { vol: .08, at: .15 + i * .09 })); });
export const pour = play(soft => { if (soft ? rec('dokSu', { gap: .45 }) : rec('dok', { gap: .4 })) return; soft ? hiss(.12, { f: r(500, 900), q: 3, vol: .3 }) : hiss(.03, { f: r(2200, 5200), q: 5, vol: r(.3, .6) }); });
export const comb = play(v => { if (rec('tarak', { vol: .5 + v * .6, gap: .14 })) return; hiss(.13, { f: 2600 + v * 1800, to: 1700, q: .9, vol: .12 + v * .16, a: .03 }); for (let k = 0; k < 3; k++) tone(r(1500, 2300), .015, { type: 'triangle', vol: .018, at: k * .03, wet: .1 }); });
export const pop = play((f = 500) => tone(f, .11, { to: f * 1.9, vol: .13 }));
export const tick = play(() => tone(900, .05, { type: 'triangle', to: 700, vol: .07, wet: .1 }));
export const bounce = play(v => { if (rec('top', { vol: Math.min(1, .2 + v * .45), rate: .95, spread: .08 })) return; tone(170 + v * 40, .14, { to: 85, vol: Math.min(.3, .08 + v * .08) }); hiss(.03, { f: 900, vol: .05 }); });
export const squeak = play(() => { if (rec('vik', { vol: .7, rate: 1.1 })) return; tone(1500, .1, { to: 2300, vol: .08, type: 'triangle' }); tone(2200, .1, { to: 1500, vol: .07, at: .1, type: 'triangle' }); });
export const swish = play(() => { if (rec('vin', { vol: .8 })) return; hiss(.16, { f: 900, to: 3200, q: 1.2, vol: .24, a: .05 }); });
export const scoop = play(() => { if (rec('kum', { vol: .7 })) return; hiss(.22, { f: 1500, to: 3600, q: .8, vol: .18, a: .05 }); tone(260, .12, { to: 420, vol: .1, at: .16 }); });
export const step = play(() => { if (rec('pati', { vol: .28, rate: size, wet: 0 })) return; tone(r(120, 150), .05, { to: 80, vol: .045, wet: 0 }); hiss(.03, { f: 900, q: .8, vol: .035 }); });
export const land = play(() => { if (rec('pati', { vol: .9, rate: .7 + size * .2 })) return; tone(150, .1, { to: 85, vol: .1 }); });
export const scratch = play(() => { if (rec('tirmik', { vol: .8, wet: .06 })) return; for (let i = 0; i < 5; i++) hiss(.05, { f: r(1700, 2300), to: r(1100, 1500), q: 1.8, vol: .13, at: i * .032, a: .008 }); });
// Kuşu gören kedinin kesik kesik çatırdaması
export const chatter = play(() => { if (rec('mir', { rate: size * 1.25, vol: .5 })) return; for (let i = 0; i < 6; i++) { tone(r(620, 760) * size, .035, { to: 520 * size, vol: .06, at: i * .075, type: 'triangle' }); hiss(.025, { f: 2600, q: 2.5, vol: .07, at: i * .075 }); } });
export const tweet = play(() => { if (rec('kus', { vol: .6 })) return; for (let i = 0; i < 3; i++) tone(r(2300, 2700), .07, { to: r(3000, 3400), vol: .045, at: i * .12 }); });
export const bubble = play(() => { if (rec('kopuk', { vol: .5, rate: 1.3 })) return; for (let i = 0; i < 5; i++) tone(r(420, 760), .07, { to: r(900, 1300), vol: .07, at: i * r(.05, .08) }); });
export const rustle = play(() => { if (rec('hisir', { vol: .8 })) return; for (let i = 0; i < 3; i++) hiss(.09, { f: r(2600, 4200), q: .8, vol: .1, at: i * .07, a: .02 }); });
export const sniff = play(() => { hiss(.09, { f: 1800, to: 2600, q: 1.6, vol: .1, a: .03 }); hiss(.08, { f: 2400, to: 1700, q: 1.6, vol: .07, at: .13, a: .02 }); });
export const pee = play(() => { if (rec('damla', { gap: .7, rate: 1.1, vol: 1.4 })) return; hiss(.16, { f: r(1500, 2300), to: r(900, 1300), q: 3, vol: .13, a: .03 }); tone(r(700, 1100), .05, { to: r(500, 700), vol: .03 }); });
export const cover = play(() => { if (rec('kum', { gap: .26, vol: .6, wet: .06 })) return; hiss(.17, { f: 2600, to: 900, q: .7, vol: .2, a: .02 }); });
export const dig = play(() => { if (rec('kaz', { gap: .2, vol: .75, wet: .06 })) return; hiss(.17, { f: 2600, to: 900, q: .7, vol: .24, a: .02 }); hiss(.1, { f: 4200, q: 1.5, vol: .08, at: .07 }); });
export const scrub = play(() => { if (rec('tarak', { rate: 1.25, vol: .8, gap: .11 })) return; hiss(.09, { f: 3200, to: 2100, q: 1.4, vol: .2, a: .02 }); hiss(.08, { f: 2100, to: 3400, q: 1.4, vol: .16, at: .09, a: .02 }); });
export const lather = play(() => { if (rec('kopuk', { gap: .16, spread: .15 })) return; for (let i = 0; i < 4; i++) tone(r(300, 900), .035, { to: r(700, 1500), vol: .045, at: i * .022, wet: .1 }); hiss(.1, { f: r(1500, 2300), to: 3000, q: 1.2, vol: .09, a: .03 }); });
export const shower = play(() => { if (rec('dus', { gap: .42, vol: .9 })) return; hiss(.24, { f: r(3000, 4200), q: .5, vol: .12, a: .07 }); if (Math.random() < .4) tone(r(600, 1100), .05, { to: r(900, 1500), vol: .04 }); });
export const splash = play(() => { if (rec('sicrat', { at: .35 })) return; hiss(.4, { f: 900, to: 2600, q: .7, vol: .3, a: .03, at: .35 }); for (let i = 0; i < 5; i++) tone(r(400, 800), .08, { to: r(800, 1300), vol: .06, at: .4 + i * .06 }); });
export const towel = play(() => { if (rec('havlu', { gap: .18 })) return; hiss(.14, { f: r(900, 1300), to: 700, q: .7, vol: .16, a: .05 }); });
export const shake = play(() => { if (buf && Array.from({ length: 9 }, (_, i) => rec('havlu', { rate: 1.5, at: i * .1, vol: 1 - i / 11 }))) return; for (let i = 0; i < 11; i++) hiss(.07, { f: i % 2 ? 1500 : 2300, q: .9, vol: .2 * (1 - i / 14), at: i * .1, a: .02 }); });
export const shutter = play(() => { if (rec('deklansor', { spread: 0 })) return; hiss(.03, { f: 3400, q: 2, vol: .45 }); tone(1900, .03, { to: 900, type: 'triangle', vol: .12, wet: .1 }); hiss(.05, { f: 1700, q: 1.4, vol: .34, at: .09 }); });
export const snip = play(() => { if (rec('makas')) return; tone(2600, .04, { to: 1300, type: 'triangle', vol: .16, wet: .1 }); hiss(.03, { f: 5200, q: 3, vol: .3 }); hiss(.03, { f: 3000, q: 3, vol: .25, at: .05 }); });
export const clicker = play(() => { hiss(.015, { f: 4200, q: 4, vol: .6 }); hiss(.015, { f: 3200, q: 4, vol: .45, at: .07 }); });
export const clap = play((n = 1) => { for (let k = 0; k < 10 + n * 8; k++) hiss(.03, { f: r(900, 2200), q: 1.3, vol: r(.08, .2), at: r(0, .5 + n * .35) }); });
export const plop = play(() => tone(240, .12, { to: 120, vol: .2 }));
export const coin = play(() => { tone(988, .12, { type: 'triangle', vol: .12 }); tone(1319, .4, { type: 'triangle', vol: .12, at: .08 }); });
export const win = play(() => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .55, { vol: .12, at: i * .09, type: 'triangle' })));
export const oops = play(() => { tone(330, .2, { to: 260, vol: .1, type: 'triangle' }); tone(247, .3, { to: 196, vol: .1, at: .16, type: 'triangle' }); });
// Stetoskop: telefon hoparlörü çok kalın sesi veremez, atış bu yüzden 150 Hz'in üstünde de duyulur
export const heart = play(() => { if (rec('kalp', { wet: 0, spread: .02 })) return; tone(150, .07, { to: 88, vol: .5, wet: 0 }); tone(190, .05, { to: 120, vol: .3, at: .11, wet: 0 }); });
export const gut = play((v = .5) => { if (v > .6 ? rec('karin', { vol: .3 + v * .7, wet: 0, gap: .3 }) : rec('fokur', { vol: .4 + v, wet: 0, gap: .3 })) return; for (let i = 0; i < 3 + v * 4; i++) tone(r(110, 210), .1, { to: r(170, 330), vol: .1 + v * .2, at: i * r(.07, .12), wet: 0 }); });
export const wheeze = play(() => { if (rec('hirilti', { wet: 0, gap: .5 })) return; for (let i = 0; i < 5; i++) hiss(.09, { f: r(700, 1100), q: 5, vol: .22, at: i * .08, a: .03, wet: 0 }); });
// Operasyon: maskeden gelen hava, tıraş makinesi, çekilen iplik, boyunluğun kilidi
export const air = play(() => { if (rec('hava', { wet: 0, gap: .5 })) return; hiss(.9, { f: 620, to: 900, q: .8, vol: .16, a: .3, wet: 0 }); });
export const clip = play((cut = true) => { if (rec('tiras', { vol: cut ? 1 : .6, wet: 0, spread: .01 })) return; tone(118, .24, { to: 118, type: 'sawtooth', vol: .07, wet: 0 }); hiss(.24, { f: cut ? 3400 : 2600, q: 2, vol: .07, a: .02, wet: 0 }); });
export const stitch = play((i = 0) => { hiss(.16, { f: 1500, to: 3200, q: 2, vol: .12, a: .05, wet: 0 }); tone(520 + i * 80, .12, { to: 620 + i * 90, type: 'triangle', vol: .16, at: .1 }); });
export const fasten = play(() => { if (rec('kilit', { at: .26, wet: .05 })) { rec('bukul', { wet: .05 }); return; } hiss(.05, { f: 1900, q: 2, vol: .3, wet: 0 }); hiss(.04, { f: 3000, q: 2, vol: .3, at: .08, wet: 0 }); });
export const gag = play(() => { if (rec('ogurtu', { wet: 0, gap: .5 })) return; for (let i = 0; i < 3; i++) hiss(.12, { f: r(420, 620), to: 300, q: 4, vol: .3, at: i * .17, a: .04, wet: 0 }); });
export const beep = play(() => tone(1760, .1, { vol: .06 }));
export const eggTap = play(w => { tone(420 + w * 4, .06, { type: 'triangle', to: 260, vol: .2 }); hiss(.02, { f: 3000, vol: .12 }); if (w > 45) mew(); });
export const crack = play(() => { for (let k = 0; k < 9; k++) hiss(r(.02, .06), { f: r(1200, 5000), q: 2, vol: r(.12, .3), at: k * .035 }); win(); });
export const sneeze = play(() => { if (rec('hapsu', { rate: size })) return; voice([600 * size, 900 * size], .16, { vol: .12 }); hiss(.2, { f: 3800, to: 1500, q: .7, vol: .3, at: .17 }); });
export const lullaby = play(() => [784, 659, 784, 659, 698, 587, 523].forEach((f, i) => tone(f, .8, { vol: .06, at: i * .34 })));
export const snore = play(() => { hiss(1.1, { f: 260, to: 420, q: 2.5, vol: .3, a: .5, wet: 0 }); });

// Mırlama: nefes alıp verişi duyulan gerçek kayıt, kesintisiz döner. Seviye okşadıkça artar. Kayıt yoksa 25 Hz'le titreyen boğuk ses.
export function purr(level) {
  if (!ac || ac.state !== 'running' || !purrNode && !level) return;
  if (purrNode && buf && !purrNode.real) { const old = purrNode; old.g.gain.setTargetAtTime(0, ac.currentTime, .1); setTimeout(() => old.stop.forEach(n => n.stop()), 900); purrNode = null; }
  if (!purrNode) {
    const g = ac.createGain(); g.gain.value = 0; g.connect(out);
    if (buf) { const n = ac.createBufferSource(); n.buffer = buf; n.loop = true; n.loopStart = zero + MIRLAMA[0]; n.loopEnd = n.loopStart + MIRLAMA[1]; n.connect(g); n.start(0, n.loopStart); purrNode = { g, real: true, rate: n.playbackRate }; }
    else {
      const n = ac.createBufferSource(), lp = ac.createBiquadFilter(), am = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
      n.buffer = noiseBuf; n.loop = true; lp.type = 'lowpass'; lp.frequency.value = 420; am.gain.value = .5; lfo.type = 'sawtooth'; lfo.frequency.value = 25; lg.gain.value = .5; lfo.connect(lg).connect(am.gain);
      n.connect(lp).connect(am).connect(g); n.start(); lfo.start(); purrNode = { g, stop: [n, lfo] };
    }
  }
  purrNode.g.gain.setTargetAtTime(level * (purrNode.real ? .7 : .3), ac.currentTime, .25); purrNode.rate?.setTargetAtTime(.75 + size * .25, ac.currentTime, .4);
}
