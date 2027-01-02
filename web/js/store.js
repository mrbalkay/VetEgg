// Kayıt katmanı: her zaman bu tarayıcıya, hesap varsa ayrıca sunucuya yazar.
import { load } from './engine.js';

const KEY = 'vetegg.v1', ACC = 'vetegg.hesap', TOKEN = 'vetegg.oturum', MARKET = 'vetegg.magaza', GUEST = 'vetegg.misafir';
// Mağazadan inen uygulamanın içindeyiz. Oyun dosyaları uygulamadadır, sunucunun adresini mobil/hazirla.mjs yazar.
export const inApp = !!window.Capacitor?.isNativePlatform?.();
export const server = window.VETEGG_SUNUCU ?? '';
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch { return false; } };

// rev: sunucudaki kaydın sürümü. dirty: gönderilmemiş oyuncu işlemi var.
// pro: hesaptaki Pro'nun bittiği an (saniye). market: hangi mağazada satış açık. apps: uygulamanın mağaza sayfaları.
export const cloud = { ready: false, nick: '', rev: 0, dirty: false, pro: 0, market: {}, apps: {} };
// Bu telefonun mağaza hesabındaki abonelik. Hesap açmadan alınan Pro da çalışsın diye cihazda tutulur.
export const bought = { ref: '', until: 0, at: 0 };
try { const b = JSON.parse(get(MARKET)); if (inApp && b?.ref) Object.assign(bought, { ref: String(b.ref), until: +b.until || 0, at: +b.at || 0 }); } catch { /* bozuksa mağazaya yeniden sorulur */ }
// Hesabı olmayan oyuncunun yönetim panelindeki numarası ve ona panelden verilen Pro.
// kept: kendi kaydını silen oyuncunun o sıradaki hediyesi. Sunucu artık bilmez, süresi dolana kadar telefonda kalır.
export const guest = { no: 0, gift: 0, kept: 0 };
try { const g = JSON.parse(get(GUEST)); Object.assign(guest, { no: +g?.no || 0, gift: +g?.gift || 0, kept: +g?.kept || 0 }); } catch { /* sonraki bildirimde yeniden gelir */ }
export const proUntil = () => Math.max(cloud.nick ? cloud.pro : 0, bought.until, guest.gift, guest.kept);
export const isPro = () => proUntil() * 1000 > Date.now();
try { const a = JSON.parse(get(ACC)); if (a?.nick) Object.assign(cloud, { nick: String(a.nick), rev: +a.rev || 0, dirty: a.dirty === true, pro: +a.pro || 0 }); } catch { /* bozuksa hesapsız başla */ }
const keep = () => put(ACC, cloud.nick ? JSON.stringify({ nick: cloud.nick, rev: cloud.rev, dirty: cloud.dirty, pro: cloud.pro }) : null);
let edits = 0, busy = null;
const setAcc = (nick, rev = 0, pro = 0) => { if (!nick) put(TOKEN, null); Object.assign(cloud, { nick, rev, pro, dirty: false }); edits = 0; keep(); };

