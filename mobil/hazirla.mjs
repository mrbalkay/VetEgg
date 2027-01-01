// Oyunun dosyalarını uygulama paketine kopyalar. Sunucu adresi: VETEGG_SUNUCU ortam değişkeni veya aşağıdaki.
import { cpSync, rmSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const server = (process.env.VETEGG_SUNUCU || 'https://vetegg.balkay.net').replace(/\/*$/, '/');
if (!/^https:\/\/[\w.-]+(:\d+)?\/$/.test(server) && !/^http:\/\/localhost:\d+\/$/.test(server)) throw new Error('Sunucu adresi https:// ile başlamalı.');
const at = p => fileURLToPath(new URL(p, import.meta.url));
// Kabuk: eklentiler ve ayarları. OTA güncellemesi yalnızca aynı kabukla derlenmiş uygulamaya gider;
// eklenti değişince iz de değişir ve yeni mağaza sürümü gerekir.
const json = p => JSON.parse(readFileSync(at(p), 'utf8'));
const kabuk = createHash('sha256').update(JSON.stringify([json('package.json').dependencies, json('capacitor.config.json')])).digest('hex').slice(0, 12);
const no = Number(process.env.DERLEME_NO || 0); // 0: bilgisayarda derlendi, OTA kapalı
if (!Number.isInteger(no) || no < 0) throw new Error('DERLEME_NO tam sayı olmalı.');
rmSync(at('www'), { recursive: true, force: true }); mkdirSync(at('www'));
for (const f of ['css', 'js', 'fonts', 'icons', 'ses']) cpSync(at('../web/' + f), at('www/' + f), { recursive: true });
cpSync(at('node_modules/@capacitor/core/dist/capacitor.js'), at('www/js/capacitor.js'));
const html = readFileSync(at('../web/index.html'), 'utf8').replace(/<link rel="manifest"[^>]*>\n/, '');
const mark = '<script type="module" src="js/app.js"></script>';
if (!html.includes(mark)) throw new Error('index.html değişmiş, uygulama betiği bulunamadı.');
// Oyun dosyalarının izi: içeriği değişmeyen gönderim güncelleme sayılmaz.
const h = createHash('sha256').update(server + html);
for (const f of readdirSync(at('www'), { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => `${f.parentPath}/${f.name}`.replaceAll('\\', '/')).sort()) h.update(f.slice(f.indexOf('/www/'))).update(readFileSync(f));
const iz = h.digest('hex').slice(0, 16);
writeFileSync(at('www/index.html'), html.replace(mark, `<script src="js/capacitor.js"></script>\n<script>window.VETEGG_SUNUCU = ${JSON.stringify(server)}; window.VETEGG_SURUM = ${JSON.stringify({ no, kabuk, iz })};</script>\n${mark}`));
console.log(`www hazır, sunucu: ${server}, derleme: ${no}, kabuk: ${kabuk}, iz: ${iz}`);
