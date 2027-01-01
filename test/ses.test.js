import test from 'node:test';
import assert from 'node:assert/strict';

// Ses bağlantısının sahtesi: açılan her bağlantı, çalınan her ses sayılır.
const made = [], docs = {}, wins = {}; let next = { state: 'suspended', works: true }, played = 0;
const node = () => new Proxy(function () {}, { get: (_, k) => k === 'start' ? () => { played++; } : k === 'connect' ? n => n : k === Symbol.toPrimitive ? () => 0 : node(), set: () => true, apply: () => undefined });
class AC {
  sampleRate = 100; at = Date.now(); destination = {}; constructor() { Object.assign(this, next); made.push(this); }
  get currentTime() { return this.state === 'running' && this.works ? (Date.now() - this.at) / 1000 : 0; }
  async resume() { if (this.refuse) throw Error('dokunuş gerek'); if (this.state !== 'closed') this.state = 'running'; } async close() { this.state = 'closed'; }
  createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; }
}
for (const k of ['Gain', 'DynamicsCompressor', 'Convolver', 'BufferSource', 'Oscillator', 'BiquadFilter']) AC.prototype['create' + k] = node;
globalThis.window = { AudioContext: AC }; globalThis.document = { hidden: false, addEventListener: (e, f) => { docs[e] = f; } }; globalThis.addEventListener = (e, f) => { wins[e] = f; };
globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.fetch = async () => { throw Error('ağ yok'); };
const snd = await import('../web/js/sound.js'), wait = ms => new Promise(r => setTimeout(r, ms)), hide = h => { document.hidden = h; docs.visibilitychange(); };
const hears = () => { const n = played; snd.pop(); return played > n; }, now = () => made.at(-1);

test('ilk dokunuştan önce bağlantı açılmaz, dokununca ses gelir', async () => {
  hide(true); hide(false); wins.focus(); assert.equal(made.length, 0); snd.unlock(); await 0; assert.equal(made.length, 1); assert.ok(hears());
});
test('arka plandan dönünce taze bağlantı kurulur, ses dokunmadan gelir', async () => {
  const old = now(); hide(true); assert.equal(old.state, 'closed'); assert.ok(!hears()); hide(false); await 0; assert.notEqual(now(), old); assert.ok(hears());
  snd.purr(.5); const n = played; hide(true); snd.purr(.5); hide(false); await 0; snd.purr(.5); assert.ok(played > n, 'mırlama yeni bağlantıda yeniden başlar');
});
test('çalışıyor görünüp sessiz kalan bağlantı kendiliğinden yenilenir', async () => {
  next = { state: 'suspended', works: false }; hide(true); hide(false); const dead = now(); await wait(300); next = { state: 'suspended', works: true }; await wait(900); assert.notEqual(now(), dead); assert.equal(dead.state, 'closed'); assert.ok(hears());
  const n = made.length; await wait(1100); assert.equal(made.length, n, 'sağlam bağlantı yenilenmez');
});
test('tarayıcı dokunuş isterse sonraki dokunuşta açılır', async () => {
  next = { state: 'suspended', works: true, refuse: true }; hide(true); hide(false); await wait(5800); assert.ok(!hears()); const n = made.length; await wait(1100); assert.equal(made.length, n, 'sonsuza dek denemez');
  next = { state: 'suspended', works: true }; now().refuse = false; snd.unlock(); await 0; assert.ok(hears());
});
test('geç açılan bağlantı çalışmaya başlayınca sonraki dokunuş onu bozmaz', async () => {
  next = { state: 'suspended', works: true, resume: async () => {} }; hide(true); hide(false); snd.unlock(); await wait(5800); const c = now(), n = made.length; c.at = Date.now(); c.state = 'running'; await wait(20); snd.unlock(); assert.equal(made.length, n); assert.equal(now(), c); assert.ok(hears()); next = { state: 'suspended', works: true };
});
test('telefon araması bağlantıyı keserse dönüşte yenilenir', async () => {
  const c = now(); c.state = 'interrupted'; c.onstatechange(); assert.ok(!hears()); wins.focus(); await 0; assert.notEqual(now(), c); assert.ok(hears()); const d = now(); snd.unlock(); await wait(1100); assert.equal(now(), d);
});
