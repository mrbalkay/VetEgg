// İncelemeye gönderme betiği, sahte App Store Connect ve sahte siteyle denenir. Apple'a hiçbir istek gitmez.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { generateKeyPairSync } from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KEY = generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ type: 'pkcs8', format: 'pem' });
// o: durumlar. Yazma istekleri o.log'a düşer.
async function run(o, KIP = '') {
  o = { ios: true, support: 200, last: 'B', build: 'VALID', version: ['PREPARE_FOR_SUBMISSION'], items: [], subs: 'READY_TO_SUBMIT', open: {}, log: [], ...o };
  const srv = createServer((q, r) => {
    const u = new URL(q.url, 'http://x'), p = u.pathname; let body = '';
    q.on('data', d => { body += d; }); q.on('end', () => {
      const send = (data, status = 200) => r.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(data));
      if (p === '/api/') return send({ market: { ios: o.ios } });
      if (p.endsWith('.php')) return r.writeHead(p === '/destek.php' ? o.support : 200).end();
      if (q.method !== 'GET') {
        const d = JSON.parse(body).data; o.log.push([q.method, d]);
        if (q.method === 'POST' && d.type === 'reviewSubmissionItems') {
          const [kind, rel] = Object.entries(d.relationships).find(([k]) => k !== 'reviewSubmission');
          if (o.refuse === kind) return send({ errors: [{ detail: 'olmaz', meta: { associatedErrors: { x: [{ detail: 'Kayıt 12345678-1234-1234-1234-123456789012, a@b.co' }] } } }] }, 409);
          o.items.push({ kind, id: rel.data.id });
        }
        if (d.attributes?.submitted && o.noSubmit) return send({ errors: [{ detail: 'App Privacy yayımlanmamış' }] }, 409);
        return send({ data: { type: d.type, id: d.id ?? 'GONDERIM' } });
      }
      const ver = id => ({ id, attributes: { state: o.draft ?? 'PREPARE_FOR_SUBMISSION' } });
      send({ data: p === '/v1/apps' ? [{ id: 'A', attributes: { bundleId: 'net.balkay.vetegg' } }]
        : p.endsWith('/appStoreVersions') ? o.version.map((s, i) => ({ id: 'V' + i, attributes: { appVersionState: s, versionString: '1.0' } }))
        : p === '/v1/builds' ? [{ id: o.last }]
        : p.endsWith('/build') ? { id: 'B', attributes: { processingState: o.build } }
        : p.endsWith('/subscriptionGroups') ? [{ id: 'G', attributes: { referenceName: 'VetEgg Pro' } }]
        : p.endsWith('/subscriptions') ? ['aylik', 'yillik'].map(k => ({ id: k, attributes: { productId: 'vetegg_pro_' + k, state: o.subs } }))
        : p.endsWith('/versions') ? [ver(p.split('/')[3] + '-taslak')]
        : p.endsWith('/items') ? o.items.map(i => ({ id: 'i', attributes: { state: i.state ?? 'READY_FOR_REVIEW' }, relationships: { [i.kind]: { data: { id: i.id } } } }))
        : p === '/v1/reviewSubmissions' ? u.searchParams.get('filter[state]').split(',').flatMap(s => o.open[s] ?? []) : [] });
    });
  });
  await new Promise(ok => srv.listen(0, ok)); const at = `http://localhost:${srv.address().port}`;
  const c = spawn(process.execPath, [fileURLToPath(new URL('../mobil/gonder.mjs', import.meta.url))], { env: { PATH: process.env.PATH, KEY, KEY_ID: 'K', ISSUER: 'I', ASC_ADRES: at, VETEGG_SITE: at, KIP } });
  let out = ''; for (const s of [c.stdout, c.stderr]) s.on('data', d => { out += d; });
  const code = await new Promise(ok => c.on('close', ok)); srv.close(); srv.closeAllConnections();
  return { code, out, durum: /App Store: (\w+)/.exec(out)?.[1], log: o.log, added: o.items.map(i => i.kind).sort(), sent: o.log.some(([m, d]) => m === 'PATCH' && d.attributes?.submitted === true) };
}
const ALL = ['appStoreVersion', 'subscriptionGroupVersion', 'subscriptionVersion', 'subscriptionVersion'];

