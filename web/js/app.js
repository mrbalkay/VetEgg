import * as E from './engine.js';
import * as K from './klinik.js';
import * as F from './arkadas.js';
import * as C from './kontrol.js';
import * as R from './kurtarma.js';
import * as M from './muayene.js';
import * as O from './operasyon.js';
import * as B from './bahce.js';
import { rain, BAD } from './oyun.js';
import * as A from './art.js';
import * as foto from './foto.js';
import * as store from './store.js';
import * as pwa from './pwa.js';
import * as market from './market.js';
import * as snd from './sound.js';
import * as ota from './ota.js';

const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const panel = $('panel'), scene = $('scene'), ui = $('ui');
let sign = null, signEnd = 0, asked = null, askedAt = 0, calmT = 12; // kedinin o an yaptığı hareket, sorulan soru
let G = null, care = null, hold = false; // 3B sahne, elde tutulan iş, muayene panelini açık say
let s, code = '', accTab = 'register', open = null, note = '', result = null, sure = false, ask = null, said = '', saidUntil = 0, mood = '', moodUntil = 0, drawn = '', stage = '';
let pal = null, palGot = null; // evdeki misafir kedi, son buluşma adımının sonucu
let plotSig = ''; let yard = false, potI = 0, quiz = null; // balkonda mıyız, seçilen saksı, cevaplanan bitki
let visit = null, game = null, last = null, lastShow = null, risen = 0, late = null; // klinikteki hasta, süren mini oyun, son oyunun sonucu, yeni çıkılan seviye

const DOCK = [['food', 'tok', 'Mama'], ['clean', 'scoop', 'Temizle'], ['toy', 'top', 'Oyna'], ['care', 'comb', 'Bakım'], ['sleep', 'moon', 'Uyku'], ['exam', 'stetoskop', 'Muayene']];

const DESK = [['clinic', 'klinik', 'Klinik'], ['tasks', 'hediye', 'Görev'], ['yard', 'balkon', 'Balkon'], ['rain', 'balik', 'Mini oyun']];
const who = () => visit?.cat ?? s; // sahnedeki kedi
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const tick = () => { E.tick(s, Date.now()); if (s.vet) { K.tick(s, Date.now(), today()); B.tick(s, Date.now()); settled(); } };
function settled() { if (!s.vet.late) return; say(`Dünkü ödüllerin eklendi: ${s.vet.late} altın!`, 6000); delete s.vet.late; store.write(s); }
// Titreşim: telefonda dokunuşu hissettirir. Desteklemeyen cihazda sessizce geçer.
// Titreşim: uygulamada telefonun kendi dokunuş motoru, tarayıcıda titreşim. Eski uygulamada eklenti yoksa sessizce atlanır.
const H = store.inApp && window.Capacitor.isPluginAvailable?.('Haptics') ? window.Capacitor.registerPlugin('Haptics') : null;
const canBuzz = !!H || ('vibrate' in navigator && matchMedia('(pointer: coarse)').matches);
let buzzOn = true; try { buzzOn = localStorage.getItem('vetegg.titresim') !== '0'; } catch { /* özel pencere */ }
const buzz = p => {
  if (!canBuzz || !buzzOn) return;
  if (H) { const err = Array.isArray(p) && p[0] === 30 && p[1] === 40; (Array.isArray(p) ? H.notification({ type: err ? 'WARNING' : 'SUCCESS' }) : H.impact({ style: p < 18 ? 'LIGHT' : p < 40 ? 'MEDIUM' : 'HEAVY' })).catch(() => {}); return; }
  if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(p);
};

function say(text, ms = 3500) { if (text) { said = text; saidUntil = Date.now() + ms; } }

// Balondaki öneri: [metin, düğme yazısı, düğmenin yaptığı]. Önce kedinin ihtiyacı, sonra sıradaki hedef gelir.
function need() {
  const n = s.name, t = s.stats, v = s.vet, wait = v.queue.length;
  if (visit?.baby) return [visit.sent ? `${visit.cat.name} yeni yuvasına gidiyor!` : `${visit.cat.name} sana güveniyor.`];
  if (visit) return [visit.back ? `${visit.cat.name} ${result?.end ? 'taburcu oldu!' : 'seni gördüğüne sevindi.'}` : `${visit.cat.name} muayeneyi bekliyor.`];
  if (risen) return [`Yeni unvanın: ${K.LEVELS[risen - 1].name}!`, 'Neler açıldı?', 'data-open="career"'];
  if (yard) return yardNeed();
  if (pal) return palNeed();
  if (s.asleep) return wait ? [`${n} uyuyor. Bu arada kliniğe bakalım mı?`, 'Kliniğe git', 'data-open="clinic"'] : ['Mır mır mır…'];
  const loo = G?.loo; if (loo) return [{ go: `${n} kum kabına gidiyor.`, sniff: 'Kumu kokluyor, yer seçiyor.', dig: 'Patisiyle kumu eşeliyor, çukur açıyor.', turn: 'Çukurun üstüne geçiyor.', back: 'Dönüp bakıyor.', check: 'Dönüp kokluyor.', shake: 'Patisindeki kumu silkeliyor.', squat: loo.kind === 'pees' ? 'Çişini yapıyor. Şşş…' : 'Kakasını yapıyor. Şşş…', cover: 'Şimdi üstünü kumla örtüyor.', leave: 'Oh, rahatladı!' }[loo.step]];
  if (sign && Date.now() > signEnd) sign = null;
  if (sign && !open && !G?.job) return [`${n} ${K.SIGNS[sign].sees}.`, v.signs[sign] ? 'Karşılık ver' : 'Ne anlatıyor?', 'data-sign'];
  if (G?.scratch && !visit) return [{ go: `${n} tırnaklarını törpülemeye gidiyor.`, turn: `${n} tırnaklarını törpülemeye gidiyor.`, scratch: 'Hart hart! Kediler tırmalayarak tırnaklarına bakar.', leave: 'Oh, iyi geldi!' }[G.scratch]];
  if (s.ill) return [`${n} ${E.ILLNESSES[s.ill].sign}.`, 'Muayene et', 'data-do="exam"'];
  if (s.bare) return [`${n} üstünü örtmeyi unuttu.`, 'Kumu ört', 'data-cover'];
  if (E.smelly(s)) return ['Kum kabı kirlendi. Temizler misin?', 'Temizle', 'data-do="clean"'];
  if (t.tok < 35) return [`${n} acıktı.`, 'Mama ver', 'data-do="food"'];
  if (s.thirst >= 55) return [`${n} susadı.`, 'Su ver', 'data-water'];
  if (t.enerji < 25) return [`${n} çok uykulu.`, 'Uyut', 'data-do="sleep"'];
  if (t.mutlu < 40) return [`${n} oyun istiyor.`, 'Oyna', 'data-do="toy"'];
  if (s.mud >= E.MUDDY && !s.ill) return [`${n} saksının toprağıyla oynamış, çamur olmuş!`, 'Yıka', 'data-do="bath"'];
  if (t.temiz < 45 || s.tangle > 7) return [`${n} taranmak istiyor.`, 'Tara', 'data-do="brush"'];
  if (s.plaque >= 65) return ['Dişlerini fırçalama zamanı!', 'Fırçala', 'data-do="teeth"'];
  if (s.claws >= 75) return [`${n} tırnaklarını uzatmış.`, 'Kes', 'data-do="claws"'];
  if (E.vaccineDue(s)) return ['Aşı günü geldi!', 'Sağlık kartı', 'data-open="card"'];
  if (K.claimable(s)) return ['Ödülün hazır!', 'Ödülü al', 'data-open="tasks"'];
  const again = C.due(s, Date.now())[0]; if (again) return [`${K.patient(again).name} kontrole geldi. İyileşmiş mi?`, 'Bakalım', `data-recheck="${again}"`];
  if (R.due(s, Date.now())) return s.vet.rescue.baby?.n ? [`${s.vet.rescue.baby.n} ${R.state(s.vet.rescue.baby)}. Minik yavruya bakalım mı?`, 'Yanına git', 'data-nurse'] : ['Kliniğin kapısında bir kutu var. İçinden ses geliyor!', 'Kutuya bak', 'data-nurse'];
  if (R.mail(s, Date.now())) return ['Yuvasına giden bir yavrudan mektup var!', 'Oku', 'data-open="homes"'];
  const green = B.look(s, Date.now()).find(p => p?.ripe); if (green) return [`Balkondaki ${B.SEEDS[green.id].name.toLocaleLowerCase('tr')} hazır!`, 'Balkona çık', 'data-yard'];
  if (!v.garden.pots.some(Boolean) && !v.garden.day && Object.keys(v.album).length) return ['Balkona bir şeyler ekelim mi?', 'Balkona çık', 'data-yard'];
  const dost = Math.floor(Date.now() / 12000) % 2 && F.wants(s, Object.keys(v.album).filter(id => !sore(id)), today()); if (dost && !F.why(s)) return [`${K.patient(dost).name} ${F.points(s, dost) ? 'yine oynamak' : 'iyileşti, oyuna gelmek'} istiyor.`, 'Çağır', `data-invite="${dost}"`];
  if (wait) return [Object.keys(v.album).length ? `Klinikte ${wait} hasta bekliyor.` : `İlk hastan geldi! ${K.patient(v.queue[0].id).name} seni bekliyor.`, 'Kliniğe git', 'data-open="clinic"'];
  const fit = t.enerji >= 30, next = Object.keys(E.TRICKS).find(id => E.canLearn(s, id) && (s.tricks[id] ?? 0) < E.LEARNED), lesson = ['Yeni bir numara öğretelim mi?', 'Numaralar', 'data-open="tricks"'];
  if (fit && next && !Object.keys(s.tricks).length) return lesson;
  const i = v.tasks.findIndex((_, k) => !v.got[k] && !K.waiting(s, k));
  if (i < 0 && fit && next) return lesson;
  if (i < 0 && G && fit && E.learned(s).length > 1 && s.showBest < E.SHOW) return ['Herkes gösteriyi bekliyor!', 'Numaralar', 'data-open="tricks"'];
  const tip = G ? Math.floor(Date.now() / 12000) % 4 : 0; if (tip === 1) return [s.fav ? `${n} ${E.SPOTS[E.favOf(s)]} okşanınca çok mutlu olur.` : `${n} en çok nerede okşanmayı seviyor? Yavaşça okşa, bul!`]; if (tip === 2 && !Object.keys({ ...s.place.dik, ...s.place.yatay }).length) return ['Eşyaların yerini değiştirebilirsin.', 'Odayı düzenle', 'data-arrange']; if (tip === 3 && Object.keys(v.photos).length < 3) return ['Mor düğmeyle fotoğraf çek, albümünü doldur!', 'Albüm', 'data-open="photos"']; if (tip === 3) return ['Yere dokun, yanına gelsin. Odadaki eşyalara da dokunabilirsin.'];
  return i < 0 ? [`${n} halinden memnun.`] : [`${n} halinden memnun. Sıradaki görev: ${K.TASKS[v.tasks[i][0]].name.toLocaleLowerCase('tr')}.`, 'Görevler', 'data-open="tasks"'];
}

const sore = id => !!s.vet.care[id]; // kontrolü bitmeyen kedi misafirliğe gelmez: dinlenmesi gerekir, derdi bulaşabilir
// Balkonda sıradaki iş
const dark = () => { const h = new Date().getHours(); return h < 6 || h >= 20; };
function yardNeed() {
  const list = B.look(s, Date.now()), at = f => list.findIndex(f), name = i => B.SEEDS[list[i].id].name, new1 = B.visitor(s, today());
  if (s.ill) return [`${s.name} ${E.ILLNESSES[s.ill].sign}.`, 'Muayene et', 'data-do="exam"']; if (G?.yardBusy) return [G.yardBusy === 'su' ? 'Biraz daha… Toprak koyulaşınca yeter.' : `${s.name} balkonun tadını çıkarıyor.`];
  let i = at(p => p?.ripe); if (i >= 0) return [`${name(i)} hazır!`, B.SEEDS[list[i].id].pick, `data-pot="${i}"`];
  i = at(p => p?.dry); if (i >= 0) return [`${name(i)} susadı. Saksıya bas ve basılı tut.`, 'Sen sula', `data-pot="${i}"`];
  if (new1) return ['Balkona yeni bir bitki geldi. Kedine güvenli mi?', 'Bakalım', 'data-open="plant"'];
  i = at(p => !p); if (i >= 0) return ['Boş saksıya ne ekelim?', 'Tohum seç', `data-pot="${i}"`];
  const soon = list.reduce((a, b) => a.left < b.left ? a : b); return [[dark() ? 'Ateş böcekleri çıktı. Kedin karanlıkta senden iyi görür.' : 'Kelebeğe dokun, kedin peşinden zıplasın.', `${B.SEEDS[soon.id].name} büyüyor. ${B.soon(soon)}`, 'Balkondaki file kedini düşmekten korur. Kedili evde balkona file takılır.'][Math.floor(Date.now() / 9000) % 3]];
}

function face() {
  const c = who(), t = c.stats;
  if (c.asleep) return 'sleep';
  if (Date.now() < moodUntil) return mood;
  if (c.ill) return 'sick';
  return Math.min(t.tok, t.mutlu, t.temiz, t.enerji) < 25 ? 'sad' : 'normal';
}
const picture = o => G ? `<img src="${G.portrait(o)}" alt="">` : A.cat(o);
const pawPrint = c => `<svg viewBox="0 0 40 40" aria-hidden="true" fill="${INK[c]}"><ellipse cx="20" cy="27" rx="10" ry="8"/><ellipse cx="7" cy="18" rx="3.800" ry="5" transform="rotate(-18 7 18)"/><ellipse cx="15" cy="11" rx="4" ry="5.500"/><ellipse cx="25" cy="11" rx="4" ry="5.500"/><ellipse cx="33" cy="18" rx="3.800" ry="5" transform="rotate(18 33 18)"/></svg>`;
const catArt = (m, c = who()) => picture({ coat: c.coat, stage: visit?.baby && c === visit.cat ? visit.stage : E.stageOf(c).id, blind: !!visit?.baby && c === visit.cat && visit.blind, mood: m, ill: c.ill, look: E.lookOf(c, store.isPro()) });
const showWorld = () => { const c = who(); G?.set({ phase: c.phase, warmth: c.warmth, coat: c.coat, stage: visit?.baby ? visit.stage : E.stageOf(c).id, blind: !!visit?.blind, mood: c.phase === 'naming' ? 'happy' : face(), ill: c.ill, poops: visit ? 0 : c.poops, pees: visit ? 0 : c.pees, bare: !visit && c.bare, asleep: c.asleep, tangle: c.tangle, mud: visit ? 0 : c.mud, look: c.phase === 'home' ? E.lookOf(c, store.isPro()) : '', theme: visit ? 'klinik' : E.themeOf(s, store.isPro()), clinic: !!visit || yard || !!pal, yard, pals: pal && { id: pal.id, coat: pal.coat, stage: pal.stage, lv: F.level(s, pal.id) }, fav: visit ? '' : E.favOf(s), signs: Object.keys(s.vet?.signs ?? {}), who: visit?.id ?? '', trace: visit?.trace ?? '', cast: !!visit?.cast, mend: visit?.mend ?? '', op: visit?.op || (c.ill === 'yara' ? 'yara' : ''), home: s.extras, place: s.place }); };

const loginBtn = () => store.cloud.ready && !store.cloud.nick ? '<button class="go" data-acc="login">Hesabım var, kedimi getir</button>' : '';

