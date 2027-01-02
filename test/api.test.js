// Kurulum, oyun servisi ve yönetim paneli. Boş bir MySQL/MariaDB veritabanı ister:
// VETEGG_TEST_DB='{"host":"127.0.0.1","port":"3306","name":"vetegg_test","user":"test","pass":"test"}' npm test
// DİKKAT: o veritabanındaki VetEgg tabloları silinir. Adı _test ile bitmelidir.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, cpSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DB = process.env.VETEGG_TEST_DB ? JSON.parse(process.env.VETEGG_TEST_DB) : null;
if (DB && !DB.name.endsWith('_test')) throw new Error('Test veritabanının adı _test ile bitmeli.');
const skip = DB ? false : 'VETEGG_TEST_DB verilmedi';
const PORT = +(process.env.VETEGG_TEST_PORT ?? 8391), URL_ = `http://localhost:${PORT}`, root = mkdtempSync(join(tmpdir(), 'vetegg-'));
const ADMIN = { name: 'yonetici', pass: 'cok-uzun-parola-1' };
let php;
const save = n => ({ v: 1, phase: 'home', name: 'Pamuk', coins: n, stats: { tok: 50.5 }, digest: [] });
const browser = () => {
  const jar = {};
  const f = async (path, opt = {}) => {
    const r = await fetch(URL_ + path, { redirect: 'manual', ...opt, headers: { ...opt.headers, Cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ') } });
    for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split('='); jar[k] = v; f.cookie = c; }
    return r;
  };
  f.form = (path, data) => f(path, { method: 'POST', body: new URLSearchParams(data) });
  return f;
};
const client = () => {
  const b = browser();
  const f = async (a, body = {}, type = 'application/json') => {
    const r = await b(`/api/?a=${a}`, { method: 'POST', headers: { 'Content-Type': type }, body: JSON.stringify(body) });
    f.cookie = b.cookie;
    return { status: r.status, ...(await r.json()) };
  };
  return f;
};
const sql = code => execFileSync('php', ['-r', `$d=json_decode(getenv("VETEGG_TEST_DB"),true);$p=new PDO("mysql:host={$d['host']};port={$d['port']};dbname={$d['name']};charset=utf8mb4",$d['user'],$d['pass'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);${code}`], { encoding: 'utf8' });
const setup = (more = {}) => ({ key: readFileSync(join(root, 'lib/setup-key.php'), 'utf8').match(/kodu: (\S+)/)[1], db_host: DB.host, db_port: DB.port, db_name: DB.name, db_user: DB.user, db_pass: DB.pass,
  admin: ADMIN.name, pass: ADMIN.pass, pass2: ADMIN.pass, owner: 'Test & Sahibi', contact: 'test@example.com', ...more });
async function panel() {
  const b = browser(), r = await b.form('/vetx/', { act: 'giris', ...ADMIN }); assert.equal(r.status, 303);
  const csrf = (await (await b('/vetx/')).text()).match(/name="csrf" value="(\w+)"/)[1];
  return { get: async p => (await b('/vetx/' + p)).text(), act: async d => { const r = await b.form('/vetx/', { csrf, ...d }); return r.status === 303 ? (await b(r.headers.get('location'))).text() : r.text(); }, raw: b };
}

before(async () => {
  if (skip) return;
  sql(`$p->exec('SET FOREIGN_KEY_CHECKS=0');foreach(['users','sessions','devices','visits','codes','subs','hits','settings','admins','admin_sessions'] as $t)$p->exec("DROP TABLE IF EXISTS $t");`);
  for (const f of ['api', 'lib', 'vetx', 'setup.php', 'gizlilik.php', 'index.html', 'oyun.html']) cpSync(new URL('../web/' + f, import.meta.url), join(root, f), { recursive: true });
  rmSync(join(root, 'lib/config.php'), { force: true });
  php = spawn('php', ['-S', `localhost:${PORT}`, '-t', root], { env: { ...process.env, PHP_CLI_SERVER_WORKERS: '6' }, stdio: 'ignore', detached: true });
  for (let i = 0; i < 50; i++) { try { await fetch(URL_ + '/index.html'); return; } catch { await new Promise(r => setTimeout(r, 100)); } }
});
after(() => { if (php) process.kill(-php.pid); rmSync(root, { recursive: true, force: true }); });

test('kurulum: kod ve bilgiler doğrulanır, bitince kapanır', { skip }, async () => {
  const b = browser();
  assert.equal((await client()('ping')).status, 503);
  assert.match(await (await b('/setup.php')).text(), /Kurulum kodu/);
  assert.match(await (await b.form('/setup.php', setup({ key: 'AAAA-BBBB-CCCC' }))).text(), /Kurulum kodu yanlış/);
  assert.match(await (await b.form('/setup.php', setup({ pass: 'kisa', pass2: 'kisa' }))).text(), /en az 12/);
  assert.match(await (await b.form('/setup.php', setup({ db_pass: 'yanlis' }))).text(), /MySQL kullanıcı adı veya parolası yanlış/);
  assert.equal(existsSync(join(root, 'lib/config.php')), false);
  assert.match(await (await b.form('/setup.php', setup())).text(), /Kurulum tamamlandı/);
  assert.equal(existsSync(join(root, 'setup.php')), false); assert.equal(existsSync(join(root, 'lib/setup-key.php')), false);
  cpSync(new URL('../web/setup.php', import.meta.url), join(root, 'setup.php'));
  assert.equal((await b('/setup.php')).status, 403);
  assert.match(await (await b('/gizlilik.php')).text(), /Test &amp; Sahibi/);
});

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
  for (const x of [{ nick: 'ab' }, { nick: 'a b c' }, { nick: '<b>x</b>' }, { pin: '1234' }, { pin: '123456' }, { pin: '777777' }, { pin: ['482915'] }, { save: null }, { save: { v: 2 } }, { save: { v: 1, x: 'a'.repeat(17000) } }])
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

test('eski sürüm cihazın kaydı klinik ilerlemesini ve eşyaları silmez', { skip }, async () => {
  const a = client(), vet = { xp: 300, album: { tekir: 2 }, stamps: 4 };
  let { rev } = await a('register', { nick: 'eskisurum', pin: '482915', save: { ...save(1), vet, extras: ['tasma', 'akvaryum'] } });
  const old = { ...save(7), extras: ['tasma'] }; delete old.vet;
  ({ rev } = await a('save', { rev, save: old })); let m = (await a('me')).save;
  assert.equal(m.coins, 7); assert.deepEqual(m.vet, vet); assert.deepEqual(m.extras, ['tasma', 'akvaryum']);
  await a('save', { rev, save: { ...save(8), vet: null } }); m = (await a('me')).save; assert.equal(m.vet, null); // baştan başlayan yeni sürüm
});

test('hastalık defterini bilmeyen sürüm defteri silmez, yeni sürüm boşaltabilir', { skip }, async () => {
  const a = client(), v = { xp: 90, album: { tekir: 1 }, cases: { pire: 2, kirik: 1 }, signs: { yala: 1 }, photos: { poz: { t: 5, n: 'Pamuk', d: 1, y: 'Yavru' } }, garden: { pots: [{ id: 'cim', g: 2, w: 0 }, null, null], book: { lale: 1 }, day: '2027-01-02', kept: '' }, friends: { p: { tekir: 6 }, notes: { koku: 1 }, day: '2027-01-02', did: { tekir: ['koku'] }, paid: 1 }, care: { latte: { ill: 'kirik', at: 5, n: 1, slow: true } }, prints: { tekir: 'pire' }, rescue: { baby: null, next: 5, homes: [{ c: 'gri', t: 'sakin', n: 'Limon', at: 3, m: 1 }], total: 1 } }, { cases, signs, photos, garden, friends, care, prints, rescue, ...old } = v;
  let { rev } = await a('register', { nick: 'deftersever', pin: '482915', save: { ...save(1), vet: v } });
  ({ rev } = await a('save', { rev, save: { ...save(2), vet: old } })); assert.deepEqual((await a('me')).save.vet, v);
  ({ rev } = await a('save', { rev, save: { ...save(2), vet: { ...v, photos: { uyku: { t: 9, n: 'Pamuk', d: 2, y: 'Yavru' } } } } })); assert.deepEqual(Object.keys((await a('me')).save.vet.photos).sort(), ['poz', 'uyku'], 'eski sürümün tanımadığı fotoğraf kalır');
  ({ rev } = await a('save', { rev, save: { ...save(3), vet: { xp: 0, album: {} } } })); assert.equal((await a('me')).save.vet.cases, undefined, 'baştan başlayan eski sürüme eski defter dönmez');
  ({ rev } = await a('save', { rev, save: { ...save(4), vet: v } }));
  await a('save', { rev, save: { ...save(5), vet: { ...old, cases: {} } } }); assert.equal(Object.keys((await a('me')).save.vet.cases).length, 0);
});

test('eski sürüm cihazın kaydı öğrenilen numaraları silmez, başka kediye taşımaz', { skip }, async () => {
  const a = client(), base = { ...save(1), coat: 'gri', vet: null }; let { rev } = await a('register', { nick: 'numaraci', pin: '482915', save: { ...base, mud: 77, place: { dik: { kum: [1, .5] }, yatay: {} }, tricks: { pati: 3 }, showBest: 6, fav: true } });
  ({ rev } = await a('save', { rev, save: base })); let m = (await a('me')).save; assert.deepEqual(m.tricks, { pati: 3 }); assert.equal(m.showBest, 6); assert.equal(m.mud, 77); assert.equal(m.fav, true); assert.deepEqual(m.place.dik, { kum: [1, .5] });
  ({ rev } = await a('save', { rev, save: { ...base, tricks: {} } })); m = (await a('me')).save; assert.equal(Object.keys(m.tricks).length, 0);
  const kum = { name: 'Kum', coat: 'sari' }; ({ rev } = await a('save', { rev, save: { ...base, tricks: { pati: 1 }, den: [{ ...kum, tricks: { yat: 3 }, showBest: 4 }] } }));
  ({ rev } = await a('save', { rev, save: { ...base, ...kum, den: [{ name: base.name, coat: base.coat }] } })); m = (await a('me')).save; assert.deepEqual([m.tricks, m.showBest, m.den[0].tricks], [{ yat: 3 }, 4, { pati: 1 }]); // eski cihazda kedi değiştirildi
  ({ rev } = await a('save', { rev, save: { ...base, tricks: { pati: 2 } } })); await a('save', { rev, save: { ...base, name: 'Boncuk' } }); m = (await a('me')).save; assert.equal(m.tricks, undefined);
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
});

test('ziyaret, kurulum ve ilerleme panelde görünür; üye iki kez sayılmaz', { skip }, async () => {
  const g = client(), m = client(), dev = c => c.repeat(32);
  const cat = { ...save(12), name: '<i>Boncuk</i>', growth: 300, clock: 30, cured: 4 };
  for (let i = 0; i < 2; i++) assert.equal((await g('hit', { device: dev('a'), platform: 'ios', installed: true, open: true, source: 'google.com', save: cat })).status, 200);
  await m('register', { nick: 'panelci', pin: '482915', save: save(1) });
  await m('hit', { device: dev('b'), platform: 'android', installed: false, open: true, source: '<script>', save: save(1) });
  assert.equal((await g('hit', { device: 'kotu' })).status, 400);
  await g('hit', { device: dev('c'), save: { v: 1, phase: 'home', name: ['x'], growth: 'NaN', clock: 1e99, den: 'x' } });
  await g('hit', { device: dev('d'), platform: 'ios', installed: true, open: true, save: cat }); assert.equal((await g('forget', { device: dev('d') })).status, 200); assert.equal((await g('forget', { device: 'kotu' })).status, 400); // silinen cihaz aşağıdaki sayılarda yok
  const p = await panel(), home = await p.get('');
  assert.match(home, /1 iOS, 0 Android/); assert.match(home, /Bugünkü ziyaretçi<\/dt><dd>3</);
  const guest = await p.get('?s=oyuncular&tur=misafir');
  assert.doesNotMatch(guest, /Boncuk|panelci/); assert.match(guest, /Yetişkin<\/td><td>11\. gün/);
  assert.match(await p.get('?s=oyuncular&q=PANEL'), /panelci/);
  const v = await p.get('?s=ziyaret&gun=7'); assert.match(v, /google\.com/); assert.doesNotMatch(v, /<script>/);
  for (const s of ['pro', 'ayarlar']) assert.match(await p.get('?s=' + s), /<h1>/);
});

test('hesabı olmayan oyuncu listelenir, panelden Pro alır, hesap açınca Pro hesabına geçer', { skip }, async () => {
  const p = await panel(), g = client(), id = 'e'.repeat(32), now = Date.now() / 1000;
  const egg = { v: 1, phase: 'egg', growth: 0, clock: 0 }, play = { ...save(40), growth: 120, clock: 9, stats: { tok: 61.4, mutlu: 900, enerji: 'x' }, vet: { xp: 75, album: 3, stamps: 2, best: 11 } };
  const a = await g('hit', { device: id, platform: 'ios', open: true, save: egg }); assert.ok(a.no > 0); assert.equal(a.gift, 0); assert.equal(a.pro, undefined);
  assert.match(await p.get('?s=oyuncular'), new RegExp(`Misafir ${a.no}</a></td><td>Ücretsiz</td><td>Web, iOS</td><td>Yumurta`), 'yumurtası çatlamayan da listelenir');
  const v = await g('hit', { device: '9'.repeat(32), site: true, open: true, save: egg }); assert.ok(!(await p.get('?s=oyuncular')).includes(`Misafir ${v.no}<`), 'tanıtım sayfasına bakan oyuncu sayılmaz');
  await g('hit', { device: '9'.repeat(32), save: egg }); await g('hit', { device: '9'.repeat(32), site: true, save: egg }); assert.match(await p.get('?s=oyuncular'), new RegExp(`Misafir ${v.no}<`));
  const rs = await Promise.all(Array.from({ length: 6 }, () => g('hit', { device: id, platform: 'ios', save: play }))); assert.ok(rs.every(r => r.no === a.no));
  const b = await g('hit', { device: 'f'.repeat(32), platform: 'diger', save: egg }); assert.equal(b.no, a.no + 2, 'bildirimler numara harcamaz');
  const page = await p.get(`?s=misafir&no=${a.no}`); assert.match(page, /Web, iOS/); assert.match(page, /Genç/); assert.match(page, /Klinik puanı<\/dt><dd>75</); assert.match(page, /Tokluk<\/dt><dd><i style="width:61%/); assert.match(page, /Mutluluk<\/dt><dd><i style="width:100%/); assert.doesNotMatch(page, /Pamuk/);
  const list = u => p.get('?s=oyuncular&' + u), has = h => h.includes(`Misafir ${a.no}<`);
  assert.ok(has(await list('q=Misafir+' + a.no))); assert.ok(!has(await list('q=' + b.no))); assert.ok(has(await list('yer=web'))); assert.ok(!has(await list('yer=ios'))); assert.ok(!has(await list('tur=uye'))); assert.ok(!has(await list('plan=pro'))); assert.ok(has(await list('plan=yok')));
  assert.match(await p.act({ act: 'misafir-pro-ver', no: a.no, days: 9999 }), /0 ile 3650/); assert.match(await p.act({ act: 'misafir-pro-ver', no: a.no, days: 10 }), /Pro eklendi: 10 gün/);
  assert.ok(Math.abs((await g('hit', { device: id, save: play })).gift - now - 10 * 86400) < 60); assert.ok(has(await list('plan=pro'))); assert.ok(has(await p.get('?s=pro'))); assert.match(await p.get(''), /0 üye, 1 misafir|\d+ üye, 1 misafir/);
  await g('register', { nick: 'eskimisafir', pin: '482915', save: save(1) }); const r = await g('hit', { device: id, save: play });
  assert.equal(r.gift, 0); assert.ok(Math.abs(r.pro - now - 10 * 86400) < 60); assert.ok(!has(await list('')));
  assert.match(await p.get(`?s=misafir&no=${a.no}`), /^$/); // üye sayfasına yönlenir
  assert.match(await list('q=eskimisafir&yer=web&plan=pro'), /eskimisafir/); assert.match(await list('q=' + a.no), /eskimisafir<\/a>/, 'üye de numarasıyla bulunur');
  assert.match(await p.act({ act: 'misafir-sil', no: b.no }), new RegExp(`Misafir ${b.no} silindi`)); assert.ok((await client()('hit', { device: 'f'.repeat(32), save: egg })).no > b.no);
});

test('panel girişsiz açılmaz, CSRF ister, yanlış parolada kilitlenir', { skip }, async () => {
  const b = browser();
  assert.match(await (await b('/vetx/?s=oyuncular')).text(), /Yönetici girişi/);
  assert.match(await (await b.form('/vetx/', { act: 'kod-uret', count: 1, days: 0 })).text(), /Yönetici girişi/);
  const p = await panel();
  assert.match(p.raw.cookie, /HttpOnly/i); assert.match(p.raw.cookie, /path=\/vetx/i);
  assert.equal((await p.raw.form('/vetx/', { act: 'kod-uret', count: 1, days: 5, csrf: 'x' })).status, 403);
  assert.equal(sql('echo $p->query("SELECT COUNT(*) FROM codes")->fetchColumn();'), '0');
  for (let i = 0; i < 5; i++) assert.match(await (await b.form('/vetx/', { act: 'giris', name: ADMIN.name, pass: 'x' })).text(), /yanlış\./);
  assert.match(await (await b.form('/vetx/', { act: 'giris', ...ADMIN })).text(), /Çok fazla yanlış/);
  sql('$p->exec("UPDATE admins SET locked=0,fails=0");');
});

test('Pro kodu bir kez çalışır, süre üst üste eklenir, panelden kapanır', { skip }, async () => {
  const p = await panel(), a = client(), now = Date.now() / 1000;
  await a('register', { nick: 'procu', pin: '482915', save: save(1) });
  const html = await p.act({ act: 'kod-uret', count: 2, days: 30, note: '<b>veli</b>' });
  assert.doesNotMatch(html, /<b>veli/);
  const [c1, c2] = [...html.matchAll(/<code>([\w-]+)</g)].map(m => m[1]);
  assert.equal((await client()('redeem', { code: c1 })).status, 401);
  const rs = await Promise.all([1, 2, 3].map(() => a('redeem', { code: c1.toLowerCase() })));
  assert.equal(rs.filter(r => r.status === 200).length, 1);
  assert.ok(Math.abs((await a('me')).pro - now - 30 * 86400) < 60);
  assert.ok(Math.abs((await a('redeem', { code: c2 })).pro - now - 60 * 86400) < 60);
  const id = sql(`echo $p->query("SELECT id FROM users WHERE nick='procu'")->fetchColumn();`);
  assert.match(await p.act({ act: 'pro-al', id }), /Pro kapatıldı/); assert.equal((await a('me')).pro, 0);
  assert.match(await p.act({ act: 'pro-ver', id, days: 0 }), /Süresiz/);
  const code = (await p.act({ act: 'kurtarma', id })).match(/class="code">([\w-]+)/)[1];
  assert.equal((await client()('recover', { nick: 'procu', code, pin: '739164' })).status, 200);
  assert.match(await p.act({ act: 'uygulama', ios: 'https://kotu.example/', android: '' }), /Kaydedilmedi/);
  await p.act({ act: 'uygulama', ios: 'https://apps.apple.com/app/id1', android: '' }); assert.equal((await a('ping')).apps.ios, 'https://apps.apple.com/app/id1');
  assert.match(await p.act({ act: 'oyuncu-sil', id, nick: 'baska' }), /Silinmedi/);
  assert.match(await p.act({ act: 'oyuncu-sil', id, nick: 'procu' }), /Oyuncu silindi/);
});
