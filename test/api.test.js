import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const skip = spawnSync('php', ['-v']).error ? 'php kurulu değil' : false;
const PORT = 8391, dir = mkdtempSync(join(tmpdir(), 'vetegg-'));
let php;
const save = n => ({ v: 1, phase: 'home', name: 'Pamuk', coins: n, stats: { tok: 50.5 }, digest: [] });
const client = () => {
  let ck = '';
  const f = async (a, body = {}, type = 'application/json') => {
    const r = await fetch(`http://localhost:${PORT}/api/?a=${a}`, { method: 'POST', headers: { 'Content-Type': type, Cookie: ck }, body: JSON.stringify(body) });
    const c = r.headers.get('set-cookie'); if (c) { ck = c.split(';')[0]; f.cookie = c; }
    return { status: r.status, ...(await r.json()) };
  };
  return f;
};
before(async () => {
  if (skip) return;
  php = spawn('php', ['-S', `localhost:${PORT}`], { env: { ...process.env, VETEGG_DATA: dir, PHP_CLI_SERVER_WORKERS: '6' }, stdio: 'ignore', detached: true });
  for (let i = 0; i < 50; i++) { try { await client()('ping'); return; } catch { await new Promise(r => setTimeout(r, 100)); } }
});
after(() => { if (php) process.kill(-php.pid); rmSync(dir, { recursive: true, force: true }); });

test('kayıt ol, başka cihazdan gir, aynı kedi gelsin', { skip }, async () => {
  const a = client(), b = client();
  const r = await a('register', { nick: 'Işık', pin: '482915', save: save(7) });
  assert.equal(r.status, 200); assert.match(r.code, /^[A-Z2-9]{12}$/);
  assert.match(a.cookie, /HttpOnly/i); assert.match(a.cookie, /SameSite=Strict/i);
  const l = await b('login', { nick: 'IŞIK', pin: '482915' });
  assert.equal(l.status, 200); assert.deepEqual(l.save, save(7)); assert.equal(l.nick, 'Işık');
  assert.equal((await client()('register', { nick: 'ışık', pin: '482915', save: save(0) })).status, 409);
});

test('geçersiz ad, PIN ve kayıt reddedilir', { skip }, async () => {
  const c = client();
  for (const x of [{ nick: 'ab' }, { nick: 'a b c' }, { nick: '<b>x</b>' }, { pin: '1234' }, { pin: '123456' }, { pin: '777777' }, { pin: ['482915'] }, { save: null }, { save: { v: 2 } }, { save: { v: 1, x: 'a'.repeat(9000) } }])
    assert.equal((await c('register', { nick: 'Deneme', pin: '482915', save: save(1), ...x })).status, 400, JSON.stringify(x).slice(0, 40));
  assert.equal((await c('login', {}, 'text/plain')).status, 415);
  assert.equal((await c('me')).status, 401);
});

test('eski kayıt yeni kaydın üzerine yazamaz', { skip }, async () => {
  const a = client(), b = client();
  const { rev } = await a('register', { nick: 'cakisma', pin: '482915', save: save(1) });
  await b('login', { nick: 'cakisma', pin: '482915' });
  assert.equal((await b('save', { rev, save: save(2) })).rev, rev + 1);
  const c = await a('save', { rev, save: save(99) });
  assert.equal(c.status, 409); assert.equal(c.ok, false); assert.equal(c.save.coins, 2); assert.equal(c.rev, rev + 1);
});

test('art arda ve aynı anda yanlış PIN hesabı kilitler', { skip }, async () => {
  await client()('register', { nick: 'kilit', pin: '482915', save: save(1) });
  const rs = await Promise.all(Array.from({ length: 12 }, () => client()('login', { nick: 'kilit', pin: '000001' })));
  assert.equal(rs.filter(r => r.status === 403).length, 5);
  assert.equal((await client()('login', { nick: 'kilit', pin: '482915' })).status, 429);
});

test('kurtarma kodu yeni PIN verir, eski oturumları kapatır, bir kez çalışır', { skip }, async () => {
  const a = client(), b = client();
  const { code } = await a('register', { nick: 'unutkan', pin: '482915', save: save(3) });
  const r = await b('recover', { nick: 'unutkan', code: code.toLowerCase().replace(/(.{4})(?=.)/g, '$1-'), pin: '739164' });
  assert.equal(r.status, 200); assert.equal(r.save.coins, 3); assert.notEqual(r.code, code);
  assert.equal((await a('me')).status, 401);
  assert.equal((await client()('recover', { nick: 'unutkan', code, pin: '739165' })).status, 403);
  assert.equal((await client()('login', { nick: 'unutkan', pin: '482915' })).status, 403);
  assert.equal((await client()('login', { nick: 'unutkan', pin: '739164' })).status, 200);
});

test('çıkış oturumu kapatır; hesap silme PIN ister ve kaydı siler', { skip }, async () => {
  const a = client(), b = client();
  await a('register', { nick: 'silinecek', pin: '482915', save: save(1) });
  await b('login', { nick: 'silinecek', pin: '482915' });
  await b('logout'); assert.equal((await b('me')).status, 401);
  assert.equal((await a('delete', { pin: '111112' })).status, 403);
  assert.equal((await a('delete', { pin: '482915' })).status, 200);
  assert.equal((await client()('login', { nick: 'silinecek', pin: '482915' })).status, 403);
  assert.equal(readdirSync(dir).filter(f => f.endsWith('.sqlite')).length, 1);
});