test('her şey hazırsa sürüm ve abonelikler tek gönderimde gider', async () => {
  const r = await run({}); assert.equal(r.durum, 'gonderildi', r.out); assert.equal(r.code, 0); assert.deepEqual(r.added, ALL); assert.ok(r.sent);
});
test('yarım kalmış taslak tamamlanır, yenisi açılmaz', async () => {
  const r = await run({ version: ['READY_FOR_REVIEW'], draft: 'READY_FOR_REVIEW', items: [{ kind: 'appStoreVersion', id: 'V0' }], open: { READY_FOR_REVIEW: [{ id: 'ESKI' }] } });
  assert.equal(r.durum, 'gonderildi', r.out); assert.deepEqual(r.added, ALL); assert.ok(!r.log.some(([, d]) => d.type === 'reviewSubmissions' && !d.id));
});
test('eksik varken Apple\'a hiçbir şey yazılmaz', async () => {
  for (const [o, want] of [[{ ios: false }, /In-App Purchase/], [{ support: 404 }, /destek\.php/], [{ build: 'PROCESSING' }, /derleme/], [{ last: 'B2' }, /eski derleme/], [{ subs: 'MISSING_METADATA' }, /MISSING_METADATA/]]) {
    const r = await run(o); assert.equal(r.durum, 'eksik'); assert.equal(r.code, 1); assert.match(r.out, want); assert.deepEqual(r.log, []);
    assert.equal((await run(o, 'nobet')).code, 0);
  }
});
test('abonelik eklenemezse sürüm tek başına gönderilmez, günlükte kimlik kalmaz', async () => {
  const r = await run({ refuse: 'subscriptionVersion' }); assert.equal(r.durum, 'eksik'); assert.ok(!r.sent); assert.match(r.out, /Kayıt \(kimlik\), \(e-posta\)/); assert.doesNotMatch(r.out, /12345678|a@b/);
});
test('Apple göndermeyi kabul etmezse nedeni yazılır', async () => {
  const r = await run({ noSubmit: true }); assert.equal(r.durum, 'eksik'); assert.match(r.out, /App Privacy/);
});
test('incelemede, yayında ve reddedilmiş sürümde yeniden gönderilmez', async () => {
  for (const [s, kip, want] of [['IN_REVIEW', '', 'incelemede'], ['WAITING_FOR_REVIEW', 'durum', 'incelemede'], ['READY_FOR_DISTRIBUTION', 'nobet', 'yayinda'], ['REJECTED', 'nobet', 'ret'], ['PREPARE_FOR_SUBMISSION', 'durum', 'eksik']]) {
    const r = await run({ version: [s] }, kip); assert.equal(r.durum, want, s); assert.deepEqual(r.log, []);
  }
  assert.equal((await run({ version: ['REJECTED', 'READY_FOR_DISTRIBUTION'] }, 'nobet')).durum, 'ret'); // yeni sürüm reddi, yayındakinin arkasında kaybolmaz
  assert.equal((await run({ open: { UNRESOLVED_ISSUES: [{ id: 'X' }] } }, 'nobet')).durum, 'ret');
});
test('reddedilen gönderim elle çalıştırılınca yeniden gider', async () => {
  const r = await run({ version: ['REJECTED'], items: [{ kind: 'appStoreVersion', id: 'V0', state: 'REJECTED' }], open: { UNRESOLVED_ISSUES: [{ id: 'X' }] } });
  assert.equal(r.durum, 'gonderildi', r.out); assert.ok(r.sent); assert.ok(r.log.some(([, d]) => d.attributes?.resolved));
});
