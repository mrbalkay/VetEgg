// Bütün sesler burada, dosya olmadan WebAudio ile üretilir.
const LOUD = 1.3;
let ac, out, echo, noiseBuf, purrNode, on = true;
try { on = localStorage.getItem('vetegg.ses') !== '0'; } catch { /* özel pencere */ }
export const enabled = () => on;
export function toggle() { on = !on; try { localStorage.setItem('vetegg.ses', on ? '1' : '0'); } catch { /* özel pencere */ } if (out) out.gain.setTargetAtTime(on ? LOUD : 0, ac.currentTime, .03); return on; }

// Tarayıcılar sesi ancak ilk dokunuştan sonra açar.
export function unlock() {
  if (!ac) {
    const AC = window.AudioContext ?? window.webkitAudioContext; if (!AC) return;
    ac = new AC(); out = ac.createGain(); out.gain.value = on ? LOUD : 0;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; out.connect(comp).connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Küçük, sıcak bir oda yankısı
    const ir = ac.createBuffer(2, ac.sampleRate * .7, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 4; }
    const cv = ac.createConvolver(); cv.buffer = ir; echo = ac.createGain(); echo.gain.value = .22; echo.connect(cv).connect(out);
  }
  if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (!ac) return; document.hidden ? ac.suspend() : ac.resume().catch(() => {}); });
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
let size = 1; // yavru 1.35, yetişkin 1: küçük kedi daha ince miyavlar
export const setVoice = v => { size = v; };

