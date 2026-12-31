// Üç boyutlu oda ve elle yapılan bakım. Oyun kurallarını bilmez; app.js'e yalnızca "bitti" der.
import * as T from './three.js';
import { Cat, Fur, LIGHT, QUALITY, clamp, ease, shiny } from './cat3d.js';
import * as snd from './sound.js';

const { sin, cos, PI, random, hypot, min, max, abs } = Math;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const THEMES = {
  sari: { wall: '#ffcf57', low: '#ffffff', floor: '#d99a5b', line: '#b97c43', rug: '#ef5a45', rug2: '#ffd9a0', trim: '#0f7c86' },
  deniz: { wall: '#93dcf0', low: '#f3fbfd', floor: '#ecd6a6', line: '#cfb27a', rug: '#1f8fb0', rug2: '#e9fbff', trim: '#ff8a72' },
  orman: { wall: '#bfe39a', low: '#f7f3e3', floor: '#a8744a', line: '#855735', rug: '#4f9c55', rug2: '#ffe9a8', trim: '#7b4fc9' },
};
THEMES.klinik = { wall: '#c5ecf0', low: '#ffffff', floor: '#dbe7ea', line: '#b9ccd2', rug: '#3bb58a', rug2: '#ffffff', trim: '#0f7c86' };
const std = (color, roughness = .75) => new T.MeshStandardMaterial({ color, roughness });
const put = (parent, geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };
const ball = (r, a = 24) => new T.SphereGeometry(r, a, Math.round(a * .7));
function box(w, h, d, r = .05) {
  r = min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001); const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y);
  const g = new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelThickness: r, bevelSize: r, bevelSegments: 4, curveSegments: 4 }); g.translate(0, 0, -d / 2 + r); return g;
}
function paper(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }

