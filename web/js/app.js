import * as E from './engine.js';
import * as A from './art.js';
import * as store from './store.js';
import * as pwa from './pwa.js';
import * as market from './market.js';
import * as snd from './sound.js';
import * as ota from './ota.js';

const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const panel = $('panel'), scene = $('scene'), ui = $('ui');
let G = null, care = null, hold = false; // 3B sahne, elde tutulan iş, muayene panelini açık say
let s, code = '', accTab = 'register', open = null, note = '', result = null, sure = false, ask = null, said = '', saidUntil = 0, mood = '', moodUntil = 0, drawn = '', stage = '';

const DOCK = [['food', 'tok', 'Mama'], ['clean', 'scoop', 'Temizle'], ['toy', 'top', 'Oyna'], ['brush', 'comb', 'Tara'], ['sleep', 'moon', 'Uyku'], ['exam', 'stetoskop', 'Muayene']];

function say(text, ms = 3500) { if (text) { said = text; saidUntil = Date.now() + ms; } }

function need() {
  const n = s.name, t = s.stats;
  if (s.asleep) return 'Mır mır mır…';
  if (s.ill) return `${n} ${E.ILLNESSES[s.ill].sign}. Muayene et!`;
  if (s.poops) return 'Kum kabı kirlendi. Temizler misin?';
  if (t.tok < 35) return `${n} acıktı.`;
  if (t.enerji < 25) return `${n} çok uykulu.`;
  if (t.mutlu < 40) return `${n} oyun istiyor.`;
  if (t.temiz < 45 || s.tangle > 7) return `${n} taranmak istiyor.`;
  if (E.vaccineDue(s)) return 'Aşı günü geldi! Sağlık kartına bak.';
  return `${n} halinden memnun.`;
}

function face() {
  if (s.asleep) return 'sleep';
  if (Date.now() < moodUntil) return mood;
  if (s.ill) return 'sick';
  const t = s.stats;
  return Math.min(t.tok, t.mutlu, t.temiz, t.enerji) < 25 ? 'sad' : 'normal';
}
const picture = o => G ? `<img src="${G.portrait(o)}" alt="">` : A.cat(o);
const catArt = m => picture({ coat: s.coat, stage: E.stageOf(s).id, mood: m, ill: s.ill, look: E.lookOf(s, store.isPro()) });
const showWorld = () => G?.set({ phase: s.phase, warmth: s.warmth, coat: s.coat, stage: E.stageOf(s).id, mood: s.phase === 'naming' ? 'happy' : face(), ill: s.ill, poops: s.poops, asleep: s.asleep, tangle: s.tangle, look: s.phase === 'home' ? E.lookOf(s, store.isPro()) : '', theme: E.themeOf(s, store.isPro()) });

const loginBtn = () => store.cloud.ready && !store.cloud.nick ? '<button class="go" data-acc="login">Hesabım var, kedimi getir</button>' : '';

function build() {
  endCare(); document.body.classList.toggle('g3', !!G);
  document.body.dataset.theme = E.themeOf(s, store.isPro());
  drawn = ''; stage = s.phase === 'home' ? E.stageOf(s).id : '';
  $('top').hidden = $('dock').hidden = s.phase !== 'home';
  scene.className = '';
  if (s.phase === 'egg') {
    ui.innerHTML = `${G ? '' : A.room()}<div class="intro"><div class="plate"><h1>VetEgg</h1><p>Sana bir yumurta hediye! Dokunarak ısıt, bakalım içinden kim çıkacak.</p></div>
      <button id="egg" aria-label="Yumurtayı ısıt">${G ? '' : A.egg(s.warmth)}</button><div id="warm"><b style="width:${s.warmth}%"></b></div>${loginBtn()}${s.den.length ? '<button class="go" data-open="cats">Diğer kedilerim</button>' : ''}</div>`;
  } else if (s.phase === 'naming') {
    ui.innerHTML = `${G ? '' : A.room()}<div class="intro"><div class="plate"><p>Bir yavru kedi! Ona ne isim verelim?</p>
      <form id="naming"><input id="newname" maxlength="14" autocomplete="off" aria-label="Kedinin ismi" placeholder="Pamuk"><button class="go">İsim ver</button></form><p id="nameerr" role="alert"></p></div>
      <div class="newborn">${G ? '' : A.cat({ coat: s.coat, stage: 'yavru', mood: 'happy' }) + A.shell()}</div></div>`;
  } else {
    ui.innerHTML = `${G ? '' : A.room()}<p id="say" role="status"></p><button id="pet" aria-label="Kediyi sev"></button><button id="tray" aria-label="Kum kabını temizle" data-do="clean"></button>`;
    $('dock').innerHTML = DOCK.map(([id, i, t]) => `<button data-do="${id}" id="do-${id}">${A.icon(i)}<span>${t}</span></button>`).join('') + '<div id="care" hidden></div>';
    $('stats').innerHTML = Object.entries(E.STATS).map(([k, t]) => `<div class="stat" id="st-${k}">${A.icon(k)}${t}<i role="meter" aria-label="${t}" aria-valuemin="0" aria-valuemax="100"><b></b></i></div>`).join('');
    $('card').innerHTML = `${A.icon('card')}<span>Sağlık kartı</span>`; $('card').setAttribute('aria-label', 'Sağlık kartı');
    $('menu').innerHTML = A.icon('menu');
    update();
  }
  showWorld();
}