function build() {
  K.ready(s, Date.now(), today()); settled(); visit = null; yard = false; pal = null; risen = 0; document.body.classList.remove('clinic', 'yard', 'pals');
  sign = asked = null; drawn = ''; stage = s.phase === 'home' ? E.stageOf(s).id : ''; // sahne toplanırken ekran yeni kediye göre tazelenir
  endCare(); G?.fresh(); document.body.classList.toggle('g3', !!G);
  document.body.dataset.theme = E.themeOf(s, store.isPro());
  $('top').hidden = $('dock').hidden = s.phase !== 'home';
  scene.className = '';
  if (s.phase === 'egg') {
    ui.innerHTML = `${G ? '' : A.room()}<div class="intro"><div class="plate"><h1>VetEgg<small>Veterinerlik ve Kedi Bakım Oyunu</small></h1><p>Sana bir yumurta hediye! Dokunarak ısıt, bakalım içinden kim çıkacak.</p></div>
      <button id="egg" aria-label="Yumurtayı ısıt">${G ? '' : A.egg(s.warmth)}</button><div id="warm"><b style="width:${s.warmth}%"></b></div>${loginBtn()}${s.den.length ? '<button class="go" data-open="cats">Diğer kedilerim</button>' : ''}</div>`;
  } else if (s.phase === 'naming') {
    ui.innerHTML = `${G ? '' : A.room()}<div class="intro"><div class="plate"><p>Bir yavru kedi! Ona ne isim verelim?</p>
      <form id="naming"><input id="newname" maxlength="14" autocomplete="off" aria-label="Kedinin ismi" placeholder="Pamuk"><button class="go">İsim ver</button></form><p id="nameerr" role="alert"></p></div>
      <div class="newborn">${G ? '' : A.cat({ coat: s.coat, stage: 'yavru', mood: 'happy' }) + A.shell()}</div></div>`;
  } else {
    ui.innerHTML = `${G ? '' : A.room() + '<div id="home2"></div>'}<div id="say"><span id="said" role="status"></span><button id="hint" hidden></button></div><button id="pet" aria-label="Kediyi sev"></button><button id="tray" aria-label="Kum kabını temizle" data-do="clean"></button>`;
    $('dock').innerHTML = DOCK.map(([id, i, t]) => `<button data-do="${id}" id="do-${id}">${A.icon(i)}<span>${t}</span></button>`).join('')
      + `<div id="desk">${DESK.map(([id, i, t]) => `<button ${id === 'rain' || id === 'yard' ? `data-${id}` : `data-open="${id}"`} id="to-${id}">${A.icon(i)}<span>${t}</span><b></b></button>`).join('')}</div><div id="snap">${G ? `<button id="cam" data-snap aria-label="Fotoğraf çek">${A.icon('kamera')}</button>` : ''}</div><div id="yard" hidden><button data-open="plants">${A.icon('defter')}<span>Bitki defteri</span></button><button class="ok" data-home>${A.icon('home')}<span>Eve dön</span></button></div><div id="pals" hidden></div><div id="care" hidden></div>`;
    $('stats').innerHTML = Object.entries(E.STATS).map(([k, t]) => `<div class="stat" id="st-${k}">${A.icon(k)}${t}<i role="meter" aria-label="${t}" aria-valuemin="0" aria-valuemax="100"><b></b></i></div>`).join('') + '<p id="case"></p>';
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
  $('name').textContent = who().name;
  $('stage').textContent = visit?.baby ? visit.age : visit ? 'Hasta' : `${st.name}, ${E.dayOf(s)}. gün`;
  const v = s.vet, got = v.got.filter(Boolean).length, tag = (id, text, due) => { const b = $('to-' + id), n = b.querySelector('b'); if (n.textContent !== text) n.textContent = text; b.classList.toggle('due', due); };
  $('case').textContent = visit?.baby ? 'Yavru bakımı' : visit ? visit.ill ? `Şikâyeti: ${E.ILLNESSES[visit.ill].sign}` : 'Kontrole geldi' : '';
  { const n = v.queue.length + C.due(s, Date.now()).length + (R.due(s, Date.now()) ? 1 : 0); tag('clinic', n ? String(n) : '', false); } tag('tasks', v.gift ? '✓' : `${got}/3`, K.claimable(s)); { const n = B.ready(s, today()); tag('yard', n ? String(n) : '', false); }
  if (yard) G.garden(...plot()); $('yard').hidden = !yard; palBar();
  if ($('shop').dataset.n !== String(s.coins)) {
    $('shop').dataset.n = s.coins; $('shop').innerHTML = `${A.icon('coin')}<span>${s.coins}</span>${A.icon('shop')}`;
    $('shop').setAttribute('aria-label', `Dükkân, ${s.coins} altının var`);
  }
  const now = G?.doing; $('cam')?.classList.toggle('new', !!K.SHOTS[now] && !v.photos[now]);
  $('card').classList.toggle('due', !!E.vaccineDue(s));
  $('do-exam').classList.toggle('due', !!s.ill); $('do-clean').classList.toggle('due', E.smelly(s)); $('do-care').classList.toggle('due', s.plaque >= 65 || s.claws >= 75 || s.tangle > 7 || (s.mud >= E.MUDDY && !s.ill));
  for (const k in E.STATS) {
    const el = $('st-' + k), v = Math.round(s.stats[k]);
    el.className = `stat ${v < 30 ? 'low' : v < 60 ? 'mid' : ''}`;
    el.querySelector('b').style.width = v + '%'; el.querySelector('i').setAttribute('aria-valuenow', v);
  }
  const [text, label, act] = Date.now() < saidUntil ? [said] : need(), key0 = `${text}|${act ?? ''}`;
  if ($('say').dataset.key !== key0) { $('say').dataset.key = key0; $('said').textContent = text; const h = document.createElement('div'); h.innerHTML = `<button id="hint" ${act ?? ''} ${label ? '' : 'hidden'}>${label ?? ''}</button>`; $('hint').replaceWith(h.firstChild); }
  scene.classList.remove('yavru', 'genc', 'yetiskin'); scene.classList.add(E.stageOf(who()).id);
  scene.classList.toggle('night', who().asleep);
  const f = face(), key = [f, st.id, visit?.id, visit?.stage, visit?.blind, who().ill, s.poops, s.pees, s.bare, s.asleep, E.lookOf(s, store.isPro()), E.themeOf(s, store.isPro()), Math.floor(s.tangle), Math.floor(s.mud / 5), s.extras.length].join();
  if (key !== drawn) {
    drawn = key; if (G) showWorld(); else { $('pet').innerHTML = catArt(f); $('tray').innerHTML = A.tray(s.poops, s.pees, s.bare); $('home2').innerHTML = s.extras.filter(id => E.EXTRAS[id].home).map(id => `<i class="${id}">${A.icon(id)}</i>`).join(''); }
    $('do-sleep').innerHTML = A.icon(s.asleep ? 'sun' : 'moon') + `<span>${s.asleep ? 'Uyandır' : 'Uyku'}</span>`;
  }
}

function cheer(m, ms) { mood = m; moodUntil = Date.now() + ms; if (m === 'happy') G?.cheer(m, ms / 1000); }
function fx(kind, html, ms = 1500) {
  const d = document.createElement('div'); d.className = 'fx ' + kind; d.innerHTML = html; ui.append(d); setTimeout(() => d.remove(), ms); return d;
}
function petAnim(c) { if (G) return; const p = $('pet'); p.classList.remove('eat', 'jump'); void p.offsetWidth; p.classList.add(c); setTimeout(() => p.classList.remove(c), 1500); }
// kind verilirse bakım görevlere ve deneyime de sayılır.
function done(r, kind) {
  const x = kind ? K.cared(s, kind, r) : null; say(r.msg);
  if (r.coins) { fx('coin', `+${r.coins}${A.icon('coin')}`); snd.coin(); buzz(20); } else if (!r.ok && r.msg) { snd.oops(); buzz([30, 40, 30]); }
  if (x?.up) rise(x.up);
  store.write(s); update(); return r.ok;
}
function rise(n) { risen = n; saidUntil = Math.min(saidUntil, Date.now() + 2500); snd.win(); buzz([40, 60, 40, 60, 120]); G?.sparkle(); }

// Elle yapılan bakım: alet oyuncunun parmağında, iş bitince kural çalışır. 3B yoksa iş hemen biter.
const dry = f => f(structuredClone(s)); // önce dene, olmuyorsa aleti hiç verme
const bars = () => document.querySelectorAll('#top button, #dock > button, #desk button');
function handle(kind, opt, hint, finish, quit) {
  if (!G) return finish();
  endCare(); care = { quit }; const c = care, box = $('care');
  box.innerHTML = `<p role="status">${hint}</p><i><b></b></i><button data-auto>Kendiliğinden</button><button data-quit>Vazgeç</button>`; box.hidden = false; document.body.classList.add('busy');
  for (const b of bars()) b.disabled = true;
  G.start(kind, { ...opt, onDone: () => { if (care !== c) return; endCare(); finish(c.auto); } });
}
function endCare() {
  if (!care) return; care = null; onCall = null; $('crowd')?.remove(); $('call')?.remove(); G?.arrange(false); G?.cancel(); document.body.classList.remove('busy'); const box = $('care'); if (box) box.hidden = true;
  for (const b of bars()) b.disabled = false;
}
// Fotoğraf: oyun durmaz, o an çekilir. Yeni an albüme kendiliğinden girer, eskisi istenirse değişir.
let shot = null, shotT = 0, big = '';
function snapIt() {
  if (!G || visit || yard || care?.arrange || s.phase !== 'home' || Date.now() - shotT < 700) return; shotT = Date.now(); if (pal && G.pal.stage !== 'hazir') { snd.pop(300); say('Misafir yanına gelince çekelim.', 3000); return update(); } const { id, url } = G.photo(), box = $('snap');
  if (id === 'gizli') { snd.pop(300); say(`${s.name} kum kabında yalnız kalmak ister. Biraz sonra çekelim.`, 4000); return update(); }
  if (!url) return; snd.shutter(); buzz(25); const r = K.snap(s, id, shotT), k = K.SHOTS[id], f = document.createElement('i'); f.id = 'flash'; scene.append(f); setTimeout(() => f.remove(), 450);
  shot = { id, url }; if (r.fresh) { save(id, url); if (r.up) rise(r.up); fx('coin', `+${r.coins}${A.icon('coin')}`); setTimeout(r.page < 0 ? snd.coin : snd.win, 350); if (r.page >= 0) G.sparkle(); }
  box.querySelector('.polaroid')?.remove(); const p = document.createElement('div'); p.className = 'polaroid'; p.innerHTML = `<img alt="" src="${url}"><strong>${k.name}</strong>${r.fresh ? `<small role="status">${r.all ? 'Albüm tamam! Sen bir ustasın!' : r.page < 0 ? 'Albüme eklendi!' : 'Sayfa tamamlandı!'}</small>` : '<button data-swap>Albüme koy</button>'}`; box.append(p); setTimeout(() => p.remove(), r.fresh ? 4200 : 5500); update();
}
function save(id, url, old) { if (old) foto.drop(foto.key(id, old)); foto.put(foto.key(id, s.vet.photos[id]), url); store.write(s); }
function swapShot(b) { if (!shot) return; const old = s.vet.photos[shot.id]; K.snap(s, shot.id, Date.now(), true); save(shot.id, shot.url, old); snd.pop(700); const t = document.createElement('small'); t.textContent = 'Albüme kondu!'; b.replaceWith(t); }
async function fillPhotos() { for (const i of panel.querySelectorAll('img[data-img]')) { const u = await foto.get(i.dataset.img); if (!i.isConnected) return; if (u) i.src = u; else { const d = document.createElement('span'); d.className = 'gone'; d.textContent = 'Fotoğraf çekildiği cihazda'; i.replaceWith(d); } } }
// Balkon: kedi sahnede balkona çıkar. 3B yoksa aynı işler panelden yapılır.
const plot = () => [B.look(s, Date.now()), B.visitor(s, today()) ?? s.vet.garden.kept, new Date().getHours()];
function goYard() {
  if (yard || pal || visit || game || s.phase !== 'home' || care || (G?.job && G.job !== 'eat')) return; if (s.asleep) { say(`${s.name} uyuyor. Uyanınca çıkarız.`); return update(); } if (s.ill) { say(`${s.name} hasta. Önce iyileşsin, sonra çıkarız.`); return update(); }
  if (!G) return show('garden'); if (open) close(); endCare(); G.finishMeal(); sign = null; saidUntil = 0; yard = true; document.body.classList.add('yard'); G.garden(...plot()); snd.tweet(); update(); showWorld();
}
// Misafir kedi: klinikte iyileşen bir hasta eve oyuna gelir.
const due = () => !!E.vaccineDue(s);
function invite(id) {
  const p = K.patient(id); if (!p || !s.vet.album[id] || pal || visit || game || s.phase !== 'home' || care || (G?.job && G.job !== 'eat')) return; const no = F.why(s, due()) || (sore(id) ? `${p.name} dinleniyor. Kontrolü bitince çağıralım.` : ''); if (no) { if (open) close(); say(no, 5000); snd.oops(); return update(); }
  if (yard) leaveYard(); endCare(); G?.finishMeal(); sign = null; saidUntil = 0; pal = p; palGot = null; if (!G) return show('visit'); if (open) close(); document.body.classList.add('pals'); snd.tweet(); update(); showWorld();
}
function leavePal(msg) { if (!pal) return; const mine = care; pal = null; if (mine) endCare(); document.body.classList.remove('pals'); saidUntil = 0; if (msg) say(msg, 5000); if (G) { showWorld(); update(); } }
const PAL_DO = { koku: p => `Mendili ${p.name} kedisinin yanağına sür`, odul: () => 'Sırası gelen kediye dokun, ödülünü at', oyna: () => 'Tüyü yerde gezdir, sırayla yakalasınlar', sev: () => 'İki kediyi de sırayla okşa', uyku: () => 'Yatağı halkanın içine sürükle' };
const PAL_STEP = { koku1: p => `Şimdi mendili ${s.name} koklasın`, odul0: () => `Sıra ${s.name} kedisinde`, odul1: p => `Sıra ${p.name} kedisinde`, odulSira0: () => `Acele yok, şimdi sıra ${s.name} kedisinde!`, odulSira1: p => `Acele yok, şimdi sıra ${p.name} kedisinde!`, oyna0: () => `Sıra ${s.name} kedisinde, tüyü ona götür`, oyna1: p => `Sıra ${p.name} kedisinde, tüyü ona götür`, oynaYan0: () => `Tüyü ${s.name} tarafına götür`, oynaYan1: p => `Tüyü ${p.name} tarafına götür`, sev0: () => `Şimdi ${s.name} sevilsin`, sev1: p => `Şimdi ${p.name} sevilsin`, uyku1: () => 'Şşş… Uyku vakti' };
const PAL_SCENE = { kirp: p => 'Yavaşça göz kırpışıyorlar. Bu, "sana zarar vermem" demek.', burun: p => 'Burun buruna koklaşıyorlar. Kediler böyle selamlaşır.', kafa: p => 'Kafa tokuşturdular! Kokularını paylaşıyorlar.', kovala: p => 'Kovalamaca! Sırayla koşuyorlar, bu bir oyun.', yala: p => `${s.name}, ${p.name} arkadaşının başını yalıyor.` };
const ADVICE = ['Yeni tanışan kedileri aynı odaya hemen bırakmayız, yavaş yavaş görüştürürüz.', 'Misafir kedinin de kendi suyu ve kendi kum kabı olmalı.', 'Korkan kedi saklanmak ister. Çantası açık durur, isterse içine döner.'];
function palNeed() {
  const p = pal, st = G?.pal.stage; if (s.ill) return [`${s.name} ${E.ILLNESSES[s.ill].sign}.`, 'Muayene et', 'data-do="exam"']; if (st === 'kutu') return [`${p.name} geldi! Çantasının kapağını aç.`, 'Kapağı aç', 'data-gate']; if (st === 'cikiyor') return [`${p.name} çekingen. Kendi isteğiyle çıksın.`]; if (st === 'gidiyor') return [`${p.name} evine dönüyor. Yine gelecek!`]; if (G?.job) return [`${s.name} ve ${p.name} birlikte.`];
  if (E.smelly(s)) return ['Kum kabı kirlendi. Temizler misin?', 'Temizle', 'data-do="clean"']; if (s.stats.tok < 35) return [`${s.name} acıktı.`, 'Mama ver', 'data-do="food"']; if (s.thirst >= 55) return [`${s.name} susadı.`, 'Su ver', 'data-water']; if (s.stats.enerji < 15) return [`${s.name} çok uykulu. Misafiri uğurlayalım mı?`, 'Uğurla', 'data-bye'];
  const a = F.next(s, p.id, today()), A1 = a && F.ACTS[a]; if (a) return [{ koku: F.level(s, p.id) ? 'Yine selamlaşsınlar mı? Önce koku.' : 'Önce kokularını tanıştıralım.', odul: 'Yan yana ödül yesinler mi?', oyna: 'Birlikte oynamak istiyorlar!', sev: 'İkisini de sevelim mi?', uyku: 'İkisinin de uykusu geldi.' }[a], A1.name, `data-pal="${a}"`];
  const lv = F.LEVELS[F.level(s, p.id) + 1], i = Math.floor(Date.now() / 9000) % 4; if (!G) return [`${p.name} bugün çok eğlendi.`, 'Uğurla', 'data-bye']; return i < 3 ? [ADVICE[i]] : [lv ? 'Arkadaşlık acele istemez. Yarın yine çağır, biraz daha yakınlaşsınlar.' : `${s.name} ve ${p.name} can dostu!`];
}
const bond = id => { const n = F.points(s, id), i = F.levelOf(n), a = F.LEVELS[i].at, b = F.LEVELS[i + 1]?.at; return b ? (n - a) / (b - a) * 100 : 100; };
function palBar() {
  const box = $('pals'); if (!box) return; box.hidden = !pal || !G; if (!pal || !G) { box.dataset.k = ''; return; }
  const done = F.did(s, pal.id, today()), lv = F.level(s, pal.id), st = G.pal.stage, k = [pal.id, F.points(s, pal.id), done, st].join(); if (box.dataset.k === k) return; box.dataset.k = k;
  box.innerHTML = `<p><strong>${pal.name}</strong><span>${F.LEVELS[lv].name}</span><i class="bar" role="img" aria-label="Arkadaşlık: ${F.LEVELS[lv].name}"><b style="width:${bond(pal.id)}%"></b></i></p>${Object.entries(F.ACTS).map(([id, a]) => { const ok = lv >= a.from; return `<button data-pal="${id}" id="pal-${id}" class="${ok ? done.includes(id) ? 'did' : 'new' : 'shut'}" ${st === 'hazir' ? '' : 'disabled'} ${ok ? '' : `aria-label="${a.name}, kilitli"`}>${A.icon(a.icon)}${a.name}</button>`; }).join('')}<button data-bye ${st === 'gidiyor' ? 'disabled' : ''}>${A.icon('home')}Uğurla</button>`;
}
function meet(a) {
  const p = pal, A1 = F.ACTS[a]; if (!p || !A1 || care) return; if (G && (G.pal.stage !== 'hazir' || G.job)) return; if (!F.open(s, p.id, a)) { snd.pop(300); say(`${A1.name} için biraz daha yakın olmalılar: ${F.LEVELS[A1.from].name}.`, 4500); return update(); } if (s.ill || A1.tired && s.stats.enerji < 10) { const m = s.ill ? F.why(s) : `${s.name} yoruldu. Biraz dinlensinler.`; snd.oops(); say(m, 4500); note = m; if (!G) show('visit', true); return update(); }
  saidUntil = 0; const mine = s; handle(`dost-${a}`, {}, PAL_DO[a](p), () => { if (s !== mine || pal !== p) return; met(a, p); }); update();
}
function met(a, p) {
  const r = F.share(s, p.id, p.name, a, today()); if (!r.ok) { done(r); return; } const x = K.gain(s, r.xp); if (x.up) risen = x.up; palGot = { ...r, act: a, p }; r.msg = r.up ? `${s.name} ve ${p.name} artık "${F.LEVELS[r.up].name}"! ${F.LEVELS[r.up].about}` : r.msg; done(r); if (r.up || x.up) { snd.win(); G?.sparkle(); G?.hearts(6); } note = r.msg; if (G) showWorld(); if (r.page) show('palnote'); else if (!G) show('visit', true);
}
function leaveYard() { if (!yard) return; yard = false; document.body.classList.remove('yard'); saidUntil = 0; showWorld(); update(); }
// Saksıya dokunuldu: boşsa tohum seçilir, susamışsa sulanır, olgunsa toplanır
function usePot(i) {
  const p = B.look(s, Date.now())[i]; potI = i; if (G?.yardBusy) return; if (!p) return show('seed');
  if (p.dry) return G ? G.pour(i) : watered(i); if (!p.ripe) { say(`${B.SEEDS[p.id].name} büyüyor. ${B.soon(p)}`); note = said; update(); if (open === 'garden') show('garden', true); return; }
  const r = B.pick(s, i, today()); if (!r.ok) return done(r); const mine = s, x = K.gain(s, r.xp); if (r.coins) { fx('coin', `+${r.coins}${A.icon('coin')}`); snd.coin(); } buzz(20); if (!G) { petAnim('jump'); snd.trill(); } note = r.msg; store.write(s);
  if (!G) { if (x.up) rise(x.up); update(); return show('garden', true); }
  say(r.id === 'aycicek' ? 'Çekirdekleri korkuluğa bıraktın. Bak kim geliyor!' : 'Kokluyor…', 9000); if (x.up) risen = x.up; update(); G.offer(r.id, r.kid, () => { if (s !== mine) return; say(r.msg, x.up ? 4000 : 6500); if (x.up) { snd.win(); G.sparkle(); } update(); });
}
function watered(i) { const r = B.water(s, i, Date.now()); if (!r.ok) return; buzz(25); const x = K.gain(s, r.xp); say(r.msg, 3000); note = r.msg; if (x.up) rise(x.up); store.write(s); update(); if (open === 'garden') show('garden', true); }
function sowSeed(id) { const r = B.sow(s, potI, id); if (!r.ok) return close(); snd.rustle(); buzz(20); store.write(s); if (!G) { note = r.msg; return show('garden', true); } close(); say(r.msg, 2500); update(); }
function judge(safe) { const r = B.answer(s, today(), safe); if (!r) return; quiz = r; const x = K.gain(s, r.xp); if (x.up) risen = x.up; r.right ? snd.win() : snd.pop(); snd.coin(); buzz([20, 40, 40]); store.write(s); update(); show('plant', true); }
// Odayı düzenle: eşyalar parmakla sürüklenir, yerleri kayda geçer.
function arrangeRoom() {
  if (!G || visit || s.phase !== 'home') return; if (open) close(); endCare(); sign = null; care = { arrange: true }; const box = $('care'), tree = G.tree;
  box.innerHTML = `<p role="status">Eşyayı tut, istediğin yere sürükle.</p><div class="row"><button data-spots>Baştaki yerler</button>${tree === null ? '' : `<button data-tree="${tree ? '' : 1}">${tree ? 'Kedi ağacını kaldır' : 'Kedi ağacını getir'}</button>`}<button class="ok" data-quit>Bitti</button></div>`;
  box.hidden = false; document.body.classList.add('busy'); for (const b of bars()) b.disabled = true; G.arrange(true);
}
function placed(o, id, at) { if (at) s.place[o][id] = at; else delete s.place[o][id]; buzz(20); store.write(s); }
const POUR = { kuru: 'Mama kutusunu', yas: 'Konserveyi', tavuk: 'Tabağı', sut: 'Süt şişesini' };
function giveFood(id) {
  const t = dry(k => E.feed(k, id)); if (!t.ok) return done(t);
  handle('pour', { food: id }, `${POUR[id]} kabın üstünde tut`, () => {
    const r = E.feed(s, id); if (!r.ok || !G) { if (r.ok) { fx('feed', A.icon(id)); petAnim('eat'); snd.yum(); } return done(r, 'feed'); }
    store.write(s); say(id === 'sut' ? 'Lap lap lap…' : 'Nyam nyam nyam…', 8000); update(); G.eat(id, () => done(r, 'feed'));
  });
}
const PLAY = { top: 'Topu tut ve fırlat', fare: 'Fareyi yerde gezdir, kedi yakalasın', olta: 'Oltayı salla, tüyleri kovalasın' };
function playWith(id) {
  const t = dry(k => E.play(k, id)); if (!t.ok) return done(t);
  handle(id, {}, PLAY[id], () => { const r = E.play(s, id); if (r.ok) { if (!G) fx('play', A.icon(id)); cheer('happy', 2500); petAnim('jump'); snd.trill(); } done(r, 'play'); });
}
function giveWater() {
  const t = dry(E.drink); if (!t.ok) return done(t);
  handle('pour', { food: 'su' }, 'Sürahiyi kabın üstünde tut', () => {
    const r = E.drink(s); if (!G) { fx('feed', A.icon('su')); petAnim('eat'); snd.lap(0); return done(r); }
    store.write(s); say('Lap lap lap…', 8000); update(); G.eat('su', () => done(r));
  });
}
function coverUp() {
  const t = dry(E.cover); if (!t.ok) return done(t);
  handle('cover', {}, 'Tırmığı kumun üstünde gezdir', () => { const r = E.cover(s); if (r.ok) { cheer('happy', 2000); snd.trill(); } done(r); });
}
function cleanUp() {
  if (G?.loo) return say(`${s.name} işini bitirsin, sonra temizleriz.`), update();
  if (!E.dirt(s)) return done(E.cleanPoop(s));
  handle('scoop', {}, (s.poops ? 'Küreği kakaya götür.' : 'Küreği çiş topağına götür.') + (E.dirt(s) > 1 ? ` ${E.dirt(s)} tane var.` : ''), auto => { const r = E.cleanPoop(s); done(r, 'clean'); if (r.ok && E.dirt(s) && G) { cleanUp(); if (auto) $('care').querySelector('[data-auto]').click(); } });
}
function brushCat() {
  const t = dry(E.brush); if (!t.ok) return done(t);
  handle('brush', {}, 'Tarağı tüylerin üstünde gezdir', () => { const r = E.brush(s); if (r.ok) { if (!G) fx('brush', A.icon('comb')); cheer('happy', 2000); G?.sparkle(); snd.trill(); } done(r, 'brush'); });
}
const WASH = ['Süngerle her yerini köpürt', 'Duşu tut, köpüğü durula', 'Havluyla ovarak kurula'];
function batheCat() {
  const t = dry(E.bathe); if (!t.ok) return done(t);
  handle('banyo', { tool: 'sunger' }, WASH[0], () => { const r = E.bathe(s, true); if (r.ok) { if (!G) fx('brush', A.icon('banyo')); cheer('happy', 3000); G?.sparkle(); snd.trill(); } done(r, 'bath'); });
}
// Silkelenince ekrana su sıçrar
function washed(n) {
  if (n !== 'silkele') { if (n) buzz(25); return tell(WASH[n]); }
  tell(`${s.name} silkeleniyor!`); buzz([20, 30, 20, 30, 20, 30, 20]); const d = document.createElement('div'); d.className = 'drops'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = Array.from({ length: 11 }, () => `<i style="left:${4 + Math.random() * 90}%;top:${6 + Math.random() * 66}%;--s:${(.5 + Math.random()).toFixed(2)};animation-delay:${(.1 + Math.random() * .7).toFixed(2)}s"></i>`).join(''); ui.append(d); setTimeout(() => d.remove(), 3600);
}
function brushTeeth() {
  const t = dry(E.brushTeeth); if (!t.ok) return done(t);
  handle('dis', {}, 'Fırçayı dişlerinde sağa sola gezdir', () => { const r = E.brushTeeth(s); if (r.ok) { if (!G) fx('brush', A.icon('firca')); cheer('happy', 2000); G?.sparkle(); } done(r, 'teeth'); });
}
function clipClaws() {
  const t = dry(E.clipClaws); if (!t.ok) return done(t);
  handle('tirnak', {}, 'Makası halkadaki tırnakta tut', () => { const r = E.clipClaws(s); if (r.ok) { if (!G) fx('brush', A.icon('makas')); cheer('happy', 2000); G?.hearts(3); } done(r, 'claws'); });
}
// Numara dersi ve gösteri. onCall sahneden gelir: doğru, yanlış, süre doldu, sıradaki.
let onCall = null;
const tell = t => { const p = $('care')?.querySelector('p'); if (p) p.textContent = t; };
function teach(id) {
  const t = dry(k => E.teach(k, id)), k = E.TRICKS[id]; if (!t.ok) return done(t);
  handle('egit', { trick: id, tool: 'odul' }, `${k.name}: ${k.how.toLocaleLowerCase('tr')}`, () => { const r = E.teach(s, id); if (r.ok) { cheer('happy', 2000); if (!G) petAnim('jump'); if (r.coins && s.tricks[id] === E.LEARNED) { snd.win(); G?.sparkle(); } } done(r, 'trick'); });
  onCall = c => { if (c.good) { buzz(25); tell('Aferin! Bir daha.'); } else if (c.miss) { snd.pop(300); tell(`${k.how}. Halka gösteriyor.`); } };
}
function playShow() {
  const t = E.startShow(s); if (!t.ok) return done(t); store.write(s);
  const mine = s, fans = Object.keys(s.vet.album).slice(-5).map(K.patient), el = document.createElement('div'); let score = 0; el.id = 'crowd';
  el.innerHTML = fans.map(f => picture({ coat: f.coat, stage: f.stage, mood: 'happy', ill: null, look: '' })).join(''); ui.append(el);
  const sign = document.createElement('div'); sign.id = 'call'; sign.setAttribute('aria-hidden', 'true'); ui.append(sign);
  const end = () => { onCall = null; if (s !== mine) return; lastShow = K.endShow(s, score); if (lastShow.up) risen = lastShow.up; store.write(s); update(); snd.win(); snd.clap(3); buzz([30, 50, 30]); show('showend'); };
  handle('gosteri', { list: E.program(s), tool: 'odul' }, 'Gösteri başlıyor!', end, end); $('care').querySelector('[data-auto]').hidden = true; // rekor oyuncunun olsun
  onCall = c => {
    const k = E.TRICKS[c.trick]; score = c.score ?? score;
    if (c.call) { tell(`${c.n + 1}/${E.SHOW}  ${k.name}! ${k.how}.`); sign.innerHTML = `<strong>${k.name}!</strong><small>${k.how}</small>`; sign.className = ''; void sign.offsetWidth; sign.className = 'on'; }
    else if (c.good) { sign.innerHTML = '<strong>Harika!</strong>'; buzz(25); snd.clap(1); tell('Harika!'); el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); } else if (c.late) { sign.className = ''; tell('Olsun, sıradakine geçelim.'); }
  };
}
// Aletle muayene: sahne bulunanı bildirir, alttaki gösterge çizer (büyüteç ve el: bakılan yerler, termometre: derece, stetoskop: ses çizgisi).
function lookWith(back, tool, ill, opt, finish) {
  const P = M.plan(tool, ill, opt), num = t => t.toFixed(1).replace('.', ','); stepOut(back, 'bak', { tool, plan: P }, P.hint, finish); if (!G || !care) return;
  const d = document.createElement('div'), lit = new Set(), line = []; d.id = 'olc'; d.className = tool; d.setAttribute('aria-hidden', 'true');
  d.innerHTML = tool === 'termometre' ? `<strong>--,-</strong><div class="scale"><em style="left:${M.scale(M.NORMAL[0]) * 100}%;right:${100 - M.scale(M.NORMAL[1]) * 100}%">normal</em><u></u></div>` : tool === 'stetoskop' ? '<canvas width="600" height="120"></canvas><span></span>' : P.spots.map(q => `<span data-spot="${q}">${M.NAMES[q]}</span>`).join(''); $('care').append(d);
  const cv = d.querySelector('canvas'), q = cv?.getContext('2d'); let at = '';
  const draw = () => { q.clearRect(0, 0, 600, 120); q.lineWidth = 6; q.lineJoin = 'round'; q.strokeStyle = at === 'belly' ? '#ffc53d' : '#8ff2c8'; q.beginPath(); line.forEach((v, i) => q.lineTo(600 - (line.length - 1 - i) * 5, 68 - Math.max(-1, Math.min(1, v)) * 52)); q.stroke(); };
  onCall = k => {
    if ('temp' in k) { const t = Math.max(34, k.temp); d.querySelector('strong').textContent = num(t); d.querySelector('u').style.left = `${M.scale(t) * 100}%`; if (k.end && !lit.has('son')) { lit.add('son'); d.classList.add(M.fever(P.temp) === 'normal' ? 'iyi' : 'dikkat'); buzz([30, 40, 30]); } }
    if ('wave' in k) { if (k.at !== at) { at = k.at; if (at) d.querySelector('span').textContent = at === 'chest' ? `Kalp: dakikada ${P.pulse}` : 'Karın sesi'; } line.push(k.wave); if (line.length > 120) line.shift(); draw(); }
    if (k.beat) buzz(8);
    if (k.spy) { buzz(20); tell('Bir şey gördün! Büyüteci orada tut.'); }
    if (k.seen) { d.querySelector(`[data-spot=${k.seen}]`)?.classList.add(k.bad ? 'dikkat' : 'iyi'); if (k.bad) buzz([40, 40, 40]); if (tool === 'stetoskop' && k.seen === 'chest') tell('Şimdi karnını dinle'); lit.add(k.seen); }
    if ((k.bad && tool !== 'stetoskop') || k.end || (tool !== 'termometre' && lit.size === P.spots.length)) { if (!lit.has('söz')) { lit.add('söz'); tell(P.text); } }
  };
}
// Operasyon tek iştir, adımları altta sıralanır. mode: dik ya da al
function operate(back, mode, finish) {
  const S = O.STEPS[mode]; stepOut(back, 'operasyon', { mode }, S[0].say, finish); if (!G || !care) return;
  const d = document.createElement('div'); d.id = 'olc'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = S.map(x => `<span>${x.name}</span>`).join(''); $('care').append(d); const at = i => [...d.children].forEach((e, k) => { e.className = k < i ? 'iyi' : k === i ? 'simdi' : ''; }); at(0);
  onCall = k => { if ('step' in k) { at(k.step); tell(S[k.step].say); buzz(20); } if (k.prick) buzz(12); if ('sewn' in k) { buzz(25); const n = k.sewn, N = O.STITCHES; if (n && n < N) tell(mode === 'dik' ? `${n}. dikiş tamam, ${N - n} kaldı` : `${n} dikiş kaldı`); } };
}
// Doğru tedavi elle yapılır. act: tut, damla(t), sür, sar, çek, çıkar. Diğerleri evdeki bakımın aynısıdır.
const CURE = {
  nezle: ['tedavi', { act: 'sur', tool: 'mendil', spot: 'nose', need: 2.2 }, 'Mendille burnunu sil'], parazit: ['tedavi', { act: 'tut', tool: 'hap', spot: 'mouth' }, 'İlacı ağzına götür'], idrar: ['tedavi', { act: 'tut', tool: 'hap', spot: 'mouth' }, 'İlacı ağzına götür'],
  mide: ['pour', { food: 'su' }, 'Sürahiyi kabın üstünde tut'], alerji: ['pour', { food: 'kuru' }, 'Özel mamayı kabına dök'], tuy: ['brush', {}, 'Dolaşan tüylerini tara'], dis: ['dis', {}, 'Dişlerini sağa sola fırçala'],
  pire: ['tedavi', { act: 'damla', tool: 'damlalik', spot: 'nape', need: 3 }, 'Ensesine üç damla damlat'], goz: ['tedavi', { act: 'damla', tool: 'damlalik', spot: 'eye', need: 3 }, 'Kızaran gözüne üç damla damlat'], kulak: ['tedavi', { act: 'sur', tool: 'pamuk', spot: 'ear', need: 2.2 }, 'Kulağını pamukla sil'],
  pati: ['tedavi', { act: 'cek', tool: 'cimbiz', spot: 'paw' }, 'Cımbızı dikenin üstünde tut'], kirik: ['tedavi', { act: 'sar', tool: 'sargi', spot: 'leg', need: 4 }, 'Sargıyı bacağının çevresinde döndür'], yutma: ['tedavi', { act: 'cikar', tool: 'kiskac', spot: 'stomach' }, 'Kıskacı düğmenin üstünde tut'],
};
function cureIt(id) {
  const c = who(); if (!E.treat(structuredClone(c), id).ok) return step(E.treat(c, id));
  if (id === 'yara') { const mine = visit; return operate(() => { note = ''; show('exam', true); }, 'dik', () => { if (visit !== mine) return; if (visit) visit.op = 'yeni'; step(E.treat(c, id)); }); }
  stepOut(() => { note = ''; show('exam', true); }, ...CURE[id], () => { const ill = c.ill, r = E.treat(c, id); if (r.ok && !visit && (r.page = K.noted(s, ill))) { const x = K.gain(s, 5); if (x.up) rise(x.up); } step(r); });
  if (G) onCall = k => { if (k.grab) { buzz(25); tell(id === 'pati' ? 'Tuttun! Şimdi çek.' : 'Yakaladın! Ağzına kadar çek.'); } };
}
// Panel kapanır ama muayene sürer; alet işini bitirince bulguyla geri açılır.
function stepOut(back, ...job) { if (!G) return job[3](); hold = true; panel.close(); handle(...job, back); }
function useTool(id) {
  const back = () => { if (!who().exam) return; note = ''; show('exam', true); };
  if (who().exam?.tools.includes(id)) return back();
  const end = () => { E.examine(who(), id); buzz(25); back(); };
  if (id !== 'rontgen') return lookWith(back, id, who().ill, { stage: E.stageOf(who()).id }, end);
  stepOut(back, 'rontgen', {}, 'Çerçeveyi sapından tut, halkalara götür', end); if (G) onCall = k => { if (k.found) { buzz([40, 40, 40]); tell('Bir şey göründü! İyi bak.'); } };
}
function giveShot(id) {
  const back = () => show('card', true), end = () => { const r = E.vaccinate(s, id); note = r.msg; done(r); if (r.ok) { G?.sparkle(); cheer('happy', 2500); } back(); };
  dry(k => E.vaccinate(k, id)).ok ? stepOut(back, 'exam', { tool: 'asi', spot: 'back' }, 'Aşıyı omzuna yavaşça yap', end) : end();
}
// Klinik: hasta sahneye gelir, muayene kendi kedininkiyle aynıdır. Panel kapanınca eve dönülür, hasta sırada kalır.
function receive(i) {
  const v = K.admit(s, i); if (!v) return show('clinic');
  endCare(); G?.finishMeal(); G?.unwrap();
  visit = { ...v, wrong: 0 }; result = null; note = ''; saidUntil = moodUntil = 0; document.body.classList.add('clinic'); update(); v.ill ? snd.sadMeow() : snd.mew(); show('exam');
}
// Kontrol günü: bak, öncekiyle karşılaştır, karar ver, gerekeni elle yap.
const INK = { sari: '#f0872a', gri: '#6d818d', smokin: '#3b4650', krem: '#8a6350', benekli: '#ef5a45' };
const MORE = { ...CURE, yara: ['tedavi', { act: 'sur', tool: 'pamuk', spot: 'coat', need: 2.2 }, 'Dikişlerin çevresini ilaçlı pamukla sil'], pati: ['tedavi', { act: 'sur', tool: 'pamuk', spot: 'paw', need: 2.2 }, 'Patisini pamukla temizle'], kirik: ['tedavi', { act: 'sar', tool: 'sargi', spot: 'leg', need: 4 }, 'Sargıyı temiz bir sargıyla yenile'], yutma: ['pour', { food: 'yas' }, 'Kabına az miktarda yumuşak mama koy'], mide: ['pour', { food: 'su' }, 'Kabını temiz suyla doldur'] };
function receiveBack(id) {
  const v = K.recall(s, id, Date.now()); if (!v) return show('clinic');
  endCare(); G?.finishMeal(); G?.unwrap(); visit = { ...v, wrong: 0, step: 'bak' }; result = null; note = ''; saidUntil = moodUntil = 0; document.body.classList.add('clinic'); update(); showWorld(); snd.mew(); show('kontrol');
}
const again = () => show('kontrol', true);
function lookAgain() {
  const t = C.PLANS[visit.back.ill].tool, mine = visit, end = () => { if (visit !== mine) return; visit.step = 'karar'; note = ''; buzz(25); again(); };
  if (t !== 'rontgen') return lookWith(again, t, visit.trace || null, { stage: E.stageOf(visit.cat).id, text: C.sees(visit.back), mild: true }, end);
  stepOut(again, 'rontgen', {}, 'Çerçeveyi sapından tut, halkalara götür', end); if (G) onCall = k => { if (k.found) { buzz(40); tell('Kırığın olduğu yer burası. İyi bak!'); } };
}
function decide(stop) {
  const r = C.judge(visit.back, stop); r.ok ? snd.pop(600) : snd.oops(); buzz(r.ok ? 20 : [30, 40, 30]); note = r.msg; if (r.ok) visit.step = stop ? visit.undo ? 'ac' : 'iz' : 'bakim'; else visit.wrong++; again(); panel.scrollTop = 0;
}
function careAgain() {
  const mine = visit, c = visit.back, go = (job, f) => stepOut(again, ...job, () => { if (visit === mine) f(); });
  if (visit.step === 'ac' && visit.undo === 'dikis') return operate(again, 'al', () => { if (visit !== mine) return; visit.op = 'bitti'; visit.step = 'iz'; note = `${visit.cat.name} boyunluğundan kurtuldu, hemen silkelendi!`; snd.win(); showWorld(); again(); });
  if (visit.step === 'ac') return go(['tedavi', { act: 'ac', tool: 'sargi', spot: 'leg', need: 4 }, 'Sargıyı döndürerek aç'], () => { visit.cast = false; visit.step = 'iz'; note = `${visit.cat.name} bacağını salladı. Artık basabiliyor!`; snd.trill(); G?.unwrap(); showWorld(); again(); });
  if (visit.step === 'iz') return go(['tedavi', { act: 'bas', tool: 'kart', spot: 'paw', ink: INK[visit.cat.coat] }, 'Kartı patisine götür ve tut'], endBack);
  if (visit.step === 'bakim') go(MORE[c.ill], endBack);
}
function endBack() {
  const r = K.recheck(s, visit.id, Date.now()); if (!r) return panel.open ? close() : goHome(); visit.trace = ''; if (visit.op === 'pembe') visit.op = 'silindi'; result = { ...r, ill: visit.back.ill }; note = ''; snd.win(); snd.coin(); buzz([30, 50, 60]); cheer('happy', 6000); if (r.end) G?.hearts(5); store.write(s); update(); showWorld(); again();
}
// Kurtarılan yavru: kutudan çıkar, altı turda büyür, yuvasına gider.
const NURSE = {
  isit: ['Havluyla ısıt', ['tedavi', { act: 'sur', tool: 'havlu', spot: 'stomach', need: 3, cold: true }, 'Havluyla nazikçe ov, ısınsın']], besle: ['Biberonla besle', ['tedavi', { act: 'emzir', tool: 'biberon', spot: 'mouth', need: 5 }, 'Biberonu ağzına götür ve tut']],
  sil: ['Karnını sil', ['tedavi', { act: 'sur', tool: 'pamuk', spot: 'stomach', need: 2 }, 'Islak pamukla karnının altını sil']], goz: ['Gözlerini sil', ['tedavi', { act: 'sur', tool: 'pamuk', spot: 'eye', need: 1.8 }, 'Nemli pamukla gözünü nazikçe sil']],
  mama: ['İlk mamasını ver', ['pour', { food: 'yas' }, 'Yumuşak mamayı kabına koy']], dinle: ['Kalbini dinle', ['bak', { tool: 'stetoskop' }]], tart: ['Tart', ['tart', { tool: 'tarti' }, 'Yavruyu tut, tartının üstüne bırak']],
};
const DONE = { isit: 'Isındı, titremesi geçti.', besle: 'Sütünü bitirdi. Karnı doydu!', sil: 'Tuvaletini yaptı, rahatladı.', goz: 'Gözlerini açtı ve ilk kez seni gördü!', mama: 'İlk mamasını yedi. Bıyıkları bile mama oldu!', dinle: 'Kalbi düzenli ve güçlü atıyor.' };
const kit = () => s.vet.rescue.baby, tend = () => { const b = kit(); if (b && visit?.baby) Object.assign(visit, { stage: 'b' + b.r, blind: R.blind(b), age: R.ROUNDS[b.r].age }); if (b?.n) visit.cat.name = b.n; update(); showWorld(); };
function nurse() {
  const v = K.nurse(s, Date.now()); if (!v) return show('clinic'); store.write(s);
  endCare(); G?.finishMeal(); G?.unwrap(); visit = { ...v, wrong: 0 }; result = null; note = ''; saidUntil = moodUntil = 0; document.body.classList.add('clinic'); tend(); const mine = visit, go = () => { if (visit === mine) show('minik'); };
  if (kit().n || !G) { snd.mew(); return go(); } if (open) { hold = true; panel.close(); } handle('kutu', { tool: 'kutu' }, 'Kutuya dokun ve basılı tut', go, goHome);
}
const tended = () => { store.write(s); tend(); show('minik', true); panel.scrollTop = 0; };
function nameKit(n) { if (!visit?.baby || !R.call(s, n)) return; snd.trill(); buzz(20); note = `Merhaba ${n}!`; tended(); }
function askKit(ok) { if (!visit?.baby) return; const r = R.ask(s, ok); if (!r) return; r.ok ? snd.pop(600) : snd.oops(); buzz(r.ok ? 20 : [30, 40, 30]); note = r.msg; tended(); }
function tendKit() {
  const b = kit(); if (!b || !visit?.baby || care) return; const id = R.step(b), mine = visit, job = NURSE[id]; if (!job) return; const [kind, opt, text] = job[1], W = R.ROUNDS[b.r].w;
  const back = () => show('minik', true), go = end => kind === 'bak' ? lookWith(back, opt.tool, null, { stage: 'b' + b.r }, end) : stepOut(back, kind, id === 'tart' ? { ...opt, grams: W } : { ...opt }, text, end);
  go(() => {
    if (visit !== mine || !R.did(s, id)) return; buzz(25); note = DONE[id] ?? (b.r ? `${W} gram! Geçen seferden ${W - R.ROUNDS[b.r - 1].w} gram fazla.` : `${W} gram. Bir elma kadar hafif!`); if (id === 'goz') { G?.sparkle(); snd.win(); }
    if (R.step(b) === 'tur') { const r = R.endRound(s, Date.now()), x = K.gain(s, r.xp); result = { ...r, up: x.up, note }; note = ''; snd.win(); snd.coin(); cheer('happy', 5000); store.write(s); update(); return show('minik', true); } tended();
  });
}
function findHome(t) {
  if (!visit?.baby) return; const r = R.adopt(s, t, Date.now()); if (!r) return; if (!r.ok) { snd.oops(); note = r.msg; return show('minik', true); }
  const x = K.gain(s, r.xp); result = { ...r, up: x.up }; note = ''; visit.sent = true; snd.win(); snd.coin(); buzz([30, 50, 60]); cheer('happy', 8000); G?.hearts(6); store.write(s); update(); show('minik', true); panel.scrollTop = 0;
}
function readMail(i) { const r = R.read(s, i, Date.now()); if (!r) return; snd.coin(); snd.mew(); note = `${r.n}: ${r.text} ${r.coins} altın kazandın.`; store.write(s); update(); show('homes', true); panel.scrollTop = 0; }
const kitPic = (b, mood = 'normal') => picture({ coat: b.c, stage: 'b' + b.r, mood, ill: null, look: '', blind: R.blind(b) });
const chart = (b, list = R.weights(b)) => list.length ? `<div class="grams" role="img" aria-label="Kilosu: ${list.join(', ')} gram">${R.ROUNDS.map((r, i) => `<span class="${i < list.length ? '' : 'off'}"><b>${i < list.length ? r.w : ''}</b><i style="height:${Math.round(r.w / 850 * 62) + 6}px"></i></span>`).join('')}</div>` : '';
function goHome() { endCare(); G?.unwrap(); visit = null; moodUntil = 0; document.body.classList.remove('clinic'); update(); }
// Mini oyun ekranı kaplar, oda o sırada durur.
async function playRain() {
  if (game) return; G?.finishMeal();
  const paid = K.startRain(s); if (!paid.ok) { close(); return done(paid); }
  store.write(s); game = {}; close(); G?.pause('dur'); $('game').classList.add('off'); const el = $('rain'), mine = s;
  const run = { host: el, cat: G ? G.portrait({ coat: s.coat, stage: E.stageOf(s).id, mood: 'happy', ill: null, look: E.lookOf(s, store.isPro()) }) : A.cat({ coat: s.coat, stage: E.stageOf(s).id, mood: 'happy', look: E.lookOf(s, store.isPro()) }), icon: A.icon, snd, buzz, calm: matchMedia('(prefers-reduced-motion: reduce)').matches };
  await rain({ ...run, onEnd: r => {
    game = null; update(); $('game').classList.remove('off'); G?.pause(false); if (!r || s !== mine) return $('to-rain')?.focus({ preventScroll: true });
    last = { ...r, ...K.endRain(s, r.score, paid.coins) }; if (last.up) risen = last.up; store.write(s); update(); last.ok ? snd.win() : snd.pop(); buzz([30, 50, 30]); show('rain');
  } });
}
function love() { if (visit) return snd.trill(); if (E.pet(s).ok) { buzz(15); if (G) G.hearts(1); else fx('love', A.icon('mutlu'), 1000); snd.trill(); if (!s.ill) cheer('happy', 1200); update(); } }
// Kedi dili: hareket başlayınca balonda söylenir, bitince cevap için biraz daha beklenir.
function moment(id) { if (id) { if (visit || game || s.phase !== 'home') return; sign = id; signEnd = Infinity; saidUntil = 0; } else { if (!sign) return; signEnd = Date.now() + 5000; } update(); }
function askSign() {
  const id = sign; if (!id || visit) return false; const g = K.SIGNS[id]; sign = null;
  if (s.vet.signs[id]) { K.caught(s, id); say(g.reply, 4000); love(); store.write(s); update(); return true; }
  asked = { id, off: [], list: [g.means, ...g.wrong].map(t => [Math.random(), t]).sort((a, b) => a[0] - b[0]).map(x => x[1]) }; snd.pop(); show('sign'); askedAt = performance.now(); return true;
}
function answer(i) {
  const a = asked; if (!a || a.won) return; if (a.list[i] !== K.SIGNS[a.id].means) { a.off.push(i); snd.oops(); return show('sign', true); }
  a.won = K.caught(s, a.id); if (a.won.up) risen = a.won.up; store.write(s); snd.win(); buzz([30, 50, 30]); update(); if (G) showWorld(); show('sign', true);
}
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
const page = (f, t) => `<a href="${store.server}${f}${store.inApp ? '?uygulama=1' : ''}"${store.inApp ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
const legal = () => `${page('gizlilik.php', 'Gizlilik')}, ${page('kosullar.php', 'Kullanım koşulları')}, ${page('destek.php', 'Destek')}`;
const planName = p => p.yearly ? 'VetEgg Pro Yıllık' : 'VetEgg Pro Aylık';
const buyList = () => market.plans === null ? '<p role="status">Fiyatlar yükleniyor…</p>'
  : !market.plans.length ? `<p class="note">${market.storeName} fiyatları vermedi. İnternetini kontrol et.</p><button class="go" data-plans>Yeniden dene</button>`
  : `<ul class="items">${market.plans.map(p => `<li>${A.icon('mutlu')}<div><strong>${planName(p)}</strong><small>${p.yearly ? '1 yıl' : '1 ay'}, ${esc(p.price)}</small></div><button class="go" data-plan="${p.id}" id="plan-${p.id}">Satın al</button></li>`).join('')}</ul>
    <p class="small">Abonelik, dönem bitmeden en az 24 saat önce iptal edilmezse kendiliğinden yenilenir. Ücret ${market.storeName} hesabından alınır, istediğin zaman oradan iptal edebilirsin.</p>`;
const rank = () => { const l = K.levelOf(s), n = K.nextLevel(s); return `<div class="rank">${A.icon('yildiz')}<div><strong>${l.name}</strong><small>${l.n}. seviye${n ? `. ${n.name} için ${n.xp - s.vet.xp} puan kaldı` : ''}</small><i class="bar"><b style="width:${n ? (s.vet.xp - l.xp) / (n.xp - l.xp) * 100 : 100}%"></b></i></div></div>`; };
const upHtml = n => n ? `<div class="up">${A.icon('yildiz')}<div><strong>Yeni unvan: ${K.LEVELS[n - 1].name}</strong><small>${K.unlocks(n).join(', ') || 'Harika gidiyorsun!'}</small></div></div>` : '';
const leafPic = id => G ? `<img src="${G.plant(id)}" alt="">` : A.icon('saksi');
const VIEWS = {
  seed: () => head('Ne ekelim?') + `<ul class="items">${Object.entries(B.SEEDS).map(([id, p]) => row('saksi', p, `${p.note}. ${p.time}, üç kez su ister.`, `<button class="go" data-sow="${id}">Ek</button>`)).join('')}</ul><p class="small">Bitkilerin sen yokken de büyür. Susuz kalırsa solmaz, seni bekler.</p>`,
  plant: () => {
    const id = quiz?.id ?? B.visitor(s, today()); if (!id) return head('Bugünün bitkisi') + '<p>Bugünün bitkisini öğrendin. Yarın yenisi gelecek.</p><button class="go" data-open="plants">Bitki defteri</button>'; const p = B.PLANTS[id];
    return head(p.name) + `<div class="plantbig">${leafPic(id)}</div>` + (quiz ? `<div class="verdict ${p.safe ? 'yes' : 'no'}" role="status"><strong>${quiz.right ? 'Bildin!' : 'Artık biliyorsun!'} ${p.safe ? 'Kedine güvenli.' : 'Kedine zararlı.'}</strong><p>${p.about}</p></div>${p.safe ? '' : `<p>Bu saksıyı balkondan kaldırdık. ${B.RULE}</p>`}<p class="note">+${quiz.coins} altın${quiz.all ? '. Bitki defterin tamamlandı, sen gerçek bir uzmansın!' : ''}</p>${upHtml(risen)}<button class="go" data-open="plants">Deftere bak</button>` : '<p>Bu bitki kedili bir evde durabilir mi?</p><div class="two"><button class="go" data-safe="1">Güvenli</button><button class="go" data-safe="">Zararlı</button></div>');
  },
  plants: () => { const b = s.vet.garden.book, all = Object.entries(B.PLANTS), n = Object.keys(b).length; return head('Bitki defteri') + `<p>${n} / ${all.length} bitki. ${B.visitor(s, today()) ? 'Bugünün bitkisi seni bekliyor.' : n < all.length ? 'Yarın yeni bir bitki gelecek.' : 'Hepsini öğrendin!'}</p>${B.visitor(s, today()) ? '<button class="go" data-open="plant">Bugünün bitkisi</button>' : ''}<ul class="plants">${all.sort((x, y) => !!b[y[0]] - !!b[x[0]]).map(([id, p]) => b[id] ? `<li class="${p.safe ? 'yes' : 'no'}">${leafPic(id)}<div><strong>${p.name}</strong><b>${p.safe ? '✓ Güvenli' : '✗ Zararlı'}</b><small>${p.about}</small></div></li>` : '').join('')}</ul>${n < all.length ? `<p class="small">${all.length - n} sayfa daha boş.</p>` : ''}<p class="small">${B.RULE}</p>`; },
  garden: () => head('Balkon') + noteHtml() + `<ul class="items">${B.look(s, Date.now()).map((p, i) => row('saksi', { name: p ? B.SEEDS[p.id].name : 'Boş saksı' }, !p ? 'Bir tohum seç' : p.ripe ? 'Hazır!' : p.dry ? 'Susadı' : `Büyüyor. ${B.soon(p)}`, p && !p.ripe && !p.dry ? '' : `<button class="go" data-pot="${i}" id="pot-${i}">${!p ? 'Ek' : p.ripe ? B.SEEDS[p.id].pick : 'Sula'}</button>`)).join('')}${row('defter', { name: 'Bitki defteri' }, B.visitor(s, today()) ? 'Yeni bir bitki geldi' : `${Object.keys(s.vet.garden.book).length} / ${Object.keys(B.PLANTS).length} bitki`, '<button class="go" data-open="plants">Aç</button>')}</ul>`,
  food: () => head('Ne yesin?') + noteHtml() + `<ul class="items">${row('su', E.WATER, E.WATER.note, '<button class="go" data-water id="feed-su">Ver</button>')}${Object.entries(E.FOODS).map(([id, f]) =>
    row(id, f, f.note + (f.price ? `. Kalan: ${s.pantry[id]}` : ''), f.price && !s.pantry[id] ? `<button class="go" data-open="shop">Dükkân</button>` : `<button class="go" data-feed="${id}" id="feed-${id}">Ver</button>`)).join('')}</ul>`,
  toy: () => head('Neyle oynasın?') + `<ul class="items">${row('kediler', { name: 'Arkadaş çağır' }, Object.keys(s.vet.album).length ? `Misafir kediyle oynasın. Can dostu: ${F.best(s)}` : 'Klinikte iyileşen kediler oyuna gelir', '<button class="go" data-open="friends">Aç</button>')}${Object.entries(E.TOYS).map(([id, t]) =>
    row(id, t, `Mutluluk +${t.mutlu}`, s.toys.includes(id) ? `<button class="go" data-play="${id}">Oyna</button>` : `<button class="go" data-open="shop">Dükkân</button>`)).join('')}${row('odul', { name: 'Numaralar' }, `Öğret ve gösteri yap. Bildiği: ${E.learned(s).length} / ${Object.keys(E.TRICKS).length}`, '<button class="go" data-open="tricks">Aç</button>')}${row('balik', { name: 'Mama yağmuru' }, `Mini oyun. Rekorun: ${s.vet.best}`, '<button class="go" data-rain>Oyna</button>')}</ul>`,
  care: () => head('Bakım') + `<ul class="items">${[['banyo', 'Yıka', s.ill ? 'Önce iyileşsin' : s.mud >= E.MUDDY ? 'Çamur olmuş' : s.mud >= 40 ? 'Yıkanabilir' : 'Tertemiz', 'bath'], ['comb', 'Tüylerini tara', s.tangle > 7 ? 'Tüyleri dolaşmış' : s.tangle >= 2 ? 'Taranabilir' : 'Tüyleri düzgün', 'brush'], ['firca', 'Dişlerini fırçala', s.plaque >= 65 ? 'Zamanı geldi' : s.plaque >= 35 ? 'Fırçalanabilir' : 'Dişleri temiz', 'teeth'], ['makas', 'Tırnaklarını kes', s.claws >= 75 ? 'Çok uzamış' : s.claws >= 40 ? 'Kesilebilir' : 'Tırnakları kısa', 'claws']].map(([i, name, small, act]) => row(i, { name }, small, `<button class="go" data-do="${act}" id="do-${act}">Başla</button>`)).join('')}</ul>${s.extras.includes('tirmalama') ? '<p class="small">Tırmalama direği tırnaklarının daha yavaş uzamasını sağlıyor.</p>' : ''}`,
  friends: () => {
    const v = s.vet, ids = Object.keys(v.album).sort((a, b) => F.points(s, b) - F.points(s, a)), no = pal ? '' : F.why(s, due());
    return head('Arkadaşlar') + (ids.length ? `<p>İyileştirdiğin kediler oyuna gelir. Her gün biraz daha yakın arkadaş olurlar.</p>${no ? `<p class="note">${esc(no)}</p>` : ''}<ul class="items">${ids.map(id => { const p = K.patient(id), lv = F.level(s, id); return `<li class="cat">${A.cat({ coat: p.coat, stage: p.stage, mood: 'happy' })}<div><strong>${p.name}</strong><small>${F.points(s, id) ? F.LEVELS[lv].name : 'Henüz tanışmadılar'}${sore(id) ? '. Kontrolü bitince gelebilir' : F.did(s, id, today()).length ? '. Bugün görüştüler' : ''}</small><i class="bar"><b style="width:${F.points(s, id) / F.MAX * 100}%"></b></i></div>${pal?.id === id ? G ? '<strong>Burada</strong>' : '<button class="go" data-open="visit">Aç</button>' : `<button class="go" data-invite="${id}" id="invite-${id}" ${no || pal || sore(id) ? 'disabled' : ''}>Çağır</button>`}</li>`; }).join('')}</ul>` : `<p class="note">Henüz misafirin yok. Klinikte bir kediyi iyileştir, sonra oyuna çağır!</p><button class="go" data-open="clinic">Kliniğe git</button>`)
      + `<h3>Arkadaşlık defteri: ${Object.keys(v.friends.notes).length} / ${Object.keys(F.ACTS).length}</h3><ul class="items">${Object.entries(F.ACTS).map(([id, a]) => `<li>${A.icon(a.icon)}<div><strong>${v.friends.notes[id] ? a.note : '?'}</strong><small>${v.friends.notes[id] ? a.fact : `${a.name}: ${a.from ? `"${F.LEVELS[a.from].name}" olunca açılır` : 'misafir gelince dene'}`}</small></div></li>`).join('')}</ul>`;
  },
  palnote: () => { const g = palGot, a = F.ACTS[g.act]; return head(a.note) + `<div class="verdict yes" role="status"><strong>Arkadaşlık defterine yeni sayfa!</strong><p>${a.fact}</p></div><p>${esc(g.msg)}</p><p class="note">+${g.coins} altın, +${g.xp} deneyim</p>${upHtml(risen)}<button class="go" ${G ? 'data-close' : 'data-open="visit"'}>Devam</button>`; },
  visit: () => pal ? head(`${pal.name} misafirde`) + noteHtml() + `<p>${F.LEVELS[F.level(s, pal.id)].name}. ${F.LEVELS[F.level(s, pal.id)].about}</p><ul class="items">${Object.entries(F.ACTS).map(([id, a]) => row(a.icon, a, F.open(s, pal.id, id) ? F.did(s, pal.id, today()).includes(id) ? 'Bugün yaptılar, yine yapabilirler' : 'Yeni' : `"${F.LEVELS[a.from].name}" olunca açılır`, `<button class="go" data-pal="${id}" id="pal-${id}" ${F.open(s, pal.id, id) ? '' : 'disabled'}>Başla</button>`)).join('')}</ul><button class="go" data-bye>Uğurla</button>` : VIEWS.friends(),
  tricks: () => {
    const n = E.learned(s).length, age = id => E.STAGES.find(x => x.id === E.TRICKS[id].stage).name.toLocaleLowerCase('tr');
    return head('Numaralar') + `<div class="gift">${A.icon('sahne')}<div><strong>Kedi gösterisi</strong><small>${!G ? 'Gösteri için 3B oda gerekir' : n < 2 ? 'İki numara öğrenince açılır' : `İyileştirdiğin hastalar izler. Rekorun: ${s.showBest} / ${E.SHOW}`}</small></div><button class="go" data-show ${G && n > 1 ? '' : 'disabled'}>Başlat</button></div>
      <ul class="items">${Object.entries(E.TRICKS).map(([id, t]) => { const v = s.tricks[id] ?? 0, ok = E.canLearn(s, id); return row(ok ? 'odul' : 'card', t, ok ? `${v >= E.LEARNED ? 'Biliyor' : `Ders ${v} / ${E.LEARNED}`}. ${t.how}` : `Kedin ${age(id)} olunca öğrenir`, `<button class="go ${v >= E.LEARNED ? 'plain-go' : ''}" data-teach="${id}" id="teach-${id}" ${ok ? '' : 'disabled'}>${v >= E.LEARNED ? 'Tekrar' : 'Öğret'}</button>`); }).join('')}</ul><p class="small">Kısa dersler ve ödül yeter. Kedi yorulunca dinlensin.</p>`;
  },
  showend: () => head('Gösteri bitti!') + `<div class="stars">${[1, 5, 8].map(k => `<i class="${lastShow.score >= k ? 'on' : ''}">${A.icon('yildiz')}</i>`).join('')}</div><p class="big">${lastShow.score} / ${E.SHOW}</p><p>${lastShow.record ? 'Yeni rekor! ' : ''}${lastShow.coins} altın ve ${lastShow.xp} deneyim kazandın.</p>${upHtml(lastShow.up)}<div class="pair"><button class="go" data-show>Bir daha</button><button class="go plain-go" data-close>Tamam</button></div>`,
  shop: () => {
    const n = K.levelOf(s).n, item = ([id, i]) => row(id, i, (i.from ?? 1) > n ? `${i.from}. seviyede açılır` : i.note ? `${i.note}. Sende: ${s.pantry[id]}` : i.mutlu ? `Mutluluk +${i.mutlu}` : i.look ? 'Kedin takar' : 'Odaya konur', s.toys.includes(id) || s.extras.includes(id) ? '<strong>Alındı</strong>' : `<button class="go" data-buy="${id}" id="buy-${id}" ${s.coins < i.price || (i.from ?? 1) > n ? 'disabled' : ''}>${i.price}${A.icon('coin')}</button>`);
    const part = (t, list) => `<h3>${t}</h3><ul class="items">${Object.entries(list).filter(([, i]) => i.price).map(item).join('')}</ul>`, only = k => Object.fromEntries(Object.entries(E.EXTRAS).filter(([, i]) => i[k]));
    return head('Dükkân') + `<p>${s.coins} altının var. Hastaları iyileştirerek ve kedine bakarak kazanırsın. Buradaki her şey altınla alınır, gerçek para gerekmez.</p>${noteHtml()}${part('Oda eşyaları', only('home'))}${part('Aksesuar', only('look'))}${part('Oyuncak', E.TOYS)}${part('Mama', E.FOODS)}`;
  },
  clinic: () => {
    const v = s.vet, mins = Math.max(1, Math.ceil((v.next - Date.now()) / 6e4));
    const now = Date.now(), come = C.due(s, now), wait = C.later(s, now), line = (id, t, b) => { const p = K.patient(id); return `<li class="cat">${picture({ coat: p.coat, stage: p.stage, mood: 'happy', ill: null, look: '' })}<div><strong>${p.name}</strong><small>${E.ILLNESSES[v.care[id].ill].name}. ${t}</small></div>${b}</li>`; };
    const kb = v.rescue.baby, kd = R.due(s, now), tiny = kd || kb ? `<h3>Minik yavru</h3><ul class="items"><li class="cat">${kb?.n ? kitPic(kb) : A.icon('kutu')}<div><strong>${kb?.n || 'Kapıdaki kutu'}</strong><small>${kb?.n ? `${R.ROUNDS[kb.r].age}. ${kd ? R.state(kb)[0].toLocaleUpperCase('tr') + R.state(kb).slice(1) : R.when(kb, now)}.` : 'İçinden ses geliyor!'}</small></div>${kd ? '<button class="go" data-nurse>Bak</button>' : ''}</li></ul>` : '';
    return head('Klinik') + rank() + tiny + (come.length || wait.length ? `<h3>Kontrol günü</h3><ul class="items">${come.map(id => line(id, 'Kontrole geldi', `<button class="go" data-recheck="${id}" id="recheck-${id}">Bak</button>`)).join('')}${wait.map(id => line(id, C.when(v.care[id], now), '')).join('')}</ul>` : '') + `<h3>Bekleme odası</h3>` + (v.queue.length ? `<ul class="items">${v.queue.map((q, i) => { const p = K.patient(q.id); return `<li class="cat">${picture({ coat: p.coat, stage: p.stage, mood: q.ill ? 'sick' : 'normal', ill: q.ill, look: '' })}<div><strong>${p.name}</strong><small>${q.ill ? E.ILLNESSES[q.ill].sign[0].toLocaleUpperCase('tr') + E.ILLNESSES[q.ill].sign.slice(1) : 'Kontrole geldi'}</small></div><button class="go" data-patient="${i}" id="patient-${i}">Muayene et</button></li>`; }).join('')}</ul>`
      : `<p class="note">Bekleme odası boş. Yeni hasta yaklaşık ${mins} dakikaya gelir.</p><button class="go" data-rain>Beklerken mini oyun oyna</button>`)
      + `<ul class="items more">${v.rescue.total ? `<li>${A.icon('biberon')}<div><strong>Yuvalar</strong><small>${R.mail(s, now) ? 'Yeni mektup var!' : `${v.rescue.total} yavru yuva buldu`}</small></div><button class="go" data-open="homes">Aç</button></li>` : ''}<li>${A.icon('iz')}<div><strong>Pati izi duvarı</strong><small>${Object.keys(v.prints).length} / ${K.PATIENTS.length} iz</small></div><button class="go" data-open="prints">Aç</button></li><li>${A.icon('album')}<div><strong>Hasta albümü</strong><small>${Object.keys(v.album).length} / ${K.PATIENTS.length} arkadaş</small></div><button class="go" data-open="album">Aç</button></li><li>${A.icon('defter')}<div><strong>Hastalık defteri</strong><small>${Object.keys(v.cases).length} / ${Object.keys(E.ILLNESSES).length} sayfa</small></div><button class="go" data-open="cases">Aç</button></li><li>${A.icon('yildiz')}<div><strong>Unvanlar</strong><small>${K.nextLevel(s) ? `Sırada: ${K.nextLevel(s).name}` : 'Hepsini kazandın!'}</small></div><button class="go" data-open="career">Aç</button></li></ul>`;
  },
  kontrol: () => {
    const c = visit.back, P = C.PLANS[c.ill], p = K.patient(visit.id), name = E.ILLNESSES[c.ill].name.toLocaleLowerCase('tr');
    if (result) {
      const r = result, next = C.due(s, Date.now())[0];
      return head(r.end ? `${p.name} taburcu oldu!` : 'Kontrol tamam!') + (r.end ? `<div class="print big">${pawPrint(visit.cat.coat)}<strong>${p.name}</strong></div><p>${r.fresh ? 'Pati izi duvara asıldı!' : 'Duvardaki pati izi yenilendi.'}${r.page ? ` ${r.page} pati izi oldu, 30 altın hediye!` : ''}</p>` : `<div class="patient">${catArt('happy')}</div><p>${p.name} ${r.hours} saat sonra yeniden kontrole gelecek.</p>`)
        + `<p>${r.coins} altın ve ${r.xp} deneyim kazandın.</p>${upHtml(r.up)}<p class="note">Biliyor musun? ${P.tip}</p><div class="pair">${next ? `<button class="go" data-recheck="${next}">Sıradaki kontrol</button>` : r.end ? '<button class="go" data-open="prints">Duvara bak</button>' : ''}<button class="go plain-go" data-close>Eve dön</button></div>`;
    }
    const before = c.n ? P.more : E.ILLNESSES[c.ill].find[P.tool], job = { ac: visit.undo === 'dikis' ? 'Dikişleri al' : 'Sargıyı aç', iz: 'Pati izini al', bakim: 'Bakımını yap' }[visit.step];
    return head(`Kontrol: ${p.name}`) + `<div class="patient">${catArt('normal')}</div>${noteHtml()}${visit.step === 'bak' ? `<p>${p.name} ${c.n ? 'ikinci kez ' : ''}kontrole geldi. Derdi: ${name}.${visit.cast ? ' Bacağı hâlâ sargıda.' : visit.undo === 'dikis' ? ' Boyunluğu hâlâ takılı.' : ''}</p>` : ''}
      <ul class="finds compare"><li>${A.icon(P.tool)}<span><b>Geçen sefer</b>${before}</span></li>${visit.step === 'bak' ? '' : `<li class="now">${A.icon(P.tool)}<span><b>Şimdi</b>${C.sees(c)}</span></li>`}</ul>
      ${visit.step === 'bak' ? `<button class="go" data-look-again>${P.tool === 'el' ? 'Elle muayene et' : `${E.TOOLS[P.tool].name} ile bak`}</button>` : visit.step === 'karar' ? '<h3>Sence iyileşti mi?</h3><div class="two"><button class="go" data-stop="1">İyileşti</button><button class="go" data-stop="">Tedavi sürsün</button></div>' : `<button class="go" data-care-again>${job}</button>`}`;
  },
  prints: () => { const v = s.vet.prints, n = Object.keys(v).length; return head('Pati izi duvarı') + `<p>${n} / ${K.PATIENTS.length} pati izi. ${n ? 'Kontrolü biten her hasta sana bir iz bırakır.' : 'Hastanı iyileştir, kontrol günü gelince pati izini al.'}</p><ul class="prints">${K.PATIENTS.map((p, i) => v[p.id] ? `<li class="print" style="--r:${(i * 37 % 7) - 3}deg">${pawPrint(p.coat)}<strong>${p.name}</strong><small>${E.ILLNESSES[v[p.id]].name}</small></li>` : '<li class="print none"><span aria-label="Boş yer">?</span></li>').join('')}</ul><p class="small">Her 6 pati izinde 30 altın hediye.</p>`; },
  minik: () => {
    const b = kit(), r = result;
    if (r?.ok) return head(`${r.n} yuvasını buldu!`) + `<div class="patient">${picture({ coat: r.c, stage: 'b5', mood: 'happy', ill: null, look: '' })}</div><p>${r.n} artık ${R.TRAITS[r.t].gone}. Sana mektup yazacaklar!</p><p>${r.coins} altın ve ${r.xp} deneyim kazandın.</p>${upHtml(r.up)}<p class="note">Biliyor musun? ${r.tip}</p><div class="pair"><button class="go" data-open="homes">Yuvalara bak</button><button class="go plain-go" data-close>Eve dön</button></div>`;
    if (!b) return head('Minik yavru') + '<p>Yavru yuvasında.</p>';
    if (r) return head(`${b.n} büyüyor!`) + `<div class="patient">${kitPic(b, 'happy')}</div><p>${esc(r.note)}</p>${chart(b)}<p>${r.hours} saat sonra ${R.later(b)}. Sen yokken klinik nöbetçisi ona bakar.</p><p>${r.coins} altın ve ${r.xp} deneyim kazandın.</p>${upHtml(r.up)}<p class="note">Biliyor musun? ${r.tip}</p><button class="go" data-close>Eve dön</button>`;
    const S = R.step(b), P = R.ROUNDS[b.r], top = t => head(t) + `<div class="patient">${kitPic(b)}</div>` + noteHtml();
    if (S === 'ad') return top('Kapıdaki yavru') + `<p>Kutudan minicik bir yavru çıktı. Annesi yok, gözleri daha açılmamış. Onu birlikte büyütelim! Adı ne olsun?</p><div class="two">${R.names(s).map(n => `<button class="go" data-kitname="${n}">${n}</button>`).join('')}</div>`;
    if (S === 'soru') { const q = P.ask, flip = b.r % 2; const two = [[q[1], 1], [q[2], '']]; if (flip) two.reverse(); return top(`${b.n}, ${P.age}`) + chart(b) + `<h3>${q[0]}</h3><div class="two">${two.map(([t, v]) => `<button class="go" data-kitask="${v}">${t}</button>`).join('')}</div>`; }
    if (S === 'yuva') return top(`${b.n} yuva arıyor`) + chart(b) + `<p>${b.n} büyüdü ve sağlıklı. ${R.TRAITS[b.t].about}</p><h3>Hangi yuva ona uyar?</h3><div class="homes-pick">${Object.entries(R.TRAITS).map(([id, t]) => `<button class="go" data-kithome="${id}">${t.home}</button>`).join('')}</div>`;
    return top(`${b.n}, ${P.age}`) + `<ul class="finds">${P.jobs.map((j, i) => `<li class="${i < b.s - 1 ? 'ok' : ''}">${A.icon(j === 'besle' ? 'biberon' : j === 'dinle' ? 'stetoskop' : j === 'tart' ? 'tarti' : j === 'mama' ? 'tok' : 'temiz')}<span>${NURSE[j][0]}${i < b.s - 1 ? '. Tamam!' : ''}</span></li>`).join('')}</ul><button class="go" data-tend>${NURSE[S][0]}</button>`;
  },
  homes: () => {
    const v = s.vet.rescue, now = Date.now(), b = v.baby; return head('Yuvalar') + noteHtml() + `<p>${v.total ? `${v.total} yavru senin sayende yuva buldu.` : 'Büyüttüğün yavrular buradan sana mektup yazar.'}</p>` + (v.homes.length ? `<ul class="items">${v.homes.map((h, i) => [h, i]).reverse().map(([h, i]) => { const mail = R.arrived(h, now) > h.m; return `<li class="cat">${picture({ coat: h.c, stage: R.grown(h, now), mood: 'happy', ill: null, look: '' })}<div><strong>${h.n}</strong><small>${h.m ? R.TRAITS[h.t].news[h.m - 1] : R.TRAITS[h.t].home}</small></div>${mail ? `<button class="go" data-mail="${i}" id="mail-${i}">Mektubu oku</button>` : ''}</li>`; }).join('')}</ul>` : '') + (b?.n ? `<p class="note">${b.n} büyüyor: ${R.ROUNDS[b.r].age}.</p>` : '');
  },
  tasks: () => {
    const v = s.vet, full = v.stamps % 7 || (v.gift && v.stamps ? 7 : 0);
    return head('Bugünün görevleri') + noteHtml() + `<ul class="items">${v.tasks.map(([k, n], i) => { const t = K.TASKS[k], p = K.progress(s, i), wait = p < n && !v.got[i] ? K.waiting(s, i) : '', act = t.do ? `data-do="${t.do}"` : k === 'catch' ? 'data-rain' : `data-open="${t.open}"`;
      return `<li>${A.icon(t.icon)}<div><strong>${t.name}</strong><i class="bar"><b style="width:${p / n * 100}%"></b></i><small>${p} / ${n}${wait ? `. ${wait}` : ''}</small></div>${v.got[i] ? '<strong>Alındı</strong>' : K.taskDone(s, i) ? `<button class="go hot" data-claim="${i}" id="claim-${i}">+10${A.icon('coin')}</button>` : wait ? '' : `<button class="go plain-go" ${act}>Git</button>`}</li>`; }).join('')}</ul>
      <div class="gift">${A.icon('hediye')}<div><strong>Günün hediyesi</strong><small>${v.gift ? 'Bugün açtın. Yarın yenisi var.' : 'Üç ödülü de alınca açılır.'}</small></div>${v.gift ? '' : `<button class="go ${K.giftReady(s) ? 'hot' : ''}" data-gift id="gift" ${K.giftReady(s) ? '' : 'disabled'}>Aç</button>`}</div>
      <h3>Damga kartı</h3><div class="stamps" role="img" aria-label="7 damganın ${full} tanesi doldu">${Array.from({ length: 7 }, (_, i) => `<i class="${i < full ? 'on' : ''}">${i < full ? A.icon('mutlu') : i === 6 ? '+50' : i + 1}</i>`).join('')}</div><p class="small">Her hediye bir damga. Gün atlasan da damgaların silinmez.</p>`;
  },
  album: () => {
    const v = s.vet, n = K.levelOf(s).n;
    return head('Hasta albümü') + `<p>${Object.keys(v.album).length} / ${K.PATIENTS.length} arkadaşı iyileştirdin.</p><ul class="album">${K.PATIENTS.map(p => { const k = v.album[p.id]; return `<li class="${k ? '' : 'new'}">${A.cat({ coat: p.coat, stage: p.stage, mood: k ? 'happy' : 'normal' })}<strong>${k ? p.name : '?'}</strong><small>${k ? p.about : p.from > n ? `${p.from}. seviyede` : 'Henüz gelmedi'}</small></li>`; }).join('')}</ul>`;
  },
  cases: () => {
    const c = s.vet.cases, n = K.levelOf(s).n, all = Object.entries(E.ILLNESSES).sort((a, b) => !!c[b[0]] - !!c[a[0]] || (a[1].from ?? 1) - (b[1].from ?? 1));
    return head('Hastalık defteri') + `<p>${Object.keys(c).length} / ${all.length} sayfa açıldı. İyileştirdiğin her hastalık yeni bir sayfa açar.</p><ul class="items cases">${all.map(([id, i]) => c[id]
      ? `<li>${A.icon('defter')}<div><strong>${i.name}</strong><small><b>Belirtisi:</b> ${i.sign}.</small><small><b>Tedavisi:</b> ${i.cure[0].toLocaleLowerCase('tr') + i.cure.slice(1)}.</small><small>${i.learn}</small></div></li>` : `<li class="off">${A.icon('defter')}<div><strong>?</strong><small>${(i.from ?? 1) > n ? `${i.from}. seviyede karşına çıkar` : 'Henüz iyileştirmedin'}</small></div></li>`).join('')}</ul>`;
  },
  sign: () => {
    const a = asked, g = K.SIGNS[a.id], w = a.won, n = Object.keys(s.vet.signs).length; if (!w) return head('Kedin ne anlatıyor?') + `<div class="patient">${catArt('normal')}</div><p><strong>${esc(s.name)}</strong> ${g.sees}. Sence ne demek istiyor?</p>${a.off.length ? '<p class="note" role="status">Bu değil. Bir daha düşün!</p>' : ''}<div class="means">${a.list.map((t, i) => `<button class="go plain-go" data-mean="${i}" ${a.off.includes(i) ? 'disabled' : ''}>${t}</button>`).join('')}</div>`;
    return head(g.name) + `<div class="patient">${catArt('happy')}</div><p class="big">Doğru!</p><p>"${g.means}"</p><p class="note">${g.tip}</p>${w.all ? '<p><strong>Kedi dilinin on sayfasını da açtın!</strong></p>' : ''}<p>${w.coins} altın ve ${w.xp} deneyim kazandın. Kedi dili: ${n} / ${Object.keys(K.SIGNS).length}</p>${upHtml(w.up)}<div class="pair"><button class="go" data-close>Tamam</button><button class="go plain-go" data-open="signs">Sayfalar</button></div>`;
  },
  photos: () => {
    const c = s.vet.photos, n = Object.keys(c).length, all = Object.keys(K.SHOTS).length;
    return head('Fotoğraf albümü') + `<p>${n} / ${all} an yakalandı.${G ? ' Mor düğmeye bas, kedini tam o anda çek.' : n ? '' : ' Fotoğraf çekmek için 3B oda gerekir.'} Dolan her sayfa 25 altın verir.</p>${K.PAGES.map((t, i) => { const list = Object.entries(K.SHOTS).filter(([, x]) => x.page === i); return `<h3>${t} <small>${K.onPage(s, i)} / ${list.length}</small></h3><ul class="photos">${list.map(([id, x]) => c[id] ? `<li><button data-photo="${id}" id="p-${id}"><img alt="" data-img="${foto.key(id, c[id])}"><strong>${x.name}</strong></button></li>` : `<li class="off">${A.icon('kamera')}<small>${x.hint}</small></li>`).join('')}</ul>`; }).join('')}<p class="small">Fotoğraflar yalnızca bu cihazda durur, hiçbir yere gönderilmez.</p>`;
  },
  photo: () => { const p = s.vet.photos[big], k = K.SHOTS[big]; return head(k.name) + `<figure class="bigshot"><img alt="${esc(p.n)}: ${k.name}" data-img="${foto.key(big, p)}"><figcaption>${esc(p.n)}<small>${p.y}, ${p.d}. gün</small></figcaption></figure><button class="go" data-open="photos">Albüme dön</button>`; },
  signs: () => {
    const c = s.vet.signs, all = Object.entries(K.SIGNS).sort((a, b) => !!c[b[0]] - !!c[a[0]]);
    return head('Kedi dili') + `<p>${Object.keys(c).length} / ${all.length} sayfa açıldı. Kedini izle. Bir hareket yapınca ne anlattığını bul.</p><ul class="items cases">${all.map(([id, g]) => c[id] ? `<li>${A.icon('mutlu')}<div><strong>${g.name}</strong><small><b>Diyor ki:</b> ${g.means}</small><small>${g.tip}</small></div></li>` : `<li class="off">${A.icon('mutlu')}<div><strong>?</strong><small>${id === 'yeter' ? 'İpucu: uzun uzun okşayınca ne yapıyor?' : id === 'tirmala' ? 'İpucu: tırmalama yerine dokun' : 'Henüz görmedin'}</small></div></li>`).join('')}</ul>`;
  },
  career: () => {
    const n = K.levelOf(s).n; risen = 0;
    return head('Unvanlar') + rank() + `<ul class="items career">${K.LEVELS.map(l => { const list = K.unlocks(l.n); return `<li class="${l.n > n ? 'off' : l.n === n ? 'now' : ''}"><b>${l.n}</b><div><strong>${l.name}</strong><small>${list.length ? list.join(', ') : l.n === 1 ? 'Yolculuk burada başladı' : 'Yeni unvan'}</small></div>${l.n < n ? '<strong>✓</strong>' : l.n === n ? '<strong>Şu an</strong>' : `<small>${l.xp} puan</small>`}</li>`; }).join('')}</ul>`;
  },
  rain: () => { const r = last; risen = r.up ? 0 : risen; return head(r.ok && r.record ? 'Yeni rekor!' : r.dead ? 'Midesi bulandı!' : 'Süre bitti!') + `<div class="patient">${catArt('happy')}</div><p class="big">${r.score} puan</p>${r.ok ? `<p>${r.coins} altın kazandın. Rekorun: ${s.vet.best}</p>` : `<p class="note">${esc(r.msg)}</p>`}${upHtml(r.up)}${r.learned ? `<p class="note">Biliyor musun? ${BAD[r.learned]}</p>` : ''}<div class="pair"><button class="go" data-rain>Tekrar oyna</button><button class="go plain-go" data-close>Eve dön</button></div>`; },
  card: () => head('Sağlık kartı') + `<p><strong>${esc(s.name)}</strong>, ${E.stageOf(s).name.toLocaleLowerCase('tr')} kedi. ${E.dayOf(s)} günlük, ${s.cured} hastalık atlattı.</p>${G || s.fav ? `<p>En sevdiği okşanma yeri: <strong>${s.fav ? E.SPOTS[E.favOf(s)] : 'henüz bulmadın'}</strong></p>` : ''}${noteHtml()}<h3>Aşı takvimi</h3><ul class="items">${Object.entries(E.VACCINES).map(([id, v]) => {
    const ok = s.vaccines.includes(id), due = E.dayOf(s) >= v.day;
    return row('asi', v, ok ? 'Yapıldı' : due ? 'Günü geldi' : `${v.day}. gün yapılacak`, ok ? '<strong>Tamam</strong>' : `<button class="go" data-vax="${id}" id="vax-${id}" ${due ? '' : 'disabled'}>Aşıla</button>`);
  }).join('')}</ul><p class="small">VetEgg bir oyundur. Gerçek bir hayvan hastaysa onu mutlaka bir veterinere götürün.</p>`,
  menu: () => {
    const c = store.cloud, pro = store.isPro(), item = (i, t, d, a) => `<li>${A.icon(i)}<div><strong>${t}</strong><small>${d}</small></div><button class="go" ${a}>Aç</button></li>`;
    return head('Menü') + `<ul class="items">${item('egg', 'Kedilerim', `${s.den.length + 1} kedi`, 'data-open="cats"')}${item('kediler', 'Arkadaşlar', `${F.met(s)} arkadaş, ${F.best(s)} can dostu`, 'data-open="friends"')}${item('mutlu', 'Kedi dili', `${Object.keys(s.vet.signs).length} / ${Object.keys(K.SIGNS).length} sayfa`, 'data-open="signs"')}${item('kamera', 'Fotoğraf albümü', `${Object.keys(s.vet.photos).length} / ${Object.keys(K.SHOTS).length} an`, 'data-open="photos"')}${G && !visit && s.phase === 'home' ? item('minder', 'Odayı düzenle', 'Eşyaların yerini değiştir', 'data-arrange') : ''}${item('papyon', 'Görünüm', 'Oda ve aksesuar', 'data-open="look"')}
      ${c.nick ? item('card', 'Hesabım', esc(c.nick), 'data-acc="home"') : c.ready ? item('card', 'Hesap aç', 'Kedin her cihazda seninle gelsin', 'data-acc="register"') : ''}
      ${item('mutlu', 'Ücretsiz ve Pro', pro ? 'Pro etkin' : 'Şu an ücretsiz sürümdesin', 'data-open="pro"')}${pwa.canInstall() ? item('phone', 'Uygulamayı kur', 'Ana ekrandan tek dokunuşla aç', 'data-open="install"') : ''}
      <li>${A.icon('ses')}<div><strong>Sesler</strong><small>${snd.enabled() ? 'Açık' : 'Kapalı'}</small></div><button class="go" id="sound" data-sound aria-pressed="${snd.enabled()}">${snd.enabled() ? 'Kapat' : 'Aç'}</button></li>
      ${canBuzz ? `<li>${A.icon('phone')}<div><strong>Titreşim</strong><small>${buzzOn ? 'Açık' : 'Kapalı'}</small></div><button class="go" id="buzz" data-buzz aria-pressed="${buzzOn}">${buzzOn ? 'Kapat' : 'Aç'}</button></li>` : ''}
      ${c.ready ? `<li>${A.icon('card')}<div><strong>Oyun istatistiği</strong><small>${store.shares() ? 'Açık, kedinin adı gönderilmez' : 'Kapalı'}</small></div><button class="go" id="share" data-share aria-pressed="${store.shares()}">${store.shares() ? 'Kapat' : 'Aç'}</button></li>` : ''}</ul>
      ${c.ready ? `<p class="small">${legal()}</p>` : ''}
      ${sure ? `<p class="note">${esc([s, ...s.den].map(k => k.name || 'Yumurta').join(', '))} ve tüm ilerlemen silinir. Emin misin?</p><button class="go" data-reset>Evet, sil</button> <button class="go" data-keep>Vazgeç</button>` : '<button class="link small" data-sure>Her şeyi silip baştan başla</button>'}${store.guest.no || ota.surum ? `<p class="small">${[store.guest.no && `Oyuncu numarası ${store.guest.no}`, ota.surum && `Sürüm ${ota.surum}`].filter(Boolean).join(', ')}</p>` : ''}`;
  },
  cats: () => {
    const pro = store.isPro(), full = s.den.length + 1 >= E.CATS.pro;
    const one = (k, btn) => `<li class="cat">${k.phase === 'egg' ? A.icon('egg') : picture({ coat: k.coat, stage: E.stageOf(k).id, mood: k.ill ? 'sick' : 'happy', ill: k.ill, look: E.lookOf(k, pro) })}<div><strong>${esc(k.name || 'Yumurta')}</strong><small>${k.phase === 'home' ? `${E.stageOf(k).name}, ${E.dayOf(k)}. gün` : 'Çıkmayı bekliyor'}</small></div>${btn}</li>`;
    return head('Kedilerim') + noteHtml() + `<ul class="items">${one(s, '<strong>Yanında</strong>')}${s.den.map((k, i) => one(k, `<button class="go" data-cat="${i}">Yanına git</button>`)).join('')}</ul>
      <p>${full ? 'Evin doldu, en fazla 4 kedin olabilir.' : pro ? 'Altınların ve eşyaların tüm kedilerin için ortak.' : s.den.length ? 'Kedilerin yanında kalır. Yeni yumurta almak için Pro gerekir.' : 'Ücretsiz sürümde 1 kedin olur. Pro ile 4 kediye kadar yeni yumurta alabilirsin.'}</p>${full || s.phase !== 'home' ? '' : pro ? '<button class="go" data-newegg>Yeni yumurta al</button>' : '<button class="go" data-open="pro">Pro nedir?</button>'}`;
  },
  look: () => {
    const pro = store.isPro(), opt = (kind, id, name, on, locked) => `<button data-${kind}="${id}" id="${kind}-${id}" aria-pressed="${on}">${name}${locked ? '<small>Pro</small>' : E.EXTRAS[id] && !s.extras.includes(id) ? `<small>${E.EXTRAS[id].price} altın</small>` : ''}</button>`;
    return head('Görünüm') + noteHtml() + `<div class="patient">${catArt('happy')}</div><h3>Aksesuar</h3><div class="choices">${opt('look', '', 'Yok', !E.lookOf(s, pro))}${Object.entries(E.LOOKS).map(([id, l]) => opt('look', id, l.name, E.lookOf(s, pro) === id, l.pro && !pro)).join('')}</div>
      <h3>Oda</h3><div class="choices">${Object.entries(E.THEMES).map(([id, l]) => opt('theme', id, l.name, E.themeOf(s, pro) === id, l.pro && !pro)).join('')}</div>${pro ? '' : '<p>Altın yazanları dükkândan oyundaki altınlarınla alırsın. Pro yazanlar VetEgg Pro ile açılır.</p><button class="link" data-open="pro">Ücretsiz ve Pro farkı</button>'}`;
  },
  pro: () => {
    const c = store.cloud, until = store.proUntil(), mine = store.bought.until * 1000 > Date.now();
    const names = (o, f) => Object.values(o).filter(f).map(x => x.name).join(', '), row = (t, a, b) => `<tr><th scope="row">${t}</th><td>${a}</td><td>${b}</td></tr>`;
    const list = `<table class="plans"><thead><tr><td></td><th scope="col">Ücretsiz</th><th scope="col">Pro</th></tr></thead><tbody>
      ${row('Kedi', `${E.CATS.free} kedi`, `${E.CATS.pro} kediye kadar`)}${row('Oda', names(E.THEMES, x => !x.pro), names(E.THEMES, () => true))}${row('Aksesuar', `${names(E.LOOKS, x => !x.pro)}`, `Onlar ve ${names(E.LOOKS, x => x.pro)}`)}</tbody></table>
      <h3>İkisinde de var</h3><ul class="same"><li>Mama, su, oyuncaklar</li><li>Bakım ve banyo</li><li>Tedavi ve aşılar</li><li>Klinik, ${K.PATIENTS.length} hasta</li><li>Numaralar ve gösteri</li><li>Mini oyun, görevler</li><li>Dükkândaki her şey</li><li>Fotoğraf albümü</li><li>Hesap açma</li><li>Reklam yok</li></ul>
      <p>Pro altın ya da puan vermez, oyunu kolaylaştırmaz. Altın parayla satılmaz, oynayarak kazanılır. Pro biterse kedilerin yanında kalır.</p>`;
    const save = c.nick ? '' : '<p>Hesap açarsan Pro diğer cihazlarında da çalışır.</p><button class="go" data-acc="register">Hesap aç</button>';
    if (store.isPro()) return head('Ücretsiz ve Pro') + noteHtml() + `<p><strong>Pro etkin.</strong> ${until >= 4102444800 ? 'Süresiz.' : `${mine ? 'Bu dönemin sonu' : 'Bitiş'}: ${new Date(until * 1000).toLocaleDateString('tr')}.`}</p>${list}${mine ? `${save}<p><button class="link" data-manage>Aboneliği yönet veya iptal et</button></p>` : ''}<p class="small">${legal()}</p>`;
    const top = head('Ücretsiz ve Pro') + noteHtml() + '<p><strong>Şu an ücretsiz sürümdesin.</strong> Oyunun neredeyse tamamı ücretsiz. Pro daha çok kedi, oda ve aksesuar ekler.</p>' + list;
    if (!c.ready) return top + (linking ? '<p role="status">Bağlanılıyor…</p>' : '<p class="note">Pro bilgisi için internet gerekiyor. Bağlantını kontrol et.</p><button class="go" data-online>Yeniden dene</button>') + (store.inApp ? `<p class="small">${legal()}</p>` : '');
    if (store.inApp) return top + (market.onSale() ? `${buyList()}<p><button class="link" data-restore>Satın alımı geri yükle</button></p>` : `<p class="note">${market.storeName} satışına şu an ulaşılamıyor. Biraz sonra yine dene.</p><button class="go" data-online>Yeniden dene</button>`) + `<p class="small">${legal()}</p>`;
    // Sitede satış yoktur; Pro uygulamadan alınır, hesapla her cihaza gelir.
    const shops = [['ios', 'App Store'], ['android', 'Google Play']].filter(([k]) => c.apps[k] && (store.platform === 'diger' || store.platform === k));
    return top + `<p class="note">Pro, VetEgg'in iPhone ve Android uygulamasından bir yetişkinle birlikte alınır. Uygulamada aynı hesaba girersen burada da açılır.</p>${shops.length ? `<p>${shops.map(([k, n]) => `<a class="go" href="${esc(c.apps[k])}" target="_blank" rel="noopener">${n}</a>`).join(' ')}</p>` : '<p>Uygulama çok yakında mağazalarda.</p>'}
      ${c.nick ? `<details><summary>Hediye kodum var</summary><form id="acc-redeem" class="acc">${field('code', 'Hediye kodu', 'autocomplete="off" autocapitalize="characters" maxlength="20"')}<button class="go">Kodu kullan</button></form></details>` : '<button class="go" data-acc="register">Hesap aç</button>'}`;
  },
  adult: () => head('Bir yetişkin gerekiyor') + noteHtml() + `<p>${ask.why} Devam etmek için işlemin sonucunu yaz.</p><form id="gate" class="acc"><label for="sum">${ask.a} × ${ask.b} kaç eder?</label><input id="sum" name="sum" inputmode="numeric" maxlength="4" autocomplete="off" required><button class="go">Devam et</button></form><button class="link" data-open="${ask.back}">Vazgeç</button>`,
  install: () => head('Uygulamayı kur') + (pwa.hasPrompt() ? '<p>VetEgg ana ekranına eklenir, tam ekran açılır.</p><button class="go" data-install>Kur</button>'
    : store.platform === 'ios' ? `<ol class="plain"><li>Tarayıcının Paylaş düğmesine dokun.</li><li>“Ana Ekrana Ekle” seçeneğini bul.</li><li>“Ekle” düğmesine dokun.</li></ol>${store.cloud.nick ? '<p class="note">Kurulan uygulamada hesabına bir kez giriş yap, kedin gelsin.</p>' : `<p class="note">iPhone ve iPad'de kurulan uygulama yeni bir yumurtayla başlar. Kedini taşımak için önce hesap aç.</p>`}`
    : '<p>Tarayıcının menüsünü aç, “Uygulamayı yükle” veya “Ana ekrana ekle” seçeneğine dokun.</p>'),
  acc: () => {
    if (code) return head('Kurtarma kodun') + `<p>PIN'ini unutursan hesabını yalnızca bu kod açar. Bir kâğıda yaz ve sakla, bir daha gösterilmez.</p><p class="code">${code.match(/.{4}/g).join('-')}</p><button class="go" data-close>Yazdım</button>`;
    if (accTab === 'home') return head('Hesabım') + `<p>Takma ad: <strong>${esc(store.cloud.nick)}</strong></p>${noteHtml()}<p>Çıkış yapınca kedin bu cihazdan kalkar, hesabında durur.</p><button class="go" data-logout>Çıkış yap</button>
      <h3>Hesabı sil</h3><p>Hesabın ve sunucudaki kaydın silinir. Kedin bu cihazda kalır.${store.isPro() && store.bought.until ? ` Pro aboneliği bundan etkilenmez, ${market.storeName} hesabından ayrıca iptal edilir. <button class="link" data-manage>Aboneliği yönet</button>` : ''}</p><button class="go" data-acc="del">Hesabı sil</button>`;
    if (accTab === 'del') return head('Hesap silinsin mi?') + noteHtml() + `<p><strong>${esc(store.cloud.nick)}</strong> hesabı ve sunucudaki kaydı kalıcı olarak silinir, geri alınamaz. Kedin bu cihazda kalır.</p><form id="acc-delete" class="acc" novalidate>${field('pin', "Silmek için PIN'ini yaz", PIN + ' autocomplete="off"')}<button class="go">Evet, hesabımı sil</button></form><button class="link" data-acc="home">Vazgeç</button>`;
    const swap = s.phase === 'home' ? `<p class="small">Giriş yapınca bu cihazdaki ${esc(s.name)} silinir, yerine hesabındaki kedi gelir.</p>` : '';
    return { register: () => head('Hesap aç') + noteHtml() + `<form id="acc-register" class="acc">${field('nick', 'Takma ad', NICK)}${field('pin', '6 rakamlı PIN', PIN + ' autocomplete="new-password"')}<p class="small">Gerçek adını yazma, eğlenceli bir takma ad seç. Yalnızca takma adın, PIN'in ve oyun kaydın saklanır.</p><button class="go">Hesap aç</button></form><button class="link" data-acc="login">Zaten hesabım var</button>`,
      login: () => head('Giriş yap') + noteHtml() + `<form id="acc-login" class="acc">${field('nick', 'Takma ad', NICK)}${field('pin', 'PIN', PIN + ' autocomplete="current-password"')}${swap}<button class="go">Giriş yap</button></form><button class="link" data-acc="recover">PIN'imi unuttum</button>`,
      recover: () => head('Yeni PIN al') + noteHtml() + `<form id="acc-recover" class="acc">${field('nick', 'Takma ad', NICK)}${field('code', 'Kurtarma kodu', 'autocomplete="off" autocapitalize="characters" maxlength="20"')}${field('pin', 'Yeni 6 rakamlı PIN', PIN + ' autocomplete="new-password"')}${swap}<button class="go">Yeni PIN'i kaydet</button></form>` }[accTab]();
  },
  exam: () => {
    if (result && visit) {
      const r = result, p = K.patient(visit.id), next = s.vet.queue.length;
      return head(r.ill ? `${p.name} iyileşti!` : `${p.name} çok sağlıklı!`) + `<div class="patient">${catArt('happy')}</div><p class="stars" role="img" aria-label="3 yıldızdan ${r.stars}">${[1, 2, 3].map(i => `<i class="${i <= r.stars ? 'on' : ''}">${A.icon('yildiz')}</i>`).join('')}</p><p>${r.coins} altın ve ${r.xp} deneyim kazandın.${r.fresh ? ` ${p.name} albümüne eklendi!` : ''}${r.page ? ' Hastalık defterinde yeni sayfa açıldı!' : ''}</p>${r.back ? `<p>${p.name} ${r.back} saat sonra kontrole gelecek. Bakalım tamamen iyileşmiş mi?</p>` : ''}${upHtml(r.up)}${r.learn ? `<p class="note">Biliyor musun? ${r.learn}</p>` : ''}
        <div class="pair">${next ? '<button class="go" data-patient="0">Sıradaki hasta</button>' : ''}<button class="go ${next ? 'plain-go' : ''}" data-close>Eve dön</button></div>`;
    }
    if (result) return head(esc(result.msg)) + `<div class="patient">${catArt('happy')}</div>${result.coins ? `<p>${result.coins} altın kazandın.${result.page ? ' Hastalık defterinde yeni sayfa açıldı!' : ''}</p>` : ''}${result.learn ? `<p class="note">Biliyor musun? ${result.learn}</p>` : ''}<button class="go" data-close>Eve dön</button>`;
    const c = who(), x = c.exam, list = visit ? visit.opts : Object.keys(E.ILLNESSES).filter(id => !E.ILLNESSES[id].from), body = x.dx
      ? `<h3>Teşhis: ${E.ILLNESSES[x.dx].name}. Hangi tedavi?</h3><div class="choices">${list.map(id => `<button data-treat="${id}">${E.ILLNESSES[id].cure}</button>`).join('')}</div>`
      : `<h3>Aletle muayene et</h3><div class="tools">${Object.entries(E.TOOLS).filter(([, t]) => !t.from || (visit && t.from <= K.levelOf(s).n)).map(([id, t]) => `<button data-tool="${id}" id="tool-${id}" aria-pressed="${x.tools.includes(id)}">${A.icon(id)}${t.name}</button>`).join('')}</div>
        <ul class="finds" aria-live="polite">${x.tools.map(t => `<li>${A.icon(t)}<span>${E.finding(c, t)}</span></li>`).join('')}</ul>
        ${x.tools.length < 2 ? '<p>Teşhis için en az iki muayene yap.</p>' : `<h3>Sence nesi var?</h3><div class="choices">${list.map(id => `<button data-dx="${id}">${E.ILLNESSES[id].name}</button>`).join('')}<button data-dx="saglikli">Sağlıklı</button></div>`}`;
    return head(visit ? `Hasta: ${c.name}` : 'Muayene') + `<div class="patient">${catArt(c.ill ? 'sick' : 'normal')}</div>${visit && !x.tools.length ? `<p>${visit.ill ? `${c.name} ${E.ILLNESSES[visit.ill].sign}.` : `${c.name} kontrole geldi.`} ${K.patient(visit.id).about}</p>` : ''}${noteHtml()}${body}`;
  },
};
function show(id, keep) {
  if (id !== open) sure = false;
  if (!keep) note = '';
  open = id;
  const f = document.activeElement?.id, top = panel.scrollTop;
  panel.innerHTML = VIEWS[id]();
  if (id === 'photos' || id === 'photo') fillPhotos();
  if (!panel.open) panel.showModal();
  G?.pause(true);
  if (f && panel.contains($(f))) $(f).focus({ preventScroll: true });
  panel.scrollTop = keep ? top : 0;
  if (id === 'pro' && market.onSale() && market.plans === null) market.loadPlans().then(() => { if (open === 'pro') show('pro', true); });
}
// Satın alma: önce yetişkin sorusu, sonra mağazanın kendi penceresi.
function gate(then, why = 'Satın almayı bir yetişkin yapmalı.', back = 'pro') { ask = { why, back, a: 12 + Math.floor(Math.random() * 8), b: 3 + Math.floor(Math.random() * 7), then }; show('adult'); }
async function trade(work, wait) {
  note = wait; show('pro', true); panel.scrollTop = 0; panel.querySelectorAll('.go, [data-restore]').forEach(b => { b.disabled = true; });
  const r = await work();
  note = r.msg; if (r.ok) build();
  if (open === 'pro') { show('pro', true); if (r.msg) panel.scrollTop = 0; } else if (r.msg) say(r.msg, 6000);
}
// Pro mağazadan sonradan açılır veya biterse ekranı yeniler.
function proChanged() { if (s.phase === 'home') { document.body.dataset.theme = E.themeOf(s, store.isPro()); update(); } if (open === 'pro' && (store.isPro() || !panel.querySelector('#acc-redeem input')?.value)) show('pro', true); } // yazılan kod silinmesin
// Sunucuya bağlanır. Açılışta ve Pro ekranındaki "Yeniden dene" ile çalışır.
let linking = false;
async function online() {
  if (linking) return; linking = true; if (open === 'pro') show('pro', true);
  const ok = await store.connect(); linking = false;
  if (ok) { const h = store.hit(s, { open: true }); await sync(); await market.check(); await h; }
  proChanged(); if (ok && s.phase === 'egg') build();
}
const close = () => panel.open && panel.close();
panel.addEventListener('close', () => { if (panel.open) return; G?.pause(game ? 'dur' : false); open = null; result = null; code = ''; if (hold) { hold = false; return; } if (visit) return goHome(); E.endExam(s); store.write(s, false); update(); });
// Kediye dokunan parmağın tıklaması yeni açılan soruya düşmesin.
panel.addEventListener('click', e => { if ((['clinic', 'seed', 'plant', 'plants'].includes(open) || (open === 'sign' && !asked?.won)) && performance.now() - askedAt < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
panel.addEventListener('click', e => { if (performance.now() - askedAt < 400) return; if (e.target === panel) { const r = panel.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) close(); } });

const DO = {
  food: () => s.asleep ? done(E.feed(s, 'kuru')) : show('food'),
  toy: () => s.asleep ? done(E.play(s, 'top')) : show('toy'),
  clean: cleanUp,
  bath: batheCat, brush: brushCat, teeth: brushTeeth, claws: clipClaws,
  care: () => s.asleep ? done(E.brush(s)) : show('care'),
  sleep: () => { const r = E.toggleSleep(s); if (r.ok) s.asleep ? snd.lullaby() : snd.mew(); done(r); },
  exam: () => { result = null; const r = E.startExam(s); r.ok ? show('exam') : done(r); },
};
function step(r) {
  if (visit && !r.ok) visit.wrong++;
  if (r.done && visit) {
    const x = K.heal(s, visit.id, visit.wrong, Date.now()); if (!x) return close();
    result = { ...x, ill: visit.ill, learn: visit.ill ? E.ILLNESSES[visit.ill].learn : '' }; note = ''; visit.cat.ill = null; snd.win(); snd.coin(); buzz([30, 50, 60]); cheer('happy', 6000); store.write(s); update(); return show('exam');
  }
  if (r.done) { const x = K.cared(s, 'check', r); if (x.up) rise(x.up); }
  if (r.done) { snd.win(); if (r.coins) snd.coin(); result = r; note = ''; say(r.msg); store.write(s); update(); show('exam'); }
  else { r.ok ? snd.pop(600) : snd.oops(); buzz(r.ok ? 20 : [30, 40, 30]); note = r.msg; show('exam', true); panel.scrollTop = 0; }
}
// Kediyi okşayan parmak ekrandayken ikinci parmak tıklama üretmez; makine bu yüzden basınca çeker.
let pressed = false;
document.addEventListener('pointerdown', e => { if (e.button || !e.target.closest('[data-snap]')) return; pressed = true; snapIt(); });
document.addEventListener('click', e => {
  const st = e.target.closest('.stat'); if (st && s.phase === 'home') { const k = st.id.slice(3); say(`${E.STATS[k]}: %${Math.round(s.stats[k])}`, 2000); return update(); }
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset;
  if (pal && ('yard' in d || 'online' in d || 'nurse' in d || d.recheck || d.do || d.teach || d.patient || d.vax || d.feed || d.play || d.cat || ['show', 'water', 'cover', 'rain', 'arrange', 'newegg'].some(k => k in d))) leavePal();
  if (yard && ('nurse' in d || d.recheck || d.do || d.teach || d.patient || d.vax || d.feed || d.play || ['show', 'water', 'cover', 'rain', 'arrange'].some(k => k in d))) leaveYard();
  if (b.id !== 'egg' && b.id !== 'pet') snd.tick();
  if (b.id === 'egg') warmUp();
  else if (b.id === 'pet') love();
  else if ('auto' in d) { b.disabled = true; care.auto = true; G.auto(); }
  else if ('snap' in d) { if (!pressed || !e.detail) snapIt(); pressed = false; }
  else if ('online' in d) online();
  else if ('yeni' in d) renew(!!d.yeni);
  else if ('swap' in d) swapShot(b);
  else if ('yard' in d) goYard();
  else if (d.invite) invite(d.invite);
  else if (d.pal) meet(d.pal);
  else if ('gate' in d) { G?.pal.open(); update(); }
  else if ('bye' in d) { const p = pal; if (!p || care) return; if (!G) { leavePal(); show('friends'); return; } G.pal.bye(() => { if (pal === p) leavePal(`${p.name} el salladı. Yine gelecek!`); }); update(); }
  else if ('home' in d) { leaveYard(); snd.mew(); }
  else if (d.pot) usePot(+d.pot);
  else if (d.sow) sowSeed(d.sow);
  else if ('safe' in d) judge(!!d.safe);
  else if (d.photo) { big = d.photo; show('photo'); }
  else if ('arrange' in d) arrangeRoom();
  else if ('spots' in d) { s.place[G.tree === null ? 'yatay' : 'dik'] = {}; store.write(s); snd.swish(); arrangeRoom(); }
  else if ('tree' in d) { if (G.tree === null) arrangeRoom(); else if (G.putTree(!!d.tree)) arrangeRoom(); else tell('Yer kalmadı. Önce bir eşyayı kenara çek.'); }
  else if ('quit' in d) { const { quit } = care ?? {}; endCare(); quit?.(); }
  else if ('share' in d) { const on = !store.shares(); store.share(on); if (!on) store.forgetDevice(); show('menu', true); }
  else if ('sound' in d) { snd.toggle(); snd.pop(); show('menu', true); }
  else if (d.do) { if (!G?.job) { close(); DO[d.do](); } }
  else if (d.teach) { if (!G?.job) { close(); teach(d.teach); } }
  else if ('show' in d) { if (!G?.job) { close(); playShow(); } }
  else if ('water' in d) { if (!G?.job) { close(); giveWater(); } }
  else if ('cover' in d) { if (!G?.job) { close(); coverUp(); } }
  else if ('sign' in d) askSign();
  else if (d.mean) answer(+d.mean);
  else if ('rain' in d) playRain();
  else if (d.patient) receive(+d.patient);
  else if (d.recheck) receiveBack(d.recheck);
  else if ('nurse' in d) nurse();
  else if (d.kitname) nameKit(d.kitname);
  else if ('kitask' in d) askKit(!!d.kitask);
  else if (d.kithome) findHome(d.kithome);
  else if ('tend' in d) tendKit();
  else if (d.mail) readMail(+d.mail);
  else if ('lookAgain' in d) lookAgain();
  else if ('stop' in d) decide(!!d.stop);
  else if ('careAgain' in d) careAgain();
  else if (d.claim || 'gift' in d) { const r = d.claim ? K.claim(s, +d.claim) : K.openGift(s); if (!r.ok) return; r.coins > 10 ? snd.win() : snd.pop(); snd.coin(); buzz([20, 40, 40]); if (r.up) risen = r.up; note = r.msg + (r.up ? ` Yeni unvanın: ${K.LEVELS[r.up - 1].name}!` : ''); store.write(s); update(); show('tasks', true); }
  else if ('buzz' in d) { buzzOn = !buzzOn; try { localStorage.setItem('vetegg.titresim', buzzOn ? '1' : '0'); } catch { /* özel pencere */ } buzz(40); show('menu', true); }
  else if (d.open) { if (d.open === 'plant') quiz = null; show(d.open); }
  else if ('close' in d) close();
  else if (d.feed) { close(); giveFood(d.feed); }
  else if (d.play) { close(); playWith(d.play); }
  else if (d.buy) { const r = E.buy(s, d.buy, K.levelOf(s).n); r.ok ? snd.coin() : snd.oops(); note = r.msg; store.write(s); update(); show('shop', true); }
  else if (d.vax) giveShot(d.vax);
  else if (d.acc === 'register' && store.inApp) gate(() => { accTab = 'register'; show('acc'); }, 'Hesabı bir yetişkin açmalı.', 'menu');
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
  else if (d.dx) step(E.diagnose(who(), d.dx));
  else if (d.treat) cureIt(d.treat);
  else if ('sure' in d) { sure = true; show('menu', true); panel.scrollTop = panel.scrollHeight; }
  else if ('keep' in d) { sure = false; show('menu', true); }
  else if ('reset' in d) { store.forgetDevice(); close(); foto.clear(); s = E.newGame(Date.now()); saidUntil = moodUntil = 0; store.write(s); build(); }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'gate') {
    if (+$('sum').value === ask.a * ask.b) return ask.then();
    const { then, why, back } = ask; gate(then, why, back); note = 'Yanlış oldu, bu soruyu dene.'; return show('adult', true);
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
  const r = act === 'delete' && !/^\d{6}$/.test(data.pin) ? { ok: false, msg: "Hesabı silmek için 6 rakamlı PIN'ini yaz." } : act === 'redeem' ? await store.redeem(data.code) : await store.account(act, data, s);
  btn.disabled = false;
  if (!r.ok) {
    let p = panel.querySelector('.note');
    if (!p) { p = document.createElement('p'); p.className = 'note'; p.setAttribute('role', 'alert'); form.before(p); }
    p.textContent = r.msg; return;
  }
  if (act === 'redeem') { note = 'Pro açıldı. Tadını çıkar!'; build(); return show('pro', true); }
  if (act === 'delete') store.forgetDevice(); else store.hit(s).then(x => x && proChanged());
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
// Eski sürümlü cihaz klinik ilerlemesini bilmeden kaydetmişse buradakini korur.
function keepVet(next) {
  let tricks = false; if (next.name === s.name && next.coat === s.coat && next.growth >= s.growth && !Object.keys(next.tricks).length && Object.keys(s.tricks).length) { next.tricks = s.tricks; next.showBest = s.showBest; tricks = true; }
  if (next.vet || !s.vet?.xp) return tricks;
  next.vet = s.vet; next.extras = [...new Set([...next.extras, ...s.extras])]; return true;
}
async function sync() {
  if (document.hidden || open || care || G?.job || visit || pal || G?.yardBusy || game) return;
  const r = await store.sync(s);
  if (r.expired) { say(r.msg, 6000); update(); }
  if (r.state && !open && !care && !G?.job && !visit && !pal && !G?.yardBusy && !game) { const mine = keepVet(r.state); adopt(r.state); build(); if (mine) store.write(s); say('Kedin diğer cihazdan geldi.'); update(); }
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
      onManual: () => { const b = $('care').querySelector('[data-auto]'); if (b) b.disabled = false; if (care) care.auto = false; }, // ekrana dokununca elle sürer, düğme yeniden basılabilir
      onEgg: warmUp, onTray: () => { if (!G.job && !visit) s.bare && !s.asleep && !G.loo ? coverUp() : cleanUp(); }, onLoo: () => { if (s.phase !== 'home' || visit) return; update(); }, onPet: () => { buzz(15); if (!visit && E.pet(s).ok) update(); },
      onPot: (i, pour) => { if (!yard || open || care) return; if (pour) return G.pour(i); if (i === B.POTS) { quiz = null; show(B.visitor(s, today()) ? 'plant' : 'plants'); askedAt = performance.now(); } else { usePot(i); if (open) askedAt = performance.now(); } }, onWater: watered,
      onCall: c => onCall?.(c), onPal: k => { if (!pal) return; const t = PAL_STEP[k]?.(pal), b = $('care')?.querySelector('p'); if (t && care && b) b.textContent = t; if (k === 'hazir') { update(); } }, onScene: id => { if (!pal || care || Date.now() < saidUntil) return; say(PAL_SCENE[id](pal), 4200); update(); }, onMoment: moment, onWash: washed, onPlace: placed, onTurn: () => { if (care?.arrange) arrangeRoom(); }, onPoke: askSign, onTouch: () => buzz(10), onPurr: () => buzz(6),
      onBoard: () => { if (s.phase !== 'home' || visit || open || game || care) return; show('clinic'); askedAt = performance.now(); },
      onGrab: () => { if (visit) return; sign = null; buzz(45); say(`${s.name} elini yakaladı! Göbeği yerine başını okşa.`, 4500); update(); },
      onSweet: yes => { if (visit) return; if (!yes) { if (!s.fav) { say(`${s.name} bunu sevdi. Ama daha çok sevdiği bir yer var!`, 3500); update(); } return; } const r = E.sweet(s); buzz([20, 40, 40]); if (r.ok) { snd.win(); say(r.msg, 6000); store.write(s); } update(); },
      onProgress: v => { const b = $('care')?.querySelector('b'); if (b) b.style.width = `${Math.round(v * 100)}%`; },
      onZ: ([x, y]) => { const z = fx('zz', 'z', 2400); z.style.left = `${x}px`; z.style.top = `${y}px`; },
    });
  } catch (e) { console.warn('3B sahne açılamadı', e); $('world').textContent = ''; return null; }
}
for (const e of ['pointerdown', 'keydown', 'touchend', 'click']) addEventListener(e, snd.unlock, { capture: true, passive: true });

// İnen yeni sürüm: üst çubukta haber verir. Oyuncu bir işin ortasındayken çubuk gizlidir (style.css).
function fresh(ok) {
  if (!ok || $('yeni')) return;
  const d = document.createElement('div'); d.id = 'yeni'; d.setAttribute('role', 'status'); d.innerHTML = '<strong>Yeni sürüm var</strong><button data-yeni="1">Güncelle</button><button data-yeni="" aria-label="Sonra">×</button>'; $('top').append(d);
}
async function renew(yes) {
  const d = $('yeni'); if (!d) return; if (!yes) { snd.pop(300); return d.remove(); } // sonraki açılışta kendiliğinden geçilir
  for (const b of d.querySelectorAll('button')) b.disabled = true; d.querySelector('strong').textContent = 'Güncelleniyor…'; snd.pop(620);
  document.body.inert = true; // yeniden açılana kadar yeni bir işe başlanmasın
  // Diğer cihazda daha yeni kayıt varsa sürümü unutulur; açılışta oradan gelir, eskisi üstüne yazılmaz.
  store.write(s, false); await Promise.race([store.push(s).then(r => { if (r.state) store.forget(); }, () => 0), new Promise(ok => setTimeout(ok, 2500))]);
  if (!await ota.apply()) { document.body.inert = false; d.querySelector('strong').textContent = 'Güncellenemedi, oyun bu sürümle sürüyor.'; setTimeout(() => d.remove(), 4000); }
}
// Geç yüklenen 3B oda, oyuncu bir işin ortasındayken araya girmez.
function enter() { if (!late || visit || pal || game || open || care) return; G = late; late = null; build(); }

async function start(saved) {
  if (await ota.apply()) return;
  s = store.read() ?? E.load(JSON.stringify(saved ?? null)) ?? E.newGame(Date.now());
  E.tick(s, Date.now());
  const world = openWorld();
  G = await Promise.race([world, new Promise(ok => setTimeout(ok, 4000, null))]);
  build();
  if (!G) world.then(w => { late = w; enter(); }); // yavaş bağlantıda oda sonradan 3B olur
  ota.ready().then(() => ota.check()).then(fresh);
  market.init(proChanged);
  pwa.init(() => store.hit(s, { installed: true }));
  // Telefonda oda üst ve alt düğmelerin arkasına uzanır; ne kadar uzanacağını düğmelerin boyu belirler.
  const grow = new ResizeObserver(() => { scene.style.setProperty('--up', $('top').offsetHeight + 'px'); scene.style.setProperty('--down', $('dock').offsetHeight + 'px'); }); grow.observe($('top')); grow.observe($('dock'));
  let n = 0;
  const line = () => s.vet ? [s.vet.queue.length, R.due(s, Date.now()), s.vet.rescue.baby && R.when(s.vet.rescue.baby, Date.now()), ...C.due(s, Date.now()), ...C.later(s, Date.now()).map(id => C.when(s.vet.care[id], Date.now()))].join() : ''; let was = '';
  setInterval(() => { const day = s.vet?.day, sig = () => open === 'garden' ? B.look(s, Date.now()).map(p => p && [p.dry, p.ripe, B.soon(p)].join()).join() : ''; tick(); if (open === 'garden' && sig() !== plotSig) { const first = !plotSig; plotSig = sig(); if (!first) show('garden', true); } else if (open !== 'garden') plotSig = ''; enter(); if (!G && --calmT < 0) { calmT = 35 + Math.random() * 20 | 0; if (s.phase === 'home' && !sign && !open && !visit && !game && !s.asleep && !s.ill) { const all = Object.keys(K.SIGNS), left = all.filter(id => !s.vet.signs[id]), from = left.length ? left : all; moment(from[Math.random() * from.length | 0]); moment(null); signEnd += 4000; } } update(); if ((open === 'clinic' && was !== line()) || (open === 'tasks' && day !== s.vet.day)) show(open, true); was = line(); if (++n % 5 === 0) store.write(s, false); }, 1000);
  addEventListener('pagehide', () => { store.write(s, false); leave(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { store.write(s, false); leave(); } else { sync(); ota.check().then(fresh); market.check().then(proChanged); } });
  setInterval(sync, 15000);
  online();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => s);
hot?.ready ? hot.ready(start) : start(hot?.data);
