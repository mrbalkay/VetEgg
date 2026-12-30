// Ana ekrana kurulum ve çevrimdışı çalışma.
import { standalone, cloud, inApp } from './store.js';
let prompt = null;
export function init(onInstalled) {
  if (inApp) return; // mağaza uygulaması zaten kurulu ve çevrimdışı çalışır
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; });
  addEventListener('appinstalled', () => { prompt = null; onInstalled(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* desteklenmiyorsa oyun yine çalışır */ });
}
export const hasPrompt = () => !!prompt;
export const canInstall = () => cloud.ready && !standalone();
export async function install() { const p = prompt; prompt = null; if (p) { p.prompt(); await p.userChoice; } }