function update() {
  if (s.phase !== 'home') return;
  const st = E.stageOf(s);
  if (st.id !== stage) { stage = st.id; say(`${s.name} büyüdü! Artık ${st.name.toLocaleLowerCase('tr')} bir kedi.`, 6000); cheer('happy', 4000); snd.win(); }
  $('name').textContent = s.name;
  $('stage').textContent = `${st.name}, ${E.dayOf(s)}. gün`;
  if ($('shop').dataset.n !== String(s.coins)) {
    $('shop').dataset.n = s.coins; $('shop').innerHTML = `${A.icon('coin')}<span>${s.coins}</span>${A.icon('shop')}`;
    $('shop').setAttribute('aria-label', `Dükkân, ${s.coins} altının var`);
  }
  $('card').classList.toggle('due', !!E.vaccineDue(s));
  $('do-exam').classList.toggle('due', !!s.ill); $('do-clean').classList.toggle('due', s.poops > 0);
  for (const k in E.STATS) {
    const el = $('st-' + k), v = Math.round(s.stats[k]);
    el.className = `stat ${v < 30 ? 'low' : v < 60 ? 'mid' : ''}`;
    el.querySelector('b').style.width = v + '%'; el.querySelector('i').setAttribute('aria-valuenow', v);
  }
  const text = Date.now() < saidUntil ? said : need();
  if ($('say').textContent !== text) $('say').textContent = text;
  scene.classList.remove('yavru', 'genc', 'yetiskin'); scene.classList.add(st.id);
  scene.classList.toggle('night', s.asleep);
  const f = face(), key = [f, st.id, s.ill, s.poops, s.asleep, E.lookOf(s, store.isPro()), E.themeOf(s, store.isPro()), Math.floor(s.tangle)].join();
  if (key !== drawn) {
    drawn = key; if (G) showWorld(); else { $('pet').innerHTML = catArt(f); $('tray').innerHTML = A.tray(s.poops); }
    $('do-sleep').innerHTML = A.icon(s.asleep ? 'sun' : 'moon') + `<span>${s.asleep ? 'Uyandır' : 'Uyku'}</span>`;
  }
}

function cheer(m, ms) { mood = m; moodUntil = Date.now() + ms; if (m === 'happy') G?.cheer(m, ms / 1000); }
function fx(kind, html, ms = 1500) {
  const d = document.createElement('div'); d.className = 'fx ' + kind; d.innerHTML = html; ui.append(d); setTimeout(() => d.remove(), ms); return d;
}
function petAnim(c) { if (G) return; const p = $('pet'); p.classList.remove('eat', 'jump'); void p.offsetWidth; p.classList.add(c); setTimeout(() => p.classList.remove(c), 1500); }
function done(r) { say(r.msg); if (r.coins) { fx('coin', `+${r.coins}${A.icon('coin')}`); snd.coin(); } else if (!r.ok && r.msg) snd.oops(); store.write(s); update(); return r.ok; }

