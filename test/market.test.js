// Mağaza satışı uçtan uca: gerçek PHP + MySQL, App Store ve Google Play yerine yerel sahte sunucu.
// Veritabanı şartı test/api.test.js ile aynıdır; iki dosya sırayla çalışır (package.json).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { createServer } from 'node:http';
import { generateKeyPairSync, verify as check } from 'node:crypto';
import { mkdtempSync, rmSync, cpSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DB = process.env.VETEGG_TEST_DB ? JSON.parse(process.env.VETEGG_TEST_DB) : null;
if (DB && !DB.name.endsWith('_test')) throw new Error('Test veritabanının adı _test ile bitmeli.');
const skip = DB ? false : 'VETEGG_TEST_DB verilmedi';
const PORT = +(process.env.VETEGG_TEST_PORT ?? 8391) + 100, URL_ = `http://localhost:${PORT}`, root = mkdtempSync(join(tmpdir(), 'vetegg-m-'));
const pem = { publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } };
const ec = generateKeyPairSync('ec', { namedCurve: 'P-256', ...pem }), rsa = generateKeyPairSync('rsa', { modulusLength: 2048, ...pem });
const ISSUER = '11111111-2222-3333-4444-555555555555', KEYID = 'ABCDE12345';
const now = () => Math.floor(Date.now() / 1000), DAY = 86400;
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), jws = o => `x.${b64(o)}.y`, part = t => JSON.parse(Buffer.from(t, 'base64url'));

