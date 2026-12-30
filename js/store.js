// Kayıt katmanı: her zaman bu tarayıcıya, hesap varsa ayrıca sunucuya yazar.
import { load } from './engine.js';

const KEY = 'vetegg.v1', ACC = 'vetegg.hesap';
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch { return false; } };

// rev: sunucudaki kaydın sürümü. dirty: gönderilmemiş oyuncu işlemi var.
export const cloud = { ready: false, nick: '', rev: 0, dirty: false };
try { const a = JSON.parse(get(ACC)); if (a?.nick) Object.assign(cloud, { nick: String(a.nick), rev: +a.rev || 0, dirty: a.dirty === true }); } catch { /* bozuksa hesapsız başla */ }
const keep = () => put(ACC, cloud.nick ? JSON.stringify({ nick: cloud.nick, rev: cloud.rev, dirty: cloud.dirty }) : null);
let edits = 0, busy = null;
const setAcc = (nick, rev = 0) => { Object.assign(cloud, { nick, rev, dirty: false }); edits = 0; keep(); };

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
export async function connect() { const r = await call('ping'); return cloud.ready = r.ok === true && r.app === 'vetegg'; }

const expired = msg => { setAcc(''); return { ok: false, expired: true, msg }; };
function take(r) { cloud.rev = r.rev; cloud.dirty = false; keep(); return { ok: true, state: load(JSON.stringify(r.save)) }; }

// Aynı anda tek gönderim yapılır; yoksa ikinci istek kendi kaydımızla çakışır.
export function push(s, leaving = false) {
  if (!cloud.nick || !cloud.dirty) return Promise.resolve({ ok: true });
  if (busy) return busy;
  const sent = edits;
  busy = call('save', { rev: cloud.rev, save: s }, leaving).then(r => {
    if (r.status === 401) return expired(r.msg);
    if (r.status === 409) return take(r);
    if (r.ok) { cloud.rev = r.rev; cloud.dirty = edits !== sent; keep(); }
    return r;
  }).finally(() => { busy = null; });
  return busy;
}
export async function sync(s) {
  if (!cloud.nick) return {};
  if (cloud.dirty || busy) return push(s);
  const r = await call('me');
  if (r.status === 401) return expired(r.msg);
  return r.ok && r.rev !== cloud.rev && !cloud.dirty ? take(r) : {};
}
// Alınan kayıt uygulanamadıysa sürümü unut; sonraki eşitlemede yeniden gelir.
export function forget() { cloud.rev = 0; cloud.dirty = false; keep(); }

export async function account(act, fields, s) {
  const r = await call(act, act === 'register' ? { ...fields, save: s } : fields);
  if (r.ok) act === 'delete' ? setAcc('') : setAcc(r.nick, r.rev);
  return { ok: r.ok, msg: r.msg, code: r.code, state: r.save ? load(JSON.stringify(r.save)) : null };
}
export async function logout(s) {
  if (busy) await busy;
  const p = await push(s);
  if (!p.ok && !p.expired) return { ok: false, msg: 'Kedin hesabına kaydedilemedi, o yüzden çıkış yapılmadı. İnternetini kontrol edip yine dene.' };
  await call('logout'); setAcc('');
  return { ok: true };
}