// Elle yapılan bakım: alet oyuncunun parmağında, iş bitince kural çalışır. 3B yoksa iş hemen biter.
const dry = f => f(structuredClone(s)); // önce dene, olmuyorsa aleti hiç verme
function handle(kind, opt, hint, finish, quit) {
  if (!G) return finish();
  endCare(); care = { quit }; const c = care, box = $('care');
  box.innerHTML = `<p role="status">${hint}</p><i><b></b></i><button data-auto>Kendiliğinden</button><button data-quit>Vazgeç</button>`; box.hidden = false; document.body.classList.add('busy');
  for (const b of $('dock').querySelectorAll(':scope > button')) b.disabled = true;
  G.start(kind, { ...opt, onDone: () => { if (care !== c) return; endCare(); finish(c.auto); } });
}
function endCare() {
  if (!care) return; care = null; G?.cancel(); document.body.classList.remove('busy'); const box = $('care'); if (box) box.hidden = true;
  for (const b of $('dock').querySelectorAll(':scope > button')) b.disabled = false;
}
const POUR = { kuru: 'Mama kutusunu', yas: 'Konserveyi', tavuk: 'Tabağı', sut: 'Süt şişesini' };
function giveFood(id) {
  const t = dry(k => E.feed(k, id)); if (!t.ok) return done(t);
  handle('pour', { food: id }, `${POUR[id]} kabın üstünde tut`, () => {
    const r = E.feed(s, id); if (!r.ok || !G) { if (r.ok) { fx('feed', A.icon(id)); petAnim('eat'); snd.yum(); } return done(r); }
    store.write(s); say(id === 'sut' ? 'Lap lap lap…' : 'Nyam nyam nyam…', 8000); update(); G.eat(id, () => done(r));
  });
}
const PLAY = { top: 'Topu tut ve fırlat', fare: 'Fareyi yerde gezdir, kedi yakalasın', olta: 'Oltayı salla, tüyleri kovalasın' };
function playWith(id) {
  const t = dry(k => E.play(k, id)); if (!t.ok) return done(t);
  handle(id, {}, PLAY[id], () => { const r = E.play(s, id); if (r.ok) { if (!G) fx('play', A.icon(id)); cheer('happy', 2500); petAnim('jump'); snd.trill(); } done(r); });
}
function cleanUp() {
  if (!s.poops) return done(E.cleanPoop(s));
  handle('scoop', {}, s.poops > 1 ? `Küreği kakaya götür. ${s.poops} tane var.` : 'Küreği kakaya götür', auto => { const r = E.cleanPoop(s); done(r); if (r.ok && s.poops && G) { cleanUp(); if (auto) $('care').querySelector('[data-auto]').click(); } });
}
function brushCat() {
  const t = dry(E.brush); if (!t.ok) return done(t);
  handle('brush', {}, 'Tarağı tüylerin üstünde gezdir', () => { const r = E.brush(s); if (r.ok) { if (!G) fx('brush', A.icon('comb')); cheer('happy', 2000); G?.sparkle(); snd.trill(); } done(r); });
}
const EXAM = { termometre: ['cheek', 'Termometreyi yanağına tut'], stetoskop: ['chest', 'Stetoskopu göğsüne koy ve kalbini dinle'], buyutec: ['back', 'Büyüteci tüylerine tut'], el: ['belly', 'Karnına yumuşakça dokun'] };
// Panel kapanır ama muayene sürer; alet işini bitirince bulguyla geri açılır.
function stepOut(back, ...job) { if (!G) return job[3](); hold = true; panel.close(); handle(...job, back); }
function useTool(id) {
  const back = () => { note = ''; show('exam', true); };
  if (s.exam?.tools.includes(id)) return back();
  stepOut(back, 'exam', { tool: id, spot: EXAM[id][0] }, EXAM[id][1], () => { E.examine(s, id); back(); });
}
function giveShot(id) {
  const back = () => show('card', true), end = () => { const r = E.vaccinate(s, id); note = r.msg; done(r); if (r.ok) { G?.sparkle(); cheer('happy', 2500); } back(); };
  dry(k => E.vaccinate(k, id)).ok ? stepOut(back, 'exam', { tool: 'asi', spot: 'back' }, 'Aşıyı omzuna yavaşça yap', end) : end();
}
function love() { if (E.pet(s).ok) { if (G) G.hearts(1); else fx('love', A.icon('mutlu'), 1000); snd.trill(); if (!s.ill) cheer('happy', 1200); update(); } }
function warmUp() {
  E.warmEgg(s); store.write(s);
  if (s.phase !== 'egg') { if (!G) snd.crack(); return build(); }
  const b = $('egg'); if (G) G.tapEgg(s.warmth); else { snd.eggTap(s.warmth); b.innerHTML = A.egg(s.warmth); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }
  $('warm').firstChild.style.width = s.warmth + '%';
}

