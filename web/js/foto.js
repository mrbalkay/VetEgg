// Fotoğraflar yalnızca bu cihazda durur (IndexedDB). Kayıtta sadece hangi anın ne zaman çekildiği vardır.
const mem = new Map(); let base;
const db = () => base ??= new Promise((ok, no) => { const r = indexedDB.open('vetegg-foto', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => { const d = r.result; d.onclose = () => { base = undefined; }; d.onversionchange = () => { d.close(); base = undefined; }; ok(d); }; r.onerror = () => no(r.error); });
// Telefon, arka plandaki uygulamanın bağlantısını kapatabilir: bir kez yeniden açılıp denenir.
const open = async mode => { try { return (await db()).transaction('f', mode).objectStore('f'); } catch { base = undefined; return (await db()).transaction('f', mode).objectStore('f'); } };
const run = async (mode, f) => { try { const t = await open(mode); return await new Promise((ok, no) => { const r = f(t); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); } catch { base = undefined; return null; } }; // depo kapalıysa fotoğraf oyun açık kaldıkça durur
export const key = (id, p) => `${id}:${p.t}`;
export const put = (k, url) => { mem.set(k, url); return run('readwrite', t => t.put(url, k)); };
export const get = async k => mem.get(k) ?? await run('readonly', t => t.get(k));
export const drop = k => { mem.delete(k); return run('readwrite', t => t.delete(k)); };
export const clear = () => { mem.clear(); return run('readwrite', t => t.clear()); };
