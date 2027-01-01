// İki kedi bir arada: taşıma çantasıyla gelen misafir, tanışma adımları ve kedilerin kendi aralarındaki hareketleri.
// Kuralları bilmez; "adım bitti" der. Ev sahibi solda, misafir sağda oturur. Arkadaşlık ilerledikçe birbirlerine yaklaşırlar.
import * as T from './three.js';
import { Cat, clamp, ease } from './cat3d.js';
import * as snd from './sound.js';

const { sin, cos, atan2, PI, random, hypot, min, max, abs, floor } = Math;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), wrap = a => atan2(sin(a), cos(a));
const GAP = [1.06, .94, .8, .62], FACE = [.72, .8, .6, .3], NEED = { koku: 2, odul: 4, oyna: 6, sev: 2, uyku: 1 };

export function createPals({ world, cam, host, onPlane, put, box, std, ball, bit, hearts, sparkle, happy, calm, hooks }) {
  const root = new T.Group(); world.add(root); let guest = null, info = null, act = null, auto = null, scene = null, wait = 4, t = 0, stage = 'kutu', open = 0, door = 0, down = false, moved = 0, lastP = null, bye = null, dark = 0, love = [0, 0], turnCap = 0;
  const X = V(0, 0, 1), Y = V(0, 1, 0);
  /* ---------- Eşyalar ---------- */
  const bag = new T.Group(), gate = new T.Group(); root.add(bag); {
    const c = std('#4aa3b8', .55), d = std('#2f7f95', .5), g = std('#f4f8fa', .4); put(bag, box(1.5, .1, 1.5, .04), d, 0, .05, 0); for (const x of [-.71, .71]) put(bag, box(.08, 1.3, 1.46, .03), c, x, .72, 0); put(bag, box(1.5, 1.3, .08, .03), c, 0, .72, -.7); put(bag, box(1.5, .1, 1.5, .05), c, 0, 1.4, 0); put(bag, box(1.5, .2, .09, .04), c, 0, 1.3, .7); for (const x of [-.69, .69]) put(bag, box(.14, 1.3, .1, .04), c, x, .72, .7);
    for (const x of [-.28, .28]) put(bag, new T.CylinderGeometry(.04, .04, .2, 12), d, x, 1.53, 0); const h = put(bag, new T.CylinderGeometry(.05, .05, .66, 14), d, 0, 1.63, 0); h.rotation.z = PI / 2; for (const x of [-1, 1]) for (let i = 0; i < 4; i++) put(bag, box(.03, .07, .9, .012), d, x * .755, .65 + i * .16, 0, false); const pad = put(bag, box(1.3, .08, 1.3, .035), std('#ffd9a0', .95), 0, .12, 0); pad.receiveShadow = true;
    gate.position.set(.6, .12, .74); bag.add(gate); for (let i = 0; i < 8; i++) put(gate, new T.CylinderGeometry(.016, .016, 1.06, 8), g, -.06 - i * .156, .55, 0); for (const y of [.06, .55, 1.06]) { const b = put(gate, new T.CylinderGeometry(.02, .02, 1.16, 8), g, -.6, y, 0); b.rotation.z = PI / 2; } put(gate, box(.09, .2, .07, .02), std('#ffc53d', .4), -1.12, .55, .03);
  }
  const shade = new T.Mesh(new T.PlaneGeometry(2.3, 1.9), hooks.shade); shade.rotation.x = -PI / 2; shade.position.y = .104; shade.renderOrder = 2; root.add(shade);
  // Mendil: parmağın ucunda dalgalanan bez. Kokuyu alınca pembeleşir.
  const cloth = put(root, new T.PlaneGeometry(.62, .56, 14, 12), new T.MeshStandardMaterial({ color: '#9fdcf0', roughness: .95, side: T.DoubleSide })), C0 = cloth.geometry.attributes.position.array.slice(), BLUE = new T.Color('#9fdcf0'), PINK = new T.Color('#ffb0ba'); { const e = put(cloth, new T.TorusGeometry(.07, .02, 8, 24), std('#ffffff', .9), 0, 0, .03, false); e.scale.y = .9; }
  const jar = new T.Group(); root.add(jar); { put(jar, new T.LatheGeometry([[.001, 0], [.2, 0], [.27, .16], [.29, .2], [.25, .2], [.19, .05], [.001, .05]].map(q => new T.Vector2(...q)), 32), std('#ef5a45', .35)); const m = std('#b9733a', .85); for (let i = 0; i < 12; i++) put(jar, ball(.06, 8), m, cos(i * 2.4) * .13 * (i % 3) / 2, .13 + i % 2 * .05, sin(i * 2.4) * .13 * (i % 3) / 2); }
  const bites = Array.from({ length: 2 }, () => put(root, ball(.065, 12), std('#b9733a', .8)));
  const lure = new T.Group(), rod = put(root, new T.CylinderGeometry(.018, .028, 1.9, 10), std('#c9803f', .5)), line = put(root, new T.CylinderGeometry(.006, .006, 1, 5), std('#ffffff', .8), 0, 0, 0, false); root.add(lure); ['#ef5a45', '#ffc53d', '#0f7c86', '#7b4fc9', '#ff9aa0', '#5dbb63'].forEach((c, i) => { const a = i * PI / 3, f = put(lure, ball(.09, 14), std(c, .85), cos(a) * .1, .08, sin(a) * .1); f.scale.set(.55, .35, 1.5); f.rotation.set(-.5, -a + PI / 2, 0, 'YXZ'); }); put(lure, ball(.055, 12), std('#fff3d0', .5), 0, .12, 0);
  const mat = new T.Group(); root.add(mat); { const a = put(mat, new T.TorusGeometry(1, .17, 16, 56), std('#8b62d6', .95), 0, .17, 0); a.rotation.x = PI / 2; a.receiveShadow = true; const b = put(mat, new T.CylinderGeometry(1, 1, .14, 48), std('#e9dcff', .98), 0, .1, 0); b.receiveShadow = true; }
  const goal = put(root, new T.TorusGeometry(1, .035, 8, 60), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .9, depthWrite: false }), 0, .14, 0, false); goal.rotation.x = PI / 2;
  const hide = () => { for (const o of [cloth, jar, ...bites, lure, rod, line, mat, goal]) o.visible = false; }; hide(); root.visible = false;

  /* ---------- Kediler ---------- */
  const H = () => host(), both = () => [H(), guest], sz = () => (H().size + guest.size) / 2, seat = i => V((i ? 1 : -1) * GAP[info.lv] * sz(), 0, .1), look = (i, k = .1) => { const o = both()[1 - i]; both()[i].look = o.headG.getWorldPosition(V()).add(V(0, k, 0)); };
  const head = i => both()[i].headG.getWorldPosition(V()), pitch = c => snd.setVoice(c.size < .8 ? 1.35 : c.size < 1 ? 1.15 : 1), voice = (i, f) => { pitch(both()[i]); f(); pitch(H()); };
  const mood = i => i ? guest.sweet = 1.6 : happy(1.6);
  const rest = c => Object.assign(c, { mode: 'idle', lidTo: null, licking: false, chewing: false, nod: 0, loaf: 0, flop: 0, flat: 0, tu: 0, flick: 0, jaw: 0, look: null, tilt: 0, leanTo: 0, stalk: false, stay: true, lift: 0, up: false });
  const calmDown = () => { for (const c of both()) if (c) rest(c); };
  const go = (i, x, z, speed = 1.3) => both()[i].goTo(x, z, 0, speed, true), sit = (i, speed = 1.3) => { const p = seat(i), c = both()[i]; if (hypot(c.root.position.x - p.x, c.root.position.z - p.z) > .1 || c.root.position.y > .01) { c.hops = []; go(i, p.x, p.z, speed); } };
  const once = () => { const o = act ?? scene; return o && !o.went && (o.went = true); };
  const settled = () => both().every(c => !c.busy);
  const face = (i, a) => { const c = both()[i]; c.stay = true; c.heading = (i ? -1 : 1) * a; };

  function enter(next) {
    info = { ...next }; guest = new Cat({ coat: next.coat, stage: next.stage }); guest.dress({ mess: .12 }); world.add(guest.root); guest.onStep = () => snd.step(); guest.onLand = () => snd.land(); root.visible = true; hide(); act = auto = scene = bye = null; wait = 5; stage = 'kutu'; open = door = 0; dark = 0; t = 0; love = [0, 0]; turnCap = 0; down = false; for (const k in beats) delete beats[k];
    const k = sz(), b = .9 + .2 * guest.size; bag.scale.setScalar(b); bag.position.set(GAP[info.lv] * k + .12, .02, -1.25); bag.rotation.y = -.22; guest.root.position.set(bag.position.x, .12, bag.position.z - .12); guest.heading = guest.p.turn = -.22; guest.stay = true; guest.loaf = 1; guest.p.loaf = 1; guest.nod = .25;
    const h = H(); h.hops = []; rest(h); h.root.position.set(-1.9, 0, .2); sit(0); snd.rustle();
  }
  function leave() { if (!guest) return; cancel(); const h = H(); if (h) { rest(h); h.stay = false; h.hops = []; h.root.position.set(0, 0, 0); h.heading = 0; } guest.dispose(); guest = null; info = null; root.visible = false; }
  function unlock() { if (stage !== 'kutu') return; stage = 'cikiyor'; door = 1; snd.pop(360); snd.bounce(.3); voice(1, snd.mew); rest(guest); const p = seat(1), me = guest; setTimeout(() => { if (guest !== me || stage !== 'cikiyor') return; go(1, bag.position.x - .15, bag.position.z + 1.05, 1); go(1, p.x, p.z, 1); }, 650); }
  function farewell(done) { if (!guest || bye) return; cancel(); scene = null; calmDown(); bye = { done, t: 0 }; if (stage !== 'hazir') { done(); return; } for (const c of both()) c.hops = []; voice(1, snd.trill); hearts(head(1).add(V(0, .6, .2)), 3); go(1, bag.position.x - .1, bag.position.z + 1.05, 1.4); go(1, bag.position.x, bag.position.z - .1, 1.2); }

  /* ---------- Adımlar ---------- */
  // Parmak ekranda başın üstünde mi? Başın, gözden mendile giden çizgiye uzaklığı.
  const off = (p, j) => { const d = j.clone().sub(cam.position).normalize(), q = p.clone().sub(cam.position); return q.addScaledVector(d, -q.dot(d)).length(); };
  const tell = key => hooks.onPal?.(key);
  function start(id, done) {
    if (!guest || stage !== 'hazir') return; cancel(); scene = null; calmDown(); act = { id, done, n: 0, need: NEED[id], step: 0, side: id === 'koku' ? 1 : 0, t: 0, cool: 0, idle: 0, eat: [0, 0], to: null, pos: V(0, 1, 1.3), fed: 0, fill: [0, 0] }; auto = null; hide(); for (const i of [0, 1]) { both()[i].hops = []; sit(i); }
    if (id === 'koku') { cloth.visible = true; cloth.material.color.copy(BLUE); act.pos = V(0, 1.05 * sz(), 1.35); } if (id === 'odul') jar.visible = true; if (id === 'oyna') { lure.visible = rod.visible = line.visible = true; act.pos = V(0, .12, 1.15); } if (id === 'uyku') { mat.visible = goal.visible = true; mat.scale.setScalar(1.25 * sz()); goal.scale.setScalar(1.34 * sz()); act.pos = V(.3, .02, 1.75); }
    hooks.onProgress(0); snd.pop(420); tell(id + act.step);
  }
  function cancel() { if (!act) return; act = auto = null; hide(); dark = 0; calmDown(); for (const c of both()) { if (c) { c.hops = []; c.root.position.y = 0; } } for (const i of [0, 1]) sit(i); wait = 4; hooks.onProgress(0); }
  function gain(d) { const a = act; if (!a || a.over) return; a.n = min(a.need, a.n + d); hooks.onProgress(a.n / a.need); if (a.n >= a.need - 1e-6) { a.over = a.t; } }
  function finish() { const { done } = act; act = auto = null; hide(); dark = 0; calmDown(); for (const i of [0, 1]) sit(i); wait = 5; sparkle(head(0).lerp(head(1), .5), 18); done?.(); }
  const AFTER = { koku: 2.6, odul: 1.5, oyna: .9, sev: 6.2, uyku: 9 }; // iş bitince kedilerin kendi sahnesi

  function play(dt) {
    const a = act, k = sz(); a.t += dt; a.cool -= dt; a.idle += dt; if (a.over != null) return ending(a, a.t - a.over, dt); if (auto) steer(a, dt);
    const j = a.pos; if (a.to) j.lerp(a.to, 1 - Math.exp(-14 * dt)); const on = down || auto, sp = a.to && a.was ? j.distanceTo(a.was) : 0; a.was = j.clone();
    if (a.id === 'koku') {
      const c = both()[a.side], p = head(a.side), near = off(p, j) < .62 * c.size; look(0); look(1); c.look = j; cloth.position.copy(j); cloth.rotation.set(-.1, 0, clamp(sp * 6, 0, .3) * sin(a.t * 9)); wave(a.t, sp);
      for (const i of [0, 1]) face(i, FACE[info.lv]); c.leanTo = near && on ? clamp((j.x - c.root.position.x) * 1.4, -1, 1) : 0; c.nod = 0; c.lidTo = null;
      if (near && on && !c.busy) {
        if (a.step === 0) { c.lidTo = 1; c.tilt = clamp((p.x - j.x) * .6, -.25, .25); gain(min(sp, .2) * .5); cloth.material.color.copy(BLUE).lerp(PINK, clamp(a.n)); if (a.cool < 0 && sp > .01) { a.cool = .16; snd.towel(); bit('heart', '#ffb0ba', j.clone().add(V((random() - .5) * .4, .1, .1)), V((random() - .5) * .3, .5, .2), { life: 1, grav: 0, scale: .6 }); } if (a.n >= 1) { a.step = 1; a.side = 0; voice(1, snd.trill); mood(1); snd.pop(560); tell('koku1'); } }
        else { c.nod = .12 + sin(a.t * 18) * .05; gain(dt * .55); if (a.cool < 0) { a.cool = .36; snd.sniff(); } }
      }
    } else if (a.id === 'odul') {
      jar.position.set(0, .1, 1.25 * k); for (const i of [0, 1]) { const c = both()[i], e = a.eat[i]; face(i, .3); if (e > 0) { const was = e; a.eat[i] = e - dt; const u = 1.75 - a.eat[i], m = bites[i], to = mouthSpot(i); if (u < .45) { const v = u / .45; m.visible = true; m.position.set(jar.position.x + (to.x - jar.position.x) * v, .2 + sin(v * PI) * .8, jar.position.z + (to.z - jar.position.z) * v); c.look = m.position; } else { m.position.copy(to); m.visible = u < .95; c.mode = 'eat'; c.chewing = true; c.dip = u < 1 ? 1 : .45; c.jaw = max(0, sin(u * 19)); if (floor(u * 3.2) > floor((u - dt) * 3.2)) snd.chew(false, floor(u * 3)); } if (was > 0 && a.eat[i] <= 0) { rest(c); m.visible = false; voice(i, snd.trill); mood(i); gain(1); a.side = 1 - i; if (a.over == null) tell('odul' + a.side); } } else { c.look = i === a.side ? jar.position.clone().setY(.5) : null; if (i === a.side && a.eat[1 - i] <= 0) { c.pawT = .25; c.p.paw[i ? 0 : 1] = max(0, sin(a.t * 2.4)) * .35; } } }
    } else if (a.id === 'oyna') {
      const c = both()[a.side]; j.y = .1 + min(.35, sp * 2.5); lure.position.copy(j); lure.rotation.y += sp * 5; const tip = V(j.x * .7 + .35, 1.55, j.z + .25), top = lure.position.clone().setY(j.y + .12); span(line, top, tip); rod.position.copy(tip).add(V(.68, .55, .3)); rod.rotation.set(-.3, 0, -.9); a.run = on ? (a.run ?? 0) + sp : 0;
      for (const i of [0, 1]) { const q = both()[i]; q.look = lure.position; if (!q.busy) { q.stay = true; q.heading = clamp(atan2(j.x - q.root.position.x, max(.5, j.z - q.root.position.z)), -1.1, 1.1); q.flick = i === a.side ? .8 : .2; } }
      if (a.jump) { a.jump.t += dt; if (a.jump.t > .42 && !c.hops.length) { const x = a.jump.x; const hit = hypot(j.x - x, (j.z - .75 * k - c.root.position.z) * .6) < .85 * k; c.stalk = false; c.loaf = 0; if (!a.jump.done) { c.hop({ x, z: clamp(j.z - .75 * k, 0, .55) }, .55, .42); snd.swish(); a.jump.done = true; a.jump.t = 0; a.jump.hit = hit; } else { c.swat(x < j.x ? 1 : 0, 1.2); snd.squeak(); for (let n = 0; n < 5; n++) bit('tuft', ['#ef5a45', '#ffc53d', '#7b4fc9'][n % 3], lure.position.clone().add(V(0, .15, .1)), V((random() - .5) * 2, 1 + random(), .6), { life: .9, scale: .8 }); mood(a.side); voice(a.side, snd.trill); const i = a.side; a.jump = null; a.cool = .55; a.run = 0; gain(1); a.side = 1 - i; setTimeout(() => { if (act !== a) return; const p = seat(i), c = both()[i]; c.hops = []; c.hop({ x: p.x, z: p.z }, .22, .4); }, 420); if (a.over == null) tell('oyna' + a.side); } } }
      else if (a.cool < 0 && on && a.run > .5 && settled()) { const s = a.side ? 1 : -1, x = clamp(j.x, s > 0 ? .3 * k : -1.35 * k, s > 0 ? 1.35 * k : -.3 * k); if (abs(j.x - x) < .8 * k) { a.jump = { t: 0, x }; c.loaf = .7; c.stalk = true; } else if (!a.hint || a.t - a.hint > 4) { a.hint = a.t; tell('oynaYan' + a.side); } }
    } else if (a.id === 'sev') {
      for (const i of [0, 1]) { const c = both()[i], f = a.fill[i]; face(i, .28); const mine = love[i] > .05; c.lidTo = mine || f >= 1 ? 1 : f > .5 ? .5 : null; c.leanTo = mine && lastP ? clamp((lastP.x - c.root.position.x) * 1.5, -1, 1) : 0; c.tu = f; if (!mine && f < 1 && a.fill[1 - i] > .2) { c.look = V(0, 1.4, 3); } }
    } else if (a.id === 'uyku') {
      goal.visible = true; goal.material.opacity = .55 + sin(a.t * 4) * .35; mat.position.set(j.x, .1, j.z); mat.rotation.y = j.x * .5; for (const i of [0, 1]) { both()[i].look = mat.position; face(i, .5); } if (a.to && hypot(j.x, j.z - .15) < .42) { a.to = null; j.set(0, 0, .15); mat.position.set(0, .1, .15); mat.rotation.y = 0; goal.visible = false; snd.land(); snd.towel(); tell('uyku1'); gain(1); }
    }
  }
  const mouthSpot = i => { const c = both()[i], a = c.p.turn; return c.root.position.clone().add(V(sin(a) * .98 * c.size, .16, cos(a) * .98 * c.size)); };
  function span(o, a, b) { const d = b.clone().sub(a), l = d.length(); o.position.copy(a).addScaledVector(d, .5); o.scale.y = l; o.quaternion.setFromUnitVectors(Y, d.normalize()); }
  function wave(time, sp) { const p = cloth.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = C0[i * 3], y = C0[i * 3 + 1]; p.array[i * 3 + 2] = sin(x * 9 + time * 3) * .025 + sin(y * 8 - time * 4) * .03 * (1 + sp * 8) - (x * x + y * y) * .35; } p.needsUpdate = true; cloth.geometry.computeVertexNormals(); }
  // Kendiliğinden: parmağın yapacağı hareketi sahne yapar.
  function steer(a, dt) {
    auto += dt; const u = auto, k = sz(); if (a.id === 'koku') { const p = head(a.side); a.to = p.add(cam.position.clone().sub(p).setLength(.95 * k)).add(V(sin(u * 7) * .28, cos(u * 5) * .08 - .08, 0)); } else if (a.id === 'odul') { if (a.eat[0] <= 0 && a.eat[1] <= 0 && u > .5) { treat(a.side); auto = .1; } } else if (a.id === 'oyna') { const s = a.side ? 1 : -1; a.to = V(s * (.55 + sin(u * 3.1) * .3) * k, .12, 1.05 + cos(u * 4.3) * .2); }
    else if (a.id === 'sev') { const i = a.fill[0] < 1 ? 0 : 1; stroke(i, dt * .8, head(i).add(V(sin(u * 5) * .25, .1, .4))); } else a.to = V(0, .02, .15);
  }
  function treat(i) { const a = act; if (!a || a.over != null || a.eat[0] > 0 || a.eat[1] > 0) return; if (i !== a.side) { voice(a.side, snd.mew); both()[a.side].swat(a.side ? 0 : 1, .8); tell('odulSira' + a.side); return; } a.eat[i] = 1.75; snd.pop(520); }
  function stroke(i, l, p) { const a = act, c = both()[i]; love[i] = .35; lastP = p; c.press = p; if (a?.id === 'sev' && a.over == null && a.fill[i] < 1) { const was = a.fill[i]; a.fill[i] = min(1, was + l * .42); gain(a.fill[i] - was); if (was < 1 && a.fill[i] >= 1) { voice(i, snd.trill); mood(i); hearts(head(i).add(V(0, .6, .2)), 4); if (a.over == null) tell('sev' + (1 - i)); } } else if (!a) { c.sweet = .6; if (random() < l * .8) hearts(head(i).add(V(0, .6, .2)), 1); } }
  function ending(a, u, dt) {
    if (a.id === 'koku') { cloth.visible = false; nose(u, 2.4, info.lv ? .62 : .78); } else if (a.id === 'odul') { for (const i of [0, 1]) { face(i, .6); look(i); both()[i].licking = u < 1; } } else if (a.id === 'oyna') { for (const i of [0, 1]) look(i); } else if (a.id === 'sev') groomEach(u, 6); else sleepTogether(u, a);
    if (u > AFTER[a.id]) finish();
  }
  /* ---------- İki kedinin ortak hareketleri ---------- */
  // Burun buruna: karşılıklı yaklaşır, koklar, çekilirler.
  function nose(u, len, near = .62) { const k = sz(), set = once(); for (const i of [0, 1]) { const c = both()[i], s = i ? 1 : -1; if (set) go(i, s * near * k, .1, .8); if (!c.busy) { c.stay = true; c.heading = -s * 1.32; c.look = null; c.glance = [0, 0]; c.nod = u < len ? .1 + sin(t * 17 + i * 2) * .04 : 0; c.tu = info.lv ? 1 : .2; } } if (u > .7 && u < len) beat('burun', .42, () => snd.sniff()); }
  // Yalama: ev sahibi sokulur, misafirin başını yalar. Misafir gözlerini kapatıp başını eğer.
  function groomEach(u, len) {
    const k = sz(), [h, g] = both(); if (once()) { go(0, -.36 * k, -.02, .9); go(1, .5 * k, .14, .9); } if (!settled()) return; h.stay = g.stay = true; h.heading = 1.12; g.heading = -.12; g.lidTo = 1; g.nod = .3; g.tilt = .2; g.leanTo = -.7; const on = u < len - .6 && u % 2.6 < 2.1; h.look = null; h.glance = [0, -.1]; h.licking = on; h.lidTo = .9; h.nod = on ? .1 + sin(t * 6.5) * .09 : 0; h.tilt = -.12; if (on) beat('yala', .42, () => { snd.lick(); if (random() < .5) hearts(head(1).add(V(0, .6, .2)), 1); }); love = [.2, .2];
  }
  function sleepTogether(u, a) {
    const k = sz(), [h, g] = both(); if (once()) { h.hops = []; g.hops = []; h.goTo(-.56 * k, .12, .17, 1.1, true); g.goTo(.56 * k, .16, .17, 1.1, true); } h.look = g.look = null; if (!settled()) { a.over = a.t; return; } h.stay = g.stay = true; h.heading = .3; g.heading = -.3; if (u < 2) return; h.mode = g.mode = 'sleep'; h.leanTo = .5; g.leanTo = -.5; dark = u < AFTER.uyku - .8 ? .8 : 0; if (u > 2.6) beat('hor', 2.1, n => { snd.snore(); hooks.onZ?.(head(n % 2).add(V(.2, .4, .3))); }); love = [.3, .3];
  }
  const beats = {}; function beat(id, each, f) { const b = beats[id] ??= { at: -9, n: 0 }; if (t - b.at >= each) { b.at = t; f(b.n++); } }
  const SCENES = { kirp: [0, 4.2], burun: [1, 3.4], kafa: [2, 3.6], kovala: [2, 6], yala: [3, 6.6] };
  function choose() { const all = Object.keys(SCENES).filter(id => SCENES[id][0] <= info.lv && id !== choose.last && !(calm && id === 'kovala')); const id = all[random() * all.length | 0]; choose.last = id; scene = { id, t: 0 }; calmDown(); hooks.onScene?.(id); }
  function show(dt) {
    const m = scene, k = sz(), u = m.t, len = SCENES[m.id][1]; m.t += dt;
    if (m.id === 'kirp') for (const i of [0, 1]) { const c = both()[i]; face(i, FACE[info.lv]); look(i); c.lidTo = (u + i * .9) % 2.1 > 1 ? 1 : .1; }
    else if (m.id === 'burun') nose(u, 2.6); else if (m.id === 'yala') groomEach(u, 6);
    else if (m.id === 'kafa') { nose(u, 0, .5); if (settled()) for (const i of [0, 1]) { const c = both()[i], s = i ? 1 : -1; c.heading = -s * .85; c.lidTo = 1; c.tu = 1; c.leanTo = -s * (.9 + sin(u * 4) * .3); c.tilt = s * (.25 + sin(u * 4) * .1); } if (settled() && u > .8) { beat('kafa', 1, () => hearts(head(0).lerp(head(1), .5).add(V(0, .5, .2)), 1)); love = [.2, .2]; } }
    else if (once()) { for (const i of [0, 1]) for (let n = 1; n <= 9; n++) { const a = (i ? 0 : PI) + n * PI / 4; if (n < 9) go(i, cos(a) * 1.15 * k, sin(a) * .7, 3.1); } snd.trill(); } else if (settled() && u > 1) m.t = max(m.t, len);
    if (m.t > len && settled()) { scene = null; calmDown(); for (const i of [0, 1]) sit(i); wait = 5 + random() * 5; }
  }

  /* ---------- Kare ---------- */
  function tick(dt, night) {
    if (!guest) return; t += dt; open = ease(open, door, 5, dt); gate.rotation.y = open * 2.1; guest.tail.group.visible = open > .5; love = love.map(v => max(0, v - dt)); const h = H(); h.stay = true; for (const i of [0, 1]) { const c = both()[i]; if (i) for (const f of c.furs) f.press(love[1] > .05 && lastP && !auto ? c.press : null, .3); }
    guest.sweet = max(0, (guest.sweet ?? 0) - dt); guest.mood = guest.mode === 'sleep' ? 'sleep' : guest.sweet > 0 || love[1] > .05 ? 'happy' : 'normal';
    if (bye) { bye.t += dt; face(0, .7); if (!h.busy) look(0); if (!guest.busy || bye.t > 6) { if (bye.in === undefined) { bye.in = 0; door = 0; snd.bounce(.3); } guest.stay = true; guest.heading = -.22; guest.loaf = 1; if ((bye.in += dt) > .9) { const { done } = bye; bye = null; done(); return; } } }
    else if (stage === 'kutu') { if (!h.busy) { face(0, .85); look(0, -.3); h.tu = .3; h.nod = sin(t * 1.3) > .6 ? .2 : 0; } guest.look = h.headG.getWorldPosition(V()); guest.lidTo = .1; if (!calm) bag.rotation.z = sin(t * 22) * .012 * max(0, sin(t * 1.1) - .8) * 5; }
    else if (stage === 'cikiyor') { bag.rotation.z = 0; if (!h.busy) { face(0, .85); look(0); } if (door && guest.hops.length) turnCap = 1; if (turnCap && !guest.busy) { turnCap = 0; stage = 'hazir'; guest.root.position.y = 0; voice(1, snd.meow); tell('hazir'); } }
    else if (act) play(dt); else if (scene) show(dt); else if (stage === 'hazir') { wait -= dt; for (const i of [0, 1]) { const c = both()[i]; if (c.busy) continue; face(i, FACE[info.lv]); const pet = love[i] > .05; c.lidTo = pet ? 1 : null; c.leanTo = pet && lastP ? clamp((lastP.x - c.root.position.x) * 1.4, -1, 1) : 0; if (sin(t * .7 + i * 2) > -.2) look(i); else c.look = null; c.flick = info.lv ? 0 : .25; c.loaf = info.lv > 2 || (!info.lv && i) ? .9 : 0; } if (wait < 0 && settled() && !down) choose(); }
    guest.update(dt, night); const p = guest.root.position, q = guest.size * max(.2, 1 - p.y * .5); shade.position.set(p.x, .104, p.z + .05); shade.scale.setScalar(q); shade.visible = stage === 'hazir';
  }

  /* ---------- Parmak ---------- */
  const hit = ray => { let b = null; for (const i of [0, 1]) { const q = ray.intersectObjects(both()[i].skins(), false)[0]; if (q && (!b || q.distance < b.q.distance)) b = { i, q }; } return b; };
  function aim(ray) { const a = act, k = sz(), lim = V(1.7 * k, 0, 0).x; if (a.id === 'koku') { const p = onPlane(X, .95 * k); if (p) a.to = V(clamp(p.x, -lim, lim), clamp(p.y, .3, 2.3), .95 * k); } else if (a.id === 'oyna') { const p = onPlane(Y, .1); if (p) a.to = V(clamp(p.x, -lim, lim), .1, clamp(p.z, .6, 1.7)); } else if (a.id === 'uyku') { const p = onPlane(Y, .1); if (p) a.to = V(clamp(p.x, -lim, lim), .02, clamp(p.z, -.3, 2)); } }
  function press(ray) {
    if (!guest || bye) return false; down = true; moved = 0; lastP = null; press.at = null; if (act) { auto = null; if (act.over != null) return true; if (act.id === 'odul') { const h = hit(ray), p = onPlane(X, .5); if (h || p) treat(h ? h.i : p.x > 0 ? 1 : 0); } else aim(ray); return true; }
    if (stage === 'kutu') { const p = ray.intersectObjects([bag], true)[0] ?? hit(ray); if (!p) return false; unlock(); return true; }
    const h = hit(ray); if (!h) return false; press.at = h; if (h.i) guest.boing(.25); else H().boing(.25); return true;
  }
  function drag(ray) {
    if (!guest || !down) return; if (act && act.id !== 'sev') { if (act.over == null && act.id !== 'odul') aim(ray); return; } const h = hit(ray); if (!h) { press.at = null; return; } const was = press.at; press.at = h; if (!was || was.i !== h.i) return; const d = h.q.point.clone().sub(was.q.point), l = d.length(); moved += l; if (l < .015) { press.at = was; return; } stroke(h.i, min(l, .3), h.q.point.clone()); hooks.groom(both()[h.i], h.q, d); hooks.onPurr?.();
  }
  function release(tap) { if (!down) return; down = false; if (act) act.to = act.id === 'uyku' ? act.to : null; else if (tap && press.at && stage === 'hazir') { voice(press.at.i, random() < .5 ? snd.trill : snd.mew); mood(press.at.i); hearts(head(press.at.i).add(V(0, .6, .2)), 1); hooks.onTouch?.(); } }
  return {
    enter, leave, unlock, farewell, start, cancel, tick, down: press, drag, up: release, auto() { if (act) auto = .6; }, level(n) { if (info) info.lv = n; if (guest && stage === 'hazir' && !act && !scene && !bye) for (const i of [0, 1]) sit(i); },
    get act() { return act?.id ?? null; }, get stage() { return bye ? 'gidiyor' : stage; }, get dark() { return dark; }, get purr() { return max(...love) > .05 ? .6 : 0; }, get size() { return guest?.size ?? 0; }, get furs() { return guest?.furs ?? []; }, get id() { return info?.id ?? ''; }, get on() { return !!guest; }, get mid() { return V((H().root.position.x + guest.root.position.x) / 2, 0, (H().root.position.z + guest.root.position.z) / 2); },
    get doing() { const id = act ? act.over != null ? act.id : act.id === 'oyna' ? 'oyna' : '' : scene?.id ?? ''; return stage !== 'hazir' ? 'yanyana' : { koku: 'tanis', burun: 'tanis', oyna: 'yaris', kovala: 'yaris', sev: 'dostyala', yala: 'dostyala' }[id] ?? (H().mode === 'sleep' ? 'yumak' : 'yanyana'); },
  };
}
