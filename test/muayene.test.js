import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../web/js/engine.js';
import * as M from '../web/js/muayene.js';
import { PLANS } from '../web/js/kontrol.js';

const CALM = { idrar: ['termometre'], goz: ['termometre'], kirik: ['buyutec'], yara: ['termometre'] }; // bulgusu yazılı ama normal olanlar
test('yazılı her bulgunun kedide bir yeri vardır, olmayanlar normaldir', () => {
  for (const [ill, I] of Object.entries(E.ILLNESSES)) for (const tool of ['termometre', 'stetoskop', 'buyutec', 'el']) {
    const P = M.plan(tool, ill); assert.equal(P.text, I.find[tool] ?? E.TOOLS[tool].normal); const odd = !!I.find[tool] && !CALM[ill]?.includes(tool) && !(ill === 'yutma' && tool === 'termometre');
    if (tool === 'el' && ill === 'kirik') { assert.equal(P.bad, 'leg'); } assert.deepEqual(P.spots, M.plan(tool, null).spots, 'yerler cevabı ele vermez'); assert.ok(P.bads.every(x => P.spots.includes(x)));
    assert.equal(!!P.bad, odd, `${ill} ${tool}`); if (P.bad) assert.ok(P.spots.includes(P.bad)); assert.ok(P.spots.every(x => M.NAMES[x]));
  }
});
test('sağlıklı kedide hiçbir alet sorun göstermez', () => { for (const t of ['termometre', 'stetoskop', 'buyutec', 'el']) { const P = M.plan(t, null); assert.equal(P.bad, null); assert.equal(P.text, E.TOOLS[t].normal); } assert.equal(M.plan('rontgen', null), null); });
test('derece bulgudan okunur, çubukta doğru yere düşer', () => {
  assert.equal(M.plan('termometre', 'nezle').temp, 39.8); assert.equal(M.plan('termometre', null).temp, 38.5); assert.equal(M.plan('termometre', 'nezle', { text: PLANS.nezle.more, mild: true }).temp, 39.3);
  assert.deepEqual([39.8, 38.5, 37].map(M.fever), ['yüksek', 'normal', 'düşük']); assert.equal(M.scale(36), 0); assert.equal(M.scale(99), 1);
});
test('kalp atışı kedi için normal aralıkta, karın sesi derde göre', () => {
  for (const s of ['yavru', 'genc', 'yetiskin', 'b3']) { const P = M.plan('stetoskop', null, { stage: s }); assert.ok(P.pulse >= 140 && P.pulse <= 220); assert.deepEqual([P.chest, P.belly], ['temiz', 'sakin']); }
  assert.equal(M.plan('stetoskop', 'mide').belly, 'cok'); assert.equal(M.plan('stetoskop', 'mide', { mild: true }).belly, 'gurultu'); assert.equal(M.plan('stetoskop', 'yutma').belly, 'az'); assert.equal(M.plan('stetoskop', 'nezle').chest, 'hirilti'); assert.equal(M.plan('stetoskop', 'tuy').chest, 'ogurme');
});
test('iki yerde görülen iz ve dokununca verilen tepki', () => {
  assert.deepEqual(M.plan('buyutec', 'nezle').bads, ['mouth', 'eye']); assert.deepEqual(M.plan('buyutec', 'tuy').bads, ['coat', 'mouth']); assert.deepEqual(M.plan('buyutec', null).bads, []);
  assert.deepEqual(['mide', 'pire', 'parazit', 'goz'].map(i => M.plan('el', i).feel), ['aci', 'kasinti', 'sis', null]);
});
test('kontrolde aletle bakılan her dert bir yerde görünür', () => { for (const [ill, c] of Object.entries(PLANS)) if (c.tool !== 'rontgen') assert.ok(M.plan(c.tool, ill, { text: c.more, mild: true }).bad, ill); });