// Paneller
const head = t => `<div class="head-row"><h2>${t}</h2><button class="close" data-close aria-label="Kapat">×</button></div>`;
const row = (id, it, small, btn) => `<li>${A.icon(id)}<div><strong>${it.name}</strong><small>${small}</small></div>${btn}</li>`;
const noteHtml = () => note ? `<p class="note" role="status">${esc(note)}</p>` : '';
const NICK = 'autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="16"';
const PIN = 'type="password" inputmode="numeric" maxlength="6"';
const field = (id, label, attrs) => `<label for="acc-${id}">${label}</label><input id="acc-${id}" name="${id}" required ${attrs}>`;
const page = (f, t) => `<a href="${store.server}${f}"${store.inApp ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
const legal = () => `${page('gizlilik.php', 'Gizlilik')}, ${page('kosullar.php', 'Kullanım koşulları')}`;
const planName = p => p.yearly ? 'Yıllık' : 'Aylık';
const buyList = () => market.plans === null ? '<p role="status">Fiyatlar yükleniyor…</p>'
  : !market.plans.length ? `<p class="note">${market.storeName} fiyatları vermedi. İnternetini kontrol et.</p><button class="go" data-plans>Yeniden dene</button>`
  : `<ul class="items">${market.plans.map(p => `<li>${A.icon('mutlu')}<div><strong>${planName(p)}</strong><small>${esc(p.price)} / ${p.yearly ? 'yıl' : 'ay'}</small></div><button class="go" data-plan="${p.id}" id="plan-${p.id}">Satın al</button></li>`).join('')}</ul>
    <p class="small">Abonelik, dönem bitmeden 24 saat önce iptal edilmezse aynı fiyatla kendiliğinden yenilenir. Ücret ${market.storeName} hesabından alınır, istediğin zaman oradan iptal edebilirsin.</p>`;
const VIEWS = {
  food: () => head('Ne yesin?') + noteHtml() + `<ul class="items">${Object.entries(E.FOODS).map(([id, f]) =>
    row(id, f, f.note + (f.price ? `. Kalan: ${s.pantry[id]}` : ''), f.price && !s.pantry[id] ? `<button class="go" data-open="shop">Dükkân</button>` : `<button class="go" data-feed="${id}" id="feed-${id}">Ver</button>`)).join('')}</ul>`,
  toy: () => head('Neyle oynasın?') + `<ul class="items">${Object.entries(E.TOYS).map(([id, t]) =>
    row(id, t, `Mutluluk +${t.mutlu}`, s.toys.includes(id) ? `<button class="go" data-play="${id}">Oyna</button>` : `<button class="go" data-open="shop">Dükkân</button>`)).join('')}</ul>`,
  shop: () => head('Dükkân') + `<p>${s.coins} altının var. Bakım yaparak ve doğru teşhis koyarak kazanırsın.</p>${noteHtml()}<ul class="items">${[...Object.entries(E.FOODS), ...Object.entries(E.TOYS), ...Object.entries(E.EXTRAS)].filter(([, i]) => i.price).map(([id, i]) =>
    row(id, i, i.note ? `${i.note}. Sende: ${s.pantry[id]}` : i.mutlu ? `Mutluluk +${i.mutlu}` : 'Yalnızca süs', s.toys.includes(id) || s.extras.includes(id) ? '<strong>Alındı</strong>' : `<button class="go" data-buy="${id}" id="buy-${id}" ${s.coins < i.price ? 'disabled' : ''}>${i.price}${A.icon('coin')}</button>`)).join('')}</ul>`,
  card: () => head('Sağlık kartı') + `<p><strong>${esc(s.name)}</strong>, ${E.stageOf(s).name.toLocaleLowerCase('tr')} kedi. ${E.dayOf(s)} günlük, ${s.cured} hastalık atlattı.</p>${noteHtml()}<h3>Aşı takvimi</h3><ul class="items">${Object.entries(E.VACCINES).map(([id, v]) => {
    const ok = s.vaccines.includes(id), due = E.dayOf(s) >= v.day;
    return row('asi', v, ok ? 'Yapıldı' : due ? 'Günü geldi' : `${v.day}. gün yapılacak`, ok ? '<strong>Tamam</strong>' : `<button class="go" data-vax="${id}" id="vax-${id}" ${due ? '' : 'disabled'}>Aşıla</button>`);
  }).join('')}</ul><p class="small">VetEgg bir oyundur. Gerçek bir hayvan hastaysa onu mutlaka bir veterinere götürün.</p>`,
  menu: () => {
    const c = store.cloud, pro = store.isPro(), item = (i, t, d, a) => `<li>${A.icon(i)}<div><strong>${t}</strong><small>${d}</small></div><button class="go" ${a}>Aç</button></li>`;
    return head('Menü') + `<ul class="items">${item('egg', 'Kedilerim', `${s.den.length + 1} kedi`, 'data-open="cats"')}${item('papyon', 'Görünüm', 'Oda ve aksesuar', 'data-open="look"')}
      ${c.nick ? item('card', 'Hesabım', esc(c.nick), 'data-acc="home"') : c.ready ? item('card', 'Hesap aç', 'Kedin her cihazda seninle gelsin', 'data-acc="register"') : ''}
      ${c.ready || pro ? item('mutlu', 'VetEgg Pro', pro ? 'Etkin' : 'Daha çok kedi, yeni odalar', 'data-open="pro"') : ''}${pwa.canInstall() ? item('phone', 'Uygulamayı kur', 'Ana ekrandan tek dokunuşla aç', 'data-open="install"') : ''}
      <li>${A.icon('ses')}<div><strong>Sesler</strong><small>${snd.enabled() ? 'Açık' : 'Kapalı'}</small></div><button class="go" id="sound" data-sound aria-pressed="${snd.enabled()}">${snd.enabled() ? 'Kapat' : 'Aç'}</button></li></ul>
      ${c.ready ? `<p class="small">${legal()}</p>` : ''}
      ${sure ? `<p class="note">${esc([s, ...s.den].map(k => k.name || 'Yumurta').join(', '))} ve tüm ilerlemen silinir. Emin misin?</p><button class="go" data-reset>Evet, sil</button> <button class="go" data-keep>Vazgeç</button>` : '<button class="link small" data-sure>Her şeyi silip baştan başla</button>'}${ota.surum ? `<p class="small">Sürüm ${ota.surum}</p>` : ''}`;
  },
  cats: () => {
    const pro = store.isPro(), full = s.den.length + 1 >= E.CATS.pro;
    const one = (k, btn) => `<li class="cat">${k.phase === 'egg' ? A.icon('egg') : picture({ coat: k.coat, stage: E.stageOf(k).id, mood: k.ill ? 'sick' : 'happy', ill: k.ill, look: E.lookOf(k, pro) })}<div><strong>${esc(k.name || 'Yumurta')}</strong><small>${k.phase === 'home' ? `${E.stageOf(k).name}, ${E.dayOf(k)}. gün` : 'Çıkmayı bekliyor'}</small></div>${btn}</li>`;
    return head('Kedilerim') + noteHtml() + `<ul class="items">${one(s, '<strong>Yanında</strong>')}${s.den.map((k, i) => one(k, `<button class="go" data-cat="${i}">Yanına git</button>`)).join('')}</ul>
      <p>${full ? 'Evin doldu, en fazla 4 kedin olabilir.' : pro ? 'Altınların ve eşyaların tüm kedilerin için ortak.' : 'Pro ile 4 kediye kadar yumurta açabilirsin.'}</p>${full || s.phase !== 'home' ? '' : pro ? '<button class="go" data-newegg>Yeni yumurta al</button>' : store.cloud.ready ? '<button class="go" data-open="pro">Pro nedir?</button>' : ''}`;
  },
  look: () => {
    const pro = store.isPro(), opt = (kind, id, name, on, locked) => `<button data-${kind}="${id}" id="${kind}-${id}" aria-pressed="${on}">${name}${locked ? '<small>Pro</small>' : ''}</button>`;
    return head('Görünüm') + noteHtml() + `<div class="patient">${catArt('happy')}</div><h3>Aksesuar</h3><div class="choices">${opt('look', '', 'Yok', !E.lookOf(s, pro))}${Object.entries(E.LOOKS).map(([id, l]) => opt('look', id, l.name, E.lookOf(s, pro) === id, l.pro && !pro)).join('')}</div>
      <h3>Oda</h3><div class="choices">${Object.entries(E.THEMES).map(([id, l]) => opt('theme', id, l.name, E.themeOf(s, pro) === id, l.pro && !pro)).join('')}</div>`;
  },
  pro: () => {
    const c = store.cloud, until = store.proUntil(), mine = store.bought.until * 1000 > Date.now();
    const list = '<ul class="plain"><li>4 kediye kadar yeni yumurta</li><li>Deniz ve orman odaları</li><li>Papyon ve çiçekli taç</li></ul><p>Mama, bakım ve tedavi her zaman ücretsizdir.</p>';
    const save = c.nick ? '' : '<p>Hesap açarsan Pro diğer cihazlarında da çalışır.</p><button class="go" data-acc="register">Hesap aç</button>';
    if (store.isPro()) return head('VetEgg Pro') + noteHtml() + `<p>Pro etkin. ${until >= 4102444800 ? 'Süresiz.' : `${mine ? 'Bu dönemin sonu' : 'Bitiş'}: ${new Date(until * 1000).toLocaleDateString('tr')}.`}</p>${list}${mine ? `${save}<p><button class="link" data-manage>Aboneliği yönet veya iptal et</button></p>` : ''}`;
    const top = head('VetEgg Pro') + noteHtml() + list;
    if (store.inApp) return top + (market.onSale() ? `${buyList()}<p><button class="link" data-restore>Satın alımı geri yükle</button></p>` : '<p class="note">Pro çok yakında burada satışta olacak.</p>') + `<p class="small">${legal()}</p>`;
    // Sitede satış yoktur; Pro uygulamadan alınır, hesapla her cihaza gelir.
    const shops = [['ios', 'App Store'], ['android', 'Google Play']].filter(([k]) => c.apps[k] && (store.platform === 'diger' || store.platform === k));
    return top + `<p class="note">Pro, VetEgg'in iPhone ve Android uygulamasından bir yetişkinle birlikte alınır. Uygulamada aynı hesaba girersen burada da açılır.</p>${shops.length ? `<p>${shops.map(([k, n]) => `<a class="go" href="${esc(c.apps[k])}" target="_blank" rel="noopener">${n}</a>`).join(' ')}</p>` : '<p>Uygulama çok yakında mağazalarda.</p>'}
      ${c.nick ? `<details><summary>Hediye kodum var</summary><form id="acc-redeem" class="acc">${field('code', 'Hediye kodu', 'autocomplete="off" autocapitalize="characters" maxlength="20"')}<button class="go">Kodu kullan</button></form></details>` : '<button class="go" data-acc="register">Hesap aç</button>'}`;
  },
  adult: () => head('Bir yetişkin gerekiyor') + noteHtml() + `<p>Satın almayı bir yetişkin yapmalı. Devam etmek için işlemin sonucunu yaz.</p><form id="gate" class="acc"><label for="sum">${ask.a} × ${ask.b} kaç eder?</label><input id="sum" name="sum" inputmode="numeric" maxlength="4" autocomplete="off" required><button class="go">Devam et</button></form><button class="link" data-open="pro">Vazgeç</button>`,
  install: () => head('Uygulamayı kur') + (pwa.hasPrompt() ? '<p>VetEgg ana ekranına eklenir, tam ekran açılır.</p><button class="go" data-install>Kur</button>'
    : store.platform === 'ios' ? `<ol class="plain"><li>Tarayıcının Paylaş düğmesine dokun.</li><li>“Ana Ekrana Ekle” seçeneğini bul.</li><li>“Ekle” düğmesine dokun.</li></ol>${store.cloud.nick ? '<p class="note">Kurulan uygulamada hesabına bir kez giriş yap, kedin gelsin.</p>' : `<p class="note">iPhone ve iPad'de kurulan uygulama yeni bir yumurtayla başlar. Kedini taşımak için önce hesap aç.</p>`}`
    : '<p>Tarayıcının menüsünü aç, “Uygulamayı yükle” veya “Ana ekrana ekle” seçeneğine dokun.</p>'),
  acc: () => {
    if (code) return head('Kurtarma kodun') + `<p>PIN'ini unutursan hesabını yalnızca bu kod açar. Bir kâğıda yaz ve sakla, bir daha gösterilmez.</p><p class="code">${code.match(/.{4}/g).join('-')}</p><button class="go" data-close>Yazdım</button>`;
    if (accTab === 'home') return head('Hesabım') + `<p>Takma ad: <strong>${esc(store.cloud.nick)}</strong></p>${noteHtml()}<p>Çıkış yapınca kedin bu cihazdan kalkar, hesabında durur.</p><button class="go" data-logout>Çıkış yap</button>
      <h3>Hesabı sil</h3><p>Hesabın ve sunucudaki kaydın silinir. Kedin bu cihazda kalır.</p><form id="acc-delete" class="acc">${field('pin', 'PIN', PIN + ' autocomplete="current-password"')}<button class="go">Hesabı sil</button></form>`;
    const swap = s.phase === 'home' ? `<p class="small">Giriş yapınca bu cihazdaki ${esc(s.name)} silinir, yerine hesabındaki kedi gelir.</p>` : '';
    return { register: () => head('Hesap aç') + noteHtml() + `<form id="acc-register" class="acc">${field('nick', 'Takma ad', NICK)}${field('pin', '6 rakamlı PIN', PIN + ' autocomplete="new-password"')}<p class="small">Gerçek adını yazma, eğlenceli bir takma ad seç. Yalnızca takma adın, PIN'in ve oyun kaydın saklanır.</p><button class="go">Hesap aç</button></form><button class="link" data-acc="login">Zaten hesabım var</button>`,
      login: () => head('Giriş yap') + noteHtml() + `<form id="acc-login" class="acc">${field('nick', 'Takma ad', NICK)}${field('pin', 'PIN', PIN + ' autocomplete="current-password"')}${swap}<button class="go">Giriş yap</button></form><button class="link" data-acc="recover">PIN'imi unuttum</button>`,
      recover: () => head('Yeni PIN al') + noteHtml() + `<form id="acc-recover" class="acc">${field('nick', 'Takma ad', NICK)}${field('code', 'Kurtarma kodu', 'autocomplete="off" autocapitalize="characters" maxlength="20"')}${field('pin', 'Yeni 6 rakamlı PIN', PIN + ' autocomplete="new-password"')}${swap}<button class="go">Yeni PIN'i kaydet</button></form>` }[accTab]();
  },
  exam: () => {
    if (result) return head(esc(result.msg)) + `<div class="patient">${catArt('happy')}</div>${result.coins ? `<p>${result.coins} altın kazandın.</p>` : ''}${result.learn ? `<p class="note">Biliyor musun? ${result.learn}</p>` : ''}<button class="go" data-close>Eve dön</button>`;
    const x = s.exam, body = x.dx
      ? `<h3>Teşhis: ${E.ILLNESSES[x.dx].name}. Hangi tedavi?</h3><div class="choices">${Object.entries(E.ILLNESSES).map(([id, i]) => `<button data-treat="${id}">${i.cure}</button>`).join('')}</div>`
      : `<h3>Aletle muayene et</h3><div class="tools">${Object.entries(E.TOOLS).map(([id, t]) => `<button data-tool="${id}" id="tool-${id}" aria-pressed="${x.tools.includes(id)}">${A.icon(id)}${t.name}</button>`).join('')}</div>
        <ul class="finds" aria-live="polite">${x.tools.map(t => `<li>${A.icon(t)}<span>${E.finding(s, t)}</span></li>`).join('')}</ul>
        ${x.tools.length < 2 ? '<p>Teşhis için en az iki muayene yap.</p>' : `<h3>Sence nesi var?</h3><div class="choices">${Object.entries(E.ILLNESSES).map(([id, i]) => `<button data-dx="${id}">${i.name}</button>`).join('')}<button data-dx="saglikli">Sağlıklı</button></div>`}`;
    return head('Muayene') + `<div class="patient">${catArt(s.ill ? 'sick' : 'normal')}</div>${noteHtml()}${body}`;
  },
};
function show(id, keep) {
  if (id !== open) sure = false;
  if (!keep) note = '';
  open = id;
  const f = document.activeElement?.id, top = panel.scrollTop;
  panel.innerHTML = VIEWS[id]();
  if (!panel.open) panel.showModal();
  G?.pause(true);
  if (f && panel.contains($(f))) $(f).focus({ preventScroll: true });
  panel.scrollTop = keep ? top : 0;
  if (id === 'pro' && market.onSale() && market.plans === null) market.loadPlans().then(() => { if (open === 'pro') show('pro', true); });
}
// Satın alma: önce yetişkin sorusu, sonra mağazanın kendi penceresi.
function gate(then) { ask = { a: 12 + Math.floor(Math.random() * 8), b: 3 + Math.floor(Math.random() * 7), then }; show('adult'); }
async function trade(work, wait) {
  note = wait; show('pro', true); panel.querySelectorAll('.go, [data-restore]').forEach(b => { b.disabled = true; });
  const r = await work();
  note = r.msg; if (r.ok) build();
  if (open === 'pro') show('pro', true); else if (r.msg) say(r.msg, 6000);
}
// Pro mağazadan sonradan açılır veya biterse ekranı yeniler.
function proChanged() { if (s.phase === 'home') { document.body.dataset.theme = E.themeOf(s, store.isPro()); update(); } if (open === 'pro') show('pro', true); }
const close = () => panel.open && panel.close();
panel.addEventListener('close', () => { if (panel.open) return; G?.pause(false); open = null; result = null; code = ''; if (hold) { hold = false; return; } E.endExam(s); store.write(s, false); update(); });
panel.addEventListener('click', e => { if (e.target === panel) { const r = panel.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) close(); } });

