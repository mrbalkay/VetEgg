// Üç boyutlu oda ve elle yapılan bakım. Oyun kurallarını bilmez; app.js'e yalnızca "bitti" der.
import * as T from './three.js';
import { Cat, Fur, LIGHT, QUALITY, clamp, ease, shiny, CUT, stitchX, makeCone } from './cat3d.js';
import { STEPS, STITCHES, during, look as opLook } from './operasyon.js';
import { createBalcony, plantModel } from './balkon.js';
import { createPals } from './misafir.js';
import * as snd from './sound.js';

const { sin, cos, atan2, PI, random, hypot, min, max, abs } = Math;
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
    const potG = new T.Group(); potG.position.set(-.45, -.83, .2); win.add(potG); const pot = put(potG, new T.CylinderGeometry(.12, .09, .2, 20), red, 0, .1, 0); pot.castShadow = true; for (let i = 0; i < 7; i++) { const l = put(potG, ball(.09, 12), green, cos(i) * .09, .28 + (i % 3) * .07, sin(i) * .08); l.scale.set(.6, 1.3, .6); l.rotation.z = cos(i) * -.6; }
    // Klinik panosu
    const board = new T.Group(); board.position.set(1.2, 2.85, -2.5); room.add(board); put(board, box(1.15, 1.35, .08, .05), wood, 0, 0, .04);
    put(board, new T.PlaneGeometry(1, 1.2), new T.MeshStandardMaterial({ roughness: .9, map: paper(250, 300, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#ef5a45'; c.fillRect(105, 40, 40, 120); c.fillRect(65, 80, 120, 40); c.strokeStyle = '#173640'; c.lineWidth = 8; c.lineCap = 'round'; for (const [y, a, b] of [[200, 45, 205], [228, 60, 190], [256, 80, 170]]) { c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.stroke(); } }) }), 0, 0, .09, false);
    // Geniş ekranda görünen köşeler: raflar, dolap, tırmalama ağacı
    for (const x of [-3.6, 3.7]) { put(room, box(1.9, .09, .4, .03), wood, x, 2.75, -2.3); }
    [['#0f7c86', .5], ['#ef5a45', .42], ['#ffc53d', .52], ['#7b4fc9', .45], ['#ffffff', .48]].forEach(([c, h], i) => put(room, box(.14, h, .3, .025), std(c), -4.3 + i * .17, 2.8 + h / 2, -2.3)); const globe = put(room, ball(.2), sky, -3.15, 3.05, -2.3); put(room, new T.TorusGeometry(.24, .02, 8, 30), yolk, -3.15, 3.05, -2.3).rotation.y = .5; globe.castShadow = true;
    for (const [x, c] of [[3.2, '#8fdcf2'], [3.6, '#ff9aa0'], [4, '#b7e28c']]) { put(room, new T.CylinderGeometry(.13, .13, .32, 20), std(c, .25), x, 2.96, -2.3); put(room, new T.CylinderGeometry(.14, .14, .07, 20), white, x, 3.15, -2.3); }
    const cab = new T.Group(); cab.position.set(-3.7, 0, -1.9); room.add(cab); put(cab, box(1.9, 1.5, .8, .08), white, 0, .8, 0); for (const d of [-1, 1]) { put(cab, box(.84, 1.2, .05, .05), sky, d * .46, .8, .41); put(cab, ball(.05, 14), yolk, d * .12, .85, .46); } put(cab, box(2, .1, .9, .04), wood, 0, 1.6, 0);
    // Kedi ağacı: soldaki direği tırmalar, üstündeki yastığa çıkıp yatar. Sol yarıda duruyorsa aynadaki gibi döner.
    const tree = new T.Group(), body = new T.Group(); tree.position.set(3.5, 0, -1.6); room.add(tree); tree.add(body); put(body, box(1.5, .12, 1, .05), wood, 0, .06, 0);
    for (const x of [-.42, .5]) { put(body, new T.CylinderGeometry(.12, .12, 1.3, 20), std('#ead2a0', .95), x, .72, 0); for (let i = 0; i < 15; i++) put(body, new T.TorusGeometry(.123, .02, 6, 20), std('#d9b873', .95), x, .17 + i * .083, 0, false).rotation.x = PI / 2; }
    put(body, box(1.24, .1, 1, .05), wood, .16, 1.39, 0); put(body, box(1.16, .12, .92, .06), red, .16, 1.47, 0); lampMat = std('#ffe9b0', .4);
    const cordG = new T.Group(); cordG.position.set(.5, 1.34, .4); body.add(cordG); const cord = put(cordG, new T.CylinderGeometry(.008, .008, .5, 6), dark, 0, -.25, 0); cord.castShadow = false; put(cordG, ball(.09, 16), yolk, 0, -.55, 0); tree.userData.body = body;
    room.userData = { pane, potG, board, tree, cordG };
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
    // Herkesin odasında duran basit tahta. Direk alınınca yerini ona bırakır.
    tahta(g) { const w = std('#c9803f', .6); put(g, box(.62, .1, .62, .04), w, 0, .05, 0); const p = new T.Group(); g.add(p); p.position.set(0, .08, -.06); p.rotation.x = -.1; put(p, box(.5, 1.32, .1, .05), w, 0, .66, 0); put(p, box(.38, 1.12, .06, .03), new T.MeshStandardMaterial({ roughness: 1, map: paper(128, 256, (c, W, H) => { c.fillStyle = '#e6cd98'; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 5) { c.fillStyle = y % 10 ? '#cfae6e' : '#f4e2b8'; c.fillRect(0, y, W, 2); } c.strokeStyle = '#b08b4c'; for (let i = 0; i < 26; i++) { const x = 18 + random() * 92, y = 20 + random() * 130; c.lineWidth = 1 + random(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + random() * 6 - 3, y + 26 + random() * 46); c.stroke(); } }) }), 0, .68, .045); },
    akvaryum(g) { g.position.set(-1.12, 1.33, -2.24); g.scale.setScalar(.78); put(g, box(1.02, .09, .46, .03), std('#c9803f', .6), 0, -.03, 0); put(g, box(.84, .52, .34, .03), new T.MeshStandardMaterial({ color: '#8fe4fa', transparent: true, opacity: .55, roughness: .08, emissive: '#2f9fc4', emissiveIntensity: .55 }), 0, .28, 0); put(g, box(.86, .06, .36, .02), std('#173640', .4), 0, .56, 0); put(g, box(.8, .06, .3, .02), std('#ffe3a1', .95), 0, .05, 0); for (const [x, h] of [[-.3, .3], [.31, .22], [.24, .34]]) { const p = put(g, ball(.045, 10), std('#3bb58a', .8), x, .06 + h / 2, -.04); p.scale.set(.6, h * 11, .5); } [['#ef5a45', 1], ['#ffc53d', -.7]].forEach(([c, v], i) => { const f = new T.Group(); g.add(f); put(f, ball(.065, 14), std(c, .4)).scale.set(1.35, .85, .5); const t = put(f, new T.ConeGeometry(.055, .09, 4), std(c, .4), -.11, 0, 0); t.rotation.z = -PI / 2; f.userData = { v, y: .22 + i * .15 }; fish.push(f); }); },
    fener(g) { g.position.set(1.12, 2.5, -1.7); g.scale.setScalar(.8); put(g, new T.CylinderGeometry(.008, .008, 2.2, 5), std('#22343c'), 0, 1.25, 0, false); const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI + PI / 2, r = i % 2 ? .13 : .29; s[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } lamp = std('#ffd86b', .35); lamp.emissive.set('#ffb52e'); put(g, new T.ExtrudeGeometry(s, { depth: .08, bevelSize: .035, bevelThickness: .035, bevelSegments: 3 }), lamp, 0, 0, -.04); },
  };
  const touchy = g => { put(g, box(.8, 1.6, .8, .05), std('#ffffff'), 0, .8, 0, false).visible = false; }; // parmağın kolay bulması için görünmez kutu
  function furnish(list) { for (const id in MAKE) { const on = list.includes(id); if (on && !HOME[id]) { MAKE[id](HOME[id] = new T.Group()); if (id === 'tahta' || id === 'tirmalama') touchy(HOME[id]); room.add(HOME[id]); } if (HOME[id]) HOME[id].visible = on; } }
  /* ---------- Yerleşim: eşyaların yeri ekranın duruşuna göre ayrı ayrı saklanır ---------- */
  const TREE = 1.53, LOW = 1.75; let tall = null, grow = 1, reach = 5, arr = null; // tall: dik ekran, grow: kediyle büyüyen oda ölçüsü
  const SPOT = { kum: () => tall ? [-1.36 * grow, .62] : [-1.95, .7], tahta: () => tall ? [1.5 * grow, -.35] : [2, -.2], tirmalama: () => [1.5, -1.5], minder: () => [-1.42, -1.35], agac: () => [3.5, -1.6], akvaryum: () => [-1.12, -2.24], fener: () => [1.12, -1.7] };
  const thing = id => id === 'kum' ? tray : id === 'agac' ? room.userData.tree : HOME[id], wall = id => id === 'akvaryum' || id === 'fener', own = id => state.place?.[tall ? 'dik' : 'yatay']?.[id];
  const seen = id => { const g = thing(id); return !!g?.visible && (id !== 'agac' || !tall || !!own(id)) && !(state.clinic && id !== 'agac'); };
  const floorItems = () => Object.keys(SPOT).filter(id => !wall(id) && seen(id));
  const lim = z => min(4.3, .268 * w / h * (reach + .3 - z) - .4); // o derinlikte ekrana sığan yarı genişlik
  const sideOf = x => x < 0 ? -1 : 1, column = g => g.position.x - (g === room.userData.tree ? .42 * sideOf(g.position.x) : 0), far = () => .86 * size() + .16;
  // Eşyanın yerde kapladığı daireler; dördüncü değer 1 ise orası kedinin duracağı yerdir, üstüne eşya konmaz.
  function feet(id, x, z) {
    const r = tray.scale.x, d = sideOf(x), stand = (cx) => [cx - d * sin(1.3) * far(), z - cos(1.3) * far(), .4 * size(), 1];
    return id === 'kum' ? [[x - .22 * r, z, .46 * r, 0], [x + .22 * r, z, .46 * r, 0]] : id === 'minder' ? [[x, z, .66, 0]] : id === 'agac' ? [[x - .4, z, .48, 0], [x + .4, z, .48, 0], stand(x - .42 * d)] : [[x, z, .4, 0], stand(x)];
  }
  const rest = id => floorItems().filter(o => o !== id).flatMap(o => { const p = goal(o); return feet(o, p[0], p[1]); });
  function goal(id) { const p = own(id), q = p ? [p[0] * (tall ? grow : 1), p[1]] : SPOT[id](); if (p) q[0] = clamp(q[0], -lim(q[1]), lim(q[1])); return q; }
  function fits(id, x, z) {
    if (abs(x) > lim(z) + .01) return false; if (wall(id)) return true; const k = size(), stop = [[0, 0, .62 * k, 0], [0, .95 * k, .5 * k, 0], ...(id === 'agac' ? [] : [[0, -1.15 * k, .45 * k, 0]]), ...(tall ? [] : [[-4.2, -1.9, .6, 0], [-3.2, -1.9, .6, 0]]), ...rest(id)];
    return feet(id, x, z).every(a => stop.every((b, i) => (a[3] && (b[3] || i < 2 + (id !== 'agac'))) || hypot(a[0] - b[0], a[1] - b[1]) > (a[2] + b[2]) * .96));
  }
  const hold = (id, x, z) => { z = wall(id) ? SPOT[id]()[1] : clamp(z, id === 'kum' ? -1.45 : -LOW, 1.15); return [clamp(x, -lim(z), lim(z)), z]; };
  function nearest(id, x, z) { if (fits(id, x, z)) return [x, z]; for (let r = .1; r < 4; r += .1) for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI, q = [x + cos(a) * r, z + sin(a) * r], c = hold(id, ...q); if (c[0] === q[0] && c[1] === q[1] && fits(id, ...q)) return q; } return null; }
  let sig = '';
  // Yeni alınan veya ilk kez görünen eşya, taşınmış bir eşyanın içine denk gelirse yanına geçer
  function unstack() {
    const list = floorItems(), now = [tall, stage, ...list].join(); if (now === sig || arr || job || phase !== 'home' || state.clinic) return; sig = now;
    const hard = id => feet(id, ...goal(id)).filter(c => !c[3]);
    for (const id of list) if (!own(id) && list.some(o => own(o) && hard(o).some(a => hard(id).some(b => hypot(a[0] - b[0], a[1] - b[1]) < (a[2] + b[2]) * .92)))) { const q = nearest(id, ...hold(id, ...goal(id))); if (q) keep(id, q); }
  }
  function settleItems(dt) {
    unstack();
    for (const id in SPOT) { const g = thing(id); if (!g) continue; if (id === 'agac') g.visible = !state.pals && (phase !== 'home' || state.clinic || !tall || !!own(id)); const p = arr?.id === id ? arr.at : goal(id), k = arr ? 1 - Math.exp(-16 * dt) : 1; g.position.x += (p[0] - g.position.x) * k; if (!wall(id)) g.position.z += (p[1] - g.position.z) * k; }
    room.userData.tree.userData.body.scale.x = sideOf(room.userData.tree.position.x); if (HOME.tahta) HOME.tahta.rotation.y = SIDE * sideOf(HOME.tahta.position.x) + PI;
    for (const id of floorItems()) if (own(id)) { const p = goal(id); if (p[1] > -.75) span = min(span, max(.75, abs(p[0]) - .45)); } // oyun alanı eşyalara göre daralır
  }
  // Kedi eşyanın içinden geçmez: yolunu keseni yanından dolaşır.
  const solid = (x, z, gap) => floorItems().some(id => feet(id, ...goal(id)).some(c => !c[3] && hypot(x - c[0], z - c[1]) < c[2] + gap));
  function clear(x, z) { for (let i = 0; i < 40 && solid(x, z, .45 * size()); i++) { x *= .93; z *= .93; } return [x, z]; }
  function route(ax, az, bx, bz, skip = []) {
    const g = .3 * size(), dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz; if (l2 < .05 || phase !== 'home' || state.clinic) return []; let hit = null;
    for (const id of floorItems()) {
      if (skip.includes(id)) continue; const f = feet(id, ...goal(id)).filter(c => !c[3]), x = f.reduce((a, c) => a + c[0], 0) / f.length, z = f[0][1], r = f[0][2] + abs(f[0][0] - x) + g; if (min(hypot(ax - x, az - z), hypot(bx - x, bz - z)) < r) continue;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / l2); if (hypot(ax + dx * t - x, az + dz * t - z) < r && (!hit || t < hit.t)) hit = { t, id, x, z, r: r + .12 };
    }
    if (!hit) return []; const l = Math.sqrt(l2), s = dz * hit.x - dx * hit.z > 0 ? 1 : -1, p = [hit.x - dz / l * hit.r * s, hit.z + dx / l * hit.r * s], no = [...skip, hit.id]; // odanın ortasına bakan yandan
    return [...route(ax, az, ...p, no), p, ...route(...p, bx, bz, no)];
  }
  // Kedi odaya ekranın dışından, yolunda eşya olmayan yerden girer. Eşyaların yeri değişebildiği için her seferinde aranır.
  function doorway(tx = 0, tz = 0) {
    const k = size(), solids = floorItems().flatMap(id => feet(id, ...goal(id)).filter(c => !c[3])); let best = null;
    for (const side of [-1, 1]) for (let z = -1.1; z < 2.3; z += .1) {
      const x = side * min(4.3, lim(z) + .4 + .5 * k), path = [[x, z], ...route(x, z, tx, tz), [tx, tz]]; let gap = .34 * k, long = 0;
      for (let i = 1; i < path.length; i++) { const [a, b] = [path[i - 1], path[i]], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1; long += l; for (const c of solids) { const t = clamp(((c[0] - a[0]) * dx + (c[1] - a[1]) * dz) / l / l); gap = min(gap, hypot(a[0] + dx * t - c[0], a[1] + dz * t - c[1]) - c[2]); } }
      const score = gap * 20 - long - abs(z) * .3 - side * .2; if (!best || score > best.score) best = { score, gap, path };
    }
    return best;
  }
  function arrive(tx = 0, tz = 0) {
    const [[x, z], ...way] = doorway(tx, tz).path; cat.hops = []; cat.root.position.set(x, 0, z); cat.heading = cat.p.turn = atan2(way[0][0] - x, way[0][1] - z); for (const p of way) cat.goTo(...p, 0, 2.1, true);
  }
  const halo = put(world, new T.TorusGeometry(1, .035, 8, 60), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .95, depthWrite: false }), 0, .14, 0, false); halo.rotation.x = PI / 2; halo.visible = false;
  function arrange(on) { if (on === !!arr) return; if (on) { endLoo(); arr = { id: null, at: null }; } else { drop(); arr = null; halo.visible = false; } }
  function grab() { let best = null; for (const id in SPOT) if (seen(id)) { const h = ray.intersectObject(thing(id), true)[0]; if (h && (!best || h.distance < best.d)) best = { id, d: h.distance }; } if (!best) return false; const g = thing(best.id).position, p = wall(best.id) ? onPlane(Z, g.z) : onPlane(Y, 0); if (!p) return false; Object.assign(arr, { id: best.id, at: [g.x, g.z], off: [g.x - p.x, g.z - p.z] }); snd.pop(420); hooks.onTouch?.(); return true; }
  function carry() { const id = arr?.id; if (!id) return; const p = wall(id) ? onPlane(Z, SPOT[id]()[1]) : onPlane(Y, 0); if (p) arr.at = hold(id, p.x + arr.off[0], p.z + arr.off[1]); }
  function drop() { const id = arr?.id; if (!id) return; const q = nearest(id, ...arr.at); arr.id = null; if (q) keep(id, q); snd.bounce(.5); }
  const keep = (id, q) => hooks.onPlace?.(tall ? 'dik' : 'yatay', id, q && [Math.round(q[0] / (tall ? grow : 1) * 100) / 100, Math.round(q[1] * 100) / 100]);
  function arrTick() { const id = arr?.id; halo.visible = !!id && !wall(id); if (!halo.visible) return; halo.position.set(arr.at[0], .14, arr.at[1]); halo.scale.setScalar(id === 'agac' ? .95 : id === 'kum' ? .75 * tray.scale.x : .72); halo.material.color.set(fits(id, ...arr.at) ? '#ffffff' : '#ef3b2d'); }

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
  // Kum, noktaları inip kalkan bir yüzeydir: pati çukur açar, kenara kum yığılır, örtünce tümsek kalır, çiş kumu koyultur.
  const tray = new T.Group(); world.add(tray); { const m = std('#0f7c86', .4); put(tray, box(1.22, .12, 1, .05), m, 0, .06, 0); for (const d of [-1, 1]) { put(tray, box(.075, .34, 1, .035), m, d * .575, .17, 0); put(tray, box(1.22, .34, .075, .035), m, 0, .17, d * .465); } }
  const TOP = .265, PIT = .105, NX = 52, NZ = 42, sandG = new T.PlaneGeometry(1.1, .88, NX, NZ).rotateX(-PI / 2), sandP = sandG.attributes.position, sandC = new T.BufferAttribute(new Float32Array(sandP.count * 3), 3); sandG.setAttribute('color', sandC);
  const sand = put(tray, sandG, new T.MeshStandardMaterial({ roughness: 1, vertexColors: true, map: paper(256, 256, c => { c.fillStyle = '#ead8a8'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 5200; i++) { c.fillStyle = ['#d3bb80', '#fff3d0', '#c2a56b', '#f6e6bd', '#a98d58'][i % 5]; c.fillRect(random() * 256, random() * 256, 1 + random() * 1.6, 1 + random() * 1.6); } }) }), 0, 0, 0, false);
  const GRAIN = ['#efdcae', '#d9c186', '#fff3d0', '#c9ae73'], grooves = []; let rough = true;
  function groove(x, z, a) { if (abs(x) > .5 || abs(z) > .4) return; grooves.push([x, z, sin(a), cos(a)]); if (grooves.length > 18) grooves.shift(); rough = true; }
  function shapeSand() {
    if (!rough) return; rough = false; const P = sandP.array, C = sandC.array, U = dirt.map(g => g.userData).filter(u => u.pit > .01 || u.fill > .01 || u.wet > .01);
    for (let i = 0; i < sandP.count; i++) {
      const x = P[i * 3], z = P[i * 3 + 2]; let y = TOP + sin(x * 9 + z * 5) * .006 + sin(z * 13 - x * 4) * .005 + sin(x * 31 + z * 27) * .0025, wet = 0;
      for (const u of U) { const r2 = (x - u.x) ** 2 + (z - u.z) ** 2; if (r2 > .12) continue; const r = Math.sqrt(r2), q = 1 + sin(Math.atan2(z - u.z, x - u.x) * 3 + u.x * 9) * .12; if (u.pit) y += u.pit * (-PIT * Math.exp(-((r2 * q) ** 1.4) / .0035) + .042 * Math.exp(-((r * q - .2) ** 2) / .0032)); if (u.fill) y += u.fill * .075 * Math.exp(-r2 * q / .021); if (u.wet) wet = max(wet, u.wet * clamp(1.5 - r * q / (.045 + .085 * u.wet))); }
      for (const [gx, gz, dx, dz] of grooves) { const a = (x - gx) * dx + (z - gz) * dz, b = (x - gx) * dz - (z - gz) * dx; if (abs(a) < .13 && abs(b) < .06) y += (-.016 * Math.exp(-b * b / .00028) + .007 * Math.exp(-((abs(b) - .032) ** 2) / .0002)) * (1 - abs(a) / .13); }
      P[i * 3 + 1] = y; const sh = clamp(1 + (y - TOP) * 2.4, .7, 1.12); C[i * 3] = sh * (1 - wet * .36); C[i * 3 + 1] = sh * (1 - wet * .47); C[i * 3 + 2] = sh * (1 - wet * .72);
    }
    sandP.needsUpdate = sandC.needsUpdate = true; sandG.computeVertexNormals();
  }
  const poops = [[-.4, .23], [-.2, .06], [-.19, .3]].map(([x, z], n) => { const g = new T.Group(), m = std('#6b4024', .55); g.position.set(x, TOP, z); g.rotation.y = n * 1.3; // parça parça, kuma bulanmış
    [[-.055, 0, .02, .5, .15], [.05, .012, -.035, -.7, .13], [.005, .062, .012, 1.5, .115]].forEach(([px, py, pz, a, len], i) => { const o = new T.Group(), r = .036 - i * .003; put(o, new T.TubeGeometry(new T.CatmullRomCurve3([V(-len / 2, 0, 0), V(0, .012, .012), V(len / 2, 0, -.006)]), 10, r, 12), m); for (const d of [-1, 1]) put(o, ball(r, 14), m, d * len / 2, 0, d > 0 ? -.006 : 0).scale.x = d > 0 ? 1.5 : 1; for (let k = 0; k < 7; k++) { const t = random() * 5; put(o, ball(.007, 6), std(GRAIN[k % 4], 1), (random() - .5) * len, cos(t) * r, sin(t) * r, false); } o.position.set(px, py + r, pz); o.rotation.y = a; o.userData = { x: px, y: py + r, z: pz }; g.add(o); }); g.visible = false; tray.add(g); return g; }); let stinkT = 0;
  const pees = [[-.4, -.03], [-.2, -.2], [-.41, -.28]].map(([x, z]) => { const g = new T.Group(), m = std('#a98545', .95); g.position.set(x, TOP, z); for (const [a, b, r] of [[0, 0, .085], [.07, .03, .06], [-.07, .02, .065], [.01, -.055, .06], [-.02, .065, .05]]) { const o = put(g, new T.IcosahedronGeometry(r, 2), m, a, .012, b); o.scale.y = .55; o.rotation.y = a * 40; } g.visible = false; tray.add(g); return g; });
  const dirt = [...pees, ...poops]; // kürek sondan başlar: önce kaka
  for (const g of dirt) Object.assign(g.userData, { x: g.position.x, z: g.position.z, pit: 0, fill: 0, wet: 0, pee: pees.includes(g) });
  let shown = { poops: 0, pees: 0 }, lastKind = 'poops', fresh = true;
  const openOne = () => { const k = shown[lastKind] ? lastKind : shown.poops ? 'poops' : 'pees'; return loo || (state.bare && shown.poops === state.poops && shown.pees === state.pees) ? (k === 'poops' ? poops : pees)[shown[k] - 1] : null; };
  // k: 1 kumla örtülü, 0 açıkta
  function bury(g, k) { const u = g.userData, on = g.visible ? 1 : 0; u.pit = on * (1 - k); u.fill = on * k; u.wet = u.pee ? on * (1 - k * .6) : 0; g.position.y = TOP - PIT + .012 - k * .02; rough = true; }
  function drawDirt(k = 0) { const open = openOne(); poops.forEach((g, i) => { g.visible = i < shown.poops; }); pees.forEach((g, i) => { g.visible = i < shown.pees; }); for (const g of dirt) { g.scale.setScalar(1); if (!g.userData.pee) for (const o of g.children) { o.visible = true; o.scale.setScalar(1); o.position.set(o.userData.x, o.userData.y, o.userData.z); } bury(g, g === open ? k : 1); } }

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
  tool('sunger', g => { put(g, box(.42, .26, .2, .09), std('#ffd34d', .95), 0, 0, .16); put(g, box(.42, .09, .2, .04), std('#3bb58a', .95), 0, .15, .16); for (let i = 0; i < 9; i++) put(g, ball(.035 + (i % 3) * .018, 12), white, cos(i * 2.4) * .19, -.1 + sin(i * 1.9) * .06, .2 + (i % 2) * .06, false); });
  tool('dus', g => { const o = new T.Group(); g.add(o); o.rotation.x = .5; const h = put(o, new T.CylinderGeometry(.11, .24, .14, 28), steel, 0, .05, 0); h.castShadow = true; put(o, new T.CylinderGeometry(.215, .215, .02, 28), teal, 0, -.03, 0); for (let i = 0; i < 12; i++) put(o, ball(.014, 6), white, cos(i * 2.4) * .045 * Math.sqrt(i + 1), -.042, sin(i * 2.4) * .045 * Math.sqrt(i + 1), false); put(o, new T.TubeGeometry(new T.CatmullRomCurve3([V(0, .1, 0), V(.05, .24, .02), V(.22, .36, .06), V(.55, .4, .1)]), 20, .045, 12), steel, 0, 0, 0); put(o, new T.TubeGeometry(new T.CatmullRomCurve3([V(.55, .4, .1), V(.9, .42, .1), V(1.3, .1, 0), V(1.9, -.9, -.2)]), 26, .032, 10), std('#b8c6cc', .4), 0, 0, 0); });
  tool('havlu', g => { // yumuşak, kıvrımlı bez
    const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#ff9fb0'; q.fillRect(0, 0, 128, 128); q.fillStyle = '#fff'; q.fillRect(0, 98, 128, 9); q.fillRect(0, 111, 128, 4); q.fillStyle = 'rgba(150,40,70,.13)'; for (let i = 0; i < 128; i += 4) for (let k = i % 8 ? 2 : 0; k < 128; k += 4) q.fillRect(i, k, 2, 2); const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
    const o = new T.PlaneGeometry(.78, .7, 34, 30), P = o.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), r = hypot(x, y - .06), k = min(1, r * 2.2), a = atan2(y - .06, x); P.setXYZ(i, x * (1 - k * .1) + sin(y * 13) * .018 * k, y * (1 - k * .08) + cos(x * 11) * .02 * k, .3 - r * r * .85 + sin(a * 7 + r * 5) * .045 * k); } o.computeVertexNormals(); put(g, o, new T.MeshStandardMaterial({ map, roughness: 1, side: T.DoubleSide })); });
  tool('scoop', g => { const s = put(g, new T.LatheGeometry([[.001, 0], [.2, .02], [.25, .13], [.235, .13], [.19, .035], [.001, .015]].map(p => new T.Vector2(...p)), 28), red); s.scale.z = .85; const h = put(g, new T.CylinderGeometry(.035, .045, .7, 14), red, .42, .3, .12); h.rotation.z = -.95; });
  tool('cover', g => { const h = put(g, new T.CylinderGeometry(.03, .04, .75, 14), yolk, .12, .42, .16); h.rotation.set(.3, 0, -.3); put(g, box(.42, .07, .07, .03), red, 0, .1, 0); for (let i = 0; i < 6; i++) put(g, new T.CylinderGeometry(.016, .011, .13, 8), red, -.17 + i * .068, .03, 0); });
  tool('dis', g => { put(g, box(.62, .06, .07, .03), std('#4aa3e0', .35), .36, 0, .2).rotation.z = -.12; put(g, box(.2, .05, .075, .02), white, 0, .045, .2); for (let i = 0; i < 5; i++) put(g, box(.022, .1, .06, .008), std(i % 2 ? '#8fdcf2' : '#ffffff', .6), -.07 + i * .035, .1, .2); });
  tool('tirnak', g => { for (const d of [-1, 1]) { const b = put(g, box(.045, .24, .04, .015), steel, d * .035, .06, .16); b.rotation.z = d * .22; const h = put(g, new T.TorusGeometry(.085, .026, 10, 24), yolk, d * .11, -.2, .16); h.scale.y = 1.3; const s = put(g, box(.04, .16, .04, .015), yolk, d * .06, -.07, .16); s.rotation.z = d * -.35; } });
  tool('mendil', g => { const m = std('#ffffff', .95); put(g, ball(.17, 20), m, .05, -.02, .16).scale.set(1.15, .9, .45); for (const [x, y, r] of [[.2, .1, .4], [.24, -.08, -.3], [.12, -.16, .2]]) { const c = put(g, new T.ConeGeometry(.09, .2, 4), m, x, y, .16); c.rotation.z = -1.2 + r; c.scale.z = .4; } });
  tool('pamuk', g => { const s = put(g, new T.CylinderGeometry(.016, .016, .7, 10), std('#6fd0ea', .5), .26, .26, .2); s.rotation.z = -.78; put(g, ball(.055, 16), white, 0, 0, .2).scale.set(1, 1.25, 1); });
  tool('damlalik', g => { const o = new T.Group(); o.position.set(.06, .16, .2); o.rotation.z = -.35; g.add(o); put(o, new T.CylinderGeometry(.045, .045, .3, 18), new T.MeshStandardMaterial({ color: '#bfeefa', roughness: .15, transparent: true, opacity: .75 }), 0, .16, 0); put(o, new T.CylinderGeometry(.036, .036, .16, 18), teal, 0, .1, 0); put(o, new T.ConeGeometry(.045, .12, 18), white, 0, -.04, 0).rotation.x = PI; put(o, ball(.085, 18), red, 0, .38, 0).scale.y = 1.2; });
  tool('hap', g => { const o = new T.Group(); o.position.z = .2; o.rotation.z = .6; g.add(o); put(o, new T.CylinderGeometry(.05, .05, .11, 20), white, 0, -.045, 0); put(o, ball(.05, 18), white, 0, -.1, 0); put(o, new T.CylinderGeometry(.051, .051, .11, 20), red, 0, .055, 0); put(o, ball(.051, 18), red, 0, .11, 0); });
  // Operasyon aletleri: hepsinin ucu (0,0) noktasındadır
  tool('maske', g => { const o = new T.Group(); o.position.z = .12; g.add(o); const c = put(o, new T.LatheGeometry([[.05, .26], [.09, .24], [.16, .12], [.2, 0]].map(p => new T.Vector2(...p)), 36), new T.MeshStandardMaterial({ color: '#dff6ff', roughness: .1, transparent: true, opacity: .5, side: T.DoubleSide, depthWrite: false })); c.rotation.x = PI / 2; put(o, new T.TorusGeometry(.2, .03, 12, 40), teal); put(o, new T.TubeGeometry(new T.CatmullRomCurve3([V(0, 0, .25), V(.06, -.06, .42), V(.35, -.5, .5), V(.6, -1.3, .6), V(.5, -2, .8)]), 30, .035, 10), std('#9fd8e8', .5)); });
  tool('tiras', g => { const o = new T.Group(); o.position.z = .09; o.rotation.z = -.5; g.add(o); put(o, box(.13, .04, .05, .012), steel, 0, .01, 0); for (let i = 0; i < 7; i++) put(o, new T.ConeGeometry(.007, .03, 6), steel, -.048 + i * .016, -.018, 0).rotation.x = PI; put(o, box(.15, .36, .1, .045), std('#7b4fc9', .45), 0, .2, 0); put(o, box(.05, .09, .02, .012), yolk, 0, .22, .055); });
  tool('igne', g => { const o = put(g, new T.TorusGeometry(.075, .0075, 8, 24, PI * 1.1), steel, .07, .03, .06); o.rotation.z = .35; const h = new T.Group(); h.position.set(.13, .07, .06); h.rotation.z = -.75; g.add(h); for (const d of [-1, 1]) { put(h, box(.018, .36, .02, .006), steel, d * .012, .17, 0).rotation.z = d * -.06; put(h, new T.TorusGeometry(.045, .012, 8, 22), steel, d * .05, .38, 0); } });
  let huni; tool('huni', g => { huni = makeCone(); g.add(huni); });
  tool('makas', g => { const o = new T.Group(); o.position.z = .07; o.rotation.z = -.75; g.add(o); g.userData.b = [-1, 1].map(d => { const q = new T.Group(); q.position.y = .16; o.add(q); put(q, box(.022, .17, .014, .006), steel, 0, -.075, d * .006); put(q, box(.02, .16, .016, .006), yolk, d * .03, .08, 0).rotation.z = d * -.3; put(q, new T.TorusGeometry(.045, .014, 8, 22), yolk, d * .065, .19, 0); q.userData.d = d; return q; }); });
  const thread = put(world, new T.CylinderGeometry(.005, .005, 1, 8), std('#2b6fd0', .5), 0, 0, 0, false); thread.visible = false;
  let splinter; tool('cimbiz', g => { for (const d of [-1, 1]) { const b = put(g, box(.03, .62, .05, .012), steel, .2 + d * .035, .24, .2); b.rotation.z = -.62 + d * .07; } splinter = put(g, new T.ConeGeometry(.026, .22, 8), std('#6b3f1d', .7), 0, -.03, .2); splinter.rotation.z = PI - .3; });
  tool('biberon', g => { const o = new T.Group(), glass = new T.MeshStandardMaterial({ color: '#dff6ff', roughness: .1, transparent: true, opacity: .42, depthWrite: false }); o.rotation.set(.75, 0, -.35); g.add(o); const soft = std('#ffb39f', .55); put(o, ball(.034, 16), soft, 0, .02, 0).scale.y = 1.3; put(o, new T.ConeGeometry(.075, .1, 20), soft, 0, .08, 0).rotation.x = 0; put(o, new T.CylinderGeometry(.098, .098, .06, 24), std('#7b4fc9', .5), 0, .15, 0); const milk = put(o, new T.CylinderGeometry(.078, .078, .42, 22), new T.MeshStandardMaterial({ color: '#ffffff', roughness: .5, emissive: '#fff4e0', emissiveIntensity: .45 }), 0, .41, 0, false); put(o, new T.CylinderGeometry(.092, .092, .46, 24), glass, 0, .41, 0); for (let i = 0; i < 4; i++) put(o, box(.07, .008, .004, .002), std('#5d7a86'), 0, .28 + i * .085, .093, false); g.userData.milk = milk; });
  tool('tarti', g => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; put(g, box(.66, .1, .56, .05), std('#ffffff', .35), 0, .055, 0); put(g, new T.CylinderGeometry(.34, .3, .035, 44), std('#9fdbe8', .3), 0, .13, -.02); const s = put(g, box(.44, .17, .03, .012), std('#0f7c86', .5), 0, .09, .3); s.rotation.x = -.35; const d = put(g, new T.PlaneGeometry(.37, .139), new T.MeshBasicMaterial({ map: tex }), 0, .096, .3175, false); d.rotation.x = -.35; g.userData = { ctx: c.getContext('2d'), tex }; });
  tool('kutu', g => { const m = std('#d6a468', .9), d = std('#b98546', .95), W = 1.02, D = 1.02, HH = .46; put(g, box(W, HH, .03, .006), m, 0, HH / 2, D / 2); put(g, box(W, HH, .03, .006), d, 0, HH / 2, -D / 2); for (const x of [-1, 1]) put(g, box(.03, HH, D, .006), d, x * W / 2, HH / 2, 0); put(g, box(.16, HH, .004, .001), std('#f0d9a8', .6), 0, HH / 2, D / 2 + .018, false); g.userData.flaps = [-1, 1].map(x => { const f = new T.Group(); f.position.set(x * W / 2, HH, 0); g.add(f); put(f, box(W / 2, .018, D, .005), m, -x * W / 4, 0, 0); return f; }); });
  tool('kart', g => { put(g, box(.66, .6, .025, .03), std('#fffdf6', .8), 0, -.05, .1); for (const [x, y, w, h] of [[0, .22, .6, .03], [0, -.32, .6, .03], [-.3, -.05, .03, .55], [.3, -.05, .03, .55]]) put(g, box(w, h, .01, .004), std('#ffc53d', .7), x, y, .117, false); const m = std('#7b4fc9', .9), p = new T.Group(); p.position.set(0, -.07, .118); g.add(p); for (const [x, y, a, b] of [[0, -.05, .115, .09], [-.15, .06, .042, .056], [-.055, .125, .044, .06], [.055, .125, .044, .06], [.15, .06, .042, .056]]) put(p, ball(1, 20), m, x, y, 0, false).scale.set(a, b, .006); g.userData.ink = { material: m, group: p }; });
  tool('sargi', g => { const r = put(g, new T.CylinderGeometry(.13, .13, .17, 28), white, .12, .02, .24); r.rotation.x = .35; put(g, new T.CylinderGeometry(.05, .05, .18, 18), std('#ffb9ae', .8), .12, .024, .243).rotation.x = .35; put(g, box(.2, .15, .012, .004), white, -.03, .02, .3).rotation.y = .3; });
  tool('rontgen', () => {}); let claws; tool('kiskac', g => { const m = new T.MeshBasicMaterial({ color: '#ffc53d' }); claws = [-1, 1].map(d => { const o = new T.Group(); o.userData.d = d; g.add(o); const a = put(o, new T.TorusGeometry(.13, .02, 8, 20, 2.1), m, 0, 0, 0, false); a.rotation.z = d > 0 ? -1.05 : PI - 1.05; return o; }); put(g, new T.CylinderGeometry(.018, .018, 3, 10), m, 0, 1.63, 0, false); g.traverse(o => o.layers.set(1)); });
  /* ---------- Röntgen çerçevesi: içine düşen yer, yalnızca kemikleri gören kamerayla yeniden çizilir ---------- */
  const plate = new T.Group(), bars = [0, 1, 2, 3].map(() => put(plate, box(1, 1, .06, .02), white)), grip = put(plate, box(.16, .34, .1, .05), teal), lampOn = put(plate, ball(.035, 14), new T.MeshBasicMaterial({ color: '#3bb58a' }), 0, 0, .06, false); plate.visible = false; world.add(plate); let pw = 1, ph = 1;
  function fitPlate(W, H, handle) { pw = W; ph = H; const t = .075; bars.forEach((b, i) => { i < 2 ? (b.scale.set(W + t * 2, t, 1), b.position.set(0, (i ? 1 : -1) * (H + t) / 2, 0)) : (b.scale.set(t, H, 1), b.position.set((i > 2 ? 1 : -1) * (W + t) / 2, 0, 0)); }); grip.visible = handle; grip.position.set(0, -H / 2 - .2, 0); lampOn.position.set(W / 2, H / 2 + t / 2, .06); }
  function xray() {
    if (!plate.visible || !cat) return; cam.updateMatrixWorld(); const px = (x, y) => { const p = V(x, y, 0).applyQuaternion(plate.quaternion).add(plate.position).project(cam); return [(p.x + 1) / 2 * fw, (p.y + 1) / 2 * full]; }, [x0, y0] = px(-pw / 2, -ph / 2), [x1, y1] = px(pw / 2, ph / 2), a = max(0, x0), b = max(0, y0), W = min(fw, x1) - a, H = min(full, y1) - b; if (W < 2 || H < 2) return;
    gl.setScissor(a, b, W, H); gl.setScissorTest(true); gl.setClearColor(0x0b2a3f, 1); gl.shadowMap.autoUpdate = false; cam.layers.set(1); gl.render(world, cam); cam.layers.set(0); gl.shadowMap.autoUpdate = true; gl.setClearColor(0x000000, 1); gl.setScissorTest(false);
  }

  tool('odul', g => { const m = std('#e9a24a', .7); put(g, ball(.085, 18), m, 0, 0, .25).scale.set(1.4, .85, .5); const t = put(g, new T.ConeGeometry(.07, .12, 4), m, -.14, 0, .25); t.rotation.z = -PI / 2; t.scale.z = .5; put(g, ball(.014, 8), ink, .07, .02, .295); });
  tool('su', g => { put(g, new T.CylinderGeometry(.17, .15, .42, 24), new T.MeshStandardMaterial({ color: '#bfeefa', roughness: .12, transparent: true, opacity: .7 }), .15, .24, 0); put(g, new T.CylinderGeometry(.145, .135, .28, 24), std('#63c4e6', .2), .15, .18, 0); put(g, new T.TorusGeometry(.12, .028, 10, 26), white, .35, .25, 0); put(g, new T.CylinderGeometry(.176, .172, .04, 24), white, .15, .45, 0); });
  tool('stetoskop', g => { const d = put(g, new T.CylinderGeometry(.13, .13, .06, 30), steel, 0, 0, .06); d.rotation.x = PI / 2; const d2 = put(g, new T.CylinderGeometry(.09, .11, .05, 30), teal, 0, 0, .11); d2.rotation.x = PI / 2; put(g, new T.TubeGeometry(new T.CatmullRomCurve3([V(0, 0, .13), V(.1, -.12, .3), V(.4, -.5, .5), V(.6, -1.2, .7), V(.5, -2, .9)]), 30, .028, 10), teal); });
  tool('termometre', g => { const b = put(g, box(.13, .5, .1, .05), white, .12, -.24, .14); b.rotation.z = .45; const s = put(g, box(.08, .16, .02, .01), std('#9be0c3', .3), .15, -.29, .195); s.rotation.z = .45; const t = put(g, new T.CylinderGeometry(.028, .02, .16, 12), steel, -.01, .03, .12); t.rotation.z = .45; });
  // Büyüteç: camın içi aynı odanın yakından çizilmiş halidir. Önce o çizilir, görünmez maske (derinlik) üstüne odanın gelmesini önler.
  const LENS = .58, ZOOM = 2.2, lensCam = new T.PerspectiveCamera(); let magni = false;
  tool('buyutec', g => { put(g, new T.TorusGeometry(LENS + .025, .045, 14, 56), yolk); const m = put(g, new T.CircleGeometry(LENS + .01, 48), new T.MeshBasicMaterial({ colorWrite: false }), 0, 0, 0, false); m.renderOrder = -5; const l = put(g, new T.RingGeometry(LENS * .8, LENS * .9, 40, 1, 1.9, .8), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .55, depthWrite: false }), 0, 0, .02, false); l.renderOrder = 6; const h = put(g, new T.CylinderGeometry(.06, .075, .62, 16), ink, .62, -.66, 0); h.rotation.z = .75; });
  TOOL.buyutec.traverse(o => { o.castShadow = o.receiveShadow = false; });
  function magnify() {
    const g = TOOL.buyutec; if (!magni || !g.visible || !cat) return false; cam.updateMatrixWorld(); g.quaternion.copy(cam.quaternion); g.updateMatrixWorld(true);
    const c = g.position.clone().project(cam), e = V(LENS * g.scale.x, 0, 0).applyQuaternion(cam.quaternion).add(g.position).project(cam), rx = hypot(e.x - c.x, (e.y - c.y) * full / fw), ry = rx * fw / full, m = lensCam.projectionMatrix.copy(cam.projectionMatrix).elements;
    for (let i = 0; i < 16; i += 4) { m[i] = ZOOM / rx * (m[i] - c.x * m[i + 3]); m[i + 1] = ZOOM / ry * (m[i + 1] - c.y * m[i + 3]); } lensCam.projectionMatrixInverse.copy(lensCam.projectionMatrix).invert(); lensCam.position.copy(cam.position); lensCam.quaternion.copy(cam.quaternion);
    const x = (c.x - rx + 1) / 2 * fw, y = (c.y - ry + 1) / 2 * full, r = ring.visible; g.visible = ring.visible = false; gl.autoClear = false; gl.clear(); gl.setViewport(x, y, rx * fw, ry * full); gl.setScissor(x, y, rx * fw, ry * full); gl.setScissorTest(true); gl.render(world, lensCam);
    gl.setScissorTest(false); gl.setViewport(0, 0, fw, full); g.visible = true; ring.visible = r; gl.clearDepth(); gl.shadowMap.autoUpdate = false; gl.render(world, cam); gl.shadowMap.autoUpdate = gl.autoClear = true; return true;
  }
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
  const S = { yavru: .8, genc: .91, yetiskin: 1, b0: .44, b1: .47, b2: .5, b3: .56, b4: .64, b5: .72 }, size = () => S[stage] ?? 1;
  const spot = { chest: V(0, .86, .62), belly: V(0, .5, .6), brow: V(0, 1.86, .62), cheek: V(.42, 1.5, .5), back: V(.42, .75, .3) };
  const at = name => spot[name].clone().multiplyScalar(cat?.size ?? 1).add(cat ? cat.root.position : V());
  const headPos = () => cat.headG.getWorldPosition(V());

  /* ---------- Misafir kedi ---------- */
  let pals = null; const two = () => state.pals && pals?.on;
  function enterPals(next) {
    pals ??= createPals({ world, cam, host: () => cat, arrive, onPlane, put, box, std, ball, bit, hearts, sparkle, calm, happy: sec => moodHold('happy', sec, true), hooks: { onProgress: v => hooks.onProgress(v), onPal: k => hooks.onPal?.(k), onScene: id => hooks.onScene?.(id), onZ: p => hooks.onZ?.(screen(p)), onTouch: () => hooks.onTouch?.(), onPurr: () => { purrT -= .03; if (purrT < 0) { purrT = .13; hooks.onPurr?.(); } }, shade: blob.material, groom: (c, h, d) => { const f = h.object.userData.fur, q = f.skin.getWorldQuaternion(new T.Quaternion()).invert(), sc = 1 / c.size; f.stroke(f.group.worldToLocal(h.point.clone()), d.clone().normalize().applyQuaternion(q), .26 * sc, .3); } } });
    if (pals.on) pals.leave(); joy = 0; touchP = null; wantOrbit = wantTip = 0; if (next) pals.enter(next);
  }

  /* ---------- Balkon ---------- */
  let yard = null, snack = null; // snack: kedinin balkonda yaptığı şey
  function enterYard(on) {
    if (on && !yard) { yard = createBalcony({ put, box, std, paper, bit, sparkle, calm, hooks }); world.add(yard.root); } room.visible = !on; if (yard) { yard.root.visible = on; yard.fresh = true; yard.reset(); } const late = endSnack(); if (on && garden) yard.set(...garden);
    if (cat && !on && !state.asleep && !state.pals) arrive(); else if (cat) { cat.hops = []; cat.heading = 0; cat.root.position.set(on ? 1.1 : 0, 0, on ? -.9 : 0); cat.goTo(0, 0); } joy = 0; touchP = null; wantOrbit = wantTip = 0; if (late) setTimeout(late); // yarıda kalan sahnenin sözü kaybolmaz
  }
  let garden = null;
  function endSnack() { if (!snack) return; const k = snack; snack = null; if (k.bunch) yard.bunch(''); calmMoment(); Object.assign(cat, { chewing: false, mode: 'idle', heading: 0 }); cat.goTo(0, 0); return k.done; }
  function offer(id, kid, done) { if (!yard || !cat) return done?.(); endSnack()?.(); cat.hops = []; if (cat.root.position.y > .05) cat.root.position.y = 0; cat.goTo(0, 0, 0, 2.2); snack = { id, kid, done, t: 0, beat: -1, bunch: id === 'aycicek' ? null : yard.bunch(id) }; if (id === 'aycicek') yard.birdCome(); else { snack.bunch.position.set(id === 'nane' ? .5 * size() : 0, .06, 1.02 * size()); snack.bunch.scale.setScalar(id === 'nane' ? .72 : .85); snd.rustle(); } }
  function snackTick(dt) {
    const k = snack; if (!k) { if (yard.fly && !job && !ptr.down && !cat.busy && joy < .2) cat.look = yard.fly; return; }
    if (job) return; if (!k.there) { if (cat.busy) return; k.there = true; cat.heading = 0; } k.t += dt; const t = k.t, beat = (each, f) => { const n = Math.floor(t / each); if (n > k.beat) { k.beat = n; f(n); } }, end = T => { if (t > T) endSnack()?.(); }; cat.stay = true; cat.look = null; cat.glance = [0, 0];
    if (k.id === 'aycicek') { const b = yard.bird; cat.heading = 2.3; cat.tu = .2; cat.flick = .7; if (b) { cat.look = b.position; cat.glance = [0, .3]; } const talk = t > 1.3 && t < 6 && t % 1.5 < .5; cat.jaw = talk ? sin(t * 70) > 0 ? .5 : .12 : 0; beat(1.5, n => { if (n && n < 4) snd.chatter(); }); return end(7.4); }
    const s = 1.02 * size();
    if (k.id === 'cim') { k.bunch.position.z = s; if (t < 1) { cat.nod = .5; beat(.33, () => snd.sniff()); return; } cat.mode = 'eat'; cat.chewing = true; const u = (t - 1) / .33; cat.jaw = max(0, sin(u % 1 * PI * 2)); cat.dip = Math.floor(u) % 4 === 0 ? 1 : .76; k.bunch.grow(max(.25, 3 - u * .2)); beat(.33, n => { snd.chew(false, n); cat.boing(.12); if (n % 2) bit('dot', ['#8ed35c', '#57a640'][n % 4 >> 1], V((random() - .5) * .3, .35, s + .1), V((random() - .5) * 1.4, 1.2, .8), { life: .6, scale: .8, floor: .05 }); }); if (t > 5.2) { cat.mode = 'idle'; cat.chewing = false; hearts(headPos().add(V(0, .8, .2)), 4); snd.trill(); moodHold('happy', 2.5, true); end(5.2); } return; }
    if (t < 1.6) { cat.nod = .55 + sin(t * 18) * .05; beat(.33, () => snd.sniff()); return; } cat.nod = 0;
    if (k.kid) { cat.tilt = .28; cat.lidTo = .1; beat(9, () => snd.mew()); return end(3.4); }
    cat.flop = t < 6.4 ? 1 : 0; cat.pawT = .25; for (const i of [0, 1]) cat.p.paw[i] = t < 6.4 ? .6 + sin(t * 4.4 + i * 1.8) * .3 : cat.p.paw[i] * .9; cat.leanTo = sin(t * 2.6) * .7; cat.lidTo = sin(t * 1.9) > 0 ? 1 : .15; joy = max(joy, .6); k.bunch.rotation.z = sin(t * 5) * .15; beat(1.1, n => { hearts(headPos().add(V(0, .6, .3)), 1); if (n % 2) snd.trill(); }); end(7.2);
  }

  function set(next) {
    const pal = state.pals?.id !== next.pals?.id, was = phase, step2 = !!state.yard !== !!next.yard, moved = !!state.clinic !== !!next.clinic || state.who !== next.who; if (state.asleep && !next.asleep && !moved) { wish = 'gerin'; momT = 1.4; } state = next; phase = next.phase; skin(next.theme); wantNight = next.asleep ? 1 : 0;
    eggG.visible = phase === 'egg'; nest.visible = phase === 'egg'; shellG.visible = phase === 'naming'; tray.visible = phase === 'home' && !next.clinic; furnish(next.pals ? (next.home ?? []).filter(id => !floorIds.includes(id)) : phase === 'home' && !next.clinic ? [...next.home ?? [], ...((next.home ?? []).includes('tirmalama') ? [] : ['tahta'])] : []);
    if (pal && !next.pals) enterPals(null); if (phase === 'egg') { paintEgg(next.warmth); if (cat) { cat.dispose(); cat = null; } blob.visible = true; return; }
    if ((loo || scr || mom) && (next.clinic || next.asleep || phase !== 'home')) endLoo();
    stage = phase === 'naming' ? 'yavru' : next.stage; const key = next.coat + stage;
    if (!cat || cat.key !== key) { endLoo(); const old = cat; cat?.dispose(); cat = new Cat({ coat: next.coat, stage }); cat.route = route; world.add(cat.root); snd.setVoice({ genc: 1.15, yetiskin: 1, yavru: 1.35 }[stage] ?? 1.62); cat.onLand = () => snd.land(); cat.onStep = () => snd.step(); if (old && was === 'home' && moved) { if (!next.clinic && !next.asleep) arrive(); } else if (old && was === 'home') { sparkle(headPos(), 24); cat.boing(1); } if (job?.kind === 'banyo') regrow(job); if (was === 'egg') { burst(V(0, 1, .5), ['#fffaf0', '#ffffff', '#ef5a45'], 26, 'chip'); snd.crack(); cat.boing(1.2); } }
    cat.root.position.z = phase === 'naming' ? .28 : cat.root.position.z; if (phase === 'naming') cat.root.position.y = .1;
    cat.mend = next.mend; if (job?.kind !== 'operasyon') cat.operate(opLook(next.op)); cat.blind = !!next.blind; if (next.cast && job?.act !== 'ac' && job?.act !== 'sar') cat.wrap(1); cat.dress({ ill: next.ill || next.trace || null, mild: !next.ill && !!next.trace, look: next.look, mess: clamp(.12 + next.tangle / 9, 0, 1), mud: next.mud ?? 0 }); cat.fault(); for (const g of job?.hid ?? []) g.visible = false; for (const k of ['poops', 'pees']) if (fresh || was !== 'home' || moved || next.asleep || next[k] < shown[k]) shown[k] = next[k]; // artanı kedi kendisi yapar
    fresh = false; if (!loo && job?.kind !== 'scoop' && job?.kind !== 'cover') drawDirt();
    if (step2) enterYard(!!next.yard); if (pal && next.pals) enterPals(next.pals); else if (next.pals) pals.level(next.pals.lv); moodNow = next.mood; if (!eating && !snack && !two()) cat.mode = next.asleep ? 'sleep' : 'idle';
  }

  /* ---------- Bakım işleri ---------- */
  let job = null, eating = null, auto = null;
  /* ---------- Kum kabı: git, kokla, çukur aç, dön, çömelip yap, dönüp kokla, ört, patini silkele ---------- */
  let loo = null;
  const step = (name) => { loo.step = name; loo.t = loo.cool = 0; loo.beat = -1; hooks.onLoo?.(); };
  const spotOf = l => l.g.getWorldPosition(V()).setY((TOP - .02) * tray.scale.x);
  // Kedi kabın içinde, çukurun yanında durur: önce çukura bakıp eşeler, sonra olduğu yerde döner, çukur arkasında kalır.
  const DIG = -1.4, SQUAT = 1.75, stand = l => { const p = spotOf(l), d = .66 * cat.size; return { x: p.x + .97 * d, y: p.y, z: p.z - .24 * d }; };
  const rear = () => cat.pose.localToWorld(V(0, .2, -.44)), paw = i => cat.legs[i].localToWorld(V(0, -.68, .08));
  function grains(at, n, dir, force = 1) { for (let i = 0; i < n; i++) bit('dot', GRAIN[i % 4], at.clone().add(V((random() - .5) * .1, .02, (random() - .5) * .1)), V(dir.x * force * (.5 + random()) + (random() - .5) * .9, .7 + random() * 1.3, dir.z * force * (.5 + random()) + (random() - .5) * .7), { life: .55 + random() * .4, floor: random() < .6 ? TOP * tray.scale.x : .1, scale: .22 + random() * .3, grav: -6.5 }); }
  // Patiler sırayla uzanır, kumu kendine doğru çeker. Her çekişte bir kez hit çağrılır.
  function rake(l, time, hit) {
    const n = Math.floor(l.t / time), k = l.t / time % 1, i = n % 2; cat.pawT = .25; cat.p.paw[i] = k < .35 ? .72 * sin(k / .35 * PI / 2) : .72 * cos((k - .35) / .65 * PI / 2) - .1 * sin((k - .35) / .65 * PI); cat.p.paw[1 - i] = ease(cat.p.paw[1 - i], 0, 14, .016); cat.leanTo = (i ? -1 : 1) * .35;
    if (k > .42 && l.beat < n) { l.beat = n; snd.dig(); cat.boing(-.16); const at = paw(i), q = tray.worldToLocal(at.clone()); groove(q.x, q.z, cat.heading - tray.rotation.y + (random() - .5) * .5); hit(at, i); }
  }
  function endLoo() { endScratch(); endMoment(); if (!loo) return; loo = null; shown = { poops: state.poops, pees: state.pees }; calmLoo(); cat.hops = []; drawDirt(); if (state.clinic) cat.root.position.y = 0; cat.goTo(0, 0, 0, 2.6); }
  /* ---------- Tırmalama: arada kendiliğinden, dokununca hemen ---------- */
  let scr = null, scrT = 14 + random() * 10; const SIDE = 1.3, post = () => [HOME.tirmalama, HOME.tahta].find(g => g?.visible);
  const idle = () => phase === 'home' && !state.clinic && !state.asleep && !job && !eating && !paused && !loo && !scr && !mom && !arr && !cat.busy;
  function endScratch() { if (!scr) return; scr = null; hooks.onMoment?.(null); scrT = 45 + random() * 45; cat.rear = 0; cat.stay = false; cat.hops = []; cat.goTo(0, 0, 0, 2.6); }
  const treeOn = () => seen('agac') && abs(room.userData.tree.position.x) < lim(-1.6) + .3 && room.userData.tree;
  function goScratch(which) { const all = [post(), treeOn()].filter(Boolean), g = which ?? all[random() * all.length | 0]; if (!g || !idle() || state.ill === 'kirik' || state.ill === 'pati') return false; const d = far(), x = column(g), side = SIDE * sideOf(g.position.x); scr = { step: 'go', t: 0, beat: -1, g, x, side }; cat.goTo(x - sin(side) * d, g.position.z - cos(side) * d); hooks.onLoo?.(); return true; }
  function scratchTick(dt) {
    if (!scr) { if (!idle() || ptr.down) return; scrT -= dt; if (scrT <= 0 && !goScratch()) scrT = 30; return; }
    const c = scr; c.t += dt; if (c.step === 'go') { if (!cat.busy) { cat.stay = true; c.step = 'turn'; c.t = 0; } return; }
    if (c.step === 'leave') { if (!cat.busy) { scr = null; scrT = 45 + random() * 45; snd.trill(); hooks.onLoo?.(); } return; }
    cat.heading = c.side; cat.look = null; cat.glance = [0, -.12]; if (c.step === 'turn') { if (c.t > .45) { c.step = 'scratch'; c.t = 0; hooks.onMoment?.('tirmala'); hooks.onLoo?.(); } return; }
    // Uzanır, tırnağını takar, aşağı çeker. Patiler sırayla çalışır.
    const on = c.t < 3.9; cat.rear = on ? 1 : 0; cat.pawT = .25; const T1 = .46, k = [0, 1].map(i => (c.t / T1 / 2 + i * .5) % 1), up = min(1, c.t * 3) * (on ? 1 : max(0, 1 - (c.t - 3.9) * 4)); for (const i of [0, 1]) cat.p.paw[i] = up * (k[i] < .35 ? .88 + .42 * sin(k[i] / .35 * PI / 2) : 1.3 - .42 * (k[i] - .35) / .65);
    const n = Math.floor(c.t / T1 - .35); if (on && n > c.beat) { c.beat = n; snd.scratch(); moodHold('happy', .5, true); const i = n % 2, dir = sideOf(c.side), at = V(c.x - sin(c.side) * .16, (1.12 + i * .08) * cat.size, c.g.position.z - cos(c.side) * .16); for (let q = 0; q < 4; q++) bit('dot', ['#f4e2b8', '#cfae6e', '#ead2a0'][q % 3], at.clone().add(V(0, -random() * .2, (random() - .5) * .16)), V((-.3 - random() * .7) * dir, .2 + random() * .5, random() * .6), { life: .7, floor: .1, scale: .25 + random() * .2 }); }
    if (c.t > 4.2) { c.step = 'leave'; cat.stay = false; cat.rear = 0; cat.goTo(0, 0); hooks.onMoment?.(null); hooks.onLoo?.(); }
  }
  /* ---------- Kedi dili: boş kalan kedi kendiliğinden bir şey yapar ---------- */
  const LONG = { kirp: 6.4, yala: 7.6, gerin: 3.4, yogur: 6.5, kuyruk: 20, somun: 8.5, gobek: 6.5, pencere: 9, yeter: 5 };
  let mom = null, momT = 9 + random() * 5, wish = '', lastMom = '', petN = 0, bird = null;
  /* ---------- Dokununca cevap veren oda ---------- */
  const swings = [], mark = put(world, new T.TorusGeometry(.2, .02, 8, 40), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }), 0, .13, 0, false); mark.rotation.x = PI / 2; mark.visible = false; let markT = 0, lampOff = false, rush = 0, swim = 0;
  const swing = (o, amp, axis = 'z') => { const w = swings.find(q => q.o === o); if (w) w.t = 0; else swings.push({ o, amp, axis, t: 0 }); };
  const free = () => phase === 'home' && !state.clinic && !state.asleep && !job && !eating && !paused && !loo && !arr && cat && !cat.act;
  const settle = () => { endScratch(); endMoment(); cat.hops = []; };
  // Parmağın altındaki eşyalardan en öndeki
  const nearHit = list => { let r = { o: null, d: Infinity }; for (const o of list) if (o?.visible !== false && o) { const h = ray.intersectObject(o, true)[0]; if (h && h.distance < r.d) r = { o, d: h.distance }; } return r; };
  function touchRoom() {
    if (phase !== 'home' || state.clinic || job || paused) return; const u = room.userData, front = nearHit([HOME.akvaryum, HOME.fener, HOME.minder, u.potG, u.pane, u.board, seen('agac') && u.tree]).o;
    if (front && front === HOME.akvaryum) { rush = 1; snd.bubble(); const p = HOME.akvaryum.position; for (let i = 0; i < 6; i++) bit('dot', '#e6f8ff', V(p.x + (random() - .5) * .5, p.y + .15, p.z + .2), V((random() - .5) * .2, .35 + random() * .3, 0), { life: .9, grav: .2, scale: .7 + random() * .7 }); hooks.onTouch?.(); return; }
    if (front && front === HOME.fener) { lampOff = !lampOff; swing(HOME.fener, .16); snd.tick(); hooks.onTouch?.(); return; }
    if (front && front === HOME.minder) { if (free() && !limp()) { settle(); goMoment('minder'); hooks.onTouch?.(); } return; }
    if (front === u.potG) { swing(u.potG, .3); snd.rustle(); burst(u.potG.getWorldPosition(V()).add(V(0, .4, .1)), ['#3bb58a', '#6fcf97'], 4, 'chip'); hooks.onTouch?.(); return; }
    if (front === u.pane) { if (free() && !state.ill) { settle(); goMoment('pencere'); } snd.tick(); hooks.onTouch?.(); return; }
    if (front === u.board) { swing(u.board, .05); snd.pop(); hooks.onBoard?.(); return; }
    // Ağacın üstüne dokununca tırmanır, direğine dokununca tırmalar
    if (front === u.tree) { const top = ray.intersectObject(u.tree, true)[0].point.y > 1.2; swing(u.cordG, .7); snd.swish(); hooks.onTouch?.(); if (treeOn() && free() && !limp() && mom?.id !== 'agac') { settle(); if (top) goMoment('agac'); else if (!goScratch(u.tree)) cat.goTo(0, 0); } return; }
    const p = onPlane(Y, .1); if (!p || p.z < -2.3 || p.z > 3) return; if (!free() || limp()) { if (state.asleep) return; if (!limp()) return; }
    mark.position.set(p.x, .13, p.z); mark.visible = true; markT = 0; snd.pop(380); hooks.onTouch?.(); if (limp()) { cat.look = null; snd.sadMeow(); return; }
    settle(); const wideX = max(1.15, lim(0) - .7), [x, z] = clear(clamp(p.x, -wideX, wideX), clamp(p.z, -1.4, .95)); // eşyanın içine değil, önüne gelir
    mom = { id: 'gel', t: 0, beat: -1, away: true }; cat.goTo(x, z, 0, 1.9);
  }
  const limp = () => state.ill === 'kirik' || state.ill === 'pati';
  function roomTick(dt) {
    for (let i = swings.length; i--;) { const w = swings[i]; w.t += dt; w.o.rotation[w.axis] = sin(w.t * 9) * w.amp * Math.exp(-w.t * 2); if (w.t > 3) { w.o.rotation[w.axis] = 0; swings.splice(i, 1); } }
    rush = max(0, rush - dt * .5); swim += dt * (.35 + rush * 2.6); if (mark.visible) { markT += dt; mark.scale.setScalar(.5 + markT * 2.2); mark.material.opacity = max(0, .85 - markT * 1.5); if (markT > .6) mark.visible = false; }
  }

  /* ---------- Okşama: kedi, elin nerede olduğunu hisseder ---------- */
  const felt = {}; let zone = '', rubbing = false, sweetT = 0, purrT = 0, grabbed = 0;
  function zoneOf(h) {
    const f = h.object.userData.fur; if (f === cat.earL || f === cat.earR) return 'kulak'; if (f !== cat.head && f !== cat.body) return f === cat.pawL || f === cat.pawR ? 'pati' : 'sirt';
    const p = f.group.worldToLocal(h.point.clone()); return f === cat.body ? abs(p.x) > .24 ? 'sirt' : 'gogus' : p.y < -.27 ? 'cene' : p.y > .16 ? 'kulak' : 'yanak';
  }
  // Yavaş el sevilir, hızlı el rahatsız eder. Sevdiği yer bulununca haber verir.
  function feel(h, l, fast) {
    const z = zoneOf(h); zone = z; if (mom?.id === 'yeter') return 0; if (phase !== 'home' || state.clinic || state.asleep || state.ill || eating || loo) return 1; if (mom?.id === 'gobek' && z !== 'kulak' && z !== 'yanak' && z !== 'cene') { grabbed += l; if (grabbed > .5 && !mom.grab) { mom.grab = mom.t; snd.mew(); hooks.onGrab?.(); } return 0; }
    if (fast) return 2; const n = felt[z] = (felt[z] ?? 0) + l, fav = z === state.fav;
    if (fav && n > 2.4 && sweetT <= 0) { sweetT = 14; felt[z] = 0; hearts(headPos().add(V(0, .7, .2)), 5); sparkle(headPos().add(V(0, .3, .4)), 8); snd.trill(); hooks.onSweet?.(true); } else if (!fav && n > 4.5 && sweetT <= 0) { sweetT = 9; felt[z] = 0; hooks.onSweet?.(false); }
    return fav ? .4 : 1;
  }
  function petTick(dt) {
    sweetT = max(0, sweetT - dt); mirT = rubbing && joy > .45 ? 1.5 : max(0, mirT - dt); for (const z in felt) felt[z] = max(0, felt[z] - dt * .12); const on = ptr.down && ptr.on === 'cat' && phase === 'home' && !job && !eating && !loo && !scr && !cat.busy && !state.asleep && (!mom || mom.id === 'gel' || mom.id === 'minder' || mom.id === 'agac');
    if (!on) { if (rubbing) { rubbing = false; Object.assign(cat, { lift: 0, flat: 0, tu: 0, nod: 0, lidTo: null }); } return; }
    rubbing = true; ptr.t += dt; if (ptr.moved < .05 && ptr.t > .4) { ptr.hold = true; joy = min(.75, joy + dt * .5); } // el duruyorsa kedi kendisi yaslanır
    const k = min(1, joy * 2), side = touchP ? clamp((touchP.x - cat.root.position.x) * 1.8, -1, 1) : 0, love = zone === state.fav && !state.ill && !state.clinic; if (state.ill) return;
    cat.lift = zone === 'cene' ? k : 0; cat.nod = zone === 'kulak' ? .16 * k : 0; cat.flat = zone === 'kulak' ? .35 * k : 0; cat.tu = zone === 'sirt' || love ? k : 0; cat.lidTo = joy > .25 ? 1 : .25;
    if (zone === 'yanak') { cat.leanTo = side * 1.3; cat.tilt = -side * .3 + sin(clock * 3) * .06; } else if (zone === 'cene') { cat.leanTo = side * .4; cat.tilt = side * .16; } else if (zone === 'kulak') cat.tilt = -side * .2; else if (zone === 'sirt') { cat.leanTo = side * 1.5; }
    if (joy > .5 && (love || zone === 'gogus')) { cat.pawT = .25; for (const i of [0, 1]) cat.p.paw[i] = max(0, sin(clock * 5 + i * PI)) * .3; }
    if (joy > .3) { purrT -= dt; if (purrT < 0) { purrT = .13; hooks.onPurr?.(); } }
  }
  function calmMoment() { Object.assign(cat, { lidTo: null, licking: false, nod: 0, bow: 0, loaf: 0, flop: 0, flat: 0, tu: 0, flick: 0, up: false, stay: false, jaw: 0, look: null, tilt: 0, leanTo: 0 }); }
  function endMoment() { if (!mom) return; mom = null; momT = 20 + random() * 18; calmMoment(); if (bird) bird.visible = false; cat.hops = []; cat.goTo(0, 0, 0, 2.6); hooks.onMoment?.(null); }
  function goMoment(id) {
    grabbed = 0; mom = { id, t: 0, beat: -1 }; lastMom = id; if (id === 'pencere') { const x = .15; const q = clear(x, -1.3); mom.away = true; mom.face = atan2(-1.15 - q[0], -2.3 - q[1]); cat.goTo(...q); return; }
    if (id === 'minder') { const p = HOME.minder.position; mom.away = true; cat.goTo(p.x, p.z, .24, 1.5); return; }
    if (id === 'agac') { const g = room.userData.tree.position, d = sideOf(g.x), x = g.x - d * 1.3, z = g.z + .1; mom.away = true; cat.goTo(x, z, 0, 1.5); cat.hops.push({ to: { x: g.x + .16 * d, z: g.z, y: TREE }, high: .5, time: .62, t: 0, face: d * PI / 2 }); return; }
    if (id === 'kuyruk') { mom.away = true; cat.goTo(...clear(-.7, -.6)); cat.goTo(...clear(.3, .75)); } hooks.onMoment?.(id);
  }
  function pickMoment() {
    const nest = [seen('minder') && 'minder', treeOn() && 'agac'].filter(q => q && q !== lastMom); if (!wish && nest.length && !limp() && random() < .28) return nest[random() * nest.length | 0]; // eşyalarını kendiliğinden de kullanır
    const all = Object.keys(LONG).filter(id => id !== 'yeter' && id !== lastMom), fresh = all.filter(id => !state.signs?.includes(id)), from = fresh.length && random() < .7 ? fresh : all; return from[random() * from.length | 0];
  }
  function makeBird() { bird = new T.Group(); const b = std('#4a90d9', .8), y = std('#ffc53d', .5); put(bird, ball(.11, 16), b).scale.set(1, .95, 1.25); put(bird, ball(.075, 16), b, 0, .11, .08); put(bird, ball(.07, 12), std('#fff3d0', .9), 0, -.03, .07); const k = put(bird, new T.ConeGeometry(.022, .06, 8), y, 0, .1, .17); k.rotation.x = PI / 2; for (const d of [-1, 1]) put(bird, ball(.013, 8), std('#22343c', .3), d * .045, .13, .135, false); bird.wings = [-1, 1].map(d => { const w = put(bird, ball(.08, 12), std('#2f6fb3', .8), d * .1, .02, -.02); w.scale.set(.35, .7, 1.2); w.userData.d = d; return w; }); const t = put(bird, box(.07, .02, .16, .008), b, 0, 0, -.18); t.rotation.x = .3; room.add(bird); }
  function momentTick(dt) {
    petN = max(0, petN - dt * .3);
    if (!mom) { if (!idle() || ptr.down || state.ill || joy > .2) return; momT -= dt; if (momT <= 0) { goMoment(wish || pickMoment()); wish = ''; } return; }
    const m = mom, id = m.id, s = size(), over = () => { mom = null; momT = 20 + random() * 18; calmMoment(); hooks.onMoment?.(null); if (m.away) cat.goTo(0, 0); }; m.t += dt; const t = m.t, on = t < LONG[id] - .5, beat = (each, f) => { const n = Math.floor(t / each); if (n > m.beat) { m.beat = n; f(n); } };
    if (id === 'kuyruk') { cat.tu = 1; if (!cat.busy) { cat.stay = true; cat.heading = 0; m.end ??= t + 2.6; if (!m.said) { m.said = true; snd.trill(); hearts(headPos().add(V(0, .7, .2)), 2); moodHold('happy', 1.4, true); } if (t > m.end) { m.away = true; over(); } } return; }
    if (id === 'gel' || id === 'minder' || id === 'agac') {
      petN = 0;
      if (!m.there) { if (cat.busy) { m.t = 0; return; } m.there = true; m.beat = -1; if (id === 'agac') { swing(room.userData.cordG, .4); snd.trill(); } }
      cat.stay = true; cat.look = null; cat.glance = [0, 0]; cat.heading = id === 'gel' ? 0 : id === 'agac' ? -.35 * sideOf(cat.root.position.x) : .5; if (id === 'gel') { cat.nod = t < 1 ? .55 + sin(t * 18) * .05 : 0; if (t < 1) beat(.33, () => snd.sniff()); else { if (!m.said) { m.said = true; snd.trill(); } cat.look = cam.position; } if (ptr.down && ptr.on === 'cat') m.t = min(t, 4); if (t > 8) over(); return; }
      if (ptr.down && ptr.on === 'cat') m.t = min(t, 9); cat.loaf = t < 13 ? 1 : 0; if (!rubbing) cat.lidTo = t > 2 ? 1 : .3; beat(3, () => snd.purr(.4)); if (t > 13.6) over(); return;
    }
    if (id === 'pencere') {
      if (!m.there) { if (cat.busy) { m.t = 0; return; } m.there = true; m.beat = -1; if (!bird) makeBird(); bird.visible = true; snd.tweet(); hooks.onMoment?.(id); }
      const near = min(1, t / 1.1), gone = max(0, t - LONG.pencere + 1), fly = near < 1 || gone > 0; bird.position.set(-1.15 + (1 - near) * 1.7 + gone * 2.2, 2.02 + (1 - near) * .9 + gone * 1.3 + (fly ? 0 : abs(sin(t * 5)) * (sin(t * 1.7) > .4 ? .05 : 0)), -2.24); bird.rotation.y = gone ? 1.4 : near < 1 ? -1.4 : .35 + sin(t * 2.1) * .7; for (const w of bird.wings) w.rotation.z = fly ? w.userData.d * (.6 + sin(t * 42) * .9) : 0;
      cat.stay = true; cat.heading = m.face; cat.look = null; cat.glance = [0, .42]; cat.flick = .7; cat.tu = .2; cat.rear = 0; const talk = near === 1 && !gone && t % 1.5 < .5; cat.jaw = talk ? (sin(t * 70) > 0 ? .5 : .12) : 0; if (near === 1 && !gone) beat(1.5, () => snd.chatter()); if (t > LONG.pencere) { bird.visible = false; over(); } return;
    }
    cat.stay = true; cat.heading = id === 'yeter' ? .4 : id === 'gerin' ? .7 : id === 'somun' ? .35 : id === 'yala' ? .2 : 0; cat.look = null; cat.glance = [0, 0];
    if (id === 'kirp') { cat.look = cam.position; cat.lidTo = on && t % 2.1 > .7 && t % 2.1 < 1.6 ? 1 : .12; if (t > 1) beat(2.1, () => snd.purr(.4)); }
    else if (id === 'yala') { const lick = t % 3.8 < 2; cat.licking = on && lick; cat.pawT = .25; const up = on ? 1 : max(0, (LONG.yala - t) * 2); cat.p.paw[1] = ease(cat.p.paw[1], up * (lick ? 1.12 + sin(t * 6) * .05 : 1.32 + sin(t * 8) * .2), 9, dt); cat.nod = on && lick ? .28 : 0; if (lick) { cat.look = pawTip(1); cat.tilt = -.12; } else { cat.lidTo = 1; cat.tilt = -.2 - sin(t * 8) * .1; } if (lick) cat.lidTo = 1; beat(.42, n => { if (on && t % 3.8 < 2 && n) snd.lick(); }); }
    else if (id === 'gerin') { cat.up = true; cat.bow = t > .35 && t < 2.5 ? 1 : 0; cat.tu = 1; cat.lidTo = cat.bow ? 1 : .2; if (t > .5) beat(9, () => snd.trill()); }
    else if (id === 'yogur') { cat.pawT = .25; for (const i of [0, 1]) cat.p.paw[i] = on ? .16 + max(0, sin(t * 5.2 + i * PI)) * .34 : cat.p.paw[i] * .9; cat.leanTo = on ? sin(t * 5.2) * .3 : 0; cat.lidTo = 1; joy = max(joy, .5); }
    else if (id === 'somun') { cat.loaf = on ? 1 : 0; cat.lidTo = on ? (t % 3.4 > 1.2 ? 1 : .15) : 0; }
    else if (id === 'gobek' && m.grab) { const g = t - m.grab; cat.flop = 1; cat.pawT = .25; for (const i of [0, 1]) cat.p.paw[i] = ease(cat.p.paw[i], g < 1.2 ? 1.15 + sin(t * 26 + i * PI) * .16 : .2, 14, dt); cat.lidTo = 0; cat.jaw = g < 1.2 ? .45 : 0; cat.flick = 1; if (g > 1.5) { over(); return; } }
    else if (id === 'gobek') { cat.flop = on ? 1 : 0; cat.pawT = .25; for (const i of [0, 1]) cat.p.paw[i] = on ? .5 + sin(t * 2.4 + i * 1.8) * .16 : cat.p.paw[i] * .9; cat.lidTo = .15; if (t > .4) beat(3, () => snd.trill()); }
    else { cat.flat = on ? 1 : 0; cat.flick = on ? 1 : 0; cat.lidTo = .3; cat.glance = [.3, 0]; joy = 0; if (t > .1) beat(9, () => snd.mew()); }
    if (t > LONG[id]) over();
  }
  // Av: uzaktaysa koşar, yaklaşınca yere siner, kalçasını sallar, sonra atılır.
  function chase(j, p, dt) {
    const c = cat.root.position, tx = clamp(p.x, -span, span), tz = clamp(p.z - .85, -.3, .7), dx = tx - c.x, dz = tz - c.z, d = hypot(dx, dz); if (cat.busy) return;
    cat.heading = clamp(atan2(p.x - c.x, max(.35, p.z - c.z)), -1, 1);
    if (d > .95) { cat.loaf = 0; cat.stalk = false; j.crouch = 0; const k = (d - .5) / d; cat.goTo(c.x + dx * k, c.z + dz * k, 0, 3); return; }
    j.crouch = (j.crouch ?? 0) + dt; cat.loaf = 1; cat.stalk = true; if (j.crouch < .6) return; j.crouch = 0; cat.loaf = 0; cat.stalk = false; snd.swish(); cat.hop({ x: tx, z: tz }, .4, .34);
  }
  function calmLoo() { cat.squat = 0; cat.nod = 0; cat.up = false; cat.leanTo = 0; cat.stay = false; cat.look = null; }
  function looTick(dt) {
    if (!loo) {
      if (scr || mom) return; const kind = state.poops > shown.poops ? 'poops' : state.pees > shown.pees ? 'pees' : ''; if (!kind || phase !== 'home' || state.clinic || state.asleep || job || eating || paused || arr || cat.busy || ptr.down) return;
      const g = (kind === 'poops' ? poops : pees)[min(2, shown[kind])]; loo = { kind, g }; lastKind = kind; const p = stand(loo); cat.goTo(p.x, p.z, p.y); return step('go');
    }
    const l = loo, u = l.g.userData, face = l.step === 'turn' || l.step === 'squat' ? SQUAT : DIG, back = V(-sin(face), 0, -cos(face)); l.t += dt; l.cool -= dt;
    if (l.step === 'leave') { if (!cat.busy) { loo = null; cat.boing(1); snd.trill(); hearts(headPos().add(V(0, .7, .2)), 2); drawDirt(); hooks.onLoo?.(); } return; }
    if (l.step === 'go') { if (!cat.busy) { cat.stay = true; step('sniff'); } return; }
    cat.heading = face; cat.look = null; cat.glance = [0, 0];
    if (l.step === 'sniff' || l.step === 'check') { cat.nod = .62 + sin(l.t * 9) * .06; if (l.cool <= 0) { l.cool = .34; snd.sniff(); } if (l.t > .9) { cat.nod = .3; step(l.step === 'sniff' ? 'dig' : 'cover'); } }
    else if (l.step === 'dig') { rake(l, .34, at => { grains(at, 9, back, 1.5); }); u.pit = max(u.pit, clamp(l.t / 2.6)); rough = true; if (l.t > 2.75) { cat.nod = cat.leanTo = 0; cat.up = true; step('turn'); } }
    else if (l.step === 'turn') { if (l.t > .9) { cat.up = false; step('squat'); } }
    else if (l.step === 'squat') {
      cat.squat = l.t < 3.5 ? 1 : 0; const on = l.t > .7; if (on && !l.g.visible) { l.g.visible = true; l.g.position.y = TOP - PIT + .012; }
      if (l.kind === 'pees') {
        const k = clamp((l.t - .7) / 2.3); u.wet = k; l.g.scale.setScalar(max(.01, k)); rough = true;
        if (on && l.t < 3 && l.cool <= 0) { l.cool = .035; if ((l.beat = (l.beat + 1) % 4) === 0) snd.pee(); const a = rear(), b = spotOf(l).setY((TOP - PIT) * tray.scale.x), t = .26; bit('dot', '#ffdf6b', a, V((b.x - a.x) / t, (b.y - a.y) / t + 2.5 * t, (b.z - a.z) / t), { life: t + .03, scale: .42 }); }
      } else l.g.children.forEach((o, i) => { // her parça önce uzar, sonra çukura düşer
        const k = (l.t - .7 - i * .85) / .75; o.visible = k > 0; if (k <= 0) return; const q = o.userData, r = l.g.worldToLocal(rear()), f = clamp((k - .72) / .28) ** 2; o.scale.setScalar(.35 + .65 * clamp(k / .7)); o.position.set(r.x + (q.x - r.x) * f, r.y + (q.y - r.y) * f, r.z + (q.z - r.z) * f);
        if (k >= 1 && l.beat < i) { l.beat = i; snd.plop(); cat.boing(.25); grains(spotOf(l), 4, back, .2); }
      });
      if (l.t > 3.3) moodHold('happy', .5, true);
      if (l.t > 3.9) { shown[l.kind] = min(state[l.kind], shown[l.kind] + 1); drawDirt(); if (state.bare && shown.poops === state.poops && shown.pees === state.pees) step('shake'); else { cat.up = true; step('back'); } }
    }
    else if (l.step === 'back') { if (l.t > .9) { cat.up = false; step('check'); } }
    else if (l.step === 'cover') { cat.nod = .3; const to = V(); rake(l, .36, (at, i) => { to.copy(spotOf(l)).sub(at).setY(0).normalize(); grains(at, 8, to, .8); }); bury(l.g, clamp(l.t / 2.4)); if (l.t > 2.55) { cat.nod = cat.leanTo = 0; step('shake'); } }
    else if (l.step === 'shake') { cat.nod = .15; cat.pawT = .25; cat.p.paw[1] = .62 + sin(l.t * 42) * .16; if (l.cool <= 0) { l.cool = .12; grains(paw(1), 2, back, 0); } if (l.t > .8) away(); }
  }
  function away() { calmLoo(); cat.goTo(0, 0); step('leave'); }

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
    const j = job; j.wait2 -= dt; j.idle += dt; if (cat.hops[0]?.walk) j.wait2 = max(j.wait2, .1); if (j.tilt > 0 && (j.tilt -= dt) <= 0) cat.tilt = 0;
    if (j.kind === 'gosteri' && !j.over) {
      if (j.next) { if (j.wait2 > 0) return; j.next = false; j.i++; if (j.i >= j.list.length) { j.over = true; hooks.onProgress(0); setTimeout(() => { if (job !== j) return; const { onDone } = j; cancel(); onDone?.(); }, 500); return; } j.path = null; j.left = j.time = max(3, 5 - j.i * .25); j.idle = 0; hooks.onCall?.({ call: true, trick: wants(j), n: j.i, score: j.score }); }
      j.left -= dt; hooks.onProgress(max(0, j.left / j.time)); if (j.left <= 0) { j.next = true; j.wait2 = .6; cat.tilt = .3; j.tilt = .5; snd.pop(260); hooks.onCall?.({ late: true, trick: wants(j), score: j.score }); return; }
    }
    if (auto && j.wait2 <= 0 && j.idle > .9 && !cat.busy) return good();
    const show = j.wait2 <= 0 && !j.path && j.idle > (j.kind === 'egit' ? .5 : 1.8); ring.visible = show; if (show) { ring.position.copy(guide(wants(j), j.idle)); ring.lookAt(cam.position); ring.scale.setScalar(wants(j) === 'pati' ? .9 + sin(j.t * 6) * .25 : .7); }
    if (!j.path) j.to = V(-.85 * size(), 1.35 * size() + sin(j.t * 2) * .05, .9); if (!cat.act) cat.look = j.pos;
  }
  const pawTip = i => { const a = cat.p.paw[i] * 1.75, s = cat.size; return cat.root.position.clone().add(V((i ? .19 : -.19) * s, (.77 - cos(a) * .7) * s, (.42 + sin(a) * .7) * s)); };
  // Elle tedavinin hedefleri kedinin kendi parçalarındadır; kedi kıpırdasa da yerinde kalır.
  const PLACE = { nose: () => [cat.headG, 0, -.1, .56], mouth: () => [cat.headG, 0, -.24, .54], ear: () => [cat.ears[1], 0, .1, .1], eye: () => [cat.headG, .272, .03, .56], nape: () => [cat.pose, .34, 1.02, .3], paw: () => [cat.pawR.group, .02, .16, .2], leg: () => [cat.legs[1], 0, -.42, .16], stomach: () => [cat.pose, 0, .56, .34], head: () => [cat.headG, 0, -.02, .2], hips: () => [cat.pose, .1, .42, .4], chest: () => [cat.pose, 0, .8, .5], belly: () => [cat.pose, 0, .42, .55], coat: () => cat.cut?.visible ? [cat.cut, 0, 0, .02] : [cat.pose, -.3, .68, .46], tail: () => [cat.pose, .5, .3, .42], cheek: () => [cat.headG, -.34, -.14, .4] };
  const place = n => { const [g, x, y, z] = PLACE[n](); g.updateWorldMatrix(true, false); return g.localToWorld(V(x, y, z)); };
  // p noktasının, kameradan bakınca z düzleminde düştüğü yer: parmak da o düzlemde izlenir
  const flat = (p, z) => { const d = p.clone().sub(cam.position); return cam.position.clone().addScaledVector(d, (z - cam.position.z) / d.z); };
  /* ---------- Muayene: alet doğru yere gelince orayı inceler. Sıra serbesttir, halka bakılmamış bir yeri gösterir ---------- */
  const DWELL = { buyutec: [.5, 1.5], el: [.6, .9], stetoskop: [3, 3.4], termometre: [3.2, 3.2] }, REACH = { buyutec: .3, el: .3, stetoskop: .36, termometre: .36 }, held = y => clamp(.3 + y * .55, .3, .85); // büyüteç parmağın üstünde durur
  function lookTick(j, dt) {
    const g = j.g, P = j.plan, z = deep(j), s = size(), left = P.spots.filter(q => !j.seen.includes(q)), told = j.tool === 'stetoskop' ? left.slice(0, 1) : left, lens = j.tool === 'buyutec'; cat.look = null; cat.glance = [0, 0]; cat.stay = true; if (lens) { g.scale.setScalar(clamp(s, .75, 1) * .55); g.position.sub(cam.position).multiplyScalar(.55).add(cam.position); } if (j.tool === 'termometre') g.scale.setScalar(1.35);
    let id = null, d = REACH[j.tool] * clamp(s, .8, 1); for (const q of j.tool === 'stetoskop' ? P.spots : told) { const m = flat(place(q), z), l = hypot(j.pos.x - m.x, j.pos.y - m.y); if (l < d) { d = l; id = q; } } if (!told.includes(id)) id = null;
    const found = j.found ?? P.bad, peek = lens && hypot(...['x', 'y'].map(k => j.pos[k] - flat(place('mouth'), z)[k])) < .34; cat.jaw = peek && P.ill !== 'alerji' ? .8 : 0; cat.fangs.visible = lens && cat.p.jaw > .2;
    if (cat.cut?.visible && lens) { const c = flat(place('coat'), z); j.faced = id === 'coat' || (j.faced && hypot(j.pos.x - c.x, j.pos.y - c.y) < .55 * s); cat.heading = j.faced ? .95 : 0; } // yan tarafına bakılırken kedi yanını döner
    j.sore = max(0, (j.sore ?? 0) - dt); if (j.tool === 'el') { cat.tilt = j.sore ? sin(j.t * 9) * .16 : 0; cat.flat = j.sore ? 1 : 0; j.itch = max(0, (j.itch ?? 0) - dt); if (j.itch) { cat.tilt = .2; cat.shake = .2; } }
    if (j.tool === 'termometre') { const on = j.active && id; j.deg = ease(j.deg ?? 34, j.over || on ? P.temp : 34, j.over ? 6 : on ? 1.7 : .5, dt); if (j.cool <= 0 && !j.over) { j.cool = on ? .45 : .2; if (on) snd.tick(); hooks.onCall?.({ temp: j.deg }); } if (j.over) hooks.onCall?.({ temp: P.temp, end: true }); }
    if (j.tool === 'stetoskop') listen(j, P, j.active && !j.over ? id : null, dt);
    const hint = !j.over && !(j.active && id) && told[0]; ring.visible = !!(hint || j.over && found); if (ring.visible) { ring.position.copy(flat(place(j.over ? found : hint), z)); if (lens && j.over) ring.visible = false; ring.lookAt(cam.position); ring.scale.setScalar((lens ? 1.3 : 1) + sin(j.t * 5) * .12); ring.material.color.set(j.over ? '#ff6b5a' : '#ffffff'); }
    if (j.over || !j.active || !id) return; const hit = P.bads.includes(id), need = DWELL[j.tool][hit ? 1 : 0], was = j.held[id] ?? 0, now = j.held[id] = min(need, was + dt); if (lens && hit && !j.spied) { j.spied = true; hooks.onCall?.({ spy: id }); }
    if (j.tool === 'el' && !was) { snd.pop(300); cat.boing(id === 'belly' ? .7 : .35); if (hit) { if (P.feel === 'aci') { j.sore = 1.5; P.mild ? snd.mew() : snd.sadMeow(); } else if (P.feel === 'kasinti') { j.itch = 1.5; snd.scratch(); } else { cat.boing(1); snd.gut(.5); } } } else if (lens && j.cool <= 0) { j.cool = .25; snd.tick(); }
    if (now >= need) { j.seen.push(id); hooks.onCall?.({ seen: id, bad: hit }); if (hit && (lens || j.tool === 'el')) { j.found = id; snd.pop(700); return progress(j.need); } if (j.tool !== 'termometre') snd.pop(520 + j.seen.length * 40); }
    progress((now - was) / need); if (j.over && j.tool === 'termometre') { for (const k of [0, 1, 2]) setTimeout(() => { if (job === j) snd.beep(); }, k * 170); }
  }
  // Kalp atışı ve karın sesi: duyulan her ses ekrandaki çizgide de görünür
  function listen(j, P, id, dt) {
    let y = 0; const t = j.hear = id ? (j.hear ?? 0) + dt : 0;
    if (id === 'chest') { const T0 = 60 / P.pulse; j.beat = (j.beat ?? 0) - dt; if (j.beat <= 0) { j.beat += T0; if (j.beat < 0) j.beat = T0; snd.heart(); cat.boing(.1); hooks.onCall?.({ beat: true }); } const q = T0 - j.beat, h = (c, w) => Math.exp(-(((q - c) / w) ** 2)); y = h(.04, .016) - .35 * h(.075, .014) + .55 * h(.15, .018); if (P.chest !== 'temiz') { j.wheeze = (j.wheeze ?? .2) - dt; if (j.wheeze <= 0) { j.wheeze = P.mild ? 2.2 : 1.35; P.chest === 'ogurme' ? snd.gag() : snd.wheeze(); } y += sin(t * 70) * .22 * max(0, sin(t * 5.4)); } }
    else if (id === 'belly') { const k = { sakin: [1.7, .3], az: [9, .05], gurultu: [1.7, .65], cok: [1.05, 1] }[P.belly]; j.gut = (j.gut ?? (P.belly === 'az' ? 1.6 : .25)) - dt; if (j.gut <= 0) { j.gut = k[0] * (.8 + random() * .4); j.rum = .6; snd.gut(k[1]); if (k[1] > .6) cat.boing(.3); } j.rum = max(0, (j.rum ?? 0) - dt); y = k[1] * j.rum * 1.6 * sin(t * 31) * (.6 + .4 * sin(t * 47)); }
    hooks.onCall?.({ wave: y, at: id });
  }
  const cures = k => k === 'tedavi' || k === 'rontgen' || k === 'bak', deep = j => (j.act === 'cikar' || j.kind === 'rontgen' ? 1 : j.act === 'sar' || j.act === 'ac' ? .75 : .72) * size() + .1, SCAN = ['head', 'stomach', 'hips'];
  function cureTick(j, dt) {
    const g = j.g, z = deep(j), s = size(); cat.look = null; cat.glance = [0, 0]; cat.jaw = j.act === 'emzir' ? .22 : j.spot === 'mouth' ? .7 : 0; cat.stay = true; const show = (m, on, r = 1) => { ring.visible = on; ring.position.copy(m); ring.lookAt(cam.position); ring.scale.setScalar(r + sin(j.t * 5) * .12); ring.material.color.set('#ffffff'); };
    if (cat.cut?.visible && j.spot === 'coat') cat.heading = .95; // yara yanında: silerken yanını döner
    if (j.kind === 'bak') return lookTick(j, dt);
    if (j.kind === 'rontgen') {
      plate.visible = true; plate.position.copy(j.pos); plate.quaternion.copy(cam.quaternion); const i = min(2, Math.floor(j.n + 1e-6)), m = flat(place(SCAN[i]), z), d = hypot(j.pos.x - m.x, j.pos.y - m.y), near = j.active && d < .34 && !j.over, bad = near && (((state.ill === 'kirik' || state.mend) && i === 2) || (state.ill === 'yutma' && i === 1));
      show(m, !near && !j.over); lampOn.material.color.set((bad || j.bad) && !state.mend ? '#ff5a4a' : near ? '#7dffb0' : '#3bb58a'); if (!near) return; const was = Math.floor(j.n + 1e-6); if (j.cool <= 0) { j.cool = .22; snd.tick(); } if (bad) j.bad = true; progress(dt / (bad ? 1.5 : .9)); if (job === j && Math.floor(j.n + 1e-6) > was) { snd.beep(); if (bad) { snd.pop(300); hooks.onCall?.({ found: true }); } } return;
    }
    const m = flat(place(j.spot), z), dx = j.pos.x - m.x, dy = j.pos.y - m.y, d = hypot(dx, dy), near = j.active && !j.over && d < (j.act === 'sar' || j.act === 'ac' ? .62 : .36), l = min(.14, j.vel.length() * dt);
    if (j.act === 'cek' || j.act === 'cikar') {
      const out = j.act === 'cikar', goal = out ? flat(place('mouth'), z) : m; if (out) { plate.visible = true; plate.position.copy(flat(V(cat.root.position.x, 1.12 * s, 0), z - .05)); plate.quaternion.copy(cam.quaternion); lampOn.material.color.set('#3bb58a'); for (const o of claws) o.rotation.z = o.userData.d * (j.grab ? .05 : .5); } else splinter.visible = !!j.grab;
      if (!j.grab) { show(m, !near); j.hold = near ? (j.hold ?? 0) + dt : 0; if (j.hold > .4) { j.grab = true; j.from = j.pos.clone(); snd.snip(); snd.pop(700); hooks.onCall?.({ grab: true }); if (!out && cat.sign) cat.sign.children[0].visible = false; if (!out) { cat.boing(.4); snd.mew(); } } return; }
      if (out) { cat.xr.button.position.copy(cat.pose.worldToLocal(flat(j.pos, cat.root.position.z + .34 * s))); show(goal, !j.over); }
      const left = out ? hypot(j.pos.x - goal.x, j.pos.y - goal.y) : 0, done = out ? left < .24 : j.pos.distanceTo(j.from) > .5; if (!out) ring.visible = false; if (!j.over) hooks.onProgress(out ? clamp(1 - left / 1.1, .1, 1) : .5); if (done && j.active && !j.over) { snd.plop(); sparkle(goal, 12); progress(1); } return;
    }
    if (j.act === 'emzir') suckle(j, near, m, dt); if (j.cold) cat.root.position.x = (calm ? 0 : sin(j.t * 46)) * .007 * (1 - clamp(j.n / j.need)); // üşüyen yavru titrer
    if (j.act === 'bas') inkTick(j, near, dt); show(m, !near && !j.over, j.act === 'sar' || j.act === 'ac' ? 1.6 : 1); if (!near) return;
    if (j.act === 'bas') { progress(dt / 1.1); if (j.cool <= 0) { j.cool = .3; snd.tick(); } if (j.over) { snd.plop(); snd.pop(640); cat.boing(.5); snd.trill(); sparkle(j.pos, 14); } }
    else if (j.act === 'emzir') { progress(dt); if (j.cool <= 0) { j.cool = .34; snd.lick(); } if (j.over) { snd.trill(); hearts(headPos().add(V(0, .4, .2))); moodHold('happy', 2, true); } }
    else if (j.act === 'tut') { progress(dt / 1.4); if (j.cool <= 0) { j.cool = .35; snd.tick(); } }
    else if (j.act === 'damla') { if (j.cool <= 0) { j.cool = .6; snd.plop(); bit('dot', '#8fe4fa', j.pos.clone().add(V(0, -.06, .2)), V(0, -.4, 0), { life: .5, grav: -5, scale: 1.3 }); progress(1); } }
    else if (l > .002) {
      progress(l); if (job !== j) return; const k = clamp(j.n / j.need); if (j.act === 'sar') cat.wrap(k); else if (j.act === 'ac') cat.wrap(1 - k); else { cat.wet = 1 - k; if (state.op === 'pembe') cat.operate({ ...opLook('pembe'), red: .6 - .4 * k }); cat.sign?.scale.setScalar(max(.01, 1 - k)); }
      if (j.cool <= 0) { j.cool = .2; j.tool === 'havlu' ? snd.towel() : snd.scrub(); if (j.act === 'sur') bit('dot', '#ffffff', m.clone().add(V((random() - .5) * .2, 0, .15)), V((random() - .5) * .6, .3, .3), { life: .7, grav: -1.5, scale: .8 }); }
    }
  }
  /* ---------- Operasyon: uyut, tıraş et, temizle, dik, boyunluk. Kontrolde dikişler ve boyunluk çıkar ---------- */
  const SIDE_ON = 1.02, TIP = .13; let foc = 0; // kedi yaralı yanını döner, aletin ucu parmağın biraz üstünde durur
  const opStep = j => j.steps[min(j.steps.length - 1, j.at2)], cutAt = (x = 0, y = 0, z = .02) => { cat.cut.updateWorldMatrix(true, false); return cat.cut.localToWorld(V(x, y, z)); };
  const opPlane = j => { const q = opStep(j); return q.near ? cutAt().z + .05 : .72 * size() + .1; }, opLift = j => ['tiras', 'temizle'].includes(opStep(j).id) ? TIP * size() : 0; // dikişte ve makasta hedef küçüktür: parmağın bastığı yer sayılır
  function opTool(j) { j.g.visible = false; const q = opStep(j); j.g = TOOL[q.tool]; j.g.visible = q.id !== 'huni'; j.g.rotation.set(0, 0, 0); j.g.scale.setScalar(q.near ? size() * .85 : q.id === 'huni' ? size() * cat.headSize : size()); j.hold = 0; j.grab = false; j.sum = 0; j.last = null; hooks.onCall?.({ step: j.at2 }); }
  function opNext(j) { j.n = j.at2 + 1; if (j.at2 + 1 >= j.steps.length) return progress(j.need); j.at2++; progress(0); snd.pop(560); opTool(j); }
  // Hedef: otomatik sürüş ve halka aynı yeri kullanır
  function opAim(j) {
    const id = opStep(j).id, k = Math.round((j.n - j.at2) * STITCHES);
    if (id === 'uyut') return place('nose'); if (id === 'dikis') return cutAt(stitchX(min(3, k)), j.grab ? CUT.d * 2.1 : -CUT.d * 2.1); if (id === 'kes') return cutAt(stitchX(max(0, 3 - k)), 0); if (id === 'huni') return headPos(); if (id === 'cikar') return j.grab ? headPos().add(V(.1, .75 * size(), 0)) : headPos().add(V(0, -.02, .3 * size())); return cutAt();
  }
  function opTick(j, dt) {
    const g = j.g, s = size(), q = opStep(j), id = q.id, z = opPlane(j), on = j.active && !j.over, asleep = j.mode === 'dik' && (j.at2 > 0 || j.n > .95) && !j.over;
    cat.look = null; cat.glance = [0, 0]; cat.stay = true; cat.hops = []; cat.heading = q.near ? SIDE_ON : 0; cat.lidTo = j.mode === 'dik' ? j.over ? null : asleep ? 1 : clamp(j.n * 1.15) : .2; cat.nod = asleep ? .1 : 0; cat.jaw = 0; moodHold('normal', .3, true);
    const turned = abs(cat.p.turn - cat.heading) < .12, m = flat(opAim(j), z), d = hypot(j.pos.x - m.x, j.pos.y - m.y), tell = (r, show = true) => { ring.visible = show && turned && !j.over; ring.position.copy(m); ring.lookAt(cam.position); ring.scale.setScalar(r * s * (1 + sin(j.t * 5) * .1)); ring.material.color.set('#ffffff'); }, moved = min(.14, j.vel.length() * dt); thread.visible = false;
    if (!turned) { tell(1, false); return; }
    if (id === 'uyut') { const near = on && d < .34 * s; tell(1.1, !near); if (near) { g.position.lerp(m, .8); j.n = min(1, j.n + dt / 3); progress(0); if (j.cool <= 0) { j.cool = 1.15; snd.air(); cat.boing(-.1); } if (j.n >= 1) opNext(j); } return; }
    if (id === 'tiras') {
      const near = on && d < CUT.r * 1.35 * s; tell(CUT.r * 4.6, !near); if (near && !calm) g.position.x += sin(j.t * 90) * .003; if (!near) return; if (j.cool <= 0) { j.cool = .2; snd.clip(moved > .002); } if (moved < .0015) return;
      cat.body.shave(cat.body.group.worldToLocal(flat(j.pos, cutAt().z)), .12, 1 - Math.exp(-dt * 5), true); if (random() < dt * 12) bit('tuft', [cat.coat.a, cat.coat.c, cat.coat.b][random() * 3 | 0], j.pos.clone().add(V(0, 0, .05)), V((random() - .5) * .8, .4 + random() * .5, .5), { life: 1.5, grav: -1.6, spin: 3, scale: .3 + random() * .2 });
      const f = clamp(cat.body.shaved(cat.cut.userData.at, CUT.r * .8) / .86); j.n = max(j.n, 1 + f * .999); cat.cut.position.copy(cat.cut.userData.at).addScaledVector(cat.cut.userData.n, .05 - .042 * f); progress(0); if (f >= 1) { j.n = 2; cat.operate(during('dik', 2)); opNext(j); } return;
    }
    if (id === 'temizle') { const near = on && d < .2 * s; tell(1, !near); g.rotation.z = ease(g.rotation.z, clamp(j.vel.x * .2, -.3, .3), 9, dt); if (!near || moved < .0015) return; j.n = min(3, j.n + moved / (1.5 * s)); cat.operate(during('dik', j.n)); progress(0); if (j.cool <= 0) { j.cool = .2; snd.scrub(); bit('dot', '#ffffff', m.clone().add(V((random() - .5) * .12, 0, .05)), V((random() - .5) * .4, .25, .3), { life: .6, grav: -1.5, scale: .5 }); } if (j.n >= 3) opNext(j); return; }
    if (id === 'dikis') {
      const k = Math.round((j.n - 3) * STITCHES), near = on && d < .1 * s; tell(.34, true); ring.material.color.set(j.grab ? '#7dffb0' : '#ffffff');
      if (!j.grab) { j.hold = near ? j.hold + dt : 0; if (j.hold > .12) { j.grab = true; j.hold = 0; snd.pop(620); hooks.onCall?.({ prick: true }); } return; }
      const a = flat(cutAt(stitchX(k), -CUT.d * 2.1), z), b = j.pos.clone(), l = a.distanceTo(b); thread.visible = l > .01; thread.position.copy(a).lerp(b, .5); thread.scale.set(s, max(.001, l), s); thread.quaternion.setFromUnitVectors(Y, b.sub(a).normalize());
      if (near) { j.grab = false; j.n = 3 + (k + 1) / STITCHES; thread.visible = false; cat.operate(during('dik', j.n)); snd.stitch(k); sparkle(m, 5); hooks.onCall?.({ sewn: k + 1 }); k + 1 >= STITCHES ? opNext(j) : progress(0); } return;
    }
    if (id === 'kes') { const k = Math.round(j.n * STITCHES), near = on && d < .12 * s; tell(.42, !near); j.hold = near ? j.hold + dt : 0; for (const b of g.userData.b) b.rotation.z = b.userData.d * (near ? .3 * max(0, 1 - j.hold * 2.6) : .3); if (j.hold > .4) { j.hold = 0; j.n = (k + 1) / STITCHES; cat.operate(during('al', j.n)); snd.snip(); bit('dot', '#2b6fd0', m.clone(), V((random() - .5) * .6, .6, .4), { life: .8, grav: -2, scale: .5 }); hooks.onCall?.({ sewn: STITCHES - k - 1 }); k + 1 >= STITCHES ? opNext(j) : progress(0); } return; }
    if (id === 'huni') { g.visible = foc < .35 && !j.over; if (!g.visible) { ring.visible = false; return; } const near = on && d < .3 * s; tell(1.7, !near); g.position.z = m.z; g.rotation.y = ease(g.rotation.y, near ? 0 : -.5, 8, dt); if (near) { g.position.lerp(headPos(), .6); j.hold += dt; } else j.hold = 0; if (j.hold > .3) { cat.operate(during('dik', 5)); g.visible = false; snd.fasten(); cat.lidTo = null; cat.nod = 0; cat.boing(.8); setTimeout(() => { if (job === j && cat) { if (!calm) cat.shake = .7; snd.mew(); } }, 650); opNext(j); } return; }
    if (id === 'cikar') {
      if (!j.grab) { const near = on && d < .5 * s; tell(1.7, !near); j.hold = near ? j.hold + dt : 0; if (j.hold > .25) { j.grab = true; j.from = j.pos.clone(); j.g.visible = false; j.g = TOOL.huni; j.g.scale.setScalar(s * cat.headSize); j.g.visible = true; cat.cone.visible = false; snd.fasten(); } return; }
      tell(1, false); g.position.copy(headPos()).add(j.pos).sub(j.from); g.rotation.z = (j.pos.x - j.from.x) * -.6; if (on && j.pos.distanceTo(j.from) > .55 * s) { j.n = 2; cat.operate(during('al', 2)); cat.boing(1); if (!calm) cat.shake = .6; snd.trill(); hearts(headPos().add(V(0, .6, .2))); sparkle(headPos(), 14); opNext(j); }
    }
  }
  // Biberon: emzik ağza değince yavru emer, patileriyle sırayla yoğurur, süt azalır.
  function suckle(j, near, m, dt) { const u = j.g.userData, n = clamp(j.n / j.need); u.milk.scale.y = max(.02, 1 - n * .92); u.milk.position.y = .2 + .21 * u.milk.scale.y; j.g.rotation.z = ease(j.g.rotation.z, near ? -.12 : .2, 8, dt); if (!near) return; j.g.position.lerp(m, .7); cat.jaw = .24 + sin(j.t * 15) * .1; cat.pawT = .25; for (const i of [0, 1]) cat.p.paw[i] = ease(cat.p.paw[i], .14 + .14 * sin(j.t * 5 + i * PI), 12, dt); cat.nod = .06 + sin(j.t * 15) * .03; }
  // Tartı: yavru iki elle kaldırılır gibi taşınır, tablaya bırakılınca rakamlar salınıp durulur.
  const PAN = .27, SCALE = 1.25; const panAt = () => V(min(.44, span * .45), .06, .3); let shownG = -1;
  function digits(n) { if (n === shownG) return; shownG = n; const { ctx: q, tex } = TOOL.tarti.userData; q.fillStyle = '#12343b'; q.fillRect(0, 0, 256, 96); q.fillStyle = '#8ff2c8'; q.font = '700 70px "Baloo 2", sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(`${n} g`, 128, 52); tex.needsUpdate = true; }
  function weigh(j, dt) {
    const o = cat.root.position, p = panAt(), s = size(), y = PAN; j.g.position.copy(p); cat.look = null; cat.stay = true; cat.hops = []; cat.glance = [0, 0]; const held = j.active && j.to && !j.sat;
    if (held && !j.lift && hypot(j.to.x - o.x, j.to.y - o.y - .6 * s) < .75) { j.lift = true; snd.mew(); cat.boing(.5); }
    if (!j.active && j.lift) { j.lift = false; if (min(abs(o.x - p.x), abs((j.to?.x ?? 9) - p.x)) < .36) { j.sat = .001; snd.land(); cat.boing(-.6); } else snd.land(); }
    if (j.lift) { o.x = ease(o.x, clamp(j.to.x, -span * .8, span * .8), 14, dt); o.y = ease(o.y, clamp(j.to.y - .62 * s, .1, 1.1), 12, dt); o.z = ease(o.z, p.z, 10, dt); cat.tilt = clamp(j.vel.x * .12, -.35, .35); cat.pawT = .25; for (const i of [0, 1]) cat.p.paw[i] = ease(cat.p.paw[i], .2 + .1 * sin(j.t * 7 + i * 2), 9, dt); }
    else if (j.sat) { j.sat += dt; cat.tilt = 0; o.x = ease(o.x, p.x, 12, dt); o.z = ease(o.z, p.z - .02, 12, dt); o.y = ease(o.y, y, 14, dt); const k = Math.exp(-j.sat * 2.6), g = Math.round(j.grams * (1 - k) + sin(j.sat * 13) * k * j.grams * .3); digits(j.over ? j.grams : max(0, g)); if (j.cool <= 0 && !j.over) { j.cool = .16; snd.tick(); } progress(dt / 2); if (j.over && !j.rang) { j.rang = true; digits(j.grams); snd.beep(); snd.trill(); sparkle(p.clone().add(V(0, .5, .3)), 12); } }
    else { cat.tilt = 0; o.y = ease(o.y, 0, 11, dt); }
    ring.visible = !j.sat; ring.position.copy(j.lift ? p.clone().setY(y + .12) : o.clone().add(V(0, .6 * s, .5 * s))); ring.lookAt(cam.position); ring.scale.setScalar((j.lift ? 1.5 : 1.1) + sin(j.t * 5) * .12); ring.material.color.set(j.lift && abs(o.x - p.x) < .36 ? '#7dffb0' : '#ffffff');
  }
  // Kapıdaki kutu: kapakları açılır, içinden minicik bir baş çıkar.
  function unbox(j, dt) {
    const k = clamp(j.n), o = cat.root.position, u = j.g.userData; j.g.position.set(0, 0, 0); cat.stay = true; cat.hops = []; cat.look = null; u.flaps.forEach((f, i) => { f.rotation.z = (i ? -1 : 1) * (.04 + k * 2.3) + (k < 1 && !calm ? sin(j.t * 21 + i) * .012 : 0); }); o.set(calm ? 0 : sin(j.t * 9) * .006, -.56 + step01(.45, 1, k) * .4, -.17);
    ring.visible = !j.active && !j.over; ring.position.set(0, .62, .3); ring.lookAt(cam.position); ring.scale.setScalar(1.4 + sin(j.t * 5) * .12); if (!j.over && (j.cry = (j.cry ?? .6) - dt) < 0) { j.cry = 2.2; snd.sadMeow(); } if (!j.active || j.over) return; if (j.cool <= 0) { j.cool = .45; snd.rustle(); } progress(dt / 1.7); if (j.over) { snd.mew(); hearts(V(0, 1, .4)); }
  }
  const step01 = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  // Pati izi kartı: pati mürekkebe değer gibi karta basar, kart kalkınca iz görünür.
  let inkM = null; function inkOn(color) { inkM ??= TOOL.kart.userData.ink; inkM.material.color.set(color ?? '#7b4fc9'); inkM.group.scale.setScalar(.001); }
  function inkTick(j, near, dt) { cat.pawT = .25; cat.p.paw[1] = ease(cat.p.paw[1], j.over ? 0 : near ? .5 + sin(j.t * 5) * .04 : .22, 10, dt); const g = inkM.group; g.scale.setScalar(ease(g.scale.x, j.over ? 1 : .001, 9, dt)); if (j.over) { j.g.position.y += dt * .35; j.g.rotation.z = sin(j.t * 3) * .06; cat.look = j.g.position; } }
  const mouth = () => headPos().add(V(0, -.2, .58).multiplyScalar(cat.size * cat.headSize));

  const GRIP = .66, NEED = { bak: 1, rontgen: 3, tart: 1, kutu: 1, tedavi: 1, egit: 3, gosteri: 99, dis: 3.2, tirnak: 6, operasyon: 5, cover: 3, banyo: 3, brush: 7, pour: 1, exam: 1, scoop: 1, top: 3, fare: 4, olta: 5 };
  /* ---------- Banyo: köpürt, durula, silkelen, kurula ---------- */
  const tub = new T.Group(); world.add(tub); tub.visible = false; let water; const WET = ['sunger', 'dus', 'havlu'];
  { const pr = [[.001, .03], [.8, .03], [.93, .12], [1.03, .4], [1.09, .43], [1.12, .4], [1.02, .08], [.86, 0], [.001, 0]].map(p => new T.Vector2(...p)), m = std('#6fcbe6', .25); m.side = T.DoubleSide; put(tub, new T.LatheGeometry(pr, 56), m).receiveShadow = true; const rim = put(tub, new T.TorusGeometry(1.085, .045, 12, 60), std('#ffffff', .3), 0, .415, 0); rim.rotation.x = PI / 2; water = put(tub, new T.CircleGeometry(1.0, 48), new T.MeshStandardMaterial({ color: '#9fe3f5', roughness: .08, transparent: true, opacity: .72, depthWrite: false }), 0, .29, 0, false); water.rotation.x = -PI / 2; }
  // Duşun suyu tek bir ağdır: her damla çizgisi yolunu gölgelendiricide hesaplar
  const spray = (() => { const n = 90, pos = [], idx = []; for (let i = 0; i < n; i++) { const r = random(), q = random(); for (const [a, b] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) pos.push(i + r * .99, a * (q > .5 ? 1.5 : 1), b); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { a: { value: V() }, b: { value: V() }, t: { value: 0 } }, vertexShader: 'uniform vec3 a, b; uniform float t; varying float k; void main() { float i = floor(position.x), r = fract(position.x) , q = i * 2.39996, s = sqrt((i + .5) / 90.); vec3 o = vec3(cos(q), 0., sin(q)) * s, p0 = a + o * .19, p1 = b + o * vec3(.34, 0., .2) + vec3(0., (r - .5) * .1, 0.); float f = fract(t * 2.4 + r * 7. + i * .37), g = min(1., f + position.z * .09); vec3 p = mix(p0, p1, g); p.y += (g - g * g) * .22; vec4 v = viewMatrix * vec4(p, 1.); v.x += position.y * .0075; k = 1. - .3 * position.z; gl_Position = projectionMatrix * v; }', fragmentShader: 'varying float k; void main() { gl_FragColor = vec4(.82, .95, 1., .75 * k); }' });
    const o = new T.Mesh(g, m); o.frustumCulled = false; o.visible = false; world.add(o); return o; })();
  const puffs = [], puffG = ball(1, 12), puffM = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .35, emissive: '#bfe3ee', emissiveIntensity: .25 });
  function puff(h) { { const c = cat.headG.worldToLocal(h.point.clone()); if (h.object.userData.fur === cat.head && c.z > .2 && c.y < .22 && c.y > -.3 && abs(c.x) < .46) return; } if (puffs.length > 70) puffs.shift().removeFromParent(); const f = h.object.userData.fur, m = new T.Mesh(puffG, puffM), o = f.group.worldToLocal(h.point.clone().addScaledVector(h.normalW, .07 * size()).add(V((random() - .5) * .16, (random() - .5) * .16, .02))); m.position.copy(o); m.userData.r = .035 + random() * .06; m.scale.setScalar(.01); f.group.add(m); puffs.push(m); }
  const makeRoom = j => { for (const g of [tray, HOME.tahta, HOME.tirmalama, HOME.minder, room.userData.tree]) if (g?.visible && hypot(g.position.x, g.position.z) < 2.6) { g.visible = false; if (!j.hid.includes(g)) j.hid.push(g); } }; // leğene yer aç
  function regrow(j) { puffs.splice(0); cat.bathing = true; cat.setMud(state.mud ?? 0); if (j.step > 0) cat.wash(null, 0, 0, 1); if (j.step > 1) cat.wash(null, 0, 1, 1); j.hit = j.last = null; } // banyoda büyüyen kedi kaldığı yerden sürer
  function bathOn(j) {
    j.step = 0; j.sum = 0; j.hid = []; makeRoom(j);
    cat.bathing = true; cat.root.position.set(0, 0, 0); cat.hops = []; cat.heading = cat.p.turn = 0; cat.hop({ x: 0, z: 0 }, .5, .6); tub.visible = true; tub.scale.setScalar(.01); water.material.color.set('#9fe3f5'); snd.splash(); hooks.onWash?.(0);
  }
  function bathOff(j) { for (const g of j.hid) g.visible = true; tub.visible = spray.visible = false; for (const p of puffs.splice(0)) p.removeFromParent(); for (const id of WET) TOOL[id].visible = false; if (!cat) return; cat.bathing = false; cat.shake = 0; cat.lidTo = null; cat.flat = 0; cat.setMud(j.over ? 0 : state.mud ?? 0); }
  function scrub(j, h, amount) { // işlenen yüzey, adımın ilerlemesine sayılır
    if (j.turn || j.over) return; j.sum += cat.wash(h.point, (j.step === 1 ? .46 : .36) * size(), j.step, amount) + amount * (j.step === 1 ? .0012 : .002); const f = min(1, j.sum / [.2, .24, .24][j.step]); // sırta parmak ulaşmaz: ön yüz yeter, ovmak da az az sayılır
    progress(j.step + f * (j.step < 2 ? .999 : 1) - j.n); if (f === 1 && j.step < 2) j.turn = .001;
  }
  function bathTick(j, dt) {
    makeRoom(j); const g = j.g, s = size(), k = j.step === 2 && !j.turn ? 0 : 1; tub.scale.setScalar(max(.01, ease(tub.scale.x, k * s, 7, dt))); tub.visible = tub.scale.x > .04; water.position.y = .29 + sin(clock * 2.2) * .006; cat.look = null; const on = j.active && j.hit && !j.turn && !j.over;
    for (let i = puffs.length; i--;) { const p = puffs[i], u = p.userData; if (j.step > 0 && (j.turn || (on && p.getWorldPosition(V()).distanceTo(j.hit.point) < .5 * s))) u.gone = true; p.scale.setScalar(max(.001, ease(p.scale.x, u.gone ? 0 : u.r, u.gone ? 7 : 10, dt))); if (u.gone && p.scale.x < .006) { p.removeFromParent(); puffs.splice(i, 1); } }
    if (j.step === 1) { g.position.copy(j.pos).add(V(.05, .72 * s + .1, .42)); spray.visible = !j.turn; const m = spray.material.uniforms; m.t.value = clock; m.a.value.copy(g.position).add(V(0, -.05, .02)); m.b.value.copy(j.pos); if (!on) m.b.value.y -= .3; } else { spray.visible = false; if (j.norm && j.hit) g.position.addScaledVector(j.norm, .06); g.position.z += .1; g.rotation.z = ease(g.rotation.z, clamp(j.vel.x * .12, -.4, .4), 9, dt); }
    cat.leanTo = on ? clamp(j.pos.x, -1, 1) * (j.step === 1 ? -.5 : .8) : 0; cat.flat = j.step === 1 ? .55 : 0; cat.lidTo = j.step === 1 ? .65 : on ? 1 : .2; if (j.step === 2 && on) { joy = min(1, joy + dt); moodHold('happy', .3, true); }
    if (j.step === 1 && on) { scrub(j, j.hit, min(1, dt * 7)); water.material.color.lerp(MUD, dt * .16 * min(1, (state.mud ?? 0) / 80)); if (j.cool <= 0) { j.cool = .09; snd.shower(); for (let i = 0; i < 2; i++) bit('dot', '#d6f4ff', j.pos.clone().add(V((random() - .5) * .3, .04, .08)), V((random() - .5) * 1.6, .7 + random(), .5 + random() * .6), { life: .5, scale: .4 + random() * .5 }); } }
    if (!j.turn) return; const was = j.turn; j.turn += dt; cat.wash(null, 0, j.step, min(1, dt * 4)); // kalan yerler kendiliğinden tamamlanır
    if (j.step === 1 && was < .5 && j.turn >= .5) { if (!calm) cat.shake = 1.35; cat.lidTo = 1; snd.shake(); hooks.onWash?.('silkele'); }
    if (j.step === 1 && cat.shake > .2) for (let i = 0; i < 3; i++) { const a = random() * 2 * PI; bit('dot', '#cfeefb', headPos().add(V(cos(a) * .5, -random() * .9, .3)), V(cos(a) * (2 + random() * 2.4), .8 + random() * 2, 1 + random() * 2), { life: .8, scale: .5 + random() * .7 }); }
    if (j.turn > (j.step ? 2.1 : .9)) { cat.wash(null, 0, j.step, 1); j.turn = 0; j.sum = 0; j.step++; j.last = null; j.hit = null; g.visible = false; j.g = TOOL[WET[j.step]]; j.g.visible = true; j.g.rotation.set(0, 0, 0); if (j.step === 2) { cat.boing(1); snd.trill(); } snd.pop(520); hooks.onWash?.(j.step); }
  }
  const MUD = new T.Color('#a98a63');
  const floorIds = ['minder', 'tirmalama', 'tahta'];
  function start(kind, opt = {}) {
    if (kind.startsWith('dost-')) return pals?.start(kind.slice(5), opt.onDone);
    const late = endSnack(); if (late) setTimeout(late); endLoo(); shown = { poops: state.poops, pees: state.pees }; drawDirt(); cancel(); job = { kind, n: 0, need: opt.need ?? NEED[kind], tool: opt.tool ?? opt.food ?? kind, act: opt.act, spot: opt.spot, at: null, wait2: .5, idle: 0, i: -1, score: 0, seen: [], held: {}, wait: kind === 'bak' ? 1900 : kind === 'egit' ? 1300 : kind === 'rontgen' ? 900 : kind === 'tedavi' ? opt.act === 'bas' ? 1900 : opt.act === 'emzir' ? 1100 : 500 : kind === 'tart' ? 1700 : kind === 'kutu' ? 1600 : undefined, next: kind === 'gosteri', tilt: 0, path: null, vel: V(), last: null, t: 0, cool: .4, ...opt };
    if (kind === 'operasyon') { job.steps = STEPS[job.mode]; job.need = job.steps.length; job.at2 = 0; job.tool = job.steps[0].tool; job.wait = 1900; }
    const g = TOOL[job.tool]; g.visible = true; job.g = g; ring.material.color.set('#ffffff'); g.rotation.set(0, 0, 0); job.pos = kind === 'top' ? V(.75, .3, 1.35) : kind === 'pour' ? V(.95, 1.1, 1.15) : kind === 'scoop' || kind === 'cover' ? tray.position.clone().add(V(.55, .9, .4))   : size() < .75 ? V(min(.42, span * .5), .95, .75) : V(min(.95, span * .72), 1, 1.35); g.position.copy(job.pos);
    if (kind === 'rontgen' || job.act === 'cikar') { cat.bones(); fitPlate(kind === 'rontgen' ? .95 : 1.5 * size() + .1, kind === 'rontgen' ? .95 : 2.05 * size(), kind === 'rontgen'); } if (cures(kind)) cat.root.position.set(0, 0, 0), cat.hops = [], cat.heading = cat.p.turn = 0; if (job.act === 'sar') cat.wrap(0); if (job.act === 'ac') cat.wrap(1); if (job.act === 'bas') inkOn(opt.ink);
    if (kind === 'pour') { fillBowl(job.food); setFood(0); bowl.visible = true; cat.look = null; } if (kind === 'brush') { cat.mess = .9; for (const f of cat.furs) f.setMess(.9); } if (kind === 'top') { job.ball = { v: V(), held: false, idle: 0 }; }
    if (kind === 'tart') { cat.hops = []; cat.heading = cat.p.turn = 0; cat.root.position.set(-min(.5, span * .5), 0, .1); job.g.scale.setScalar(SCALE); shownG = -1; digits(0); } if (kind === 'kutu') { cat.hops = []; cat.root.position.set(0, -.56, -.17); } if (job.act === 'emzir') suckle(job, false, job.pos, 0);
    if (kind === 'operasyon') { cat.hops = []; cat.root.position.set(0, 0, 0); cat.operate(null); cat.operate(during(job.mode, 0)); opTool(job); } if (kind === 'banyo') bathOn(job); magni = kind === 'bak' && job.tool === 'buyutec'; if (kind === 'bak') job.need = job.plan.spots.length;
    ring.visible = !!job.spot || kind === 'pour'; hooks.onProgress(0); snd.pop(420);
  }
  function cancel(done) { if (two()) pals.cancel(); if (!job) return; job.g.visible = false; thread.visible = false; if (cat?.cut?.visible) cat.heading = 0; if (job.kind === 'operasyon' && cat) { cat.lidTo = null; cat.nod = 0; for (const q of job.steps) TOOL[q.tool].scale.setScalar(1); if (!done) { cat.operate(null); cat.operate(opLook(state.op)); } } else if (!done && state.op) cat?.operate(opLook(state.op)); magni = false; if (cat) { cat.fangs.visible = false; if (job.kind === 'bak') cat.flat = 0; } if (job.kind === 'banyo') bathOff(job); plate.visible = false; if (cat && job.kind === 'tedavi') cat.xr?.button.position.set(0, .56, .34); if (cat && job.kind === 'tedavi' && !done) { cat.wet = 1; cat.sign?.scale.setScalar(1); if (cat.sign) cat.sign.children[0].visible = true; if (job.act === 'sar') cat.wrap(state.cast ? 1 : 0); if (job.act === 'ac') cat.wrap(1); } if (cat && job.act === 'bas') cat.p.paw[1] = 0; if (cat && (job.kind === 'tart' || job.kind === 'kutu')) cat.root.position.y = 0; if (cat && (job.cold || job.act === 'emzir')) { cat.nod = 0; cat.root.position.x = 0; } ring.visible = false; if (job.kind === 'pour' && !eating) bowl.visible = false; job = auto = null; if (cat) { cat.look = null; cat.stay = false; cat.jaw = 0; cat.tilt = 0; cat.loaf = 0; cat.stalk = false; cat.goTo(0, 0); } }
  function progress(d) { const j = job; j.n = min(j.need, j.n + d); hooks.onProgress(j.n / j.need); if (j.n >= j.need - 1e-6 && !j.over) { j.over = true; setTimeout(() => { if (job !== j) return; const { onDone } = j; cancel(true); onDone?.(); }, j.wait ?? 250); } }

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
      if (k === 'tart' || k === 'kutu') { const p = onPlane(Z, .3); if (p) { if (down) j.to = p; j.active = down; } return; }
      if (k === 'operasyon') { const p = onPlane(Z, opPlane(j)); if (p) { p.y += opLift(j); j.to = p; j.active = down; } return; }
      if (cures(k)) { const p = onPlane(Z, deep(j)); if (p) { if (k === 'rontgen') p.y += GRIP; if (j.tool === 'buyutec') p.y += held(p.y); j.to = p; j.active = down; } return; } // röntgen sapından tutulur, parmak görüntüyü örtmez
      // Diş ve tırnakta hedef tüyün önünde durur, parmak onun düzleminde izlenir
      if (k === 'tirnak' || k === 'dis') { const p = onPlane(Z, (k === 'dis' ? mouth() : pawTip(j.n % 2)).z); if (p) { j.to = p; j.active = down; } return; } j.active = down; if (!j.active) { j.last = null; if (k === 'top' && j.ball.held) { j.ball.held = false; j.ball.v.copy(j.vel).multiplyScalar(.85).clampLength(0, 7); snd.swish(); } return; }
      if (k === 'top') { const p = onPlane(Z, 1.1); if (p) { p.y = max(.2, p.y); if (j.ball.held) j.to = p; } return; }
      if (k === 'fare') { const p = onPlane(Y, .1); if (p) j.to = V(clamp(p.x, -span, span), .08, clamp(p.z, .7, 1.9)); return; }
      if (k === 'scoop') { const p = onPlane(Z, tray.position.z + .05); if (p) j.to = p.setY(max(.33, p.y)); return; }
      if (k === 'cover') { const y = .34 * tray.scale.x, p = onPlane(Y, y), c = tray.position, r = tray.scale.x; if (p) { j.to = V(clamp(p.x, c.x - .42 * r, c.x + .42 * r), y, clamp(p.z, c.z - .36 * r, c.z + .36 * r)); if (j.last) { const l = min(.2, j.last.distanceTo(j.to)); if (l > .015) { progress(l); const g = openOne(); if (g) bury(g, clamp(j.n / j.need)); if (j.cool <= 0) { j.cool = .13; snd.cover(); { const q = tray.worldToLocal(j.to.clone()); groove(q.x, q.z, atan2(j.to.x - j.last.x, j.to.z - j.last.z)); } grains(j.to, 6, j.to.clone().sub(j.last).normalize(), .7); } j.last = j.to.clone(); } } else j.last = j.to.clone(); } return; }
      if (k === 'pour') { const p = onPlane(Z, 1.05); if (p) j.to = p.setY(max(.55, p.y)); return; }
      if (k === 'olta') { const p = onPlane(Z, 1.25); if (p) j.to = p.setY(max(.25, p.y)); return; }
      const p = h ? h.point.clone() : onPlane(Z, .75); if (!p) return; j.to = p; j.hit = h; if (h) j.norm = h.face.normal.clone().transformDirection(h.object.matrixWorld);
      if (k === 'banyo') { if (!h) { j.last = null; return; } h.normalW = j.norm; if (j.last && j.step !== 1) { const l = p.distanceTo(j.last); if (l > .02) { scrub(j, h, min(.9, l * 4)); j.last = p; if (j.cool <= 0 && !j.turn) { j.cool = .1; if (j.step === 0) { puff(h); puff(h); snd.lather(); if (random() < .25) bit('dot', '#ffffff', p.clone().add(V(0, .1, .15)), V((random() - .5) * .4, .5 + random() * .4, .2), { life: 1.8, grav: .1, spin: 0, scale: 1 + random() * 1.2 }); } else { groom(h, p.clone().sub(j.pos).add(V(0, -.001, 0)), .3, .4); snd.towel(); } } } } else j.last = p; return; }
      if (k === 'brush') { if (h && j.last) { const d = p.clone().sub(j.last), l = d.length(); if (l > .025) { const freed = groom(h, d, .3, .75); j.dir = d.normalize(); j.last = p; progress(min(l, .25)); if (j.cool <= 0) { j.cool = .11; snd.comb(clamp(l * 4)); if (random() < .3 + freed * .5) bit('tuft', [cat.coat.a, cat.coat.c, cat.coat.b][random() * 3 | 0], p.clone().add(V(0, 0, .15)), V((random() - .5) * 1.2, .5 + random(), .8), { life: 1.6, grav: -.9, spin: 3, scale: .7 + random() * .6 }); } joy = min(1, joy + .03); } } else j.last = h ? p : null; }
      return;
    }
    if (down && h && ptr.on === 'cat') { const p = h.point; if (ptr.last) { const d = p.clone().sub(ptr.last), l = d.length(); if (l > .02) { const now = performance.now(), fast = l / max(.004, (now - (ptr.at ?? 0)) / 1000) > 11; ptr.at = now; const care = feel(h, l, fast); if (care > 1) petN += l * .8; groom(h, d, .26, .3); ptr.last = p; joy = clamp(joy + l * (care ? fast ? -.05 : care < 1 ? .55 : .3 : -.4)); ptr.stroke = care ? (ptr.stroke ?? 0) + l : 0; if (ptr.stroke > .9 && mom?.id === 'yeter') ptr.stroke = 0; if (ptr.stroke > .9) { ptr.stroke = 0; if (phase === 'home' && !eating && !state.clinic && !state.ill && !state.asleep && (petN += zone === state.fav ? .4 : 1) > 10 && !mom && !scr && !loo && !cat.busy) { petN = 0; goMoment('yeter'); return; } hearts(headPos().add(V(0, .7, .2))); hooks.onPet(); } } } else { ptr.last = p.clone(); ptr.at = performance.now(); zone = zoneOf(h); } touchP = p.clone(); touchHead = h.object.parent.parent === cat.headG; }
  }
  let joy = 0, touchP = null, touchHead = false, orbit = 0, wantOrbit = 0, tip = 0, wantTip = 0, low = 0, camZ = 0, wide = 4.5, near = 0; // near: kamera yakınlığı
  const local = e => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2]; };
  canvas.addEventListener('pointerdown', e => {
    snd.unlock(); if (e.button || (ptr.down && ptr.on === 'arr')) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* yapay olay */ } if (auto) hooks.onManual?.(); auto = null; const [x, y] = local(e); Object.assign(ptr, { down: true, id: e.pointerId, x, y, sx: x, sy: y, moved: 0, last: null, stroke: 0, on: null, t: 0, hold: false }); aim(x, y);
    if (arr) { ptr.on = grab() ? 'arr' : 'none'; return; }
    if (job) { if (job.kind === 'top') { const p = onPlane(Z, 1.1); if (p && p.distanceTo(job.g.position) < .75) { job.ball.held = true; job.to = p; } } ptr.on = 'job'; trace(x, y, true); move(x, y, true); return; }
    if (phase === 'egg') { if (ray.intersectObject(eggIn, true).length) { ptr.on = 'egg'; hooks.onEgg(); } else ptr.on = 'orbit'; return; }
    if (two()) { ptr.on = pals.down(ray) ? 'pals' : 'orbit'; return; }
    if (state.yard && yard && !snack) { const c = hitCat(), q = yard.down(ray); if (q && !(c && c.distance < q.d)) { ptr.on = 'yard'; ptr.pick = q; return; } yard.up(); }
    if (phase === 'home' && !state.clinic) { const { o, d } = nearHit([tray, post(), HOME.minder, seen('agac') && room.userData.tree]), c = hitCat(); if (o && !(c && c.distance < d)) { if (o === tray) { ptr.on = 'tray'; return; } if (o === post()) { ptr.on = 'post'; return; } } }
    ptr.on = hitCat() ? 'cat' : 'orbit'; if (ptr.on === 'cat') { cat.boing(.25); move(x, y, true); }
  });
  canvas.addEventListener('pointermove', e => {
    if (ptr.down && e.pointerId !== ptr.id) return; const [x, y] = local(e); if (e.pointerType === 'mouse' || ptr.down) { hover = [x, y]; hoverT = 1.2; } if (!ptr.down) return; ptr.moved = max(ptr.moved, hypot(x - ptr.sx, y - ptr.sy));
    if (ptr.on === 'pals') { aim(x, y); pals.drag(ray); } else if (ptr.on === 'yard') { aim(x, y); if (ptr.pick.pour) yard.drag(ray); } else if (ptr.on === 'arr') { aim(x, y); carry(); } else if (ptr.on === 'none') { /* boş yere dokundu */ } else if (ptr.on === 'orbit') { wantOrbit = clamp(wantOrbit - (x - ptr.x) * .55, -.6, .6); wantTip = clamp(wantTip - (y - ptr.y) * .18, -.06, .22); } else { trace(x, y); move(x, y, true); } ptr.x = x; ptr.y = y;
  });
  const up = e => {
    if (!ptr.down || e.pointerId !== ptr.id) return; // yalnızca son dokunan parmak izlenir
    ptr.down = false; if (ptr.on === 'arr') { drop(); return; } lift(); if (job) move(ptr.x, ptr.y, false); touchP = null;
    if (ptr.on === 'pals') { pals.up(e.type === 'pointerup' && ptr.moved < .05); return; }
    if (ptr.on === 'yard') { yard?.up(); const q = ptr.pick; if (e.type !== 'pointerup' || ptr.moved > .05) return; if (q.pot === undefined) pounce(q.fly); else if (q.pour) hooks.onPot?.(q.pot, true); else hooks.onPot?.(q.pot); return; }
    if (ptr.moved < .05 && ptr.on === 'tray') hooks.onTray(); if (ptr.moved < .05 && ptr.on === 'post') { const was = mom; if (was) { endMoment(); cat.hops = []; } if (!goScratch(post()) && was) cat.goTo(0, 0); }
    if (ptr.moved < .05 && ptr.on === 'cat' && phase === 'home' && !ptr.hold) poke();
    if (ptr.moved < .04 && ptr.on === 'orbit' && e.type === 'pointerup') { aim(ptr.sx, ptr.sy); touchRoom(); }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  let hover = null, hoverT = 0;
  // Kelebeğe dokununca kedi peşinden zıplar, kelebek hep kaçar
  function pounce(i) { const p = yard.shoo(i).clone(); if (snack || job || cat.busy || state.ill) return; const x = clamp(p.x, -.6, .6); cat.look = p; cat.hop({ x, z: .15 }, .6, .5); cat.swat(x < 0 ? 0 : 1, 1.3); snd.swish(); random() < .5 ? snd.trill() : snd.mew(); moodHold('happy', 1.2, true); hooks.onTouch?.(); setTimeout(() => { if (state.yard && !snack && !job && !cat?.busy) cat?.goTo(0, 0); }, 1500); }
  // Tek dokunuş: burna basınca hapşırır, patiye basınca pati verir
  function poke() {
    if (state.asleep) { cat.boing(.4); snd.purr(.4); joy = max(joy, .4); return; } aim(ptr.sx, ptr.sy); const h = hitCat(); if (!h) return; if ((mom || scr?.step === 'scratch') && hooks.onPoke?.()) return; const f = h.object.userData.fur, p = f.group.worldToLocal(h.point.clone());
    if (f === cat.head && abs(p.x) < .14 && p.y < 0 && p.y > -.24 && p.z > .4) { snd.sneeze(); setTimeout(() => cat?.boing(-1), 170); burst(headPos().add(V(0, -.1, .7)), ['#ffffff', '#d9f4ff'], 6); }
    else if (f === cat.legL || f === cat.legR) { cat.swat(f === cat.legL ? 0 : 1, .85); cat.pawT = .7; snd.mew(); }
    else if (f === cat.earL || f === cat.earR) { cat.p.ear[f === cat.earL ? 0 : 1] = 1.6; snd.mew(); }
    else { cat.boing(.8); state.ill ? snd.sadMeow() : random() < .5 ? snd.trill() : snd.meow(); hearts(headPos().add(V(0, .7, .2))); }
    hooks.onPet();
  }

  // Kendiliğinden yap: parmağın gideceği yolu oyun çizer
  function drive(dt) {
    const j = job; if (!auto || !j || calls(j.kind)) return; auto.t += dt; const t = auto.t; let p;
    if (j.kind === 'tart') { const a = cat.root.position.clone().add(V(0, .62 * size(), 0)); if (j.sat) return; if (!j.lift) auto.from = a; const k = min(1, t / 1.5); p = (auto.from ?? a).clone().lerp(panAt().add(V(0, .62 * size() + .3, 0)), k); p.y += sin(k * PI) * .25; p.z = .3; p.project(cam); move(p.x, p.y, t < 1.9); return; }
    if (j.kind === 'kutu') { p = V(0, .5, .3).project(cam); move(p.x, p.y, true); return; }
    if (j.kind === 'operasyon') {
      const q = opStep(j), id = q.id; if (abs(cat.p.turn - cat.heading) > .12) { auto.at = t; return; } p = flat(opAim(j), opPlane(j)); const s = size();
      if (id === 'tiras') { const r = CUT.r * .75 * (.15 + .85 * abs(sin(t * .8))) * s; p.x += cos(t * 6) * r; p.y += sin(t * 6) * r; } else if (id === 'temizle') p.x += sin(t * 9) * .12 * s; else if (id === 'huni' || id === 'dikis' || (id === 'cikar' && j.grab)) p = j.pos.clone().lerp(p, 1 - Math.exp(-dt * (id === 'dikis' ? 7 : 5)) < .5 ? .5 : 1);
      p.y -= opLift(j); p.project(cam); move(p.x, p.y, true); return;
    }
    if (cures(j.kind)) {
      const z = deep(j), m = flat(place(j.kind === 'rontgen' ? SCAN[min(2, Math.floor(j.n + 1e-6))] : j.kind === 'bak' ? (j.over && (j.found ?? j.plan.bad)) || (j.plan.spots.find(q => !j.seen.includes(q)) ?? j.plan.spots.at(-1)) : j.spot), z); p = m; if (j.kind === 'bak') { if (j.tool === 'buyutec') { let q = m.y; for (let i = 0; i < 12; i++) q = m.y - held(q); p.y = q; } } else if (j.kind === 'rontgen') p.y -= GRIP; else if (j.act === 'sur') p.x += sin(t * 11) * .16; else if (j.act === 'sar' || j.act === 'ac') { p.x += cos(t * 7) * .24; p.y += sin(t * 7) * .1; }
      else if (j.grab) { j.pull = min(1, (j.pull ?? 0) + dt / 1.3); p = j.act === 'cikar' ? m.lerp(flat(place('mouth'), z), j.pull) : j.from.clone().add(V(j.pull * .6, j.pull * .4, 0)); }
    } else if (j.kind === 'dis') p = mouth().add(V(sin(t * 9) * .2, 0, 0)); else if (j.kind === 'tirnak') p = pawTip(j.n % 2); else if (j.kind === 'brush' || j.kind === 'banyo') { const k = t * 1.1 % 2; p = headPos().add(V(sin(t * 1.9) * .5, .45 - (k % 1) * 1.5, .5)); } else if (j.kind === 'cover') p = tray.position.clone().add(V(sin(t * 5) * .28, .25, cos(t * 2.3) * .12)); else if (j.kind === 'scoop') { const q = dirt.findLast(o => o.visible); p = (q ? q.getWorldPosition(V()) : tray.position.clone()).add(V(0, .05 + max(0, .8 - t), .1)); }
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
    if (j.kind === 'tart') return weigh(j, dt); if (j.kind === 'kutu') return unbox(j, dt);
    if (j.kind === 'operasyon') return opTick(j, dt);
    if (cures(j.kind)) return cureTick(j, dt);
    if (j.kind === 'dis') {
      const m = mouth(), near = j.active && j.pos.distanceTo(m) < .42; cat.look = null; cat.glance = [0, 0]; cat.jaw = .55; ring.visible = !near; ring.position.copy(m); ring.lookAt(cam.position); ring.scale.setScalar(1.1 + sin(j.t * 5) * .14); g.rotation.z = ease(g.rotation.z, clamp(j.vel.x * .05, -.2, .2), 10, dt);
      if (near) { const l = min(.12, j.vel.length() * dt); if (l > .002) { progress(l); if (job !== j) return; if (j.cool <= 0) { j.cool = .2; snd.scrub(); bit('dot', '#ffffff', m.clone().add(V((random() - .5) * .22, -.02, .08)), V((random() - .5) * .5, .25, .3), { life: .9, grav: -1.4, scale: .8 + random() }); } } } return;
    }
    if (j.kind === 'tirnak') {
      const i = j.n % 2; if (!j.over) cat.swat(i, .5); const m = pawTip(i), near = j.active && !j.over && j.pos.distanceTo(m) < .38; cat.look = m; ring.visible = !near && !j.over; ring.position.copy(m); ring.lookAt(cam.position); ring.scale.setScalar(.95 + sin(j.t * 5) * .12); j.hold = near ? (j.hold ?? 0) + dt : 0; g.scale.x = near ? 1 - .3 * abs(sin(j.hold * 7)) : 1;
      if (j.hold > .42 && j.cool <= 0) { j.hold = 0; j.cool = .5; snd.snip(); cat.boing(.25); for (let k = 0; k < 3; k++) bit('dot', '#fff3d0', m.clone(), V((random() - .5) * 1.4, 1 + random(), .6), { life: .7, scale: .6, floor: .05 }); progress(1); } return;
    }
    if (j.kind === 'banyo') return bathTick(j, dt);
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
      if (q && !j.load && j.active) { const p = q.getWorldPosition(V()); if (hypot(p.x - j.pos.x, (p.y + .1 - j.pos.y) * .7) < .27) { j.load = q; snd.scoop(); grains(p, 12, V(), 0); g.add(j.lump = q.clone()); q.visible = false; bury(q, 1); j.lump.visible = true; j.lump.position.set(0, .03, 0); j.lump.scale.setScalar(.95); j.wait = 600; const l = j.lump; setTimeout(() => { l.removeFromParent(); }, 620); progress(1); } } if (j.load) { j.to = tray.position.clone().add(V(.1, 1.35, .3)); } return;
    }
    // Fare ve olta: kedi izler, yaklaşınca atılır
    g.rotation.z = clamp(-j.vel.x * .07, -.5, .5); if (j.kind === 'fare') { if (j.vel.length() > .25) g.rotation.y = Math.atan2(j.vel.x, j.vel.z); g.rotation.z = 0; if (j.active && j.vel.length() > 1 && random() < dt * 1.6) snd.squeak(); } else { g.scale.x = ease(g.scale.x, j.pos.x < 0 ? -1 : 1, 7, dt); feather.rotation.set(clamp(j.vel.y * .12, -.7, .7), j.t * 1.5, clamp(-j.vel.x * .16, -1, 1)); if (!j.active) j.pos.y += sin(j.t * 3) * .002; }
    cat.look = j.pos; cat.stay = true; const c = cat.root.position, d = hypot(j.pos.x - c.x, (j.pos.z - c.z - .75) * .6), alive = j.active && j.vel.length() > .12; if (j.kind === 'fare' && j.active && d > .42 && !cat.busy) chase(j, j.pos, dt); else if (!cat.busy) { cat.loaf = 0; cat.stalk = false; }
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
    if (d > .5 && !cat.busy && b.idle > .35) chase(j, p, dt); else if (!cat.busy) { cat.loaf = 0; cat.stalk = false; }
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
  let clock = 0, last = 0, w = 0, h = 0, full = 0, pad = 0, fw = 0, side = 0, pan = 0, slow = 0, frames = 0, dpr = min(2, devicePixelRatio || 1), paused = false, skip = 0, snoreT = 0, zzT = 0, dead = false;
  function layout() {
    const b = host.getBoundingClientRect(); const i = host.parentElement.getBoundingClientRect(); if (!b.width || !b.height || !i.height) return;
    // Tuval telefonda üst ve alt düğmelerin arkasına da uzanır; kedi ortadaki boş alana göre yerleşir.
    // Tanıtım sitesinde oda yazıların arkasına, sola da uzanır (side).
    w = i.width; h = i.height; fw = b.width; full = b.height; pad = i.top - b.top; side = i.left - b.left; gl.setPixelRatio(dpr); gl.setSize(fw, full, false); cam.setViewOffset(w, h, -side, -pad, fw, full);
  }
  { const ro = new ResizeObserver(layout); ro.observe(host); ro.observe(host.parentElement); } layout();
  function frame(now) {
    if (dead) return; requestAnimationFrame(frame); const raw = (now - last) / 1000; if (raw < 1 / 70) return; last = now; if (document.hidden || !w || paused === 'dur') return; if (paused && ++skip % 3) return;
    const dt = min(.05, raw * (paused ? 1 : 1)); clock += dt; LIGHT.uTime.value = clock;
    // Yavaş telefonda önce tüy katmanı, sonra çözünürlük azalır
    if (!paused && !magni && raw < .3) { slow = slow * .96 + raw * .04; if (++frames > 70 && slow > .027) { frames = 0; if (QUALITY.shells > 12) { QUALITY.shells -= 4; cat?.furs.forEach(f => f.quality()); pals?.furs.forEach(f => f.quality()); rug.quality(); } else if (dpr > 1) { dpr = max(1, dpr - .35); layout(); } else if (gl.shadowMap.enabled && sun.castShadow) sun.castShadow = false; else if (QUALITY.shells > 7) { QUALITY.shells = 7; cat?.furs.forEach(f => f.quality()); pals?.furs.forEach(f => f.quality()); } } }
    const portrait = w / h < .95, k = max(size(), two() ? pals.size * .94 : 0) * .55 + .45, fit = tanFit(wide), m = portrait ? k : 1; grow = m; reach = tanFit(4.5) * k; if (tall !== portrait) { const first = tall === null; tall = portrait; if (!first) { endLoo(); if (arr) arr.id = null; hooks.onTurn?.(); } } tray.position.y = .02; tray.rotation.y = .25; tray.scale.setScalar(portrait ? 1.17 * m : 1.4); bowl.position.set(0, .1, (cat?.size ?? .8) * .98 + .16); bowl.scale.setScalar(.25 + .75 * (cat?.size ?? 1)); span = portrait ? 1.05 : 1.8; settleItems(dt); arrTick();
    const atTray = job?.kind === 'scoop' || job?.kind === 'cover' || (loo && loo.step !== 'leave');
    const room4 = phase === 'home' && (!state.clinic || state.yard || state.pals) && (!job || atTray || job.kind === 'gosteri') && !eating ? 4.5 : 3.5; wide = ease(wide, room4, 3, dt);
    if (!ptr.down || ptr.on !== 'orbit') { wantOrbit *= 1 - dt * .5; wantTip *= 1 - dt * .5; } orbit = ease(orbit, wantOrbit, 7, dt); near = ease(near, eating ? 1 : job?.kind === 'dis' ? 1.7 : job?.kind === 'tirnak' ? 1 : job?.kind === 'tedavi' ? job.act === 'cikar' ? .3 : 1.2 : job?.kind === 'bak' ? h < 330 ? -.5 : job.tool === 'buyutec' ? .7 : .9 : job?.kind === 'rontgen' ? .2 : job?.kind === 'tart' || job?.kind === 'kutu' ? .5 : job?.kind === 'brush' || job?.spot ? .6 : job?.kind === 'banyo' ? .35 : atTray ? 1.5 : 0, 2.5, dt); pan = ease(pan, atTray ? tray.position.x * .8 : scr && scr.step !== 'leave' ? scr.g.position.x * .4 : mom?.id === 'agac' || mom?.id === 'minder' ? cat.root.position.x * .35 : 0, 2.5, dt); camZ = ease(camZ, atTray ? tray.position.z - .65 : 0, 2.5, dt); tip = ease(tip, wantTip + (atTray ? .34 : 0), atTray ? 2.2 : 5, dt); low = ease(low, atTray ? 1 : 0, 2.5, dt); // kum kabında kamera yükselip kumun içine bakar
    const dist = fit * (phase === 'home' ? k : .98) * (1 - near * .16), ty = (phase === 'egg' ? 1.2 : 1.22 * k) - near * .22 * k - low * .22 * k + (h < 330 ? -.08 : 0), a = orbit + (calm ? 0 : sin(clock * .25) * .02); cam.position.set(pan + sin(a) * dist, ty + dist * (.13 + tip + near * .06), cos(a) * dist + .3 + camZ); cam.lookAt(pan, ty, camZ);
    // Operasyonda kamera yaraya sokulur
    foc = ease(foc, job?.kind === 'operasyon' && !job.over && opStep(job).near && cat?.cut ? 1 : 0, 3, dt); if (foc > .004 && cat?.cut?.visible) { const c = cutAt(), e = foc * foc * (3 - 2 * foc), f = fit * size() * .36, q = cam.quaternion.clone(); cam.position.lerp(V(c.x + .02, c.y + f * .22, c.z + f), e); cam.lookAt(c.x, c.y - .02, c.z); cam.quaternion.slerpQuaternions(q, cam.quaternion.clone(), e); }
    const view = `${w}x${h}x${full}${stage}`; if (HOME.fener && view !== hung && abs(wide - 4.5) < .02 && abs(pan) < .02 && abs(orbit) < .05 && near < .02) { hung = view; cam.updateMatrixWorld(); aim(0, .97 - 2 * pad / full); const p = onPlane(Z, -1.7); if (p) HOME.fener.position.y = min(2.5, p.y - .3); }
    if (state.yard) yard?.fit(portrait, m); night = ease(night, state.yard && yard ? yard.night : two() ? pals.dark : wantNight, 2.2, dt); hemi.intensity = 2.1 - night * 1.45; hemi.color.set('#fffaf0').lerp(C1, night); sun.intensity = 2.6 - night * 2.1; sun.color.set('#fff3dc').lerp(C2, night); skyMat.color.set('#ffffff').lerp(C3, night); LIGHT.uKey.value.setRGB(1.15, 1.05, .92).lerp(C4, night); LIGHT.uSky.value.setRGB(.8, .84, .92).lerp(C5, night); LIGHT.uGround.value.setRGB(.52, .43, .36).lerp(C6, night);
    hoverT = max(0, hoverT - dt); joy = max(0, joy - dt * (ptr.down ? .1 : .3)); snd.purr(state.asleep ? .3 : two() ? max(joy, pals.purr) : joy);
    if (phase === 'egg') { const e = eggIn.userData; e.v = (e.v ?? 0) + (-(e.a ?? 0) * 140 - (e.v ?? 0) * 5) * dt; e.a = (e.a ?? 0) + e.v * dt; eggIn.rotation.z = e.a + (calm ? 0 : sin(clock * 2) * .015 * (1 + state.warmth / 30)); eggIn.scale.setScalar(1 + abs(e.a) * .06); blob.position.set(0, .104, .2); }
    if (cat) {
      if (!job && !eating && !cat.busy) cat.look = null;
      if (!job && !eating && hoverT > 0 && hover && !state.asleep) { aim(hover[0], hover[1]); cat.look = onPlane(Z, 1.6); }
      const holding = clock < moodUntil; cat.mood = holding ? moodNow : state.asleep ? 'sleep' : joy > .25 && !state.ill ? 'happy' : state.mood; if (!holding) moodNow = state.mood;
      if (!job) { cat.leanTo = touchP ? clamp(touchP.x * 1.6, -1, 1) : 0; cat.tilt = touchP && touchHead ? clamp(-touchP.x * .7, -.3, .3) : 0; if (touchP) cat.look = null; }
      for (const f of cat.furs) { const t = job && job.active && job.hit && job.kind !== 'brush' && job.kind !== 'banyo' ? job.pos : touchP; f.press(t, .3); }
      eatTick(dt); looTick(dt); scratchTick(dt); momentTick(dt); petTick(dt); if (state.yard && yard) { yard.tick(dt); snackTick(dt); } if (two()) pals.tick(dt, night > .5); work(dt); cat.update(dt, night > .5); blob.position.set(cat.root.position.x, .104, cat.root.position.z + .05); const s = cat.size * max(.2, 1 - cat.root.position.y * .5); blob.scale.set(s, s, s);
      if (state.asleep) { snoreT -= dt; if (snoreT < 0) { snoreT = 4.1; snd.snore(); } zzT -= dt; if (zzT < 0) { zzT = 1.5; hooks.onZ?.(screen(headPos().add(V(.35, .35, .3)))); } } else if (state.ill === 'nezle' && (snoreT -= dt) < 0) { snoreT = 7 + random() * 5; if (!job && !eating) { snd.sneeze(); cat.boing(-.8); } }
      if (phase === 'home' && tray.visible && shown.poops && (stinkT -= dt) < 0) { stinkT = state.bare ? .35 : .8; const q = poops.filter(o => o.visible); if (q.length) bit('dot', '#9fbf4d', q[random() * q.length | 0].getWorldPosition(V()).add(V(0, .3, 0)), V((random() - .5) * .2, .45, 0), { life: 1.2, grav: 0, scale: 1.1 }); }
    }
    airT = cat && cat.root.position.y > .1 ? .25 : airT - dt; roomTick(dt); if (lamp) lamp.emissiveIntensity = lampOff ? .02 : .35 + night * 1.5 + (calm ? 0 : sin(clock * 2) * .06); if (HOME.akvaryum?.visible) for (const f of fish) { const k = swim * f.userData.v; f.position.set(sin(k) * .27, f.userData.y + sin(clock * 1.3 + f.userData.v) * .02, .03); f.rotation.y = cos(k) * f.userData.v > 0 ? 0 : PI; }
    blob.material.opacity = .85 - night * .3;
    for (let i = bits.length; i--;) { const b = bits[i]; b.age += dt; b.vel.y += b.grav * dt; b.m.position.addScaledVector(b.vel, dt); if (b.m.position.y < b.floor) { b.m.position.y = b.floor; b.vel.set(b.vel.x * .5, -b.vel.y * .3, b.vel.z * .5); } b.m.rotation.x += b.spin * dt * .6; b.m.rotation.z += b.spin * dt * .4; const f = b.age / b.life; b.m.material.opacity = 1 - max(0, f - .6) / .4; b.m.scale.setScalar(b.scale * min(1, f * 9)); if (f >= 1) { world.remove(b.m); b.m.material.dispose(); bits.splice(i, 1); } }
    if (tray.visible) shapeSand(); if (!magnify()) { gl.render(world, cam); xray(); }
  }
  /* ---------- Fotoğraf ---------- */
  // Kedi şu an ne yapıyor? Albümdeki anın adını verir. 'gizli': kum kabında, çekilmez.
  function doing() {
    if (two()) return pals.doing; if (phase !== 'home' || state.clinic || !cat) return null; if (loo && loo.step !== 'go' && loo.step !== 'leave') return 'gizli'; if (state.asleep) return 'uyku'; if (eating) return 'mama';
    const k = job?.kind; if (k === 'banyo') return cat.shake > .15 || calm && job.step === 1 && job.turn >= .5 && job.turn < 1.9 ? 'silkele' : job.step === 0 && job.n > .3 || job.step === 1 && job.n < 1.5 ? 'kopuk' : 'poz'; if (k === 'egit' || k === 'gosteri') return cat.busy ? 'numara' : 'poz'; if (k === 'top' || k === 'fare' || k === 'olta') return airT > 0 ? 'av' : 'poz'; if (k) return 'poz';
    if (scr) return scr.step === 'scratch' ? 'tirmala' : 'poz'; if (mom) { const y = cat.root.position.y; if (mom.id === 'agac') return y > 1 && !cat.hops.length ? 'agac' : 'poz'; if (mom.id === 'minder') return y > .15 && !cat.hops.length ? 'minder' : 'poz'; if (mom.id === 'pencere') return bird?.visible ? 'pencere' : 'poz'; if (mom.id in LONG) return mom.id; }
    return rubbing && joy > .45 || mirT > 0 ? 'mir' : 'poz'; // elini çekip düğmeye basana kadar sürer
  }
  const eye = new T.PerspectiveCamera(30, 1, .1, 60); let airT = 0, mirT = 0;
  // Kediyi ortalayan ayrı bir gözle çizer, 4:5 keser.
  function photo() {
    const id = doing(); if (!id || id === 'gizli') return { id }; const s = size() * (two() ? 1.5 : 1), W = canvas.width, H = canvas.height, ch = Math.floor(min(H, W * 1.25)), cw = Math.floor(ch * .8), tub2 = tub.visible ? 1.22 : 1, at = two() ? pals.mid.setY(.72 * s) : V(cat.root.position.x, cat.root.position.y + (1.02 - (tub2 - 1) * .5) * s, cat.root.position.z), d = cam.position.clone().sub(at); d.y = clamp(d.y, .35, d.length() * .45); const D = 5.4 * s;
    eye.aspect = W / H; eye.fov = 2 * Math.atan(1.34 * s * tub2 * H / ch / D) * 180 / PI; eye.position.copy(at).addScaledVector(d.normalize(), D); eye.lookAt(at); eye.updateProjectionMatrix();
    const off = [ring, mark, plate, halo, TOOL.buyutec].filter(o => o?.visible); for (const o of off) o.visible = false; gl.render(world, eye);
    const c = document.createElement('canvas'); c.width = 560; c.height = 700; const q = c.getContext('2d'); q.drawImage(canvas, (W - cw) / 2, (H - ch) / 2, cw, ch, 0, 0, 560, 700); for (const o of off) o.visible = true; magnify() || gl.render(world, cam);
    const v = q.createRadialGradient(280, 340, 260, 280, 350, 480); v.addColorStop(0, 'rgba(60,30,10,0)'); v.addColorStop(1, 'rgba(60,30,10,.28)'); q.fillStyle = v; q.fillRect(0, 0, 560, 700); return { id, url: c.toDataURL('image/jpeg', .85) };
  }
  const C1 = new T.Color('#7f93d6'), C2 = new T.Color('#9fb4ff'), C3 = new T.Color('#1c2b5e'), C4 = new T.Color(.2, .25, .5), C5 = new T.Color(.32, .36, .62), C6 = new T.Color(.2, .17, .28);
  const tanFit = width => max((h < 330 ? 2.75 : 3.45) * (.7 + .3 * width / 3.5) / (2 * .268), width / (2 * .268 * max(.2, w / h)));
  const screen = p => { p.project(cam); return [(p.x + 1) / 2 * fw - side, (1 - p.y) / 2 * full - pad]; };
  requestAnimationFrame(frame);

  /* ---------- Portre: panellerdeki kedi resimleri ---------- */
  let studio; const shots = new Map();
  function lights() { if (!studio) { const r = new T.WebGLRenderer({ antialias: true, alpha: true }); r.setSize(480, 480, false); const s = new T.Scene(), c = new T.PerspectiveCamera(26, 1, .1, 30), l = new T.DirectionalLight('#fff3dc', 2.4); l.position.set(2, 4, 4); s.add(new T.HemisphereLight('#fff', '#c98f5a', 2.1), l); studio = { r, s, c }; } return studio; }
  const greens = new Map();
  function plantPic(id) { if (greens.has(id)) return greens.get(id); const { r, s, c } = lights(), m = plantModel(id); m.rotation.y = -.15; s.add(m); const H = max(m.tall, m.wide * 2) * .54, D = H / Math.tan(13 * PI / 180) + .3; c.position.set(0, m.tall / 2 + D * .2, D); c.lookAt(0, m.tall / 2, 0); r.render(s, c); const url = r.domElement.toDataURL(); s.remove(m); m.free(); greens.set(id, url); return url; }
  function portrait({ coat, stage = 'yavru', ill = null, look = '', mood = 'happy', blind = false }, px = 480) {
    const key = [coat, stage, ill, look, mood, blind].join(); if (shots.has(key)) return shots.get(key);
    lights();
    const { r, s, c } = studio, k = new Cat({ coat, stage }); k.dress({ ill, look, mess: ill === 'tuy' ? 1 : .1 }); k.mood = mood; k.blind = blind; k.glance = [0, 0]; k.next = { blink: 9, ear: 9, glance: 9 }; for (let i = 0; i < 40; i++) k.update(.03); s.add(k.root); { const far = stage[0] === 'b' ? 1.17 : 1; c.position.set(0, 1.25 * k.size, 5.6 * k.size * far); c.lookAt(0, 1.1 * k.size * far, 0); }
    const keep = [LIGHT.uKey, LIGHT.uSky, LIGHT.uGround].map(u => u.value.clone()); LIGHT.uKey.value.setRGB(1.15, 1.05, .92); LIGHT.uSky.value.setRGB(.8, .84, .92); LIGHT.uGround.value.setRGB(.52, .43, .36); r.render(s, c); [LIGHT.uKey, LIGHT.uSky, LIGHT.uGround].forEach((u, i) => u.value.copy(keep[i])); const url = r.domElement.toDataURL(); k.dispose(); if (shots.size > 40) shots.clear(); shots.set(key, url); return url;
  }

  return {
    canvas, set, start, cancel, eat, portrait, sparkle: () => cat && sparkle(headPos(), 22), hearts: n => cat && hearts(headPos().add(V(0, .7, .2)), n),
    finishMeal() { const e = eating; if (!e) return; eating = null; bowl.visible = false; Object.assign(cat, { mode: 'idle', jaw: 0, chewing: false, licking: false }); e.done?.(); },
    garden(...a) { garden = a; if (state.yard) yard?.set(...a); }, pour: i => yard?.pour(i), offer, get yardBusy() { return snack ? 'kedi' : yard?.busy ? 'su' : ''; }, plant: plantPic,
    photo, get doing() { return doing(); }, arrange, get tree() { return tall ? !!own('agac') : null; }, putTree(on) { if (!on) { keep('agac', null); return true; } const q = nearest('agac', ...hold('agac', 1.2, -1.6)); if (q) { room.userData.tree.position.set(q[0], 0, q[1]); keep('agac', q); snd.bounce(.6); } return !!q; },
    get scratch() { return scr?.step; }, get loo() { return loo && { kind: loo.kind, step: loo.step }; }, fresh() { endLoo(); fresh = true; },
    pal: { open: () => pals?.unlock(), bye: f => two() ? pals.farewell(f) : f(), get stage() { return two() ? pals.stage : ''; } },
    get job() { return job?.kind ?? (eating ? 'eat' : two() ? pals.act : null); }, auto() { if (two()) pals.auto(); if (job) auto = { t: 0 }; },
    tapEgg(warm) { eggIn.userData.v = (random() < .5 ? -1 : 1) * (2.4 + warm * .02); state.warmth = warm; paintEgg(warm); snd.eggTap(warm); burst(V((random() - .5) * .5, 1.5, .9), ['#fffaf0', '#ffc53d'], 4); },
    cheer(m, sec) { moodHold(m, sec, true); cat?.boing(1); }, pause(v) { paused = v; }, unwrap() { cat?.wrap(0); }, onScreen: name => name === 'post' ? post() && screen(post().position.clone().setY(.8)) : cat ? screen(name === 'head' ? headPos() : PLACE[name] ? place(name) : at(name)) : null,
    stop() { dead = true; gl.dispose(); canvas.remove(); },
  };
}
