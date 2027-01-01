import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { DOSYA, KAYIT, MIRLAMA } from '../web/js/sesler.js';

const web = p => new URL('../web/' + p, import.meta.url), read = p => readFileSync(web(p), 'utf8');
const files = [...read('sw.js').match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);

test('çevrimdışı listesindeki her dosya var ve hiçbir oyun betiği listede eksik değil', () => {
  for (const f of files) assert.ok(existsSync(web(f)), f);
  for (const f of readdirSync(web('js'))) assert.ok(files.includes('js/' + f), f);
  assert.ok(files.includes(DOSYA), 'ses dosyasının adı sw.js ile aynı olmalı');
});

test('ses motorunun çaldığı her kaydın yeri bellidir, kayıtlar üst üste binmez', () => {
  const used = [...read('js/sound.js').matchAll(/rec\((?:soft \? )?'(\w+)'(?: : '(\w+)')?/g)].flatMap(m => [m[1], m[2]]).filter(Boolean);
  for (const n of used) assert.ok(KAYIT[n]?.length, n);
  for (const n of Object.keys(KAYIT)) assert.ok(used.includes(n), n + ' hiç çalınmıyor');
  let end = 0; for (const [at, len] of [...Object.values(KAYIT).flat(), MIRLAMA]) { assert.ok(at >= end && len > .05, String(at)); end = at + len; }
});