export const meow = play(() => { const b = r(500, 580) * size; voice([b, b * 1.45, b * 1.3, b * .85], r(.45, .62), { vol: .26 }); });
export const mew = play(() => { const b = r(640, 760) * size; voice([b, b * 1.3, b * 1.1], .22, { vol: .2 }); });
export const sadMeow = play(() => { const b = 480 * size; voice([b * 1.2, b * 1.1, b * .7], .8, { vol: .2 }); });
export const trill = play(() => { const b = r(420, 480) * size; voice([b, b * 1.2, b * 1.7], .34, { vol: .42, rough: 28 }); });
const nyam = i => { const b = (i % 2 ? 390 : 450) * size; voice([b * .9, b * 1.15, b * .8], .22, { vol: .34, mouth: [[380, 900], [900, 1700], [350, 800]], at: .05 }); };
export const bite = play(i => nyam(i));
export const chew = play((soft, i) => {
  if (soft) { hiss(.09, { f: 900, to: 420, q: 2, vol: .3 }); tone(300, .07, { to: 150, vol: .14 }); }
  else for (let k = 0; k < 4; k++) hiss(r(.018, .04), { f: r(1800, 4200), q: 2.5, vol: r(.18, .38), at: k * r(.02, .035) });
  nyam(i);
  if (i % 4 === 3) [0, 1].forEach(k => tone([784, 988, 1175][(i >> 2) % 3] * (k ? 1.5 : 1), .3, { vol: .06, at: .12 + k * .09 }));
});
export const lap = play(i => { tone(520 + (i % 3) * 60, .08, { to: 980, vol: .2 }); hiss(.06, { f: 1400, to: 2600, q: 3, vol: .22 }); if (i % 3 === 2) nyam(i); });
export const yum = play(() => { trill(); [523, 659, 784, 1047].forEach((f, i) => tone(f, .5, { vol: .08, at: .15 + i * .09 })); });
export const pour = play(soft => soft ? hiss(.12, { f: r(500, 900), q: 3, vol: .3 }) : hiss(.03, { f: r(2200, 5200), q: 5, vol: r(.3, .6) }));
export const comb = play(v => { hiss(.13, { f: 2600 + v * 1800, to: 1700, q: .9, vol: .12 + v * .16, a: .03 }); for (let k = 0; k < 3; k++) tone(r(1500, 2300), .015, { type: 'triangle', vol: .018, at: k * .03, wet: .1 }); });
export const pop = play((f = 500) => tone(f, .11, { to: f * 1.9, vol: .13 }));
export const tick = play(() => tone(900, .05, { type: 'triangle', to: 700, vol: .07, wet: .1 }));
export const bounce = play(v => { tone(170 + v * 40, .14, { to: 85, vol: Math.min(.3, .08 + v * .08) }); hiss(.03, { f: 900, vol: .05 }); });
export const squeak = play(() => { tone(1500, .1, { to: 2300, vol: .08, type: 'triangle' }); tone(2200, .1, { to: 1500, vol: .07, at: .1, type: 'triangle' }); });
export const swish = play(() => hiss(.16, { f: 900, to: 3200, q: 1.2, vol: .24, a: .05 }));
export const scoop = play(() => { hiss(.22, { f: 1500, to: 3600, q: .8, vol: .18, a: .05 }); tone(260, .12, { to: 420, vol: .1, at: .16 }); });
export const step = play(() => { tone(r(120, 150), .05, { to: 80, vol: .045, wet: 0 }); hiss(.03, { f: 900, q: .8, vol: .035 }); });
export const scratch = play(() => { for (let i = 0; i < 5; i++) hiss(.05, { f: r(1700, 2300), to: r(1100, 1500), q: 1.8, vol: .13, at: i * .032, a: .008 }); });
// Kuşu gören kedinin kesik kesik çatırdaması
export const chatter = play(() => { for (let i = 0; i < 6; i++) { tone(r(620, 760) * size, .035, { to: 520 * size, vol: .06, at: i * .075, type: 'triangle' }); hiss(.025, { f: 2600, q: 2.5, vol: .07, at: i * .075 }); } });
export const tweet = play(() => { for (let i = 0; i < 3; i++) tone(r(2300, 2700), .07, { to: r(3000, 3400), vol: .045, at: i * .12 }); });
export const bubble = play(() => { for (let i = 0; i < 5; i++) tone(r(420, 760), .07, { to: r(900, 1300), vol: .07, at: i * r(.05, .08) }); });
export const rustle = play(() => { for (let i = 0; i < 3; i++) hiss(.09, { f: r(2600, 4200), q: .8, vol: .1, at: i * .07, a: .02 }); });
export const sniff = play(() => { hiss(.09, { f: 1800, to: 2600, q: 1.6, vol: .1, a: .03 }); hiss(.08, { f: 2400, to: 1700, q: 1.6, vol: .07, at: .13, a: .02 }); });
export const pee = play(() => { hiss(.16, { f: r(1500, 2300), to: r(900, 1300), q: 3, vol: .13, a: .03 }); tone(r(700, 1100), .05, { to: r(500, 700), vol: .03 }); });
export const dig = play(() => { hiss(.17, { f: 2600, to: 900, q: .7, vol: .24, a: .02 }); hiss(.1, { f: 4200, q: 1.5, vol: .08, at: .07 }); });
export const scrub = play(() => { hiss(.09, { f: 3200, to: 2100, q: 1.4, vol: .2, a: .02 }); hiss(.08, { f: 2100, to: 3400, q: 1.4, vol: .16, at: .09, a: .02 }); });
export const lather = play(() => { for (let i = 0; i < 4; i++) tone(r(300, 900), .035, { to: r(700, 1500), vol: .045, at: i * .022, wet: .1 }); hiss(.1, { f: r(1500, 2300), to: 3000, q: 1.2, vol: .09, a: .03 }); });
export const shower = play(() => { hiss(.24, { f: r(3000, 4200), q: .5, vol: .12, a: .07 }); if (Math.random() < .4) tone(r(600, 1100), .05, { to: r(900, 1500), vol: .04 }); });
export const splash = play(() => { hiss(.4, { f: 900, to: 2600, q: .7, vol: .3, a: .03, at: .35 }); for (let i = 0; i < 5; i++) tone(r(400, 800), .08, { to: r(800, 1300), vol: .06, at: .4 + i * .06 }); });
export const towel = play(() => { hiss(.14, { f: r(900, 1300), to: 700, q: .7, vol: .16, a: .05 }); });
export const shake = play(() => { for (let i = 0; i < 11; i++) hiss(.07, { f: i % 2 ? 1500 : 2300, q: .9, vol: .2 * (1 - i / 14), at: i * .1, a: .02 }); });
export const snip = play(() => { tone(2600, .04, { to: 1300, type: 'triangle', vol: .16, wet: .1 }); hiss(.03, { f: 5200, q: 3, vol: .3 }); hiss(.03, { f: 3000, q: 3, vol: .25, at: .05 }); });
export const clicker = play(() => { hiss(.015, { f: 4200, q: 4, vol: .6 }); hiss(.015, { f: 3200, q: 4, vol: .45, at: .07 }); });
export const clap = play((n = 1) => { for (let k = 0; k < 10 + n * 8; k++) hiss(.03, { f: r(900, 2200), q: 1.3, vol: r(.08, .2), at: r(0, .5 + n * .35) }); });
export const plop = play(() => tone(240, .12, { to: 120, vol: .2 }));
export const coin = play(() => { tone(988, .12, { type: 'triangle', vol: .12 }); tone(1319, .4, { type: 'triangle', vol: .12, at: .08 }); });
export const win = play(() => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .55, { vol: .12, at: i * .09, type: 'triangle' })));
export const oops = play(() => { tone(330, .2, { to: 260, vol: .1, type: 'triangle' }); tone(247, .3, { to: 196, vol: .1, at: .16, type: 'triangle' }); });
export const heart = play(() => { tone(62, .14, { to: 44, vol: .5, wet: 0 }); tone(54, .16, { to: 38, vol: .38, at: .2, wet: 0 }); });
export const beep = play(() => tone(1760, .1, { vol: .06 }));
export const eggTap = play(w => { tone(420 + w * 4, .06, { type: 'triangle', to: 260, vol: .2 }); hiss(.02, { f: 3000, vol: .12 }); if (w > 45) mew(); });
export const crack = play(() => { for (let k = 0; k < 9; k++) hiss(r(.02, .06), { f: r(1200, 5000), q: 2, vol: r(.12, .3), at: k * .035 }); win(); });
export const sneeze = play(() => { voice([600 * size, 900 * size], .16, { vol: .12 }); hiss(.2, { f: 3800, to: 1500, q: .7, vol: .3, at: .17 }); });
export const lullaby = play(() => [784, 659, 784, 659, 698, 587, 523].forEach((f, i) => tone(f, .8, { vol: .06, at: i * .34 })));
export const snore = play(() => { hiss(1.1, { f: 260, to: 420, q: 2.5, vol: .3, a: .5, wet: 0 }); });

// Mırlama: 25 Hz'le titreyen boğuk ses, seviye okşadıkça artar.
export function purr(level) {
  if (!ac || ac.state !== 'running') return;
  if (!purrNode) {
    if (!level) return;
    const n = ac.createBufferSource(), lp = ac.createBiquadFilter(), am = ac.createGain(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain(), hum = ac.createOscillator(), hg = ac.createGain();
    n.buffer = noiseBuf; n.loop = true; lp.type = 'lowpass'; lp.frequency.value = 420; am.gain.value = .5; lfo.type = 'sawtooth'; lfo.frequency.value = 25; lg.gain.value = .5; lfo.connect(lg).connect(am.gain);
    hum.type = 'triangle'; hum.frequency.value = 78; hg.gain.value = .5; hum.connect(hg).connect(am); n.connect(lp).connect(am).connect(g).connect(out); g.gain.value = 0; n.start(); lfo.start(); hum.start(); purrNode = { g, lfo };
  }
  purrNode.g.gain.setTargetAtTime(level * .3, ac.currentTime, .2); purrNode.lfo.frequency.setTargetAtTime(22 + level * 6, ac.currentTime, .4);
}
