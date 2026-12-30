// Kayıt katmanı: her zaman bu tarayıcıya, hesap varsa ayrıca sunucuya yazar.
import { load } from './engine.js';

const KEY = 'vetegg.v1', ACC = 'vetegg.hesap';
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch { return false; } };

// rev: sunucudaki kaydın sürümü. dirty: gönderilmemiş oyuncu işlemi var.
// pro: Pro'nun bittiği an (saniye). price ve link yönetim panelinden gelir.
export const cloud = { ready: false, nick: '', rev: 0, dirty: false, pro: 0, price: '', link: '' };
export const isPro = () => !!cloud.nick && cloud.pro * 1000 > Date.now();
try { const a = JSON.parse(get(ACC)); if (a?.nick) Object.assign(cloud, { nick: String(a.nick), rev: +a.rev || 0, dirty: a.dirty === true, pro: +a.pro || 0 }); } catch { /* bozuksa hesapsız başla */ }
const keep = () => put(ACC, cloud.nick ? JSON.stringify({ nick: cloud.nick, rev: cloud.rev, dirty: cloud.dirty, pro: cloud.pro }) : null);
let edits = 0, busy = null;
const setAcc = (nick, rev = 0, pro = 0) => { Object.assign(cloud, { nick, rev, pro, dirty: false }); edits = 0; keep(); };

async function call(a, body = {}, keepalive = false) {
  try {
    const r = await fetch(`api/?a=${a}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive });
    return { status: r.status, ...(await r.json()) };
  } catch { return { ok: false, status: 0, msg: 'Sunucuya ulaşılamadı. İnternetini kontrol et.' }; }
}

export const read = () => load(get(KEY) ?? '');
export function write(s, byPlayer = true) {
  if (byPlayer && cloud.nick) { edits++; if (!cloud.dirty) { cloud.dirty = true; keep(); } }
  return put(KEY, JSON.stringify(s));
}
// Sunucu yoksa (dosyalar tek başına yayınlanmışsa) hesap düğmeleri hiç görünmez.
export async function connect() {
  const r = await call('ping');
  cloud.ready = r.ok === true && r.app === 'vetegg';
  if (cloud.ready) { cloud.price = String(r.price ?? ''); cloud.link = /^https:\/\//.test(r.link) ? r.link : ''; }
  return cloud.ready;
}
export async function redeem(code) {
  const r = await call('redeem', { code });
  if (r.ok) { cloud.pro = r.pro; keep(); }
  return r;
}

// Ziyaret bildirimi: rastgele cihaz numarası, cihaz türü ve oyun ilerlemesi.
const ua = navigator.userAgent;
export const platform = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(ua) ? 'android' : 'diger';
export const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
function device() {
  let d = get('vetegg.cihaz');
  if (!/^[a-f0-9]{32}$/.test(d ?? '')) { d = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); if (!put('vetegg.cihaz', d)) return null; }
  return d;
}
export function hit(s, { open = false, installed = standalone(), leaving = false } = {}) {
  const id = cloud.ready && device(); if (!id) return;
  let source = ''; try { const h = new URL(document.referrer).hostname; if (h !== location.hostname) source = h; } catch { /* doğrudan geldi */ }
  call('hit', { device: id, platform, installed, open, source, save: s }, leaving);
}

const expired = msg => { setAcc(''); return { ok: false, expired: true, msg }; };
function take(r) { cloud.rev = r.rev; cloud.pro = r.pro ?? cloud.pro; cloud.dirty = false; keep(); return { ok: true, state: load(JSON.stringify(r.save)) }; }

// Aynı anda tek gönderim yapılır; yoksa ikinci istek kendi kaydımızla çakışır.
export function push(s, leaving = false) {
  if (!cloud.nick || !cloud.dirty) return Promise.resolve({ ok: true });
  if (busy) return busy;
  const sent = edits;
  busy = call('save', { rev: cloud.rev, save: s }, leaving).then(r => {
    if (r.status === 401) return expired(r.msg);
    if (r.status === 409) return take(r);
    if (r.ok) { cloud.rev = r.rev; cloud.pro = r.pro; cloud.dirty = edits !== sent; keep(); }
    return r;
  }).finally(() => { busy = null; });
  return busy;
}
export async function sync(s) {
  if (!cloud.nick) return {};
  if (cloud.dirty || busy) return push(s);
  const r = await call('me');
  if (r.status === 401) return expired(r.msg);
  if (r.ok && r.pro !== cloud.pro) { cloud.pro = r.pro; keep(); }
  return r.ok && r.rev !== cloud.rev && !cloud.dirty ? take(r) : {};
}
// Alınan kayıt uygulanamadıysa sürümü unut; sonraki eşitlemede yeniden gelir.
export function forget() { cloud.rev = 0; cloud.dirty = false; keep(); }

export async function account(act, fields, s) {
  const r = await call(act, act === 'register' ? { ...fields, save: s } : fields);
  if (r.ok) act === 'delete' ? setAcc('') : setAcc(r.nick, r.rev, r.pro);
  return { ok: r.ok, msg: r.msg, code: r.code, state: r.save ? load(JSON.stringify(r.save)) : null };
}
export async function logout(s) {
  if (busy) await busy;
  const p = await push(s);
  if (!p.ok && !p.expired) return { ok: false, msg: 'Kedin hesabına kaydedilemedi, o yüzden çıkış yapılmadı. İnternetini kontrol edip yine dene.' };
  await call('logout'); setAcc('');
  return { ok: true };
}
