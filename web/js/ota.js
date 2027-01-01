// Uygulama güncellemesi (OTA): oyun dosyalarının yenisi arka planda iner, hazır olunca "Yeni sürüm var" çubuğu çıkar.
// Güncelle'ye basılmazsa bir sonraki açılışta kendiliğinden geçilir, oyun sürerken hiçbir şey değişmez. Yeni sürüm açılamazsa eklenti eskisine kendisi döner, o sürüm bir daha denenmez.
import { inApp } from './store.js';

const KEY = 'vetegg.guncelleme', FROM = 'https://github.com/mrbalkay/VetEgg/releases/download/guncelleme/';
// no: derleme numarası, kabuk: eklentilerin izi, iz: oyun dosyalarının izi. Üçünü de mobil/hazirla.mjs yazar.
const { no = 0, kabuk = '', iz = '' } = window.VETEGG_SURUM ?? {};
const on = inApp && no > 0 && !!kabuk;
export const surum = no; // sitede ve bilgisayarda derlenende 0
const plugin = n => window.Capacitor.registerPlugin(n);
const P = on ? plugin('CapacitorUpdater') : null;
const get = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const put = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { return false; } };

// Açılışın ilk işi, bir de Güncelle düğmesi: inmiş sürüm varsa ona geçer. true dönerse sayfa yeniden yükleniyor demektir.
export async function apply() {
  const w = on ? get() : {};
  if (!w.id) return false;
  if (!put({ tried: w.no })) return false; // denendiği yazılamazsa bozuk sürüm her açılışta yeniden denenirdi
  if (!(w.no > no) || w.kabuk !== kabuk) return false;
  try { return await Promise.race([P.set({ id: w.id }).then(() => true), new Promise(ok => setTimeout(ok, 4000, false))]); } catch { return false; }
}
// Oyun açıldı: bu sürüm sağlam. Süresinde söylenmezse eklenti eski sürüme döner.
export const ready = () => on ? P.notifyAppReady().catch(() => {}) : Promise.resolve();

// Yeni sürüm indiyse ve geçilmeye hazırsa true döner. Açılışta ve uygulamaya dönüşte (en çok 20 dakikada bir) bakılır.
const ARA = 20 * 60e3; let last = -ARA, busy = null;
export function check(now = Date.now()) {
  if (!on || (!busy && now - last < ARA)) return Promise.resolve(false);
  return busy ??= look().then(ok => { if (ok !== null) last = now; return ok === true; }).finally(() => { busy = null; }); // null: ulaşılamadı, sonraki dönüşte yine bakılır
}
async function look() {
  try {
    const r = await plugin('CapacitorHttp').get({ url: `${FROM}guncelleme-${kabuk}.json`, responseType: 'json', connectTimeout: 10000, readTimeout: 10000 });
    if (r.status !== 200) return false; // bu kabuk için güncelleme yok
    const m = typeof r.data === 'string' ? JSON.parse(r.data) : r.data, w = get();
    if (!Number.isInteger(m.no) || m.no <= no || m.no === w.tried || !/^[a-f0-9]{64}$/.test(m.sha256)) return false;
    if (iz && m.iz === iz) return false; // dosyalar aynı: mağazadan gelen uygulama zaten bu sürüm
    if (w.id && m.no === w.no && w.kabuk === kabuk) return true; // daha önce inmiş
    const b = await P.download({ url: `${FROM}vetegg-${m.no}.zip`, version: `${m.no}.0.0`, checksum: m.sha256 });
    return put({ ...get(), id: b.id, no: m.no, kabuk });
  } catch { return null; } // internet yok ya da paket bozuk
}
