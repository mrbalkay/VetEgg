// Gerçek muayene: her alet kedinin belli yerlerine bakar, sorun varsa bir yerde ortaya çıkar.
// DOM'suzdur. Sahne (stage3d.js) ve panel (app.js) neyi, nerede göstereceğini buradan öğrenir.
import { ILLNESSES, TOOLS } from './engine.js';

export const NORMAL = [38, 39.2]; // kedinin normal ateşi
export const NAMES = { ear: 'Kulak', eye: 'Göz', mouth: 'Ağız, burun', coat: 'Tüyler', paw: 'Pati', tail: 'Kuyruk altı', chest: 'Kalp', belly: 'Karın', cheek: 'Yanak', nape: 'Boyun, sırt', leg: 'Bacak' };
const SPOTS = { buyutec: ['ear', 'eye', 'mouth', 'coat', 'paw', 'tail'], el: ['ear', 'cheek', 'nape', 'belly', 'paw', 'leg'], stetoskop: ['chest', 'belly'], termometre: ['ear'] };
// Aynı aletle ikinci bir yerde de görülenler. Elle muayenede yazılmayan dertler acır.
const ALSO = { buyutec: { nezle: 'eye', tuy: 'mouth' } }, FEEL = { pire: 'kasinti', alerji: 'kasinti', parazit: 'sis' };
// Hangi hastalık hangi aletle nerede anlaşılır. Burada yoksa o aletle her yer normaldir.
const WHERE = {
  buyutec: { nezle: 'mouth', parazit: 'tail', pire: 'coat', tuy: 'coat', kulak: 'ear', goz: 'eye', dis: 'mouth', pati: 'paw', alerji: 'mouth', yara: 'coat' },
  el: { parazit: 'belly', mide: 'belly', idrar: 'belly', yutma: 'belly', pire: 'nape', alerji: 'nape', kulak: 'ear', dis: 'cheek', pati: 'paw', kirik: 'leg' },
  stetoskop: { nezle: 'chest', tuy: 'chest', parazit: 'belly', mide: 'belly', yutma: 'belly', alerji: 'belly' },
  termometre: { nezle: 'ear' },
};
export const HINT = {
  termometre: 'Termometreyi kulağına tut, sayı durana kadar bekle', stetoskop: 'Stetoskopu göğsüne koy ve kalbini dinle',
  buyutec: 'Büyüteci gezdir, her yere yakından bak', el: 'Halkalara nazikçe bas, acıyan yeri var mı bak',
};
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
export const degrees = text => { const m = /(\d\d),(\d) derece/.exec(text ?? ''); return m ? +`${m[1]}.${m[2]}` : 38.5; };
const PULSE = { yavru: 200, genc: 185, yetiskin: 170 }; // dakikadaki atış, kedide 140-220 normaldir
// ill: hastalık ya da null, text: bu aletin bulgusu (boşsa kurallardan okunur), mild: kontrole gelen, az kalmış sorun
export function plan(tool, ill, { stage = 'yetiskin', text = '', mild = false } = {}) {
  if (!own(SPOTS, tool)) return null;
  const bad = own(WHERE[tool], ill) ? WHERE[tool][ill] : null, spots = SPOTS[tool].slice(), also = ALSO[tool]?.[bad && ill];
  text ||= ILLNESSES[ill]?.find[tool] ?? TOOLS[tool].normal;
  const temp = degrees(text), P = { tool, ill: bad ? ill : null, spots, bad, bads: [bad, also].filter(Boolean), feel: tool === 'el' && bad ? FEEL[ill] ?? 'aci' : null, text, mild, hint: HINT[tool] };
  if (tool === 'termometre') P.temp = temp;
  if (tool === 'stetoskop') { P.pulse = (PULSE[stage] ?? 220) + (ill === 'nezle' ? 25 : 0); P.chest = bad === 'chest' ? ill === 'tuy' ? 'ogurme' : 'hirilti' : 'temiz'; P.belly = bad !== 'belly' ? 'sakin' : ill === 'yutma' ? 'az' : ill === 'mide' && !mild ? 'cok' : 'gurultu'; }
  return P;
}
export const fever = t => t > NORMAL[1] ? 'yüksek' : t < NORMAL[0] ? 'düşük' : 'normal';
// Derece çubuğundaki yer: 36 ile 41 arası, 0-1
export const scale = t => Math.min(1, Math.max(0, (t - 36) / 5));
