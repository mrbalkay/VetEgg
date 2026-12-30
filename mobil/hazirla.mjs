// Oyunun dosyalarını uygulama paketine kopyalar. Sunucu adresi: VETEGG_SUNUCU ortam değişkeni veya aşağıdaki.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const server = (process.env.VETEGG_SUNUCU || 'https://vetegg.balkay.net').replace(/\/*$/, '/');
if (!/^https:\/\/[\w.-]+(:\d+)?\/$/.test(server) && !/^http:\/\/localhost:\d+\/$/.test(server)) throw new Error('Sunucu adresi https:// ile başlamalı.');
const at = p => fileURLToPath(new URL(p, import.meta.url));
rmSync(at('www'), { recursive: true, force: true }); mkdirSync(at('www'));
for (const f of ['css', 'js', 'fonts', 'icons']) cpSync(at('../web/' + f), at('www/' + f), { recursive: true });
cpSync(at('node_modules/@capacitor/core/dist/capacitor.js'), at('www/js/capacitor.js'));
const html = readFileSync(at('../web/index.html'), 'utf8').replace(/<link rel="manifest"[^>]*>\n/, '');
const mark = '<script type="module" src="js/app.js"></script>';
if (!html.includes(mark)) throw new Error('index.html değişmiş, uygulama betiği bulunamadı.');
writeFileSync(at('www/index.html'), html.replace(mark, `<script src="js/capacitor.js"></script>\n<script>window.VETEGG_SUNUCU = ${JSON.stringify(server)};</script>\n${mark}`));
console.log(`www hazır, sunucu: ${server}`);
