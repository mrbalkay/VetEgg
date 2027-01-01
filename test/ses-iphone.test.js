import test from 'node:test';
import assert from 'node:assert/strict';

// iPhone taklidi: uygulama etkinleşmeden kurulan bağlantı "çalışıyor" görünür, saati ilerler ama sessizdir (WebKit 291892).
const made = [], log = [], docs = {}, wins = {}; let active = true;
const node = () => new Proxy(function () {}, { get: (_, k) => k === 'connect' ? n => n : k === Symbol.toPrimitive ? () => 0 : node(), set: () => true, apply: () => undefined });
class AC {
  sampleRate = 100; state = 'suspended'; at = Date.now(); destination = {}; constructor() { this.heard = active && session.type === 'ambient'; log.push('kur'); made.push(this); }
  get currentTime() { return this.state === 'running' ? (Date.now() - this.at) / 1000 : 0; }
  async resume() { this.state = 'running'; } async close() { log.push('kapat'); this.state = 'closed'; } createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; }
}
for (const k of ['Gain', 'DynamicsCompressor', 'Convolver', 'BufferSource', 'Oscillator', 'BiquadFilter']) AC.prototype['create' + k] = node;
const session = { t: 'auto', get type() { return this.t; }, set type(v) { this.t = v; log.push(v); } };
Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X)', maxTouchPoints: 5, audioSession: session }, configurable: true });
globalThis.window = { AudioContext: AC }; globalThis.document = { hidden: false, addEventListener: (e, f) => { docs[e] = f; } }; globalThis.addEventListener = (e, f) => { wins[e] = f; };
globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.fetch = async () => { throw Error('ağ yok'); };
const snd = await import('../web/js/sound.js'), wait = ms => new Promise(r => setTimeout(r, ms)), now = () => made.at(-1);
const hide = () => { document.hidden = true; active = false; docs.visibilitychange(); }, show = () => { document.hidden = false; docs.visibilitychange(); wins.focus(); wins.pageshow(); setTimeout(() => { active = true; }, 600); };

test('dönüşte uygulama etkinleşene kadar beklenir, sonra duyulan bağlantı kurulur', async () => {
  snd.unlock(); await 0; assert.ok(now().heard); hide(); const n = made.length; assert.equal(now().state, 'closed'); show(); await wait(700); assert.equal(made.length, n, 'erken kurulmaz'); log.length = 0; await wait(500);
  assert.equal(made.length, n + 1); assert.ok(now().heard); assert.deepEqual(log, ['auto', 'ambient', 'kur']);
});
test('dönüşten sonraki ilk dokunuş bağlantıyı bir kez yeniler, sonrakiler dokunmaz', async () => {
  const c = now(); log.length = 0; snd.unlock(); await 0; assert.notEqual(now(), c); assert.deepEqual(log, ['auto', 'kapat', 'ambient', 'kur']); const d = now(); snd.unlock(); await wait(50); snd.unlock(); assert.equal(now(), d);
});
test('beklerken dokunulursa hemen kurulur, zamanlayıcı ikinciyi açmaz', async () => {
  hide(); show(); await wait(650); snd.unlock(); await 0; assert.ok(now().heard); const c = now(); await wait(1300); assert.equal(now(), c);
});
test('menüden sesi kapatıp açmak bağlantıyı yeniler; hemen yeniden gizlenince bağlantı açık kalmaz', async () => {
  const c = now(); snd.toggle(); assert.equal(now(), c); snd.toggle(); await 0; assert.notEqual(now(), c); assert.ok(now().heard);
  hide(); show(); await wait(200); hide(); const n = made.length; await wait(1200); assert.equal(made.length, n); assert.equal(now().state, 'closed');
});
test('sayfa gizlenmeden gelen arama ya da alarmdan sonra ilk dokunuş bağlantıyı yeniler', async () => {
  show(); await wait(700); snd.unlock(); await 0; const c = now(); c.state = 'interrupted'; c.onstatechange(); await 0; c.state = 'running'; wins.focus(); await wait(300); assert.equal(now(), c, 'hemen kurulmaz'); snd.unlock(); await 0; assert.notEqual(now(), c); assert.ok(now().heard); const d = now(); await wait(1300); snd.unlock(); assert.equal(now(), d);
});
