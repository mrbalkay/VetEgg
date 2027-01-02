// Tanıtım sitesi: index.html ile PHP sayfalarının çerçevesi aynı kalmalı, oyun kendi adresinde durmalı.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const web = p => new URL('../web/' + p, import.meta.url), read = p => readFileSync(web(p), 'utf8');
const home = read('index.html'), frame = read('lib/site.php'), js = read('site/site.js');

test('oda ve üst çubuk iki çerçevede de aynıdır', () => {
  const room = t => t.match(/<div id="sahne"[^\n]*/)[0], bar = t => t.match(/<button id="ses"[^\n]*/)[0];
  assert.equal(room(home), room(frame)); assert.equal(bar(home), bar(frame));
  for (const p of ['destek', 'gizlilik', 'kosullar']) { assert.ok(home.includes(`href="/${p}.php"`)); assert.ok(frame.includes(`'${p}' =>`)); assert.match(read(p + '.php'), new RegExp(`site\\('${p}'`)); }
});
test('tanıtımdan oyuna gidilir, ana ekrandaki eski kısayol doğrudan oyunu açar', () => {
  assert.ok(existsSync(web('oyun.html'))); assert.match(home, /href="\/oyun\.html"/); assert.match(home, /display-mode: standalone[^\n]*location\.replace\('oyun\.html'/);
  const m = JSON.parse(read('manifest.webmanifest')); assert.equal(m.start_url, 'oyun.html'); assert.equal(m.id, '/');
});
test('site dosyalarının sürümü çevrimdışı önbelleğinkiyle aynıdır', () => {
  const v = read('sw.js').match(/'vetegg-(\d+)'/)[1]; for (const t of [home, frame]) for (const f of ['css', 'js']) assert.ok(t.includes(`site/site.${f}?v=${v}`), f);
});
test('her kartın ve her sayfanın odası vardır', () => {
  const rooms = js.slice(js.indexOf('const ODA'), js.indexOf('function durum'));
  for (const id of [...[...home.matchAll(/data-(?:oda|yap)="(\w+)"/g)].map(m => m[1]), 'destek', 'gizlilik', 'kosullar']) assert.match(rooms, new RegExp(`\\n  ${id}: `), id);
});