const DO = {
  food: () => s.asleep ? done(E.feed(s, 'kuru')) : show('food'),
  toy: () => s.asleep ? done(E.play(s, 'top')) : show('toy'),
  clean: cleanUp,
  brush: brushCat,
  sleep: () => { const r = E.toggleSleep(s); if (r.ok) s.asleep ? snd.lullaby() : snd.mew(); done(r); },
  exam: () => { result = null; const r = E.startExam(s); r.ok ? show('exam') : done(r); },
};
function step(r) {
  if (r.done) { snd.win(); if (r.coins) snd.coin(); result = r; note = ''; say(r.msg); store.write(s); update(); show('exam'); }
  else { r.ok ? snd.pop(600) : snd.oops(); note = r.msg; show('exam', true); panel.scrollTop = 0; }
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset;
  if (b.id !== 'egg' && b.id !== 'pet') snd.tick();
  if (b.id === 'egg') warmUp();
  else if (b.id === 'pet') love();
  else if ('auto' in d) { b.disabled = true; care.auto = true; G.auto(); }
  else if ('quit' in d) { const { quit } = care ?? {}; endCare(); quit?.(); }
  else if ('sound' in d) { snd.toggle(); snd.pop(); show('menu', true); }
  else if (d.do) { if (!G?.job) DO[d.do](); }
  else if (d.open) show(d.open);
  else if ('close' in d) close();
  else if (d.feed) { close(); giveFood(d.feed); }
  else if (d.play) { close(); playWith(d.play); }
  else if (d.buy) { const r = E.buy(s, d.buy); r.ok ? snd.coin() : snd.oops(); note = r.msg; store.write(s); update(); show('shop', true); }
  else if (d.vax) giveShot(d.vax);
  else if (d.acc) { accTab = d.acc; show('acc'); }
  else if (d.cat) { const r = E.switchCat(s, +d.cat, Date.now()); if (r.ok) swap(r); }
  else if ('newegg' in d) { const r = E.newEgg(s, Date.now(), store.isPro()); if (r.ok) swap(r); else { note = r.msg; show('cats', true); } }
  else if ('look' in d) { note = E.setLook(s, d.look, store.isPro()).msg; store.write(s); update(); show('look', true); }
  else if (d.theme) { note = E.setTheme(s, d.theme, store.isPro()).msg; store.write(s); document.body.dataset.theme = E.themeOf(s, store.isPro()); show('look', true); }
  else if (d.plan) gate(() => trade(() => market.buy(d.plan), `${market.storeName} açılıyor…`));
  else if ('restore' in d) trade(market.restore, 'Aboneliğin aranıyor…');
  else if ('plans' in d) market.loadPlans().then(() => show('pro', true));
  else if ('manage' in d) gate(() => { close(); market.manage(); });
  else if ('install' in d) pwa.install().then(close);
  else if ('logout' in d) logout(b);
  else if (d.tool) useTool(d.tool);
  else if (d.dx) step(E.diagnose(s, d.dx));
  else if (d.treat) step(E.treat(s, d.treat));
  else if ('sure' in d) { sure = true; show('menu', true); panel.scrollTop = panel.scrollHeight; }
  else if ('keep' in d) { sure = false; show('menu', true); }
  else if ('reset' in d) { close(); s = E.newGame(Date.now()); saidUntil = moodUntil = 0; store.write(s); build(); }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'gate') {
    if (+$('sum').value === ask.a * ask.b) return ask.then();
    const { then } = ask; gate(then); note = 'Yanlış oldu, bu soruyu dene.'; return show('adult', true);
  }
  if (e.target.id.startsWith('acc-')) return account(e.target);
  const r = E.nameCat(s, $('newname').value);
  if (!r.ok) { $('nameerr').textContent = r.msg; return; }
  s.seen = Date.now(); say(r.msg, 5000); store.write(s); build(); cheer('happy', 5000); snd.win(); G?.sparkle();
});

