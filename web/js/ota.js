// Uygulama güncellemesi (OTA): oyun dosyalarının yenisi arka planda iner, uygulama bir sonraki açılışta onunla başlar.
// Oyun sürerken hiçbir şey değişmez. Yeni sürüm açılamazsa eklenti eskisine kendisi döner, o sürüm bir daha denenmez.
import { inApp } from './store.js';

const KEY = 'vetegg.guncelleme', FROM = 'https://github.com/mrbalkay/VetEgg/releases/download/guncelleme/';
// no: derleme numarası, kabuk: eklentilerin izi. İkisini de mobil/hazirla.mjs yazar.
const { no = 0, kabuk = '' } = window.VETEGG_SURUM ?? {};
const on = inApp && no > 0 && !!kabuk;
export const surum = no; // sitede ve bilgisayarda derlenende 0
const plugin = n => window.Capacitor.registerPlugin(n);
const P = on ? plugin('CapacitorUpdater') : null;
const get = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const put = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { return false; } };

// Açılışın ilk işi: inmiş sürüm varsa ona geçer. true dönerse sayfa yeniden yükleniyor demektir.
export async function apply() {
  const w = on ? get() : {};
  if (!w.id) return false;
  if (!put({ tried: w.no })) return false; // denendiği yazılamazsa bozuk sürüm her açılışta yeniden denenirdi
  if (!(w.no > no) || w.kabuk !== kabuk) return false;
  try { return await Promise.race([P.set({ id: w.id }).then(() => true), new Promise(ok => setTimeout(ok, 4000, false))]); } catch { return false; }
}
// Oyun açıldı: bu sürüm sağlam. Süresinde söylenmezse eklenti eski sürüme döner.
export const ready = () => on ? P.notifyAppReady().catch(() => {}) : Promise.resolve();

export async function check() {
  if (!on) return;
  try {
    const r = await plugin('CapacitorHttp').get({ url: `${FROM}guncelleme-${kabuk}.json`, responseType: 'json', connectTimeout: 10000, readTimeout: 10000 });
    if (r.status !== 200) return; // bu kabuk için güncelleme yok
    const m = typeof r.data === 'string' ? JSON.parse(r.data) : r.data, w = get();
    if (!Number.isInteger(m.no) || m.no <= no || m.no === w.tried || m.no === w.no || !/^[a-f0-9]{64}$/.test(m.sha256)) return;
    const b = await P.download({ url: `${FROM}vetegg-${m.no}.zip`, version: `${m.no}.0.0`, checksum: m.sha256 });
    put({ ...w, id: b.id, no: m.no, kabuk });
  } catch { /* internet yok ya da paket bozuk, sonraki açılışta yine denenir */ }
}
