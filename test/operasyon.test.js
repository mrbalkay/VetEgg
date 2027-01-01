import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../web/js/engine.js';
import * as K from '../web/js/klinik.js';
import * as M from '../web/js/muayene.js';
import * as O from '../web/js/operasyon.js';
import { judge } from '../web/js/kontrol.js';

const H = 3600e3, T0 = Date.parse('2027-01-02T10:00:00Z');
const fresh = () => { const s = E.newGame(T0, () => 0); s.phase = 'home'; K.ready(s, T0, '2027-01-02', () => 0.5); s.vet.queue = [{ id: 'tekir', ill: 'yara' }]; return s; };
test('operasyon yaralı görünümle başlar, dikişli ve boyunluklu biter', () => {
  assert.deepEqual(O.during('dik', 0), O.LOOKS.yara); assert.deepEqual(O.during('dik', 5), O.LOOKS.yeni); assert.equal(O.during('dik', 4.99).cone, false);
  assert.deepEqual([3.24, 3.25, 3.5, 4].map(n => O.during('dik', n).stitches), [0, 1, 2, 4]); assert.equal(O.during('dik', 3.5).open, .5);
});
test('dikişler tek tek alınır, boyunluk en son çıkar', () => {
  assert.deepEqual(O.during('al', 0), O.LOOKS.iyi); assert.deepEqual([.25, .5, 1].map(n => O.during('al', n).stitches), [3, 2, 0]); assert.equal(O.during('al', 1.9).cone, true); assert.deepEqual(O.during('al', 2), O.LOOKS.bitti);
});
test('bilinmeyen görünüm boştur', () => { for (const x of ['', 'yok', null, 'constructor']) assert.equal(O.look(x), null); });
test('yara yalnızca klinikte görülür ve büyüteçle bulunur', () => {
  assert.ok(E.ILLNESSES.yara.from > 1); assert.ok(!K.illsFor(1).includes('yara')); assert.deepEqual(M.plan('buyutec', 'yara').bads, ['coat']); assert.equal(M.plan('termometre', 'yara').bad, null);
});
test('hasta: muayene, operasyon, kontrol ve dikiş alma', () => {
  const s = fresh(), v = K.admit(s, 0, () => 0), c = v.cat; assert.ok(v.opts.includes('yara')); E.examine(c, 'buyutec'); E.examine(c, 'termometre'); assert.ok(E.diagnose(c, 'yara').ok); assert.ok(E.treat(c, 'yara').ok);
  assert.equal(K.heal(s, 'tekir', 0, T0, () => .1).back, 3); let r = K.recall(s, 'tekir', T0 + 3 * H); assert.deepEqual([r.undo, r.op, r.trace, judge(r.back, true).ok], ['dikis', 'pembe', 'yara', false]);
  K.recheck(s, 'tekir', T0 + 3 * H); r = K.recall(s, 'tekir', T0 + 9 * H); assert.deepEqual([r.undo, r.op, r.trace, judge(r.back, true).ok], ['dikis', 'iyi', '', true]); assert.ok(K.recheck(s, 'tekir', T0 + 9 * H).end); assert.equal(s.vet.prints.tekir, 'yara');
});
test('dikişi olan hasta, izleme listesi doluyken de kontrole gelir', () => {
  const s = fresh(); for (const id of ['boncuk', 'zeytin', 'misket', 'latte']) s.vet.care[id] = { ill: 'pire', at: T0, n: 0, slow: false };
  const c = K.admit(s, 0, () => 0).cat; E.examine(c, 'buyutec'); E.examine(c, 'termometre'); E.diagnose(c, 'yara'); E.treat(c, 'yara'); assert.ok(K.heal(s, 'tekir', 0, T0, () => .9).back); assert.equal(s.vet.care.tekir.slow, false);
  assert.ok(K.ready(s, T0, '2027-01-02') !== null && s.vet.care.tekir);
});