// Etkin kedi değişir: panel eski kediyle kapanır, sonra yenisi çizilir.
function swap(r) { close(); E.endExam(s); s = r.state; saidUntil = moodUntil = 0; say(r.msg); store.write(s); build(); }

// Hesap
function adopt(next) {
  if (!next) return;
  s = next; E.tick(s, Date.now()); saidUntil = moodUntil = 0; store.write(s, false);
}
async function account(form) {
  const act = form.id.slice(4), btn = form.querySelector('.go');
  if (btn.disabled) return;
  btn.disabled = true;
  const data = Object.fromEntries(new FormData(form));
  const r = act === 'redeem' ? await store.redeem(data.code) : await store.account(act, data, s);
  btn.disabled = false;
  if (!r.ok) {
    let p = panel.querySelector('.note');
    if (!p) { p = document.createElement('p'); p.className = 'note'; p.setAttribute('role', 'alert'); form.before(p); }
    p.textContent = r.msg; return;
  }
  if (act === 'redeem') { note = 'Pro açıldı. Tadını çıkar!'; build(); return show('pro', true); }
  store.hit(s);
  if (act !== 'delete') market.check(true).then(proChanged); // telefondaki abonelik bu hesaba bağlansın
  if (act === 'login' || act === 'recover') { adopt(r.state); build(); }
  if (r.code) { code = r.code; show('acc'); }
  else { close(); say(act === 'delete' ? 'Hesabın silindi.' : `Hoş geldin, ${store.cloud.nick}!`); update(); }
}
async function logout(btn) {
  btn.disabled = true;
  const r = await store.logout(s);
  if (!r.ok) { note = r.msg; return show('acc', true); }
  close(); s = E.newGame(Date.now()); saidUntil = moodUntil = 0; store.write(s, false); build(); store.hit(s);
}
// Muayene ya da panel açıkken kedi değiştirilmez.
async function sync() {
  if (document.hidden || open || G?.job) return;
  const r = await store.sync(s);
  if (r.expired) { say(r.msg, 6000); update(); }
  if (r.state && !open && !G?.job) { adopt(r.state); build(); say('Kedin diğer cihazdan geldi.'); update(); }
  else if (r.state) store.forget();
}