// Sahte mağaza
const apple = {}, google = {}, acks = []; let down = false, appleLive = true, tokens = 0;
const store = createServer((q, r) => {
  let body = ''; q.on('data', d => { body += d; }); q.on('end', () => {
    const send = (c, o = {}) => { r.writeHead(c, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(o)); };
    const [, host, ...rest] = q.url.split('/'), path = rest.join('/'), auth = (q.headers.authorization ?? '').replace('Bearer ', '');
    if (down) return send(500);
    if (host.startsWith('api.storekit')) {
      const [h, c, s] = auth.split('.');
      const ok = check('sha256', `${h}.${c}`, { key: ec.publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')) && part(h).kid === KEYID && part(c).iss === ISSUER && part(c).bid === 'net.balkay.vetegg' && part(c).aud === 'appstoreconnect-v1';
      const sandbox = host.includes('sandbox');
      if (!ok || (!appleLive && !sandbox)) return send(401);
      const a = apple[path.split('/').pop()];
      return a && !!a.sandbox === sandbox ? send(200, { bundleId: a.bundle ?? 'net.balkay.vetegg', data: [{ lastTransactions: [{ originalTransactionId: a.orig, status: a.status,
        signedTransactionInfo: jws({ productId: a.product ?? 'vetegg_pro_aylik', expiresDate: a.expires * 1000, ...(a.revoked ? { revocationDate: 1 } : {}) }), signedRenewalInfo: jws({ autoRenewStatus: 1, ...(a.grace ? { gracePeriodExpiresDate: a.grace * 1000 } : {}) }) }] }] }) : send(404);
    }
    if (host === 'oauth2.googleapis.com') {
      tokens++;
      const [h, c, s] = new URLSearchParams(body).get('assertion').split('.');
      return check('sha256', `${h}.${c}`, rsa.publicKey, Buffer.from(s, 'base64url')) && part(c).iss === 'vetegg@test.iam' ? send(200, { access_token: 'erisim', expires_in: 3600 }) : send(400);
    }
    if (auth !== 'erisim' || !path.startsWith('androidpublisher/v3/applications/net.balkay.vetegg/purchases/')) return send(401);
    if (path.endsWith(':acknowledge')) { acks.push(path); return send(200); }
    const g = google[decodeURIComponent(path.split('/').pop())];
    return g ? send(200, g) : send(410);
  });
});
const play = (m = {}) => ({ subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE', latestOrderId: 'GPA.1..0', acknowledgementState: 'ACKNOWLEDGEMENT_STATE_PENDING',
  lineItems: [{ productId: 'vetegg_pro_yillik', expiryTime: new Date((now() + 300 * DAY) * 1000).toISOString(), autoRenewingPlan: { autoRenewEnabled: true } }], ...m });

const jarred = () => { const jar = {}; return async (path, opt = {}) => {
  const r = await fetch(URL_ + path, { redirect: 'manual', ...opt, headers: { ...opt.headers, Cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ') } });
  for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split('='); jar[k] = v; }
  return r;
}; };
// Uygulama: çerez yok, oturum anahtarı başlıkta.
const app = (origin = 'capacitor://localhost') => { const f = async (a, body = {}) => {
  const r = await fetch(`${URL_}/api/?a=${a}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, ...(f.token ? { 'X-Vetegg-Token': f.token } : {}) }, body: JSON.stringify(body) });
  const j = await r.json(); if (j.token) f.token = j.token; f.last = r; return { status: r.status, ...j };
}; return f; };
const web = () => { const b = jarred(); return async (a, body = {}) => { const r = await b(`/api/?a=${a}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; }; };
const reg = nick => ({ nick, pin: '482913', save: { v: 1, phase: 'home', name: 'Pamuk' } });
const sql = code => execFileSync('php', ['-r', `$d=json_decode(getenv("VETEGG_TEST_DB"),true);$p=new PDO("mysql:host={$d['host']};port={$d['port']};dbname={$d['name']};charset=utf8mb4",$d['user'],$d['pass'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);${code}`], { encoding: 'utf8' });
const TABLES = ['users', 'sessions', 'devices', 'visits', 'codes', 'subs', 'hits', 'settings', 'admins', 'admin_sessions'];
let php, admin, hook;
const hookPost = (o, url = hook) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }).then(r => r.status);
const appleNote = orig => hookPost({ signedPayload: jws({ data: { signedTransactionInfo: jws({ originalTransactionId: orig }) } }) });
const googleNote = t => hookPost({ message: { data: Buffer.from(JSON.stringify({ subscriptionNotification: { purchaseToken: t } })).toString('base64') } });

before(async () => {
  if (skip) return;
  await new Promise(r => store.listen(0, r));
  sql(`$p->exec('SET FOREIGN_KEY_CHECKS=0');foreach(${JSON.stringify(TABLES).replace(/"/g, "'")} as $t)$p->exec("DROP TABLE IF EXISTS $t");`);
  for (const f of ['api', 'lib', 'vetx', 'setup.php', 'gizlilik.php', 'kosullar.php', 'destek.php', 'index.html', 'oyun.html']) cpSync(new URL('../web/' + f, import.meta.url), join(root, f), { recursive: true });
  for (const f of ['config.php', 'market-keys.php']) rmSync(join(root, 'lib', f), { force: true });
  php = spawn('php', ['-S', `localhost:${PORT}`, '-t', root], { env: { ...process.env, PHP_CLI_SERVER_WORKERS: '4' }, stdio: 'ignore', detached: true });
  for (let i = 0; i < 50; i++) { try { await fetch(URL_ + '/index.html'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  const b = jarred(), form = (p, d) => b(p, { method: 'POST', body: new URLSearchParams(d) });
  await b('/setup.php');
  const key = readFileSync(join(root, 'lib/setup-key.php'), 'utf8').match(/kodu: (\S+)/)[1], pass = 'cok-uzun-parola-1';
  assert.match(await (await form('/setup.php', { key, db_host: DB.host, db_port: DB.port, db_name: DB.name, db_user: DB.user, db_pass: DB.pass, admin: 'yonetici', pass, pass2: pass, owner: 'Test', contact: 't@example.com' })).text(), /Kurulum tamamlandı/);
  const conf = join(root, 'lib/config.php'); writeFileSync(conf, readFileSync(conf, 'utf8').replace('array (', `array ('market_test' => 'http://127.0.0.1:${store.address().port}',`));
  await form('/vetx/', { act: 'giris', name: 'yonetici', pass });
  const csrf = (await (await b('/vetx/')).text()).match(/name="csrf" value="(\w+)"/)[1];
  admin = { get: async p => (await b('/vetx/' + p)).text(), act: async d => { const r = await form('/vetx/', { csrf, ...d }); return (await b(r.headers.get('location'))).text(); } };
});
after(() => { if (php) process.kill(-php.pid); store.close(); rmSync(root, { recursive: true, force: true }); });

test('panel: anahtar girilene kadar satış kapalı, anahtarlar geri gösterilmez', { skip }, async () => {
  assert.deepEqual((await app()('ping')).market, { ios: false, android: false });
  assert.equal((await app()('market', { platform: 'ios', ref: '1' })).status, 502);
  assert.match(await admin.act({ act: 'apple', issuer: ISSUER, key_id: KEYID, key: 'bozuk' }), /Kaydedilmedi/);
  assert.match(await admin.act({ act: 'google', json: '{}' }), /Kaydedilmedi/);
  assert.match(await admin.act({ act: 'apple', issuer: ISSUER, key_id: KEYID, key: ec.privateKey.replace(/\n/g, '\r\n') }), /Apple anahtarı kaydedildi/);
  assert.match(await admin.act({ act: 'google', json: JSON.stringify({ client_email: 'vetegg@test.iam', private_key: rsa.privateKey }) }), /Google anahtarı kaydedildi/);
  assert.match(await admin.act({ act: 'magaza-dene', which: 'apple' }), /Apple bağlantısı çalışıyor/);
  assert.match(await admin.act({ act: 'magaza-dene', which: 'google' }), /Google Play bağlantısı çalışıyor/);
  const html = await admin.get('?s=magaza');
  assert.ok(!html.includes('PRIVATE KEY') && !html.includes(ISSUER));
  hook = html.match(/http:\/\/localhost:\d+\/api\/bildirim\.php\?k=\w{32}/)[0];
  assert.equal(statSync(join(root, 'lib/market-keys.php')).mode & 0o007, 0);
  assert.equal((await fetch(URL_ + '/lib/market-keys.php')).status === 200 && (await (await fetch(URL_ + '/lib/market-keys.php')).text()), '');
  assert.deepEqual((await app()('ping')).market, { ios: true, android: true });
});

test('uygulama: CORS yalnızca uygulamaya açık, oturum başlıkla yürür', { skip }, async () => {
  const pre = await fetch(`${URL_}/api/?a=me`, { method: 'OPTIONS', headers: { Origin: 'capacitor://localhost' } });
  assert.equal(pre.status, 204); assert.match(pre.headers.get('access-control-allow-headers'), /X-Vetegg-Token/);
  const evil = app('https://kotu.example'); await evil('ping'); assert.equal(evil.last.headers.get('access-control-allow-origin'), null);
  const a = app(), r = await a('register', reg('Uygulama')); assert.equal(r.status, 200); assert.match(a.token, /^[a-f0-9]{64}$/); assert.equal(a.last.headers.get('set-cookie'), null);
  assert.equal((await a('me')).nick, 'Uygulama');
  assert.equal((await web()('register', reg('Tarayici'))).token, undefined);
  const stolen = app('https://kotu.example'); stolen.token = a.token; assert.equal((await stolen('me')).status, 401);
  assert.equal((await a('redeem', { code: 'x' })).status, 403);
  await a('logout'); assert.equal((await a('me')).status, 401);
});

test('App Store: hesapsız alınır, hesaba bağlanır, yenilenir, iade edilince kapanır', { skip }, async () => {
  const exp = now() + 30 * DAY; apple['1001'] = { orig: '1000', status: 1, expires: exp };
  const a = app(); let r = await a('market', { platform: 'ios', ref: '1001' });
  assert.deepEqual([r.status, r.until, r.pro], [200, exp, undefined]);
  await a('register', reg('Elma')); assert.equal((await a('me')).pro, 0);
  assert.equal((await a('market', { platform: 'ios', ref: '1001' })).pro, exp);
  const site = web(); assert.equal((await site('login', { nick: 'Elma', pin: '482913' })).pro, exp); // web'de de Pro
  // Başka hesap: kendiliğinden geçmez, Geri yükle ile taşınır
  const b = app(); await b('register', reg('Armut'));
  assert.equal((await b('market', { platform: 'ios', ref: '1001' })).pro, 0);
  assert.equal((await b('market', { platform: 'ios', ref: '1001', move: true })).pro, exp); assert.equal((await a('me')).pro, 0);
  // Yenileme bildirimi: yeni süre mağazadan okunur
  apple['1000'] = { orig: '1000', status: 1, expires: exp + 30 * DAY }; assert.equal(await appleNote('1000'), 200); assert.equal((await b('me')).pro, exp + 30 * DAY);
  // Ek süre
  apple['1000'] = { orig: '1000', status: 4, expires: now() - 60, grace: now() + 5 * DAY }; await appleNote('1000'); assert.ok((await b('me')).pro > now() + 4 * DAY);
  // Mağazaya ulaşılamazsa Pro kapanmaz, bildirim yeniden istenir
  down = true; assert.equal(await appleNote('1000'), 503); assert.equal((await b('market', { platform: 'ios', ref: '1001' })).status, 502); down = false; assert.ok((await b('me')).pro > now());
  apple['1000'] = { orig: '1000', status: 1, expires: exp, revoked: true }; await appleNote('1000'); assert.equal((await b('me')).pro, 0);
  assert.equal((await b('market', { platform: 'ios', ref: '9999' })).status, 400);
  assert.equal((await b('market', { platform: 'ios', ref: '../x' })).status, 400);
});

test('hesapsız satın alım misafir kaydına yazılır, hesap açınca üyeye geçer, kayıt silinince kopar', { skip }, async () => {
  const exp = now() + 20 * DAY, id = '1'.repeat(32), a = app(); apple['500'] = { orig: '500', status: 1, expires: exp };
  assert.equal((await a('market', { platform: 'ios', ref: '500', device: 'kotu' })).status, 400);
  assert.equal((await a('market', { platform: 'ios', ref: '500' })).until, exp); // eski sürüm numara göndermez
  assert.equal((await a('market', { platform: 'ios', ref: '500', device: id })).until, exp);
  const { no, gift } = await a('hit', { device: id, platform: 'ios', installed: true, save: { v: 1, phase: 'home', growth: 5 } }); assert.ok(no > 0); assert.equal(gift, 0);
  const has = async p => (await admin.get(p)).includes(`Misafir ${no}<`);
  for (const p of ['?s=magaza', '?s=pro', '?s=oyuncular&yer=ios&plan=pro']) assert.ok(await has(p), p);
  assert.match(await admin.get(`?s=misafir&no=${no}`), /iOS uygulaması[\s\S]*Aylık<\/td><td>Etkin/);
  const b = app(); await b('market', { platform: 'ios', ref: '500', device: '2'.repeat(32) }); assert.ok(await has('?s=pro'), 'başka telefon kendiliğinden alamaz');
  await b('market', { platform: 'ios', ref: '500', device: '2'.repeat(32), move: true }); assert.ok(!await has('?s=pro')); await a('market', { platform: 'ios', ref: '500', device: id, move: true });
  await a('forget', { device: id }); assert.match(await admin.get('?s=magaza'), /Hesapsız/); await a('market', { platform: 'ios', ref: '500', device: id });
  await a('register', reg('Nar')); assert.equal((await a('hit', { device: id, platform: 'ios', save: {} })).pro, exp); assert.match(await admin.get('?s=pro'), />Nar<\/a>/); assert.equal((await a('me')).pro, exp);
});

test('App Store: başka uygulama ve ürün kabul edilmez, TestFlight ve yayın öncesi çalışır', { skip }, async () => {
  const a = app(), exp = now() + DAY;
  apple['1'] = { orig: '1', status: 1, expires: exp, bundle: 'baska.uygulama' }; assert.equal((await a('market', { platform: 'ios', ref: '1' })).status, 400);
  apple['2'] = { orig: '2', status: 1, expires: exp, product: 'baska_urun' }; assert.equal((await a('market', { platform: 'ios', ref: '2' })).status, 400);
  apple['3'] = { orig: '3', status: 1, expires: exp, sandbox: true }; assert.equal((await a('market', { platform: 'ios', ref: '3' })).until, exp);
  appleLive = false; assert.equal((await a('market', { platform: 'ios', ref: '3' })).until, exp); appleLive = true;
  apple['4'] = { orig: '4', status: 2, expires: now() - DAY }; assert.equal((await a('market', { platform: 'ios', ref: '4' })).until, 0);
  assert.match(await admin.get('?s=magaza'), /Etkin \(deneme\)/);
});

test('Google Play: onaylanır, iptalde dönem sonuna kadar sürer, yeni jeton eskisinin yerini alır', { skip }, async () => {
  const T = 'jeton-eski-1234567890', T2 = 'jeton-yeni-1234567890'; google[T] = play();
  const a = app('https://localhost'); await a('register', reg('Kiraz'));
  const r = await a('market', { platform: 'android', ref: T }); assert.ok(r.pro > now() + 299 * DAY); assert.equal(acks.length, 1); assert.match(acks[0], /vetegg_pro_yillik/);
  google[T] = play({ subscriptionState: 'SUBSCRIPTION_STATE_CANCELED', acknowledgementState: 'x', latestOrderId: 'GPA.1..3' }); assert.equal(await googleNote(T), 200);
  assert.ok((await a('me')).pro > now()); assert.equal(sql('echo $p->query("SELECT COUNT(*) FROM subs WHERE platform=\'android\'")->fetchColumn();'), '1');
  google[T2] = play({ latestOrderId: 'GPA.2', linkedPurchaseToken: T }); delete google[T]; await googleNote(T2); assert.equal(await googleNote(T), 200);
  assert.ok((await a('me')).pro > now(), 'yeni abonelik aynı üyeye geçer');
  google[T2] = play({ latestOrderId: 'GPA.2', subscriptionState: 'SUBSCRIPTION_STATE_ON_HOLD' }); await googleNote(T2); assert.equal((await a('me')).pro, 0);
  google['bekleyen-123456'] = play({ latestOrderId: 'GPA.3', subscriptionState: 'SUBSCRIPTION_STATE_PENDING' }); const n = acks.length;
  assert.equal((await a('market', { platform: 'android', ref: 'bekleyen-123456' })).until, 0); assert.equal(acks.length, n);
  assert.equal(tokens, 1, 'erişim anahtarı saklanır');
});

test('bildirim adresi anahtarsız çalışmaz; saatlik kontrol kaçanı yakalar; hesap silinince abonelik kopar', { skip }, async () => {
  assert.equal(await hookPost({}, hook.replace(/k=\w+/, 'k=yanlis')), 403); assert.equal(await hookPost({}, hook.replace(/\?.*/, '')), 403);
  // Apple bildirimi anahtarsız da gelir: yalnızca bilinen abonelik, o da art arda değil
  const bare = hook.replace(/\?.*/, ''), note = id => ({ signedPayload: jws({ data: { signedTransactionInfo: jws({ originalTransactionId: id }) } }) });
  assert.equal(await hookPost(note('yok'), bare), 200); assert.equal(await hookPost(note('77'), hook.replace(/k=\w+/, 'k=yanlis')), 403);
  const a = app(); await a('register', reg('Erik')); apple['77'] = { orig: '77', status: 1, expires: now() + 600 }; await a('market', { platform: 'ios', ref: '77' });
  apple['77'].expires = now() + 20 * DAY; assert.equal(await hookPost(note('77'), bare), 503);
  sql("$p->exec('UPDATE subs SET checked=checked-60');"); assert.equal(await hookPost(note('77'), bare), 200); assert.ok((await a('me')).pro > now() + 19 * DAY);
  apple['77'].expires = now() + 40 * DAY; sql("$p->exec('UPDATE subs SET checked=0');");
  // eşzamansız: sahte mağaza bu süreçte çalışıyor
  assert.match((await promisify(execFile)('php', [join(root, 'lib/cron.php')])).stdout, /[1-9]\d* abonelik soruldu, 0 /); assert.ok((await a('me')).pro > now() + 39 * DAY);
  assert.ok(!/hiç çalışmadı/.test(await admin.get('?s=magaza')));
  assert.equal((await a('delete', { pin: '482913' })).status, 200); assert.match(await admin.get('?s=magaza'), /Hesapsız/);
  assert.ok((await app()('market', { platform: 'ios', ref: '77' })).until > now());
});

test('eski kurulum güncellenince tablo kendiliğinden eklenir; kod ve mağaza süresi karışmaz', { skip }, async () => {
  sql('$p->exec("ALTER TABLE visits DROP KEY device");$p->exec("ALTER TABLE devices DROP COLUMN num, DROP COLUMN app, DROP COLUMN played, DROP COLUMN pro_until, DROP COLUMN detail");$p->exec("DROP TABLE subs");$p->exec("DELETE FROM settings WHERE k=\'schema\'");');
  const w = web(); await w('register', reg('Ayva')); assert.ok((await w('hit', { device: '3'.repeat(32), save: {} })).no > 0);
  sql('$p->exec("ALTER TABLE subs DROP COLUMN device");$p->exec("UPDATE settings SET v=3 WHERE k=\'schema\'");'); assert.equal((await w('me')).pro, 0);
  const id = sql('echo $p->query("SELECT id FROM users WHERE nick=\'Ayva\'")->fetchColumn();');
  assert.match(await admin.act({ act: 'pro-ver', id, days: '10' }), /Pro eklendi/); assert.ok((await w('me')).pro > now() + 9 * DAY);
  assert.match(await admin.get(`?s=oyuncu&id=${id}`), /Mağazadan alınmış abonelik yok/);
  for (const p of ['ozet', 'pro', 'oyuncular', 'magaza']) assert.ok((await admin.get('?s=' + p)).includes('</html>'), p);
  for (const p of ['/kosullar.php', '/gizlilik.php', '/destek.php', '/destek.php?uygulama=1']) assert.equal((await fetch(URL_ + p)).status, 200);
  { const site = await (await fetch(URL_ + '/gizlilik.php')).text(), app = await (await fetch(URL_ + '/gizlilik.php?uygulama=1')).text(); assert.match(site, /site\.js[\s\S]*oyun\.html/); assert.doesNotMatch(app, /<script|oyun\.html|sayac|<details class="kart">/); assert.match(app, /destek\.php\?uygulama=1/); }
  assert.match(await admin.act({ act: 'anahtar-sil', which: 'apple' }), /satış kapandı/); assert.deepEqual((await app()('ping')).market, { ios: false, android: true });
  assert.ok(existsSync(join(root, 'lib/market-keys.php')));
});
