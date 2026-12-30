// Kayıt katmanı. Sunucu/üyelik eklenirse yalnızca bu dosya değişir.
import { load } from './engine.js';
const KEY = 'vetegg.v1';
export function read() { try { return load(localStorage.getItem(KEY) ?? ''); } catch { return null; } }
export function write(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