// Sayfadan ayrılırken gönder. Çakışma çıkarsa sunucudaki kayıt dönüşte alınır.
const leave = () => { store.hit(s, { leaving: true }); return store.push(s, true).then(r => { if (r.state) store.forget(); }); };

// 3B sahne ayrı yüklenir; açılamazsa ya da ekran kartı yoksa çizimli oda çalışır.
async function openWorld() {
  if (new URLSearchParams(location.search).has('2b') || !document.createElement('canvas').getContext('webgl2')) return null;
  try {
    const { createStage } = await import('./stage3d.js');
    return createStage($('world'), {
      onEgg: warmUp, onTray: () => { if (!G.job) cleanUp(); }, onPet: () => { if (E.pet(s).ok) update(); },
      onProgress: v => { const b = $('care')?.querySelector('b'); if (b) b.style.width = `${Math.round(v * 100)}%`; },
      onZ: ([x, y]) => { const z = fx('zz', 'z', 2400); z.style.left = `${x}px`; z.style.top = `${y}px`; },
    });
  } catch (e) { console.warn('3B sahne açılamadı', e); $('world').textContent = ''; return null; }
}
for (const e of ['pointerdown', 'keydown', 'touchend', 'click']) addEventListener(e, snd.unlock, { capture: true, passive: true });

async function start(saved) {
  if (await ota.apply()) return;
  s = store.read() ?? E.load(JSON.stringify(saved ?? null)) ?? E.newGame(Date.now());
  E.tick(s, Date.now());
  const world = openWorld();
  G = await Promise.race([world, new Promise(ok => setTimeout(ok, 4000, null))]);
  build();
  if (!G) world.then(w => { if (w) { G = w; build(); if (open) G.pause(true); } }); // yavaş bağlantıda oda sonradan 3B olur
  ota.ready().then(ota.check);
  market.init(proChanged);
  pwa.init(() => store.hit(s, { installed: true }));
  let n = 0;
  setInterval(() => { E.tick(s, Date.now()); update(); if (++n % 5 === 0) store.write(s, false); }, 1000);
  addEventListener('pagehide', () => { store.write(s, false); leave(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { store.write(s, false); leave(); } else { sync(); market.check().then(proChanged); } });
  setInterval(sync, 15000);
  store.connect().then(async ok => { if (!ok) return; store.hit(s, { open: true }); await sync(); await market.check(); document.body.dataset.theme = E.themeOf(s, store.isPro()); if (s.phase === 'egg') build(); });
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => s);
hot?.ready ? hot.ready(start) : start(hot?.data);