async function call(a, body = {}, keepalive = false) {
  try {
    const t = inApp && get(TOKEN);
    const r = await fetch(`${server}api/?a=${a}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(t ? { 'X-Vetegg-Token': t } : {}) }, body: JSON.stringify(body), keepalive });
    const j = await r.json();
    if (inApp && j.token) put(TOKEN, j.token);
    return { status: r.status, ...j };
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
  const url = v => /^https:\/\//.test(v) ? v : '';
  if (cloud.ready) { cloud.market = r.market ?? {}; cloud.apps = { ios: url(r.apps?.ios), android: url(r.apps?.android) }; clearGone(); }
  return cloud.ready;
}
// Satın alımı sunucuya doğrulatır. byUser: kişi Satın al ya da Geri yükle dedi.
export async function verify(ref, byUser = false) {
  const id = shares() ? device() : null, sent = call('market', { platform, ref, move: byUser, ...(id ? { device: id } : {}) });
  sending = Promise.all([sending, sent]); const r = await sent;
  if (r.status === 400 && ref === bought.ref) { bought.until = 0; put(MARKET, null); }
  if (r.ok) {
    if (r.until || ref === bought.ref) { Object.assign(bought, { ref, until: r.until, at: id && get('vetegg.cihaz') !== id ? 0 : Date.now() }); put(MARKET, JSON.stringify(bought)); }
    if (cloud.nick && r.pro !== undefined) { cloud.pro = r.pro; keep(); }
  }
  return r;
}
export async function redeem(code) {
  const r = await call('redeem', { code });
  if (r.ok) { cloud.pro = r.pro; keep(); }
  return r;
}

// Ziyaret bildirimi: rastgele cihaz numarası, cihaz türü ve sayılarla oyun ilerlemesi. Kedinin adı gönderilmez, menüden kapatılabilir.
const ua = navigator.userAgent;
export const platform = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(ua) ? 'android' : 'diger';
export const standalone = () => inApp || navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
function device() {
  let d = get('vetegg.cihaz');
  if (!/^[a-f0-9]{32}$/.test(d ?? '')) { d = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); if (!put('vetegg.cihaz', d)) return null; }
  return d;
}
const QUIET = 'vetegg.bildirim';
export const shares = () => get(QUIET) !== '0';
export const share = on => put(QUIET, on ? null : '0');
const size = o => Object.keys(o ?? {}).length;
const counts = s => ({ v: 1, phase: s.phase, growth: s.growth, clock: s.clock, cured: s.cured, coins: s.coins, vaccines: s.vaccines, den: s.den.map(() => 0),
  stats: s.stats, vet: { xp: s.vet?.xp ?? 0, album: size(s.vet?.album), stamps: s.vet?.stamps ?? 0, best: s.vet?.best ?? 0 } });
// Sunucudaki cihaz kaydını siler, telefon yeni numara alır. İnternet yoksa numara sırada bekler, sonraki bağlantıda silinir.
const GONE = 'vetegg.silinecek'; let sending = Promise.resolve();
const keepGuest = () => put(GUEST, guest.no || guest.kept ? JSON.stringify(guest) : null);
const gone = () => (get(GONE) ?? '').split(',').filter(Boolean);
export function forgetDevice() { const d = get('vetegg.cihaz'); if (d) { put(GONE, [...new Set([...gone(), d])].join(',')); put('vetegg.cihaz', null); } Object.assign(guest, { no: 0, gift: 0, kept: Math.max(guest.kept, guest.gift) }); keepGuest(); if (bought.ref) { bought.at = 0; put(MARKET, JSON.stringify(bought)); } return clearGone(); } // at: abonelik yeni numaraya bağlansın
async function clearGone() {
  if (!cloud.ready) return;
  await sending; // yoldaki bildirim ya da satın alma sorgusu silinen kaydı yeniden açmasın
  for (const d of gone()) { const r = await call('forget', { device: d }); if (r.ok || r.status === 400) put(GONE, gone().filter(x => x !== d).join(',') || null); }
}
// Dönüş: Pro'nun bitişi değiştiyse true.
export function hit(s, { site = false, open = false, installed = standalone(), leaving = false } = {}) {
  const id = cloud.ready && shares() && device(); if (!id) return Promise.resolve(false);
  const nick = cloud.nick; let source = ''; try { const h = new URL(document.referrer).hostname; if (h !== location.hostname) source = h; } catch { /* doğrudan geldi */ }
  const sent = call('hit', { device: id, platform, installed, open, source, ...(site ? { site } : {}), save: counts(s) }, leaving).then(r => {
    if (!r.ok || !r.no || get('vetegg.cihaz') !== id) return false;
    const was = proUntil();
    Object.assign(guest, { no: r.no, gift: r.gift || 0 }); keepGuest();
    if (cloud.nick && nick === cloud.nick && r.pro !== undefined && r.pro !== cloud.pro) { cloud.pro = r.pro; keep(); }
    return proUntil() !== was;
  });
  sending = Promise.all([sending, sent]); return sent;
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