export function createStage(host, hooks) {
  const canvas = document.createElement('canvas'); canvas.id = 'stage3d'; canvas.setAttribute('aria-hidden', 'true');
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; host.append(canvas);
  const world = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 60), hemi = new T.HemisphereLight('#fffaf0', '#c98f5a', 2.1), sun = new T.DirectionalLight('#fff3dc', 2.6);
  sun.position.set(2.6, 5.5, 4.2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -3.4, right: 3.4, top: 3.6, bottom: -2, near: 1, far: 14 }); sun.shadow.bias = -.002; sun.shadow.normalBias = .03; sun.shadow.radius = 5; world.add(hemi, sun);

  /* ---------- Oda ---------- */
  const room = new T.Group(); world.add(room); let theme = '', rug, night = 0, wantNight = 0, skyMat, lampMat, wallMat, floorMat, lowMat, trimMat;
  function build() {
    wallMat = std('#fff', .95); lowMat = std('#fff', .7); trimMat = std('#fff', .5); floorMat = std('#fff', .55);
    put(room, new T.PlaneGeometry(34, 9), wallMat, 0, 4.5, -2.6, false); put(room, box(34, 1.25, .1, .02), lowMat, 0, .62, -2.55, false); put(room, box(34, .1, .2, .04), trimMat, 0, 1.27, -2.52, false); put(room, box(34, .2, .18, .04), trimMat, 0, .1, -2.5, false);
    for (let i = -14; i <= 14; i++) put(room, box(.035, .92, .04, .012), trimMat, i * .75 + .37, .7, -2.49, false);
    const fl = put(room, new T.PlaneGeometry(34, 14), floorMat, 0, 0, 1.5, false); fl.rotation.x = -PI / 2;
    const white = std('#ffffff', .5), wood = std('#c9803f', .6), dark = std('#173640', .5), red = std('#ef5a45', .5), green = std('#3bb58a', .8), sky = std('#8fdcf2', .4), yolk = std('#ffc53d', .4);
    // Pencere
    const win = new T.Group(); win.position.set(-1.2, 2.75, -2.5); room.add(win);
    skyMat = new T.MeshBasicMaterial({ map: paper(256, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7fd3f2'); g.addColorStop(1, '#e6f8ff'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; for (const [x, y, r] of [[70, 80, 22], [95, 72, 28], [122, 84, 20], [175, 140, 16], [196, 134, 22], [218, 144, 15]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.fillStyle = '#8cc96b'; c.beginPath(); c.ellipse(70, 268, 130, 60, 0, 0, 7); c.fill(); c.fillStyle = '#6fb457'; c.beginPath(); c.ellipse(210, 276, 120, 62, 0, 0, 7); c.fill(); }) });
    const pane = put(win, new T.PlaneGeometry(1.3, 1.5), skyMat, 0, 0, .02, false); pane.receiveShadow = false;
    for (const [w, h, x, y] of [[1.5, .12, 0, .78], [1.5, .12, 0, -.78], [.12, 1.6, -.69, 0], [.12, 1.6, .69, 0], [.06, 1.5, 0, 0], [1.3, .06, 0, .1]]) put(win, box(w, h, .12, .03), white, x, y, .06);
    put(win, box(1.7, .1, .34, .04), wood, 0, -.88, .17);
    const pot = put(win, new T.CylinderGeometry(.12, .09, .2, 20), red, -.45, -.73, .2); pot.castShadow = true; for (let i = 0; i < 7; i++) { const l = put(win, ball(.09, 12), green, -.45 + cos(i) * .09, -.55 + (i % 3) * .07, .2 + sin(i) * .08); l.scale.set(.6, 1.3, .6); l.rotation.z = cos(i) * -.6; }
    // Klinik panosu
    const board = new T.Group(); board.position.set(1.2, 2.85, -2.5); room.add(board); put(board, box(1.15, 1.35, .08, .05), wood, 0, 0, .04);
    put(board, new T.PlaneGeometry(1, 1.2), new T.MeshStandardMaterial({ roughness: .9, map: paper(250, 300, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#ef5a45'; c.fillRect(105, 40, 40, 120); c.fillRect(65, 80, 120, 40); c.strokeStyle = '#173640'; c.lineWidth = 8; c.lineCap = 'round'; for (const [y, a, b] of [[200, 45, 205], [228, 60, 190], [256, 80, 170]]) { c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.stroke(); } }) }), 0, 0, .09, false);
    // Geniş ekranda görünen köşeler: raflar, dolap, tırmalama ağacı
    for (const x of [-3.6, 3.7]) { put(room, box(1.9, .09, .4, .03), wood, x, 2.75, -2.3); }
    [['#0f7c86', .5], ['#ef5a45', .42], ['#ffc53d', .52], ['#7b4fc9', .45], ['#ffffff', .48]].forEach(([c, h], i) => put(room, box(.14, h, .3, .025), std(c), -4.3 + i * .17, 2.8 + h / 2, -2.3)); const globe = put(room, ball(.2), sky, -3.15, 3.05, -2.3); put(room, new T.TorusGeometry(.24, .02, 8, 30), yolk, -3.15, 3.05, -2.3).rotation.y = .5; globe.castShadow = true;
    for (const [x, c] of [[3.2, '#8fdcf2'], [3.6, '#ff9aa0'], [4, '#b7e28c']]) { put(room, new T.CylinderGeometry(.13, .13, .32, 20), std(c, .25), x, 2.96, -2.3); put(room, new T.CylinderGeometry(.14, .14, .07, 20), white, x, 3.15, -2.3); }
    const cab = new T.Group(); cab.position.set(-3.7, 0, -1.9); room.add(cab); put(cab, box(1.9, 1.5, .8, .08), white, 0, .8, 0); for (const d of [-1, 1]) { put(cab, box(.84, 1.2, .05, .05), sky, d * .46, .8, .41); put(cab, ball(.05, 14), yolk, d * .12, .85, .46); } put(cab, box(2, .1, .9, .04), wood, 0, 1.6, 0);
    const tree = new T.Group(); tree.position.set(3.5, 0, -1.6); room.add(tree); put(tree, box(1.5, .14, 1.1, .06), wood, 0, .07, 0); put(tree, new T.CylinderGeometry(.13, .13, 2.1, 20), std('#ead2a0', .95), 0, 1.15, 0); for (let i = 0; i < 24; i++) put(tree, new T.TorusGeometry(.133, .02, 6, 20), std('#d9b873', .95), 0, .2 + i * .085, 0, false).rotation.x = PI / 2; put(tree, box(1.2, .16, .9, .08), red, 0, 2.25, 0); lampMat = std('#ffe9b0', .4);
    const cord = put(tree, new T.CylinderGeometry(.008, .008, .7, 6), dark, .5, 1.85, .3); cord.castShadow = false; put(tree, ball(.09, 16), yolk, .5, 1.45, .3);
    // Kedi yatağı kenarda durur
    skin('sari');
  }
  function skin(id) {
    if (id === theme) return; theme = id; const k = THEMES[id];
    wallMat.map?.dispose(); wallMat.map = paper(256, 256, (c, w, h) => { c.fillStyle = k.wall; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.2)'; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const cx = 64 + x * 128, cy = 64 + y * 128; if (id === 'deniz') { c.beginPath(); c.arc(cx, cy, 26, PI, 0); c.arc(cx + 13, cy, 13, 0, PI); c.arc(cx - 13, cy, 13, 0, PI); c.fill(); } else if (id === 'klinik') { c.fillRect(cx - 7, cy - 20, 14, 40); c.fillRect(cx - 20, cy - 7, 40, 14); } else if (id === 'orman') { for (const d of [-1, 1]) { c.beginPath(); c.ellipse(cx + d * 13, cy, 9, 24, d * .5, 0, 7); c.fill(); } } else { c.beginPath(); c.ellipse(cx, cy + 9, 15, 12, 0, 0, 7); c.fill(); for (const [a, b] of [[-19, -4], [-7, -14], [7, -14], [19, -4]]) { c.beginPath(); c.ellipse(cx + a, cy + b, 6, 8, 0, 0, 7); c.fill(); } } } }); wallMat.map.wrapS = wallMat.map.wrapT = T.RepeatWrapping; wallMat.map.repeat.set(19, 5); wallMat.needsUpdate = true;
    floorMat.map?.dispose(); floorMat.map = paper(512, 512, (c, w, h) => { c.fillStyle = k.floor; c.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) { for (let i = 0; i < 14; i++) { c.strokeStyle = `rgba(90,50,20,${.03 + random() * .05})`; c.lineWidth = 1 + random() * 2; const y = r * 128 + random() * 128; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(170, y + random() * 10 - 5, 340, y + random() * 10 - 5, 512, y); c.stroke(); } c.fillStyle = k.line; c.fillRect(0, r * 128, w, 4); c.fillRect((r % 2) * 256 + 60, r * 128, 4, 128); } }); floorMat.map.wrapS = floorMat.map.wrapT = T.RepeatWrapping; floorMat.map.repeat.set(9, 5); floorMat.needsUpdate = true;
    lowMat.color.set(k.low); trimMat.color.set(k.trim);
    if (rug) { rug.group.removeFromParent(); rug.dispose(); }
    const pos = [], nor = [], idx = [], N = 14, M = 72; for (let i = 0; i <= N; i++) for (let j = 0; j < M; j++) { const a = j / M * 2 * PI, r = i / N * 1.85; pos.push(cos(a) * r, .012, sin(a) * r * .82); nor.push(0, 1, 0); }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; idx.push(a, b, a + M, b, b + M, a + M); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx);
    const c1 = new T.Color(k.rug), c2 = new T.Color(k.rug2); rug = new Fur(g, (x, y, z) => { const r = hypot(x, z / .82) / 1.85; return { c: r > .72 && r < .84 ? c2 : c1, len: .085, comb: [sin(x * 7 + z * 3), 0, cos(z * 8 - x * 2)] }; }, { dense: 22, shells: .5 }); rug.skin.castShadow = false; rug.group.position.set(0, 0, .35); room.add(rug.group);
    // Halıya düşen yumuşak gölge
  }
  build();

  /* ---------- Dükkândan alınan ev eşyaları: ilk görüldüğünde kurulur ---------- */
  const HOME = {}, fish = []; let lamp = null, hung = '';
  const MAKE = {
    minder(g) { g.position.set(-1.42, 0, -1.35); g.rotation.y = .3; const r = put(g, new T.TorusGeometry(.5, .17, 16, 40), std('#7b4fc9', .9), 0, .17, 0); r.rotation.x = PI / 2; const c = put(g, ball(.48, 28), std('#ffe3ea', .95), 0, .12, 0); c.scale.y = .28; const k = put(g, ball(.2, 20), std('#ffc53d', .9), -.2, .3, -.12); k.scale.set(1.3, .55, .9); k.rotation.z = .3; },
    bayrak(g) { g.position.set(0, 1.3, -2.36); const at = x => -.16 * abs(sin(x / 2.1 * PI)), pts = []; for (let i = 0; i <= 20; i++) { const x = -2.1 + i * .21; pts.push(V(x, at(x), 0)); } put(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .012, 6), std('#ffffff'), 0, 0, 0, false); for (let i = 0; i < 11; i++) { const x = -1.9 + i * .38, m = put(g, new T.CircleGeometry(.17, 3), new T.MeshStandardMaterial({ color: ['#ef5a45', '#ffffff', '#0f7c86', '#ff9aa0', '#7b4fc9'][i % 5], side: T.DoubleSide, roughness: .8 }), x, at(x) - .09, .02); m.rotation.z = -PI / 2 + x * .1; } },
    tirmalama(g) { g.position.set(1.5, 0, -1.5); const w = std('#c9803f', .6), rope = std('#ead2a0', .95), l = std('#d9b873', .95); put(g, box(.9, .12, .8, .05), w, 0, .06, 0); put(g, new T.CylinderGeometry(.13, .13, 1.5, 20), rope, 0, .85, 0); for (let i = 0; i < 17; i++) put(g, new T.TorusGeometry(.133, .018, 6, 20), l, 0, .18 + i * .085, 0, false).rotation.x = PI / 2; put(g, box(.72, .14, .62, .07), std('#3bb58a', .9), 0, 1.66, 0); put(g, new T.CylinderGeometry(.007, .007, .5, 5), std('#22343c'), -.26, 1.36, .24, false); put(g, ball(.08, 16), std('#ef5a45', .6), -.26, 1.08, .24); },
    akvaryum(g) { g.position.set(-1.12, 1.33, -2.24); g.scale.setScalar(.78); put(g, box(1.02, .09, .46, .03), std('#c9803f', .6), 0, -.03, 0); put(g, box(.84, .52, .34, .03), new T.MeshStandardMaterial({ color: '#8fe4fa', transparent: true, opacity: .55, roughness: .08, emissive: '#2f9fc4', emissiveIntensity: .55 }), 0, .28, 0); put(g, box(.86, .06, .36, .02), std('#173640', .4), 0, .56, 0); put(g, box(.8, .06, .3, .02), std('#ffe3a1', .95), 0, .05, 0); for (const [x, h] of [[-.3, .3], [.31, .22], [.24, .34]]) { const p = put(g, ball(.045, 10), std('#3bb58a', .8), x, .06 + h / 2, -.04); p.scale.set(.6, h * 11, .5); } [['#ef5a45', 1], ['#ffc53d', -.7]].forEach(([c, v], i) => { const f = new T.Group(); g.add(f); put(f, ball(.065, 14), std(c, .4)).scale.set(1.35, .85, .5); const t = put(f, new T.ConeGeometry(.055, .09, 4), std(c, .4), -.11, 0, 0); t.rotation.z = -PI / 2; f.userData = { v, y: .22 + i * .15 }; fish.push(f); }); },
    fener(g) { g.position.set(1.12, 2.5, -1.7); g.scale.setScalar(.8); put(g, new T.CylinderGeometry(.008, .008, 2.2, 5), std('#22343c'), 0, 1.25, 0, false); const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI + PI / 2, r = i % 2 ? .13 : .29; s[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } lamp = std('#ffd86b', .35); lamp.emissive.set('#ffb52e'); put(g, new T.ExtrudeGeometry(s, { depth: .08, bevelSize: .035, bevelThickness: .035, bevelSegments: 3 }), lamp, 0, 0, -.04); },
  };
  function furnish(list) { for (const id in MAKE) { const on = list.includes(id); if (on && !HOME[id]) { MAKE[id](HOME[id] = new T.Group()); room.add(HOME[id]); } if (HOME[id]) HOME[id].visible = on; } }
  const blobTex = paper(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 6, 64, 64, 62); g.addColorStop(0, 'rgba(40,15,10,.6)'); g.addColorStop(1, 'rgba(40,15,10,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const blob = new T.Mesh(new T.PlaneGeometry(2.3, 1.9), new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); blob.rotation.x = -PI / 2; blob.position.y = .105; blob.renderOrder = 2; world.add(blob);

  /* ---------- Parçacıklar ---------- */
  const bits = [], heartShape = new T.Shape(); heartShape.moveTo(0, -.09); heartShape.bezierCurveTo(-.16, .02, -.1, .13, 0, .06); heartShape.bezierCurveTo(.1, .13, .16, .02, 0, -.09);
  const GEO = { heart: new T.ExtrudeGeometry(heartShape, { depth: .03, bevelSize: .015, bevelThickness: .015, bevelSegments: 3 }), dot: ball(.03, 10), tuft: new T.TorusGeometry(.055, .02, 5, 12, 4.2), star: new T.ConeGeometry(.05, .1, 4), chip: new T.CircleGeometry(.09, 5), nugget: new T.CylinderGeometry(.045, .045, .03, 10) };
  function bit(kind, color, at, vel, { life = 1, grav = -5, scale = 1, spin = 6, floor = -9 } = {}) {
    if (bits.length > 90) return; const m = new T.Mesh(GEO[kind], new T.MeshStandardMaterial({ color, roughness: .5, transparent: true, side: kind === 'chip' ? T.DoubleSide : 0 })); m.position.copy(at); m.rotation.set(random() * 3, random() * 3, kind === 'heart' ? 0 : random() * 3); if (kind === 'heart') m.rotation.x = m.rotation.y = 0; m.scale.setScalar(scale); world.add(m); bits.push({ m, vel, life, age: 0, grav, spin: kind === 'heart' ? 0 : spin, floor, scale }); return m;
  }
  const hearts = (at, n = 1) => { for (let i = 0; i < n; i++) bit('heart', ['#ff5d6c', '#ff8d9b', '#ef5a45'][i % 3], at.clone().add(V((random() - .5) * .4, random() * .2, .2)), V((random() - .5) * .5, .9 + random() * .4, .2), { life: 1.3, grav: -.2, scale: .9 + random() * .5 }); };
  const sparkle = (at, n = 12) => { for (let i = 0; i < n; i++) bit('star', ['#ffc53d', '#fff3c4', '#ff9aa0', '#8fdcf2'][i % 4], at.clone(), V((random() - .5) * 3.2, 1 + random() * 2.4, random() * 1.6), { life: 1.1, grav: -3 }); };
  const burst = (at, colors, n, kind = 'dot') => { for (let i = 0; i < n; i++) bit(kind, colors[i % colors.length], at.clone(), V((random() - .5) * 1.8, .6 + random() * 1.6, (random() - .5) * 1.6), { life: .9, floor: .1 }); };

  /* ---------- Yumurta ---------- */
  const eggAt = v => { const y = -cos(v * PI), r = sin(v * PI) * (.78 - .13 * y); return [r, y * .98 + .98]; };
  const eggG = new T.Group(); eggG.position.set(0, .3, .2); eggG.visible = false; world.add(eggG); const eggIn = new T.Group(); eggG.add(eggIn);
  let eggWarm = -1; const eggCan = document.createElement('canvas'); eggCan.width = 1024; eggCan.height = 512; const eggTex = new T.CanvasTexture(eggCan); eggTex.colorSpace = T.SRGBColorSpace;
  put(eggIn, new T.LatheGeometry(Array.from({ length: 41 }, (_, i) => { const [r, y] = eggAt(i / 40); return new T.Vector2(max(.0001, r), y); }), 56), new T.MeshStandardMaterial({ map: eggTex, roughness: .32 })).rotation.y = PI;
  const nest = new T.Group(); world.add(nest); nest.position.set(0, 0, .2); for (let i = 0; i < 90; i++) { const a = random() * 7, r = .66 + random() * .28, s = put(nest, new T.CylinderGeometry(.018, .024, .55 + random() * .4, 5), std(['#d9a25a', '#c48842', '#e8bd7a'][i % 3], .9), cos(a) * r, .14 + random() * .26, sin(a) * r); s.rotation.set(PI / 2 + (random() - .5) * .5, 0, a + (random() - .5) * .7); s.castShadow = i % 3 === 0; }
  function paintEgg(w) {
    const n = Math.floor(w / 9); if (n === eggWarm) return; eggWarm = n; const c = eggCan.getContext('2d'); c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 1024, 512); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    c.fillStyle = '#ef5a45'; for (let i = 0; i < 26; i++) { const x = rnd() * 1024, y = 90 + rnd() * 330, r = 12 + rnd() * 26; for (const o of [-1024, 0, 1024]) { c.beginPath(); c.ellipse(x + o, y, r, r * 1.15, 0, 0, 7); c.fill(); } }
    c.strokeStyle = '#3a2a22'; c.lineCap = c.lineJoin = 'round'; for (let k = 0; k < n; k++) { let x = 512 + (rnd() - .5) * 230, y = 190 + (rnd() - .5) * 190; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); const a = rnd() * 6; for (let i = 0; i < 4; i++) { x += cos(a) * 24 + (rnd() - .5) * 34; y += sin(a) * 20 + (rnd() - .5) * 34; c.lineTo(x, y); } c.stroke(); }
    eggTex.needsUpdate = true;
  }
  const shellG = new T.Group(); shellG.visible = false; world.add(shellG); shellG.position.set(0, .06, .28);
  { const pos = [], idx = [], M = 64, N = 14; for (let i = 0; i <= N; i++) for (let j = 0; j < M; j++) { const a = j / M * 2 * PI, zig = .37 + (abs((j / M * 11) % 1 - .5) - .25) * .13, [r, y] = eggAt(.001 + zig * i / N); pos.push(cos(a) * r * 1.12, y * 1.1, sin(a) * r * 1.12); } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; idx.push(a, a + M, b, b, a + M, b + M); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); put(shellG, g, new T.MeshStandardMaterial({ color: '#fffaf0', roughness: .4, side: T.DoubleSide })).receiveShadow = false; for (const [a, y, s] of [[1.2, .4, .09], [1.75, .26, .07], [2.3, .45, .1], [.6, .3, .08]]) { const q = 1 - y / 1.078, r = 1.12 * Math.sqrt(1 - q * q) * (.78 + .13 * q), d = put(shellG, ball(s, 16), std('#ef5a45', .4), cos(a) * r, y, sin(a) * r, false); d.receiveShadow = false; d.scale.z = .16; d.lookAt(shellG.position.clone().add(V(cos(a) * 3, y - (1.08 - y) * 2, sin(a) * 3))); } }

  /* ---------- Kum kabı ---------- */
  const tray = new T.Group(); world.add(tray); put(tray, box(1.15, .3, .8, .09), std('#0f7c86', .4), 0, .15, 0); const sand = put(tray, box(1, .06, .65, .03), new T.MeshStandardMaterial({ roughness: 1, map: paper(128, 128, (c) => { c.fillStyle = '#efdcae'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 900; i++) { c.fillStyle = ['#d9c186', '#fff3d0', '#c9ae73'][i % 3]; c.fillRect(random() * 128, random() * 128, 2, 2); } }) }), 0, .29, 0); sand.castShadow = false; const sandM = std('#dcc083', 1);
  const poops = [[-.26, .06], [.24, -.08], [.02, .16]].map(([x, z]) => { const g = new T.Group(), m = std('#7a4a28', .45); g.position.set(x, .31, z); [[.12, .035], [.09, .11], [.06, .175], [.032, .23]].forEach(([r, y], i) => { const b = put(g, new T.TorusGeometry(r * .62, r * .55, 10, 20), m, i % 2 * .012, y, 0); b.rotation.x = PI / 2; }); put(g, new T.ConeGeometry(.03, .08, 10), m, .01, .285, 0); g.visible = false; tray.add(g); return g; }); let stinkT = 0;
  const pees = [[-.36, -.17], [.36, .17], [.03, -.2]].map(([x, z]) => { const g = new T.Group(), m = std('#b98a3a', .85); g.position.set(x, .33, z); for (const [a, b, r] of [[0, 0, .12], [.1, .03, .085], [-.1, .02, .09], [.01, -.06, .08]]) put(g, ball(r, 14), m, a, .02, b).scale.y = .7; const wet = put(g, new T.CircleGeometry(.24, 24), std('#d39a2c', .3), 0, .004, 0, false); wet.rotation.x = -PI / 2; g.userData.wet = wet; g.visible = false; tray.add(g); return g; });
  const dirt = [...pees, ...poops]; // kürek sondan başlar: önce kaka
  for (const g of dirt) { const m = put(tray, ball(.17, 18), sandM, g.position.x, .3, g.position.z + .03); m.visible = false; Object.assign(g.userData, { mound: m, y: g.position.y }); }
  let shown = { poops: 0, pees: 0 }, lastKind = 'poops', fresh = true;
  const openOne = () => { const k = shown[lastKind] ? lastKind : shown.poops ? 'poops' : 'pees'; return state.bare || loo ? (k === 'poops' ? poops : pees)[shown[k] - 1] : null; };
  // k: 1 kumla örtülü, 0 açıkta
  function bury(g, k) { const u = g.userData; g.position.y = u.y - k * (u.wet ? .05 : .13); if (u.wet) u.wet.visible = k < .6; u.mound.visible = g.visible && k > .02; u.mound.scale.set(.5 + k * .5, .1 + k * (u.wet ? .28 : .5), .5 + k * .4); }
  function drawDirt(k = 0) { const open = openOne(); poops.forEach((g, i) => { g.visible = i < shown.poops; }); pees.forEach((g, i) => { g.visible = i < shown.pees; }); for (const g of dirt) { g.scale.setScalar(1); bury(g, g === open ? k : 1); } }

  /* ---------- Mama kabı ---------- */
  const bowl = new T.Group(); world.add(bowl); bowl.visible = false; put(bowl, new T.LatheGeometry([[.001, 0], [.36, 0], [.4, .03], [.36, .2], [.33, .21], [.3, .19], [.27, .07], [.001, .05]].map(p => new T.Vector2(...p)), 40), std('#ef5a45', .25)); const food = put(bowl, new T.CylinderGeometry(.29, .26, .06, 32), std('#a8652f', .8), 0, .1, 0); const kib = new T.Group(); food.add(kib); let foodLevel = 0, foodKind = 'kuru';
  const FOOD = { kuru: ['#b06a32', '#d08a45', '#8f5226'], yas: ['#c7815a', '#dd9c72', '#a96242'], tavuk: ['#f4d09a', '#ffe3b8', '#e5b777'], sut: ['#ffffff', '#ffffff', '#f3f8ff'], su: ['#8fdcf2', '#c9f1fb', '#63c4e6'] }, liquid = k => k === 'sut' || k === 'su';
  function fillBowl(kind) {
    foodKind = kind; const c = FOOD[kind]; food.material.color.set(c[2]); food.material.roughness = liquid(kind) ? .12 : .8; kib.clear(); if (liquid(kind)) { food.material.color.set(kind === 'su' ? '#7fd3ee' : '#ffffff'); return; }
    for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i / 46) * .25, m = put(kib, kind === 'kuru' ? GEO.nugget : GEO.dot, std(c[i % 3], .6), cos(a) * r, .035 + (1 - r * 3.4) * .06 + random() * .015, sin(a) * r); m.rotation.set(random() * 2, random() * 3, random() * 2); if (kind !== 'kuru') m.scale.setScalar(kind === 'yas' ? 1.7 : 1.9); }
  }
  const setFood = v => { foodLevel = clamp(v); food.visible = v > .02; food.position.y = .06 + v * .09; food.scale.set(.72 + v * .28, 1, .72 + v * .28); };

  /* ---------- Aletler ---------- */
  const TOOL = {}; const tool = (id, make) => { const g = new T.Group(); make(g); g.visible = false; g.traverse(o => { o.castShadow = true; }); world.add(g); TOOL[id] = g; };
  const steel = new T.MeshStandardMaterial({ color: '#dfe7ea', roughness: .22, metalness: .55 }), yolk = std('#ffc53d', .35), red = std('#ef5a45', .35), teal = std('#0f7c86', .35), white = std('#ffffff', .35), ink = std('#22343c', .5);
  tool('brush', g => { // Geniş tarak: dişleri aşağı ve tüye doğru bakar
    put(g, box(.74, .16, .1, .05), yolk, 0, .15, .2); put(g, box(.66, .035, .115, .015), std('#d98a12', .4), 0, .15, .2); const h = put(g, box(.15, .5, .09, .045), yolk, .27, .43, .24); h.rotation.set(.18, 0, -.42);
    for (let i = 0; i < 13; i++) { const t = put(g, new T.CylinderGeometry(.015, .008, .24, 8), white, -.32 + i * .0533, -.03, .13); t.rotation.x = .55; } });
  tool('scoop', g => { const s = put(g, new T.LatheGeometry([[.001, 0], [.2, .02], [.25, .13], [.235, .13], [.19, .035], [.001, .015]].map(p => new T.Vector2(...p)), 28), red); s.scale.z = .85; const h = put(g, new T.CylinderGeometry(.035, .045, .7, 14), red, .42, .3, .12); h.rotation.z = -.95; });
  tool('cover', g => { const h = put(g, new T.CylinderGeometry(.03, .04, .75, 14), yolk, .12, .42, .16); h.rotation.set(.3, 0, -.3); put(g, box(.42, .07, .07, .03), red, 0, .1, 0); for (let i = 0; i < 6; i++) put(g, new T.CylinderGeometry(.016, .011, .13, 8), red, -.17 + i * .068, .03, 0); });
  tool('dis', g => { put(g, box(.62, .06, .07, .03), std('#4aa3e0', .35), .36, 0, .2).rotation.z = -.12; put(g, box(.2, .05, .075, .02), white, 0, .045, .2); for (let i = 0; i < 5; i++) put(g, box(.022, .1, .06, .008), std(i % 2 ? '#8fdcf2' : '#ffffff', .6), -.07 + i * .035, .1, .2); });
  tool('tirnak', g => { for (const d of [-1, 1]) { const b = put(g, box(.045, .24, .04, .015), steel, d * .035, .06, .16); b.rotation.z = d * .22; const h = put(g, new T.TorusGeometry(.085, .026, 10, 24), yolk, d * .11, -.2, .16); h.scale.y = 1.3; const s = put(g, box(.04, .16, .04, .015), yolk, d * .06, -.07, .16); s.rotation.z = d * -.35; } });
  tool('odul', g => { const m = std('#e9a24a', .7); put(g, ball(.085, 18), m, 0, 0, .25).scale.set(1.4, .85, .5); const t = put(g, new T.ConeGeometry(.07, .12, 4), m, -.14, 0, .25); t.rotation.z = -PI / 2; t.scale.z = .5; put(g, ball(.014, 8), ink, .07, .02, .295); });
  tool('su', g => { put(g, new T.CylinderGeometry(.17, .15, .42, 24), new T.MeshStandardMaterial({ color: '#bfeefa', roughness: .12, transparent: true, opacity: .7 }), .15, .24, 0); put(g, new T.CylinderGeometry(.145, .135, .28, 24), std('#63c4e6', .2), .15, .18, 0); put(g, new T.TorusGeometry(.12, .028, 10, 26), white, .35, .25, 0); put(g, new T.CylinderGeometry(.176, .172, .04, 24), white, .15, .45, 0); });
  tool('stetoskop', g => { const d = put(g, new T.CylinderGeometry(.13, .13, .06, 30), steel, 0, 0, .06); d.rotation.x = PI / 2; const d2 = put(g, new T.CylinderGeometry(.09, .11, .05, 30), teal, 0, 0, .11); d2.rotation.x = PI / 2; put(g, new T.TubeGeometry(new T.CatmullRomCurve3([V(0, 0, .13), V(.1, -.12, .3), V(.4, -.5, .5), V(.6, -1.2, .7), V(.5, -2, .9)]), 30, .028, 10), teal); });
  tool('termometre', g => { const b = put(g, box(.13, .5, .1, .05), white, .12, -.24, .14); b.rotation.z = .45; const s = put(g, box(.08, .16, .02, .01), std('#9be0c3', .3), .15, -.29, .195); s.rotation.z = .45; const t = put(g, new T.CylinderGeometry(.028, .02, .16, 12), steel, -.01, .03, .12); t.rotation.z = .45; });
  tool('buyutec', g => { put(g, new T.TorusGeometry(.27, .035, 14, 40), yolk, 0, 0, .28); const l = put(g, new T.CircleGeometry(.26, 36), new T.MeshStandardMaterial({ color: '#d9f4ff', transparent: true, opacity: .28, roughness: .05 }), 0, 0, .28, false); l.renderOrder = 5; const h = put(g, new T.CylinderGeometry(.045, .055, .5, 14), ink, .34, -.4, .3); h.rotation.z = .7; });
  tool('el', g => { const m = std('#ffd3b0', .6); const p = put(g, ball(.14), m, 0, -.06, .14); p.scale.set(1, 1.05, .5); for (let i = 0; i < 4; i++) { const f = put(g, ball(.045, 14), m, -.1 + i * .066, .1 + (i === 1 || i === 2 ? .03 : 0), .1); f.scale.set(1, 2.1, .9); } const t = put(g, ball(.045, 14), m, .15, -.05, .12); t.scale.set(1, 1.9, .9); t.rotation.z = -.8; const c = put(g, new T.CylinderGeometry(.1, .13, .3, 20), teal, .04, -.32, .17); c.rotation.z = .1; });
  tool('asi', g => { const b = put(g, new T.CylinderGeometry(.06, .06, .36, 18), new T.MeshStandardMaterial({ color: '#bfeefa', roughness: .15, transparent: true, opacity: .75 }), .16, .16, .22); b.rotation.z = -.78; const n = put(g, new T.CylinderGeometry(.008, .003, .16, 8), steel, -.03, -.03, .2); n.rotation.z = -.78; const p = put(g, new T.CylinderGeometry(.03, .03, .22, 12), white, .34, .34, .22); p.rotation.z = -.78; const c = put(g, new T.CylinderGeometry(.075, .075, .03, 18), red, .42, .42, .22); c.rotation.z = -.78; });
  tool('kuru', g => { put(g, box(.5, .66, .24, .06), teal, .2, .3, 0); put(g, box(.52, .1, .26, .04), yolk, .2, .62, 0); put(g, ball(.13), yolk, .2, .3, .1).scale.z = .35; }); tool('yas', g => { put(g, new T.CylinderGeometry(.24, .24, .2, 30), std('#3bb58a', .3), .2, .16, 0); put(g, new T.CylinderGeometry(.245, .245, .03, 30), steel, .2, .27, 0); });
  tool('tavuk', g => { const p = put(g, new T.CylinderGeometry(.32, .24, .06, 30), white, .15, .1, 0); p.castShadow = true; for (let i = 0; i < 5; i++) put(g, ball(.09, 14), std('#f4d09a', .7), .15 + cos(i * 1.3) * .12, .18, sin(i * 1.3) * .1); }); tool('sut', g => { put(g, new T.CylinderGeometry(.14, .16, .42, 24), white, .15, .2, 0); put(g, new T.CylinderGeometry(.08, .14, .14, 24), white, .15, .47, 0); put(g, new T.CylinderGeometry(.085, .085, .05, 24), std('#4aa3e0', .3), .15, .56, 0); put(g, new T.CylinderGeometry(.163, .165, .13, 24), std('#8fdcf2', .4), .15, .2, 0); });
  tool('top', g => { put(g, ball(.2, 30), std('#ef5a45', .85)); for (let i = 0; i < 9; i++) { const r = put(g, new T.TorusGeometry(.197, .013, 8, 40), std(i % 2 ? '#ff8a72' : '#d9432f', .85), 0, 0, 0); r.rotation.set(i * .7, i * 1.1, 0); } });
  tool('fare', g => { const m = std('#a8b4bd', .85), b = put(g, ball(.17), m, 0, .12, 0); b.scale.set(.85, .8, 1.35); for (const d of [-1, 1]) { const e = put(g, ball(.07, 16), std('#ff9aa0', .7), d * .1, .24, .1); e.scale.z = .4; put(g, ball(.018, 10), ink, d * .06, .16, .21); } put(g, ball(.024, 10), std('#ff7f88'), 0, .12, .24); put(g, new T.TubeGeometry(new T.CatmullRomCurve3([V(0, .1, -.2), V(.08, .06, -.36), V(-.05, .06, -.5), V(.06, .08, -.62)]), 16, .014, 6), std('#ff9aa0')); });
  const feather = new T.Group(); tool('olta', g => { const r = put(g, new T.CylinderGeometry(.018, .03, 1.9, 10), std('#c9803f', .5), .85, 1.35, .3); r.rotation.z = -.75; const s = put(g, new T.CylinderGeometry(.006, .006, .62, 5), white, .06, .36, .15); s.rotation.z = -.28; s.rotation.x = -.2; g.add(feather); ['#ef5a45', '#ffc53d', '#0f7c86', '#7b4fc9', '#ff9aa0'].forEach((c, i) => { const f = put(feather, ball(.07, 16), std(c, .8), cos(i * 1.26) * .06, -.12, sin(i * 1.26) * .06); f.scale.set(.75, 2.4, .35); f.rotation.set(sin(i * 1.26) * .45, i * 1.26, cos(i * 1.26) * .45); }); put(feather, ball(.055, 14), yolk); });
  const ring = put(world, new T.TorusGeometry(.2, .018, 10, 44), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false }), 0, 0, 0, false); ring.renderOrder = 9; ring.visible = false;

  /* ---------- Kedi ---------- */
  let cat = null, phase = '', state = {}, moodUntil = 0, moodNow = 'normal', stage = 'yavru';
  const S = { yavru: .8, genc: .91, yetiskin: 1 }, size = () => S[stage] ?? 1;
  const spot = { chest: V(0, .86, .62), belly: V(0, .5, .6), brow: V(0, 1.86, .62), cheek: V(.42, 1.5, .5), back: V(.42, .75, .3) };
  const at = name => spot[name].clone().multiplyScalar(cat?.size ?? 1).add(cat ? cat.root.position : V());
  const headPos = () => cat.headG.getWorldPosition(V());

  function set(next) {
    const was = phase, moved = !!state.clinic !== !!next.clinic || state.who !== next.who; state = next; phase = next.phase; skin(next.theme); wantNight = next.asleep ? 1 : 0;
    eggG.visible = phase === 'egg'; nest.visible = phase === 'egg'; shellG.visible = phase === 'naming'; tray.visible = phase === 'home' && !next.clinic; furnish(phase === 'home' && !next.clinic ? next.home ?? [] : []);
    if (phase === 'egg') { paintEgg(next.warmth); if (cat) { cat.dispose(); cat = null; } blob.visible = true; return; }
    if (loo && (next.clinic || next.asleep || phase !== 'home')) endLoo();
    stage = phase === 'naming' ? 'yavru' : next.stage; const key = next.coat + stage;
    if (!cat || cat.key !== key) { endLoo(); const old = cat; cat?.dispose(); cat = new Cat({ coat: next.coat, stage }); world.add(cat.root); snd.setVoice({ yavru: 1.35, genc: 1.15, yetiskin: 1 }[stage]); cat.onLand = () => snd.bounce(.4); if (old && was === 'home' && moved) { if (!next.clinic && !next.asleep) { cat.root.position.set(-1.9, 0, .2); cat.goTo(0, 0); } } else if (old && was === 'home') { sparkle(headPos(), 24); cat.boing(1); } if (was === 'egg') { burst(V(0, 1, .5), ['#fffaf0', '#ffffff', '#ef5a45'], 26, 'chip'); snd.crack(); cat.boing(1.2); } }
    cat.root.position.z = phase === 'naming' ? .28 : cat.root.position.z; if (phase === 'naming') cat.root.position.y = .1;
    cat.dress({ ill: next.ill, look: next.look, mess: clamp(.12 + next.tangle / 9, 0, 1) }); for (const k of ['poops', 'pees']) if (fresh || was !== 'home' || moved || next.asleep || next[k] < shown[k]) shown[k] = next[k]; // artanı kedi kendisi yapar
    fresh = false; if (!loo && job?.kind !== 'scoop' && job?.kind !== 'cover') drawDirt();
    moodNow = next.mood; if (!eating) cat.mode = next.asleep ? 'sleep' : 'idle';
  }

  /* ---------- Bakım işleri ---------- */
  let job = null, eating = null, auto = null;
  /* ---------- Kum kabı: git, eşele, yap, ört, dön ---------- */
  let loo = null;
  const step = (name) => { loo.step = name; loo.t = loo.cool = 0; hooks.onLoo?.(); };
  const paw = amount => { loo.side = loo.side ? 0 : 1; cat.swat(loo.side, .5); snd.dig(); const p = tray.position.clone().add(V((loo.side ? .2 : -.2) * tray.scale.x, .34 * tray.scale.x, .3 * tray.scale.x)); for (let i = 0; i < amount; i++) bit('dot', ['#efdcae', '#d9c186', '#fff3d0'][i % 3], p.clone(), V((random() - .5) * 1.6, 1 + random() * 1.3, .3 + random() * .9), { life: .8, floor: .05, scale: .8 }); };
  function endLoo() { if (!loo) return; loo = null; shown = { poops: state.poops, pees: state.pees }; cat.squat = 0; cat.stay = false; cat.look = null; cat.hops = []; drawDirt(); if (state.asleep || state.clinic) cat.root.position.y = 0; cat.goTo(0, 0); }
  function looTick(dt) {
    if (!loo) {
      const kind = state.poops > shown.poops ? 'poops' : state.pees > shown.pees ? 'pees' : ''; if (!kind || phase !== 'home' || state.clinic || state.asleep || job || eating || paused || cat.busy || ptr.down) return;
      loo = { kind, side: 0 }; lastKind = kind; cat.goTo(tray.position.x, tray.position.z - .4 * tray.scale.x, .12 * tray.scale.x); return step('go');
    }
    const l = loo; l.t += dt; l.cool -= dt; if (l.step === 'go') { if (!cat.busy) { cat.stay = true; cat.heading = .25; step('dig'); } return; }
    if (l.step === 'leave') { if (!cat.busy) { loo = null; cat.boing(1); snd.trill(); hearts(headPos().add(V(0, .7, .2)), 2); drawDirt(); hooks.onLoo?.(); } return; }
    cat.look = tray.position.clone().add(V(.1, .1, 1)); cat.heading = .25;
    if (l.step === 'dig') { if (l.cool <= 0) { l.cool = .3; paw(6); } if (l.t > 1.5) step('squat'); }
    else if (l.step === 'squat') {
      cat.squat = 1; moodHold('happy', .3, true); if (l.t > .6 && l.t < 2.4 && l.cool <= 0) { if (l.kind === 'pees') { l.cool = .13; snd.pee(); } else { l.cool = .9; snd.plop(); cat.boing(.4); } }
      if (l.t > 2.9) { cat.squat = 0; shown[l.kind] = min(state[l.kind], shown[l.kind] + 1); drawDirt(); if (state.bare && shown.poops === state.poops && shown.pees === state.pees) { away(); } else step('cover'); }
    } else { const k = clamp(l.t / 1.9), g = openOne(); if (g) bury(g, k); if (l.cool <= 0) { l.cool = .28; paw(7); } if (k >= 1) away(); }
  }
  function away() { cat.stay = false; cat.look = null; cat.goTo(0, 0); step('leave'); }

  /* ---------- Numaralar: parmağın çizdiği yol okunur ---------- */
  // Yol, ekranın yarı boyunu 1 sayan noktalardır. done: parmak kalktı.
  function reads(trick, path, up) {
    const a = path[0], b = path.at(-1); if (!a) return false; const dx = b[0] - a[0], dy = b[1] - a[1]; let len = 0, turn = 0, swings = 0, edge = a[0], dir = 0, last = null, lo = a[1], hi = a[1], x0 = a[0], x1 = a[0];
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i], ux = x - path[i - 1][0], uy = y - path[i - 1][1]; len += hypot(ux, uy); lo = min(lo, y); hi = max(hi, y); x0 = min(x0, x); x1 = max(x1, x); const ang = Math.atan2(uy, ux); if (last !== null) turn += Math.atan2(sin(ang - last), cos(ang - last)); last = ang;
      if (dir >= 0 ? x > edge : x < edge) edge = x; if (abs(x - edge) > .09) { if (dir) swings++; dir = Math.sign(x - edge); edge = x; } else if (!dir && abs(x - a[0]) > .09) dir = Math.sign(x - a[0]);
    }
    if (trick === 'pati') return up && len < .07 && path.paw; if (trick === 'zipla') return dy > .26 && abs(dx) < dy * .8; if (trick === 'yat') return dy < -.26 && abs(dx) < -dy * .8;
    return trick === 'don' ? abs(turn) > 4.9 && len > .5 : swings >= 2 && hi - lo < max(.3, .6 * (x1 - x0));
  }
  // Yol gösterici: halka, yapılacak hareketi çizer
  function guide(trick, t) { const s = size(), k = t % 1.5 / 1.5, c = V(0, 1.05 * s, .95 * s); if (trick === 'pati') return c.add(V(.22 * s, -.72 * s, .1)); const e = min(1, k * 1.5); return c.add(trick === 'zipla' ? V(.75 * s, -.6 + e * 1.3, 0) : trick === 'yat' ? V(.75 * s, .7 - e * 1.3, 0) : trick === 'selam' ? V(sin(k * PI * 4) * .6, -.1, .1) : V(cos(k * PI * 2) * .75, sin(k * PI * 2) * .75, .1)); }
  const calls = kind => kind === 'egit' || kind === 'gosteri', wants = j => j.list ? j.list[j.i] : j.trick;
  function trace(x, y, first) { const j = job; if (!j || !calls(j.kind) || j.over) return; const p = [x * w / full, y]; if (first) { aim(x, y); const h = hitCat(), f = h?.object.userData.fur; j.path = [p]; j.path.paw = !!h && ![cat.head, cat.earL, cat.earR].includes(f); return; } if (!j.path) { if (j.wait2 <= 0 && !j.next) { j.path = [p]; j.path.more = true; } return; } if (hypot(p[0] - j.path.at(-1)[0], p[1] - j.path.at(-1)[1]) > .018) { j.path.push(p); if (j.wait2 <= 0 && reads(wants(j), j.path, false)) { j.path = null; good(); } } }
  function lift() { const j = job; if (!j || !calls(j.kind) || !j.path) return; const ok = j.wait2 <= 0 && reads(wants(j), j.path, true), tried = j.path.length > 4 || (ok === false && !j.path.more); j.path = null; if (ok) good(); else if (tried && j.wait2 <= 0 && !j.over) { cat.p.ear[random() * 2 | 0] = 1.4; cat.tilt = .3; j.tilt = .7; hooks.onCall?.({ miss: true, trick: wants(j) }); } }
  function good() {
    const j = job, id = wants(j); if (j.over || j.next || !id) return; cat.tilt = 0; cat.hops = []; cat.root.position.y = 0; cat.trick(id); snd.clicker(); moodHold('happy', 1.6, true); sparkle(headPos(), 10); j.wait2 = { zipla: 1, don: 1.25 }[id] ?? 1.7; j.idle = 0; if (id === 'zipla') snd.swish(); else snd.trill();
    if (j.kind === 'egit') { hooks.onCall?.({ good: true, trick: id }); progress(1); if (j.over) j.g.visible = false; return; }
    j.score++; hooks.onCall?.({ good: true, trick: id, score: j.score }); j.next = true;
  }
  function turnTick(dt) { // gösteri: sıradaki numara söylenir, süre dolarsa geçilir
    const j = job; j.wait2 -= dt; j.idle += dt; if (j.tilt > 0 && (j.tilt -= dt) <= 0) cat.tilt = 0;
    if (j.kind === 'gosteri' && !j.over) {
      if (j.next) { if (j.wait2 > 0) return; j.next = false; j.i++; if (j.i >= j.list.length) { j.over = true; hooks.onProgress(0); setTimeout(() => { if (job !== j) return; const { onDone } = j; cancel(); onDone?.(); }, 500); return; } j.path = null; j.left = j.time = max(3, 5 - j.i * .25); j.idle = 0; hooks.onCall?.({ call: true, trick: wants(j), n: j.i, score: j.score }); }
      j.left -= dt; hooks.onProgress(max(0, j.left / j.time)); if (j.left <= 0) { j.next = true; j.wait2 = .6; cat.tilt = .3; j.tilt = .5; snd.pop(260); hooks.onCall?.({ late: true, trick: wants(j), score: j.score }); return; }
    }
    if (auto && j.wait2 <= 0 && j.idle > .9 && !cat.busy) return good();
    const show = j.wait2 <= 0 && !j.path && j.idle > (j.kind === 'egit' ? .5 : 1.8); ring.visible = show; if (show) { ring.position.copy(guide(wants(j), j.idle)); ring.lookAt(cam.position); ring.scale.setScalar(wants(j) === 'pati' ? .9 + sin(j.t * 6) * .25 : .7); }
    if (!j.path) j.to = V(-.85 * size(), 1.35 * size() + sin(j.t * 2) * .05, .9); if (!cat.act) cat.look = j.pos;
  }
  const pawTip = i => { const a = cat.p.paw[i] * 1.75, s = cat.size; return cat.root.position.clone().add(V((i ? .19 : -.19) * s, (.77 - cos(a) * .7) * s, (.42 + sin(a) * .7) * s)); };
  const mouth = () => headPos().add(V(0, -.2, .58).multiplyScalar(cat.size * cat.headSize));

  const NEED = { egit: 3, gosteri: 99, dis: 3.2, tirnak: 6, cover: 3, brush: 7, pour: 1, exam: 1, scoop: 1, top: 3, fare: 4, olta: 5 };
  function start(kind, opt = {}) {
    endLoo(); shown = { poops: state.poops, pees: state.pees }; drawDirt(); cancel(); job = { kind, n: 0, need: opt.need ?? NEED[kind], tool: opt.tool ?? opt.food ?? kind, spot: opt.spot, at: null, wait2: .5, idle: 0, i: -1, score: 0, wait: kind === 'egit' ? 1300 : undefined, next: kind === 'gosteri', tilt: 0, path: null, vel: V(), last: null, t: 0, cool: .4, ...opt };
    const g = TOOL[job.tool]; g.visible = true; job.g = g; g.rotation.set(0, 0, 0); job.pos = kind === 'top' ? V(.75, .3, 1.35) : kind === 'pour' ? V(.95, 1.1, 1.15) : kind === 'scoop' || kind === 'cover' ? tray.position.clone().add(V(.55, .9, .4))   : V(min(.95, span * .72), 1, 1.35); g.position.copy(job.pos);
    if (kind === 'pour') { fillBowl(job.food); setFood(0); bowl.visible = true; cat.look = null; } if (kind === 'brush') { cat.mess = .9; for (const f of cat.furs) f.setMess(.9); } if (kind === 'top') { job.ball = { v: V(), held: false, idle: 0 }; }
    ring.visible = !!job.spot || kind === 'pour'; hooks.onProgress(0); snd.pop(420);
  }
  function cancel() { if (!job) return; job.g.visible = false; ring.visible = false; if (job.kind === 'pour' && !eating) bowl.visible = false; job = auto = null; if (cat) { cat.look = null; cat.stay = false; cat.jaw = 0; cat.tilt = 0; cat.goTo(0, 0); } }
  function progress(d) { const j = job; j.n = min(j.need, j.n + d); hooks.onProgress(j.n / j.need); if (j.n >= j.need - 1e-6 && !j.over) { j.over = true; setTimeout(() => { if (job !== j) return; const { onDone } = j; cancel(); onDone?.(); }, j.wait ?? 250); } }

  const ray = new T.Raycaster(), ndc = new T.Vector2(), plane = new T.Plane(), hitP = V();
  const aim = (x, y) => { ndc.set(x, y); ray.setFromCamera(ndc, cam); };
  const hitCat = () => cat ? ray.intersectObjects(cat.skins(), false)[0] : null;
  const onPlane = (n, d) => { plane.normal.copy(n); plane.constant = -d; return ray.ray.intersectPlane(plane, hitP) ? hitP.clone() : null; };
  const Z = V(0, 0, 1), Y = V(0, 1, 0), ptr = { down: false, x: 0, y: 0, moved: 0, on: null, t: 0, lx: 0, ly: 0 };

  // Tüyleri parmağın ya da tarağın gittiği yöne yatır
  function groom(hit, delta, radius, power) {
    const f = hit.object.userData.fur, inv = f.skin.getWorldQuaternion(new T.Quaternion()).invert(), dir = delta.clone().normalize().applyQuaternion(inv), sc = 1 / (cat.size * (hit.object.parent.parent === cat.headG ? cat.headSize : 1));
    return f.stroke(f.group.worldToLocal(hit.point.clone()), dir, radius * sc, power);
  }
  function move(x, y, down) {
    aim(x, y); const h = hitCat();
    if (job && !job.over) {
      const j = job, k = j.kind; if (calls(k)) { if (down && j.path) { const p = onPlane(Z, 1.15 * size()); if (p) j.to = p; } return; }
      // Diş ve tırnakta hedef tüyün önünde durur, parmak onun düzleminde izlenir
      if (k === 'tirnak' || k === 'dis') { const p = onPlane(Z, (k === 'dis' ? mouth() : pawTip(j.n % 2)).z); if (p) { j.to = p; j.active = down; } return; } j.active = down; if (!j.active) { j.last = null; if (k === 'top' && j.ball.held) { j.ball.held = false; j.ball.v.copy(j.vel).multiplyScalar(.85).clampLength(0, 7); snd.swish(); } return; }
      if (k === 'top') { const p = onPlane(Z, 1.1); if (p) { p.y = max(.2, p.y); if (j.ball.held) j.to = p; } return; }
      if (k === 'fare') { const p = onPlane(Y, .1); if (p) j.to = V(clamp(p.x, -span, span), .08, clamp(p.z, .7, 1.9)); return; }
      if (k === 'scoop') { const p = onPlane(Z, tray.position.z + .05); if (p) j.to = p.setY(max(.33, p.y)); return; }
      if (k === 'cover') { const y = .34 * tray.scale.x, p = onPlane(Y, y), c = tray.position, r = tray.scale.x; if (p) { j.to = V(clamp(p.x, c.x - .42 * r, c.x + .42 * r), y, clamp(p.z, c.z - .25 * r, c.z + .25 * r)); if (j.last) { const l = min(.2, j.last.distanceTo(j.to)); if (l > .015) { progress(l); const g = openOne(); if (g) bury(g, clamp(j.n / j.need)); if (j.cool <= 0) { j.cool = .13; snd.dig(); burst(j.to.clone().add(V(0, .05, .05)), ['#efdcae', '#d9c186'], 4); } j.last = j.to.clone(); } } else j.last = j.to.clone(); } return; }
      if (k === 'pour') { const p = onPlane(Z, 1.05); if (p) j.to = p.setY(max(.55, p.y)); return; }
      if (k === 'olta') { const p = onPlane(Z, 1.25); if (p) j.to = p.setY(max(.25, p.y)); return; }
      const p = h ? h.point.clone() : onPlane(Z, .75); if (!p) return; j.to = p; j.hit = h; if (h) j.norm = h.face.normal.clone().transformDirection(h.object.matrixWorld);
      if (k === 'brush') { if (h && j.last) { const d = p.clone().sub(j.last), l = d.length(); if (l > .025) { const freed = groom(h, d, .3, .75); j.dir = d.normalize(); j.last = p; progress(min(l, .25)); if (j.cool <= 0) { j.cool = .11; snd.comb(clamp(l * 4)); if (random() < .3 + freed * .5) bit('tuft', [cat.coat.a, cat.coat.c, cat.coat.b][random() * 3 | 0], p.clone().add(V(0, 0, .15)), V((random() - .5) * 1.2, .5 + random(), .8), { life: 1.6, grav: -.9, spin: 3, scale: .7 + random() * .6 }); } joy = min(1, joy + .03); } } else j.last = h ? p : null; }
      return;
    }
    if (down && h && ptr.on === 'cat') { const p = h.point; if (ptr.last) { const d = p.clone().sub(ptr.last), l = d.length(); if (l > .02) { groom(h, d, .26, .3); ptr.last = p; joy = min(1, joy + l * .3); ptr.stroke = (ptr.stroke ?? 0) + l; if (ptr.stroke > .9) { ptr.stroke = 0; hearts(headPos().add(V(0, .7, .2))); hooks.onPet(); } } } else ptr.last = p.clone(); touchP = p.clone(); touchHead = h.object.parent.parent === cat.headG; }
  }
  let joy = 0, touchP = null, touchHead = false, orbit = 0, wantOrbit = 0, tip = 0, wantTip = 0, near = 0; // near: kamera yakınlığı
  const local = e => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2]; };
  canvas.addEventListener('pointerdown', e => {
    snd.unlock(); if (e.button) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* yapay olay */ } auto = null; const [x, y] = local(e); Object.assign(ptr, { down: true, id: e.pointerId, x, y, sx: x, sy: y, moved: 0, last: null, stroke: 0, on: null }); aim(x, y);
    if (job) { if (job.kind === 'top') { const p = onPlane(Z, 1.1); if (p && p.distanceTo(job.g.position) < .75) { job.ball.held = true; job.to = p; } } ptr.on = 'job'; trace(x, y, true); move(x, y, true); return; }
    if (phase === 'egg') { if (ray.intersectObject(eggIn, true).length) { ptr.on = 'egg'; hooks.onEgg(); } else ptr.on = 'orbit'; return; }
    if (phase === 'home' && tray.visible && ray.intersectObject(tray, true).length) { ptr.on = 'tray'; return; }
    ptr.on = hitCat() ? 'cat' : 'orbit'; if (ptr.on === 'cat') { cat.boing(.25); move(x, y, true); }
  });
  canvas.addEventListener('pointermove', e => {
    if (ptr.down && e.pointerId !== ptr.id) return; const [x, y] = local(e); if (e.pointerType === 'mouse' || ptr.down) { hover = [x, y]; hoverT = 1.2; } if (!ptr.down) return; ptr.moved = max(ptr.moved, hypot(x - ptr.sx, y - ptr.sy));
    if (ptr.on === 'orbit') { wantOrbit = clamp(wantOrbit - (x - ptr.x) * .55, -.6, .6); wantTip = clamp(wantTip - (y - ptr.y) * .18, -.06, .22); } else { trace(x, y); move(x, y, true); } ptr.x = x; ptr.y = y;
  });
  const up = e => {
    if (!ptr.down || e.pointerId !== ptr.id) return; // yalnızca son dokunan parmak izlenir
    ptr.down = false; lift(); if (job) move(ptr.x, ptr.y, false); touchP = null;
    if (ptr.moved < .05 && ptr.on === 'tray') hooks.onTray();
    if (ptr.moved < .05 && ptr.on === 'cat' && phase === 'home') poke();
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  let hover = null, hoverT = 0;
  // Tek dokunuş: burna basınca hapşırır, patiye basınca pati verir
  function poke() {
    if (state.asleep) { cat.boing(.4); snd.purr(.4); joy = max(joy, .4); return; } aim(ptr.sx, ptr.sy); const h = hitCat(); if (!h) return; const f = h.object.userData.fur, p = f.group.worldToLocal(h.point.clone());
    if (f === cat.head && abs(p.x) < .14 && p.y < 0 && p.y > -.24 && p.z > .4) { snd.sneeze(); setTimeout(() => cat?.boing(-1), 170); burst(headPos().add(V(0, -.1, .7)), ['#ffffff', '#d9f4ff'], 6); }
    else if (f === cat.legL || f === cat.legR) { cat.swat(f === cat.legL ? 0 : 1, .85); cat.pawT = .7; snd.mew(); }
    else if (f === cat.earL || f === cat.earR) { cat.p.ear[f === cat.earL ? 0 : 1] = 1.6; snd.mew(); }
    else { cat.boing(.8); state.ill ? snd.sadMeow() : random() < .5 ? snd.trill() : snd.meow(); hearts(headPos().add(V(0, .7, .2))); }
    hooks.onPet();
  }

  // Kendiliğinden yap: parmağın gideceği yolu oyun çizer
  function drive(dt) {
    const j = job; if (!auto || !j || calls(j.kind)) return; auto.t += dt; const t = auto.t; let p;
    if (j.kind === 'dis') p = mouth().add(V(sin(t * 9) * .2, 0, 0)); else if (j.kind === 'tirnak') p = pawTip(j.n % 2); else if (j.kind === 'brush') { const k = t * 1.1 % 2; p = headPos().add(V(sin(t * 1.9) * .5, .45 - (k % 1) * 1.5, .5)); } else if (j.kind === 'cover') p = tray.position.clone().add(V(sin(t * 5) * .28, .25, cos(t * 2.3) * .12)); else if (j.kind === 'scoop') { const q = dirt.findLast(o => o.visible); p = (q ? q.getWorldPosition(V()) : tray.position.clone()).add(V(0, .05 + max(0, .8 - t), .1)); }
    else if (j.kind === 'pour') p = bowl.position.clone().add(V(0, .75, 0)); else if (j.spot) p = at(j.spot); else if (j.kind === 'top') { if (!j.ball.held && j.ball.idle > .8 && !cat.busy) { j.ball.v.set((random() - .5) * 3, 3.4, .4); j.ball.idle = 0; snd.swish(); } return; } else p = j.kind === 'fare' ? V(sin(t * 1.7) * .9, .1, 1.3 + sin(t * 2.3) * .3) : V(sin(t * 2.1) * .7, .9 + sin(t * 3.1) * .4, 1.25);
    p.project(cam); move(p.x, p.y, true);
  }
  function work(dt) {
    const j = job; if (!j) return; j.t += dt; j.cool -= dt; drive(dt); if (!job) return; const g = j.g;
    if (j.kind === 'top') return playBall(j, dt);
    if (j.to) { const b = j.pos.clone(); j.pos.lerp(j.to, 1 - Math.exp(-dt * 22)); j.vel.lerp(j.pos.clone().sub(b).divideScalar(max(dt, .001)), .3); }
    if (calls(j.kind)) turnTick(dt); if (job !== j) return;
    g.position.copy(j.pos);
    if (calls(j.kind)) { g.rotation.z = sin(j.t * 3) * .15; return; }
    if (j.kind === 'dis') {
      const m = mouth(), near = j.active && j.pos.distanceTo(m) < .42; cat.look = null; cat.glance = [0, 0]; cat.jaw = .55; ring.visible = !near; ring.position.copy(m); ring.lookAt(cam.position); ring.scale.setScalar(1.1 + sin(j.t * 5) * .14); g.rotation.z = ease(g.rotation.z, clamp(j.vel.x * .05, -.2, .2), 10, dt);
      if (near) { const l = min(.12, j.vel.length() * dt); if (l > .002) { progress(l); if (job !== j) return; if (j.cool <= 0) { j.cool = .2; snd.scrub(); bit('dot', '#ffffff', m.clone().add(V((random() - .5) * .22, -.02, .08)), V((random() - .5) * .5, .25, .3), { life: .9, grav: -1.4, scale: .8 + random() }); } } } return;
    }
    if (j.kind === 'tirnak') {
      const i = j.n % 2; if (!j.over) cat.swat(i, .5); const m = pawTip(i), near = j.active && !j.over && j.pos.distanceTo(m) < .38; cat.look = m; ring.visible = !near && !j.over; ring.position.copy(m); ring.lookAt(cam.position); ring.scale.setScalar(.95 + sin(j.t * 5) * .12); j.hold = near ? (j.hold ?? 0) + dt : 0; g.scale.x = near ? 1 - .3 * abs(sin(j.hold * 7)) : 1;
      if (j.hold > .42 && j.cool <= 0) { j.hold = 0; j.cool = .5; snd.snip(); cat.boing(.25); for (let k = 0; k < 3; k++) bit('dot', '#fff3d0', m.clone(), V((random() - .5) * 1.4, 1 + random(), .6), { life: .7, scale: .6, floor: .05 }); progress(1); } return;
    }
    if (j.kind === 'brush') { if (j.dir) g.rotation.z = ease(g.rotation.z, clamp(j.dir.x * .5, -.5, .5), 8, dt); if (j.norm) { g.rotation.y = ease(g.rotation.y, clamp(j.norm.x * .8, -.8, .8), 8, dt); g.rotation.x = ease(g.rotation.x, clamp(-j.norm.y * .6, -.25, .5), 8, dt); g.position.addScaledVector(j.norm, .1); } g.position.z += .16; cat.look = null; moodHold('happy', .3, j.active && j.n > .5); cat.leanTo = j.active && j.hit ? clamp(j.pos.x, -1, 1) : 0; return; }
    if (j.kind === 'pour') {
      const near = hypot(j.pos.x - bowl.position.x, j.pos.z - bowl.position.z) < .5 && j.active; g.rotation.z = ease(g.rotation.z, near ? 2 : .12, 9, dt); ring.visible = !near; ring.position.copy(bowl.position).add(V(0, .3, 0)); ring.rotation.x = -PI / 2; ring.scale.setScalar(1.7 + sin(j.t * 5) * .15); cat.look = j.pos;
      if (near && g.rotation.z > 1.3) { progress(dt / 1.5); setFood(j.n); if (j.cool <= 0) { j.cool = .045; snd.pour(j.food === 'yas' || liquid(j.food)); bit(j.food === 'kuru' ? 'nugget' : 'dot', FOOD[j.food][random() * 3 | 0], V(j.pos.x - .15 + (random() - .5) * .14, j.pos.y - .12, bowl.position.z + (random() - .5) * .14), V(0, -1.2, 0), { life: .32, grav: -6 }); } } return;
    }
    if (j.spot) {
      const p = at(j.spot), near = j.active && j.pos.distanceTo(p) < .42 * size() + .1; ring.position.copy(p); ring.lookAt(cam.position); ring.scale.setScalar(1.2 + sin(j.t * 5) * .14); ring.material.color.set(near ? '#7dffb0' : '#ffffff'); cat.look = j.tool === 'asi' ? null : j.pos;
      if (j.tool === 'stetoskop') g.rotation.z = 0; if (near) { progress(dt / 1.7); if (j.cool <= 0) { j.cool = { stetoskop: .78, termometre: .4, buyutec: .5, el: .5, asi: .4 }[j.tool] ?? .5; if (j.tool === 'stetoskop') { snd.heart(); cat.boing(.22); } else if (j.tool === 'termometre') snd.beep(); else if (j.tool === 'el') { cat.boing(.5); snd.pop(300); } else if (j.tool === 'buyutec') snd.tick(); } } return;
    }
    if (j.kind === 'cover') { g.rotation.z = ease(g.rotation.z, clamp(-j.vel.x * .12, -.3, .3), 8, dt); cat.look = j.pos; const q = openOne(); ring.visible = !!q && j.n < .3; if (q) { q.getWorldPosition(ring.position).y += .12; ring.lookAt(cam.position); } return; }
    if (j.kind === 'scoop') {
      g.rotation.z = ease(g.rotation.z, j.load ? .1 : -.35, 8, dt); cat.look = j.pos; const q = dirt.findLast(o => o.visible); ring.visible = !!q && !j.load; if (q) { q.getWorldPosition(ring.position).y += .15; ring.lookAt(cam.position); ring.scale.setScalar(1 + sin(j.t * 5) * .12); }
      if (q && !j.load && j.active) { const p = q.getWorldPosition(V()); if (hypot(p.x - j.pos.x, (p.y + .1 - j.pos.y) * .7) < .27) { j.load = q; snd.scoop(); burst(p.clone().add(V(0, .1, 0)), ['#efdcae', '#d9c186'], 8); q.visible = q.userData.mound.visible = false; g.add(j.lump = q.clone()); j.lump.visible = true; j.lump.position.set(0, .03, 0); j.lump.scale.setScalar(.95); j.wait = 600; const l = j.lump; setTimeout(() => { l.removeFromParent(); }, 620); progress(1); } } if (j.load) { j.to = tray.position.clone().add(V(.1, 1.35, .3)); } return;
    }
    // Fare ve olta: kedi izler, yaklaşınca atılır
    g.rotation.z = clamp(-j.vel.x * .07, -.5, .5); if (j.kind === 'fare') { if (j.vel.length() > .25) g.rotation.y = Math.atan2(j.vel.x, j.vel.z); g.rotation.z = 0; if (j.active && j.vel.length() > 1 && random() < dt * 1.6) snd.squeak(); } else { g.scale.x = ease(g.scale.x, j.pos.x < 0 ? -1 : 1, 7, dt); feather.rotation.set(clamp(j.vel.y * .12, -.7, .7), j.t * 1.5, clamp(-j.vel.x * .16, -1, 1)); if (!j.active) j.pos.y += sin(j.t * 3) * .002; }
    cat.look = j.pos; cat.stay = true; const c = cat.root.position, d = hypot(j.pos.x - c.x, (j.pos.z - c.z - .75) * .6), alive = j.active && j.vel.length() > .12; if (j.kind === 'fare' && j.active && d > .42 && !cat.busy) cat.hop({ x: c.x + clamp(j.pos.x - c.x, -.6, .6), z: clamp(j.pos.z - .85, -.3, .7) }, .32, .3);
    if (alive && j.cool <= 0 && !cat.busy && (j.kind === 'olta' ? j.pos.distanceTo(headPos()) < 1.15 * size() + .35 : d < .62)) { j.cool = .7; const i = j.pos.x < c.x ? 0 : 1; cat.swat(i, clamp(.6 + j.pos.y * .5, .6, 1.3)); if (j.kind === 'olta' && random() < .55) cat.hop({ x: clamp(c.x + (j.pos.x - c.x) * .5, -.6, .6), z: c.z }, .42, .4); else cat.boing(.7); snd.swish(); random() < .6 ? snd.trill() : snd.mew(); sparkle(j.pos, 5); progress(1); moodHold('happy', .8, true); }
  }
  let span = 1.3;
  function playBall(j, dt) {
    const b = j.ball, g = j.g, p = g.position, c = cat.root.position, R = .2; cat.look = p; cat.stay = true;
    if (b.held) { const o = p.clone(); p.lerp(j.to, 1 - Math.exp(-dt * 25)); j.vel.lerp(p.clone().sub(o).divideScalar(max(dt, .001)), .4); b.idle = 0; b.thrown = true; return; }
    b.v.y -= 9 * dt; p.addScaledVector(b.v, dt); g.rotation.z -= b.v.x * dt / R; g.rotation.x += b.v.z * dt / R;
    if (p.y < R + .05) { p.y = R + .05; if (b.v.y < -.7) snd.bounce(-b.v.y * .4); b.v.y = b.v.y < -.7 ? b.v.y * -.62 : 0; b.v.x *= 1 - min(1, dt * 1.8); b.v.z *= 1 - min(1, dt * 1.8); }
    if (abs(p.x) > span) { p.x = Math.sign(p.x) * span; b.v.x *= -.7; snd.bounce(.6); } if (p.z > 1.9 || p.z < .55) { p.z = clamp(p.z, .55, 1.9); b.v.z *= -.6; }
    b.idle += dt; if (!b.thrown && !auto) return; const d = hypot(p.x - c.x, (p.z - c.z - .8) * .7);
    if (d > .5 && !cat.busy && b.idle > .35) cat.hop({ x: c.x + clamp(p.x - c.x, -.65, .65), z: clamp(p.z - .85, -.2, .7) }, .34, .32);
    if (d < .62 && p.y < 1.1 && j.cool <= 0 && b.idle > .3) { j.cool = .9; cat.swat(p.x < c.x ? 0 : 1, 1); cat.boing(.8); b.v.set((random() - .5) * 2.6, 2.2 + random(), .6 + random() * .6); b.idle = 0; b.thrown = j.n + 1 < j.need && random() < .5; snd.bounce(1.2); random() < .5 ? snd.trill() : snd.mew(); sparkle(p.clone(), 5); progress(1); moodHold('happy', .9, true); }
  }

  /* ---------- Yemek ---------- */
  // Kedi kaba eğilir, her çiğnemede ses gelir ve kaptaki azalır.
  function eat(kind, done) { fillBowl(kind); setFood(1); bowl.visible = true; eating = { kind, t: -.7, n: 0, total: liquid(kind) ? 13 : 15, done }; cat.look = null; cat.mode = 'eat'; snd.trill(); }
  function eatTick(dt) {
    const e = eating; if (!e) return; e.t += dt; const wet = liquid(e.kind), beat = wet ? .24 : .33; cat.chewing = e.t > 0; const k = e.t / beat % 1; cat.jaw = e.t > 0 && !wet ? max(0, sin(k * PI * 2)) : 0; cat.licking = wet && e.t > 0; cat.dip = wet ? .88 : e.n % 4 === 0 ? 1 : .74; // eğil, kap, başını kaldırıp çiğne
    if (e.t > e.n * beat) { if (e.n < e.total) { wet ? snd.lap(e.n) : snd.chew(e.kind !== 'kuru', e.n); setFood(1 - (e.n + 1) / e.total); if (e.n % 2) bit('dot', FOOD[e.kind][e.n % 3], bowl.position.clone().add(V((random() - .5) * .3, .25, .15)), V((random() - .5) * 1.4, 1.3, .8), { life: .6, scale: .8, floor: .1 }); cat.boing(.12); } e.n++; }
    if (e.n > e.total + 1) { eating = null; cat.mode = 'idle'; cat.jaw = 0; cat.chewing = false; cat.licking = true; const c = cat; setTimeout(() => { c.licking = false; }, 1100); setTimeout(() => { bowl.visible = false; }, 700); snd.yum(); moodHold('happy', 2.6, true); hearts(headPos().add(V(0, .85, .2)), 4); e.done?.(); }
  }
  function moodHold(m, sec, on) { if (on) { moodNow = m; moodUntil = clock + sec; } }

  /* ---------- Kare ---------- */
  let clock = 0, last = 0, w = 0, h = 0, full = 0, pad = 0, pan = 0, slow = 0, frames = 0, dpr = min(2, devicePixelRatio || 1), paused = false, skip = 0, snoreT = 0, zzT = 0, dead = false;
  function layout() {
    const b = host.getBoundingClientRect(); const i = host.parentElement.getBoundingClientRect(); if (!b.width || !b.height || !i.height) return;
    // Tuval telefonda üst ve alt düğmelerin arkasına da uzanır; kedi ortadaki boş alana göre yerleşir.
    w = b.width; h = i.height; full = b.height; pad = i.top - b.top; gl.setPixelRatio(dpr); gl.setSize(w, full, false); cam.setViewOffset(w, h, 0, -pad, w, full);
  }
  { const ro = new ResizeObserver(layout); ro.observe(host); ro.observe(host.parentElement); } layout();
  function frame(now) {
    if (dead) return; requestAnimationFrame(frame); const raw = (now - last) / 1000; if (raw < 1 / 70) return; last = now; if (document.hidden || !w || paused === 'dur') return; if (paused && ++skip % 3) return;
    const dt = min(.05, raw * (paused ? 1 : 1)); clock += dt; LIGHT.uTime.value = clock;
    // Yavaş telefonda önce tüy katmanı, sonra çözünürlük azalır
    if (!paused && raw < .3) { slow = slow * .96 + raw * .04; if (++frames > 70 && slow > .027) { frames = 0; if (QUALITY.shells > 12) { QUALITY.shells -= 4; cat?.furs.forEach(f => f.quality()); rug.quality(); } else if (dpr > 1) { dpr = max(1, dpr - .35); layout(); } else if (gl.shadowMap.enabled && sun.castShadow) sun.castShadow = false; else if (QUALITY.shells > 7) { QUALITY.shells = 7; cat?.furs.forEach(f => f.quality()); } } }
    const portrait = w / h < .95, k = size() * .55 + .45, fit = tanFit(3.5), m = portrait ? k : 1; tray.position.set(portrait ? -1.16 * m : -1.75, .02, portrait ? .72 : .85); tray.rotation.y = .25; tray.scale.setScalar(portrait ? .94 * m : 1.05); bowl.position.set(0, .1, (cat?.size ?? .8) * .98 + .16); bowl.scale.setScalar(.25 + .75 * (cat?.size ?? 1)); span = portrait ? 1.05 : 1.8;
    const atTray = job?.kind === 'scoop' || job?.kind === 'cover' || (loo && loo.step !== 'leave');
    if (!ptr.down || ptr.on !== 'orbit') { wantOrbit *= 1 - dt * .5; wantTip *= 1 - dt * .5; } orbit = ease(orbit, wantOrbit, 7, dt); near = ease(near, eating ? 1 : job?.kind === 'dis' ? 1.7 : job?.kind === 'tirnak' ? 1 : job?.kind === 'brush' || job?.spot ? .6 : atTray ? 1.5 : 0, 2.5, dt); pan = ease(pan, atTray ? tray.position.x * .7 : 0, 2.5, dt); tip = ease(tip, wantTip + (atTray ? .13 : 0), atTray ? 3 : 7, dt);
    const dist = fit * (phase === 'home' ? k : .98) * (1 - near * .16), ty = (phase === 'egg' ? 1.2 : 1.22 * k) - near * .22 * k + (h < 330 ? -.08 : 0), a = orbit + (calm ? 0 : sin(clock * .25) * .02); cam.position.set(pan + sin(a) * dist, ty + dist * (.13 + tip + near * .06), cos(a) * dist + .3); cam.lookAt(pan, ty, 0);
    const view = `${w}x${h}x${full}${stage}`; if (HOME.fener && view !== hung && abs(orbit) < .05 && near < .02) { hung = view; cam.updateMatrixWorld(); aim(0, .97 - 2 * pad / full); const p = onPlane(Z, -1.7); if (p) HOME.fener.position.y = min(2.5, p.y - .3); }
    night = ease(night, wantNight, 2.2, dt); hemi.intensity = 2.1 - night * 1.45; hemi.color.set('#fffaf0').lerp(C1, night); sun.intensity = 2.6 - night * 2.1; sun.color.set('#fff3dc').lerp(C2, night); skyMat.color.set('#ffffff').lerp(C3, night); LIGHT.uKey.value.setRGB(1.15, 1.05, .92).lerp(C4, night); LIGHT.uSky.value.setRGB(.8, .84, .92).lerp(C5, night); LIGHT.uGround.value.setRGB(.52, .43, .36).lerp(C6, night);
    hoverT = max(0, hoverT - dt); joy = max(0, joy - dt * (ptr.down ? .1 : .3)); snd.purr(state.asleep ? .3 : joy);
    if (phase === 'egg') { const e = eggIn.userData; e.v = (e.v ?? 0) + (-(e.a ?? 0) * 140 - (e.v ?? 0) * 5) * dt; e.a = (e.a ?? 0) + e.v * dt; eggIn.rotation.z = e.a + (calm ? 0 : sin(clock * 2) * .015 * (1 + state.warmth / 30)); eggIn.scale.setScalar(1 + abs(e.a) * .06); blob.position.set(0, .104, .2); }
    if (cat) {
      if (!job && !eating && !cat.busy) cat.look = null;
      if (!job && !eating && hoverT > 0 && hover && !state.asleep) { aim(hover[0], hover[1]); cat.look = onPlane(Z, 1.6); }
      const holding = clock < moodUntil; cat.mood = holding ? moodNow : state.asleep ? 'sleep' : joy > .25 && !state.ill ? 'happy' : state.mood; if (!holding) moodNow = state.mood;
      if (!job) { cat.leanTo = touchP ? clamp(touchP.x * 1.6, -1, 1) : 0; cat.tilt = touchP && touchHead ? clamp(-touchP.x * .7, -.3, .3) : 0; if (touchP) cat.look = null; }
      for (const f of cat.furs) { const t = job && job.active && job.hit && job.kind !== 'brush' ? job.pos : touchP; f.press(t, .3); }
      eatTick(dt); looTick(dt); work(dt); cat.update(dt, night > .5); blob.position.set(cat.root.position.x, .104, cat.root.position.z + .05); const s = cat.size * (1 - cat.root.position.y * .5); blob.scale.set(s, s, s);
      if (state.asleep) { snoreT -= dt; if (snoreT < 0) { snoreT = 4.1; snd.snore(); } zzT -= dt; if (zzT < 0) { zzT = 1.5; hooks.onZ?.(screen(headPos().add(V(.35, .35, .3)))); } } else if (state.ill === 'nezle' && (snoreT -= dt) < 0) { snoreT = 7 + random() * 5; if (!job && !eating) { snd.sneeze(); cat.boing(-.8); } }
      if (phase === 'home' && shown.poops && (stinkT -= dt) < 0) { stinkT = state.bare ? .35 : .8; const q = poops.filter(o => o.visible); if (q.length) bit('dot', '#9fbf4d', q[random() * q.length | 0].getWorldPosition(V()).add(V(0, .3, 0)), V((random() - .5) * .2, .45, 0), { life: 1.2, grav: 0, scale: 1.1 }); }
    }
    if (lamp) lamp.emissiveIntensity = .35 + night * 1.5 + (calm ? 0 : sin(clock * 2) * .06); if (HOME.akvaryum?.visible) for (const f of fish) { const k = clock * .35 * f.userData.v; f.position.set(sin(k) * .27, f.userData.y + sin(clock * 1.3 + f.userData.v) * .02, .03); f.rotation.y = cos(k) * f.userData.v > 0 ? 0 : PI; }
    blob.material.opacity = .85 - night * .3;
    for (let i = bits.length; i--;) { const b = bits[i]; b.age += dt; b.vel.y += b.grav * dt; b.m.position.addScaledVector(b.vel, dt); if (b.m.position.y < b.floor) { b.m.position.y = b.floor; b.vel.set(b.vel.x * .5, -b.vel.y * .3, b.vel.z * .5); } b.m.rotation.x += b.spin * dt * .6; b.m.rotation.z += b.spin * dt * .4; const f = b.age / b.life; b.m.material.opacity = 1 - max(0, f - .6) / .4; b.m.scale.setScalar(b.scale * min(1, f * 9)); if (f >= 1) { world.remove(b.m); b.m.material.dispose(); bits.splice(i, 1); } }
    gl.render(world, cam);
  }
  const C1 = new T.Color('#7f93d6'), C2 = new T.Color('#9fb4ff'), C3 = new T.Color('#1c2b5e'), C4 = new T.Color(.2, .25, .5), C5 = new T.Color(.32, .36, .62), C6 = new T.Color(.2, .17, .28);
  const tanFit = width => max((h < 330 ? 2.75 : 3.45) / (2 * .268), width / (2 * .268 * max(.2, w / h)));
  const screen = p => { p.project(cam); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * full - pad]; };
  requestAnimationFrame(frame);

  /* ---------- Portre: panellerdeki kedi resimleri ---------- */
  let studio; const shots = new Map();
  function portrait({ coat, stage = 'yavru', ill = null, look = '', mood = 'happy' }, px = 480) {
    const key = [coat, stage, ill, look, mood].join(); if (shots.has(key)) return shots.get(key);
    if (!studio) { const r = new T.WebGLRenderer({ antialias: true, alpha: true }); r.setSize(px, px, false); const s = new T.Scene(), c = new T.PerspectiveCamera(26, 1, .1, 30), l = new T.DirectionalLight('#fff3dc', 2.4); l.position.set(2, 4, 4); s.add(new T.HemisphereLight('#fff', '#c98f5a', 2.1), l); studio = { r, s, c }; }
    const { r, s, c } = studio, k = new Cat({ coat, stage }); k.dress({ ill, look, mess: ill === 'tuy' ? 1 : .1 }); k.mood = mood; k.glance = [0, 0]; k.next = { blink: 9, ear: 9, glance: 9 }; for (let i = 0; i < 40; i++) k.update(.03); s.add(k.root); c.position.set(0, 1.25 * k.size, 5.6 * k.size); c.lookAt(0, 1.1 * k.size, 0);
    const keep = [LIGHT.uKey, LIGHT.uSky, LIGHT.uGround].map(u => u.value.clone()); LIGHT.uKey.value.setRGB(1.15, 1.05, .92); LIGHT.uSky.value.setRGB(.8, .84, .92); LIGHT.uGround.value.setRGB(.52, .43, .36); r.render(s, c); [LIGHT.uKey, LIGHT.uSky, LIGHT.uGround].forEach((u, i) => u.value.copy(keep[i])); const url = r.domElement.toDataURL(); k.dispose(); if (shots.size > 40) shots.clear(); shots.set(key, url); return url;
  }

  return {
    canvas, set, start, cancel, eat, portrait, sparkle: () => cat && sparkle(headPos(), 22), hearts: n => cat && hearts(headPos().add(V(0, .7, .2)), n),
    finishMeal() { const e = eating; if (!e) return; eating = null; bowl.visible = false; Object.assign(cat, { mode: 'idle', jaw: 0, chewing: false, licking: false }); e.done?.(); },
    get loo() { return loo && { kind: loo.kind, step: loo.step }; }, fresh() { endLoo(); fresh = true; },
    get job() { return job?.kind ?? (eating ? 'eat' : null); }, auto() { if (job) auto = { t: 0 }; },
    tapEgg(warm) { eggIn.userData.v = (random() < .5 ? -1 : 1) * (2.4 + warm * .02); state.warmth = warm; paintEgg(warm); snd.eggTap(warm); burst(V((random() - .5) * .5, 1.5, .9), ['#fffaf0', '#ffc53d'], 4); },
    cheer(m, sec) { moodHold(m, sec, true); cat?.boing(1); }, pause(v) { paused = v; }, onScreen: name => cat ? screen(name === 'head' ? headPos() : at(name)) : null,
    stop() { dead = true; gl.dispose(); canvas.remove(); },
  };
}
