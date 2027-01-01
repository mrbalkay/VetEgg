// Üç boyutlu kedi: gövde uzaklık fonksiyonlarından örülür, tüyler üst üste binen saydam kabuklarla çizilir.
// Her köşe kendi tarama yönünü ve dolaşıklığını tutar; tarak ve el bunları gerçekten değiştirir.
import * as T from './three.js';

const { sin, cos, abs, min, max, hypot, PI, exp, random } = Math;
export const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
export const ease = (a, b, rate, dt) => a + (b - a) * (1 - exp(-rate * dt));
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; };
const ball = (x, y, z, cx, cy, cz, r) => hypot(x - cx, y - cy, z - cz) - r;
const ell = (x, y, z, cx, cy, cz, a, b, c) => { x -= cx; y -= cy; z -= cz; const k0 = hypot(x / a, y / b, z / c), k1 = hypot(x / a / a, y / b / b, z / c / c); return k1 ? k0 * (k0 - 1) / k1 : -min(a, b, c); };
const noise = (x, y, z) => (sin(x * 5.1 + sin(y * 3.7)) + sin(y * 4.6 + 1.3 + sin(z * 4.1)) + sin(z * 5.3 + 2.1 + sin(x * 3.3))) / 3;

export const COAT = {
  sari: { a: '#f59a3c', b: '#c9601a', c: '#fff1da', eye: '#7fb23a', stripes: 1 },
  gri: { a: '#a3b1ba', b: '#5f707b', c: '#f4f7f8', eye: '#d9a520', stripes: 1 },
  smokin: { a: '#343c46', b: '#20272e', c: '#ffffff', eye: '#b9c93a', tuxedo: 1 },
  krem: { a: '#f8e6cb', b: '#7b5442', c: '#fffaf0', eye: '#46a4e4', points: 1 },
  benekli: { a: '#fffaf2', b: '#ee8a34', c: '#fffaf2', eye: '#2fa08f', patches: 1 },
};
const SIZE = { yavru: [.76, 1.16], genc: [.92, .98], yetiskin: [1.06, .87],
  b0: [.42, 1.3], b1: [.45, 1.29], b2: [.48, 1.28], b3: [.54, 1.26], b4: [.61, 1.23], b5: [.69, 1.2] }; // gövde boyu, başın gövdeye oranı

/* ---------- Biçim ---------- */
const headSdf = (x, y, z) => {
  x = abs(x);
  let d = ell(x, y, z, 0, .04, -.02, .63, .52, .54);
  d = smin(d, ell(x, y, z, .33, -.15, .14, .3, .28, .3), .18);
  d = smin(d, ell(x, y, z, 0, -.02, .48, .11, .22, .13), .2);
  d = smin(d, ell(x, y, z, .095, -.2, .52, .16, .13, .14), .11);
  return smin(d, ball(x, y, z, 0, -.31, .45, .12), .1);
};
const bodySdf = (x, y, z) => {
  x = abs(x);
  let d = ell(x, y, z, 0, .42, -.16, .47, .42, .45);
  d = smin(d, ell(x, y, z, 0, .84, .05, .34, .44, .33), .24);
  d = smin(d, ell(x, y, z, .37, .33, .06, .22, .31, .37), .07);
  d = smin(d, ell(x, y, z, .2, .76, .22, .17, .24, .2), .1);
  return smin(d, ball(x, y, z, 0, 1.12, .07, .28), .16);
};
const pawSdf = (x, y, z) => {
  let d = ell(x, y, z, 0, 0, -.03, .135, .1, .25); for (const [a, b, c] of [[-.105, .12, .062], [-.036, .17, .07], [.036, .17, .07], [.105, .12, .062]]) d = smin(d, ell(x, y, z, a, -.015, b, c * .85, c * 1.15, c * 1.5), .022); return d; // dört parmak
};

function star(detail, [cx, cy, cz], sdf) {
  const src = new T.IcosahedronGeometry(1, detail).attributes.position, seen = new Map(), pos = [], nor = [], idx = [];
  for (let i = 0; i < src.count; i++) {
    const x = src.getX(i), y = src.getY(i), z = src.getZ(i), key = `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`;
    let n = seen.get(key);
    if (n === undefined) {
      n = pos.length / 3; seen.set(key, n);
      let t = 1.6; for (let k = 0; k < 40; k++) { const d = sdf(cx + x * t, cy + y * t, cz + z * t); t -= d * .85; if (abs(d) < .0008) break; }
      const px = cx + x * t, py = cy + y * t, pz = cz + z * t, e = .004;
      const g = new T.Vector3(sdf(px + e, py, pz) - sdf(px - e, py, pz), sdf(px, py + e, pz) - sdf(px, py - e, pz), sdf(px, py, pz + e) - sdf(px, py, pz - e)).normalize();
      pos.push(px, py, pz); nor.push(g.x, g.y, g.z);
    }
    idx.push(n);
  }
  return geo(pos, nor, idx);
}
function geo(pos, nor, idx) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx);
  if (nor) g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); else g.computeVertexNormals();
  return g;
}
// Halkalardan örülen parça: bacak, kuyruk, kulak
function rings(n, m, at, down) {
  const pos = [], idx = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) pos.push(...at(i / n, j / m * 2 * PI));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; down ? idx.push(a, b, a + m, b, b + m, a + m) : idx.push(a, a + m, b, b, a + m, b + m); }
  return geo(pos, null, idx);
}
let shapes; // biçimler bir kez hesaplanır, renkler kedi başına
const getShapes = () => shapes ??= {
  head: star(18, [0, 0, 0], headSdf), body: star(20, [0, .6, 0], bodySdf), paw: star(14, [0, 0, 0], pawSdf),
  leg: rings(26, 28, (v, a) => { const toe = step(.8, .93, v), r = (.165 - .05 * step(0, .55, v) + .042 * toe) * Math.sqrt(1 - max(0, (v - .88) / .12) ** 2) * Math.sqrt(min(1, .1 + v * 7)), f = toe * max(0, sin(a)); return [cos(a) * r, -v * .72, sin(a) * r * (1 + .42 * toe) + .04 * toe - f * .02 * (1 - abs(cos(cos(a) * PI * 2)))]; }, true),
  tail: rings(26, 14, (v, a) => { const r = (.09 + .035 * sin(v * 2.6)) * Math.sqrt(1 - max(0, (v - .88) / .12) ** 2); return [cos(a) * r, v * 1.25, sin(a) * r]; }),
  ear: rings(12, 24, (v, a) => { const w = .235 * (1 - v ** 1.7) ** .8, s = sin(a), d = .13 * (1 - v * .8); return [cos(a) * w + .035 * v, v * .47, s > 0 ? -s * d * .25 - .02 * v : s * d]; }),
};
// Yüzeyde bir nokta: burun, ağız ve bıyık buraya oturur
function onFace(x, y, lift = 0) { let z = 1; for (let k = 0; k < 40; k++) z -= headSdf(x, y, z) * .8; return new T.Vector3(x, y, z + lift); }

/* ---------- Tüy ---------- */
export const LIGHT = { uKey: { value: new T.Color(1.15, 1.05, .92) }, uSky: { value: new T.Color(.78, .82, .9) }, uGround: { value: new T.Color(.5, .42, .36) }, uDir: { value: new T.Vector3(.45, .75, .6).normalize() }, uTime: { value: 0 } };
export const QUALITY = { shells: 22 };
const furVert = `
attribute vec3 rest, tint, comb, bath; attribute vec2 fur; uniform float uShells, uTime; uniform vec4 uTouch;
varying vec3 vRest, vTint, vN, vV, vT, vBath; varying float vH, vMess, vSkin;
void main() {
  float h = float(gl_InstanceID) / max(1., uShells - 1.); vec3 n = normalize(normal);
  float press = 1. - .7 * smoothstep(uTouch.w, 0., distance(position, uTouch.xyz));
  vec3 mess = sin(rest.yzx * 17. + sin(rest.zxy * 11.) * 2.2) * fur.y;
  vec3 wind = vec3(sin(uTime * 1.3 + rest.y * 4.), 0., cos(uTime * 1.1 + rest.x * 4.)) * .05;
  vec3 bend = comb * 1.15 + mess * 2.1 + wind * (1. - bath.z) + vec3(0., -.22 - bath.z * .9, 0.); vBath = bath;
  float foam = smoothstep(.2, .7, bath.y);
  vec3 p = position + fur.x * press * h * normalize(n + bend * h * (1. - foam)) * (1. + fur.y * .35) * (1. - bath.z * (1. - foam) * .5) + n * foam * h * (.03 + .03 * sin(rest.x * 38. + rest.z * 23.) * sin(rest.y * 41.));
  vRest = rest; vTint = tint; vH = h; vMess = fur.y; vSkin = mix(.96, .7, smoothstep(.01, .06, fur.x)); vT = normalize(mat3(modelMatrix) * normalize(n * .5 + bend + 1e-4)); vN = normalize(mat3(modelMatrix) * n);
  vec4 w = modelMatrix * vec4(p, 1.); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
}`;
const furFrag = `
uniform vec3 uKey, uSky, uGround, uDir; uniform float uDense;
varying vec3 vRest, vTint, vN, vV, vT, vBath; varying float vH, vMess, vSkin;
vec3 hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
void main() {
  vec3 q = mat3(.72, .52, -.46, -.36, .85, .39, .59, -.11, .8) * vRest * uDense + .13 * sin(vRest.zxy * uDense * .7), c = floor(q), rnd = hash(c + 40.); float a = 1., foam = smoothstep(.25, .5, vBath.y + (rnd.x - .5) * .2), bub = 1.;
  if (vH > .001) {
    float d = 9., tip = 1.;
    for (int i = 0; i < 2; i++) { vec3 o = float(i) * vec3(.5), k = floor(q + o), s = hash(k + 40. + float(i) * 17.); float e = length(fract(q + o) - .5 - (s - .5) * .3) / max(.05, .46 * sqrt(max(0., 1. - vH / (.45 + .55 * s.x)))); if (e < d) { d = e; rnd = s; } }
    float r = 1.;
    float w = fwidth(d) + .02; a = max(foam, 1. - smoothstep(r - w, r + w, d)); if (a < .35) discard; bub = .84 + .16 * smoothstep(1.4, .2, d);
  }
  vec3 N = normalize(vN), V = normalize(vV), H = normalize(uDir + V);
  float wrap = dot(N, uDir) * .5 + .5, th = dot(normalize(vT), H);
  vec3 light = mix(uGround, uSky, N.y * .5 + .5) * .64 + uKey * wrap * wrap * .66;
  float mud = vBath.x * (.7 + .3 * rnd.z), wet = vBath.z; vec3 base = mix(vTint, vec3(.17, .085, .035), mud) * (1. - wet * .42);
  vec3 col = base * light * mix(vSkin * .9, 1.1, vH) * (.82 + .36 * rnd.y);
  col *= 1. - vMess * .24; // dolaşık tüy mat, taranmış tüy parlaktır
  col += (base + wet * .12) * uKey * pow(sqrt(max(0., 1. - th * th)), 22. + wet * 40.) * (.3 + wet * .6) * vH * (1. - vMess * .8) * (1. - mud * .8);
  col += (vTint * .5 + .07) * uSky * pow(1. - max(0., dot(N, V)), 3.) * .45 * vH;
  col = mix(col, vec3(.96, .985, 1.) * (light * .55 + .45) * bub, foam);
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}`;
// Tüyün yarı saydamlığı tuvalin kendisini saydam yapmasın: renk olduğu gibi, alfa toplanarak yazılır.
const OPAQUE = { blending: 5, blendEquation: 100, blendSrc: 201, blendDst: 200, blendSrcAlpha: 201, blendDstAlpha: 201 };
const FAR = new T.Vector3(0, -99, 0), SKIN = new T.Color('#f6cdbd').toArray();

export class Fur {
  // paint(x,y,z,nx,ny,nz) → { c: Color, len, comb: [x,y,z] }
  constructor(base, paint, { dense = 50, shells = 1, moving = false } = {}) {
    const n = base.attributes.position.count, g = this.geo = new T.InstancedBufferGeometry(), P = base.attributes.position, N = base.attributes.normal;
    g.setIndex(base.index);
    this.pos = moving ? P.clone() : P; this.nor = moving ? N.clone() : N;
    const tint = new Float32Array(n * 3), comb = new Float32Array(n * 3), fur = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), o = paint(P.getX(i), P.getY(i), P.getZ(i), nx, ny, nz), [x, y, z] = o.comb ?? [0, -1, 0], k = x * nx + y * ny + z * nz;
      o.c.toArray(tint, i * 3); comb.set([(x - nx * k) * .55, (y - ny * k) * .55, (z - nz * k) * .55], i * 3); fur[i * 2] = o.len;
    }
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('rest', P); g.setAttribute('tint', new T.BufferAttribute(tint, 3));
    this.comb = new T.BufferAttribute(comb, 3); this.fur = new T.BufferAttribute(fur, 2); this.bath = new T.BufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('bath', this.bath); // çamur, köpük, ıslaklık
     g.setAttribute('comb', this.comb); g.setAttribute('fur', this.fur);
    this.share = shells; this.touch = new T.Vector3().copy(FAR);
    this.mat = new T.ShaderMaterial({ vertexShader: furVert, fragmentShader: furFrag, alphaToCoverage: true, ...OPAQUE, uniforms: { ...LIGHT, uShells: { value: 1 }, uDense: { value: dense }, uTouch: { value: new T.Vector4(0, -99, 0, .001) } } });
    this.group = new T.Group(); this.mesh = new T.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.group.add(this.mesh);
    // Gölge ve dokunma için tüysüz kopya
    const solid = new T.BufferGeometry(); solid.setIndex(base.index); solid.setAttribute('position', this.pos); solid.setAttribute('normal', this.nor);
    this.skin = new T.Mesh(solid, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); this.skin.castShadow = true; this.skin.userData.fur = this; this.group.add(this.skin);
    this.quality();
  }
  quality() { const n = max(4, Math.round(QUALITY.shells * this.share)); this.geo.instanceCount = n; this.mat.uniforms.uShells.value = n; }
  // Tıraş: noktanın çevresindeki tüyü kısaltır, altından pembe deri görünür. live: makine üstünden geçtikçe kısalır, yoksa amount kadarı hemen kesilir.
  shave(pt, radius, amount, live = false) {
    const p = this.geo.attributes.rest, a = this.fur.array, t = this.geo.attributes.tint, c = t.array; this.grown ??= { len: a.slice(), tint: c.slice() };
    for (let i = 0; i < p.count; i++) {
      const d = hypot(p.getX(i) - pt.x, p.getY(i) - pt.y, p.getZ(i) - pt.z); if (d > radius) continue; const w = amount * (1 - step(live ? .6 : .8, 1, d / radius)), from = live ? a[i * 2] : this.grown.len[i * 2];
      a[i * 2] = min(a[i * 2], from + (.006 - from) * w); const L = this.grown.len[i * 2], k3 = clamp((L - a[i * 2]) / max(.001, L - .006)) * .75; for (let k = 0; k < 3; k++) { const o = this.grown.tint[i * 3 + k]; c[i * 3 + k] = o + (SKIN[k] - o) * k3; }
    }
    this.fur.needsUpdate = t.needsUpdate = true;
  }
  // Çevredeki tıraşlı payı: 0-1
  shaved(pt, radius) { const p = this.geo.attributes.rest, a = this.fur.array; let n = 0, k = 0; for (let i = 0; i < p.count; i++) if (hypot(p.getX(i) - pt.x, p.getY(i) - pt.y, p.getZ(i) - pt.z) < radius) { n++; if (a[i * 2] < .03) k++; } return n ? k / n : 1; }
  regrow() { if (!this.grown) return; const a = this.fur.array, L = this.grown.len; for (let i = 0; i < a.length; i += 2) a[i] = L[i]; this.geo.attributes.tint.array.set(this.grown.tint); this.fur.needsUpdate = this.geo.attributes.tint.needsUpdate = true; }
  setMess(v) { const a = this.fur.array, p = this.geo.attributes.rest; for (let i = 0; i < p.count; i++) a[i * 2 + 1] = v * clamp(.6 + noise(p.getX(i) * 2, p.getY(i) * 2, p.getZ(i) * 2)); this.fur.needsUpdate = true; }
  // Yerel noktada yerel yöne doğru tara; açılan düğüm miktarını döndürür.
  stroke(pt, dir, radius, power) {
    const p = this.geo.attributes.position.array, n = this.geo.attributes.normal.array, c = this.comb.array, f = this.fur.array; let freed = 0;
    for (let i = 0, k = 0; k < p.length; i++, k += 3) {
      const d = hypot(p[k] - pt.x, p[k + 1] - pt.y, p[k + 2] - pt.z); if (d > radius) continue;
      const w = power * (1 - d / radius) ** .7, nd = dir.x * n[k] + dir.y * n[k + 1] + dir.z * n[k + 2];
      c[k] += (dir.x - n[k] * nd - c[k]) * w; c[k + 1] += (dir.y - n[k + 1] * nd - c[k + 1]) * w; c[k + 2] += (dir.z - n[k + 2] * nd - c[k + 2]) * w;
      const m = f[i * 2 + 1] * w * .5; f[i * 2 + 1] -= m; freed += m;
    }
    this.comb.needsUpdate = this.fur.needsUpdate = true; return freed;
  }
  // Banyo: 0 köpürtür, 1 durular, 2 kurular. Değişen miktarı döndürür. pt yoksa bütün yüzeye uygular.
  wash(pt, radius, mode, power) {
    const p = this.geo.attributes.position.array, b = this.bath.array, f = this.fur.array; let sum = 0, any = !pt;
    for (let k = 0; k < p.length; k += 3) {
      let w = power; if (pt) { const d = hypot(p[k] - pt.x, p[k + 1] - pt.y, p[k + 2] - pt.z); if (d > radius) continue; w = min(1, power * (1 - d / radius) ** .5); any = true; }
      if (mode === 0) { const d = max(0, clamp((f[k / 3 * 2] - .02) / .04) - b[k + 1]) * w; // göz, burun ve ağız çevresi köpüksüz kalır
        b[k + 1] += d; b[k + 2] += (1 - b[k + 2]) * w; sum += d; }
      else if (mode === 1) { const d = b[k + 1] * w; b[k + 1] -= d; b[k] -= b[k] * w; b[k + 2] += (1 - b[k + 2]) * w; sum += d; }
      else { const d = b[k + 2] * w; b[k + 2] -= d; f[k / 3 * 2 + 1] += (.3 - f[k / 3 * 2 + 1]) * w * .5; sum += d; }
    }
    if (any) { this.bath.needsUpdate = true; if (mode === 2) this.fur.needsUpdate = true; } return sum;
  }
  press(world, radius) { const u = this.mat.uniforms.uTouch.value; if (!world) { u.w = max(.001, u.w * .8); return; } this.group.worldToLocal(this.touch.copy(world)); u.x = this.touch.x; u.y = this.touch.y; u.z = this.touch.z; u.w = radius; }
  dispose() { this.geo.dispose(); this.mat.dispose(); this.skin.geometry.dispose(); this.skin.material.dispose(); }
}

/* ---------- Göz ---------- */
const eyeVert = `varying vec3 vP, vN, vV; void main() { vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const eyeFrag = `
uniform vec3 uIris, uLidCol, uKey, uSky, uDir; uniform vec2 uGaze; uniform float uLid, uHappy, uPupil; varying vec3 vP, vN, vV;
void main() {
  vec2 p = vP.xy; float open = 1. - uLid, curve = mix(-.28 + .5 * p.x * p.x, .22 - .62 * p.x * p.x, uHappy);
  float top = mix(curve, 1.15, open), low = mix(curve, -1.15, open), aa = fwidth(p.y) * 1.2;
  vec2 q = (p - uGaze * .8) / .88; float r = length(q), wrap = dot(normalize(vN), uDir) * .5 + .5;
  vec3 iris = mix(uIris * 1.45, uIris * .5, smoothstep(.15, .95, r + p.y * .28)); iris *= .92 + .12 * sin(atan(q.y, q.x) * 26.) * smoothstep(.3, .8, r);
  vec3 ink = vec3(.012, .02, .025), col = mix(iris, ink, smoothstep(.9, 1., r));
  col = mix(ink, col, smoothstep(.96, 1.06, length((p - uGaze * 1.15) / vec2(mix(.34, .62, uPupil), .68))));
  col += uIris * .55 * smoothstep(.95, .3, length(p - vec2(0., -.55))) * smoothstep(.3, .62, r); col *= 1. - .5 * smoothstep(.25, .95, p.y);
  col = mix(col, vec3(1.), smoothstep(.24, .2, length(p - uGaze * .35 - vec2(-.28, .36))) * .97);
  col = mix(col, vec3(1.), smoothstep(.12, .09, length(p - uGaze * .35 - vec2(.3, -.32))) * .75);
  col = mix(col, ink, smoothstep(.9, .96, length(p)));
  vec3 lid = uLidCol * (uSky * .55 + uKey * wrap * wrap * .8);
  float eye = smoothstep(low - aa, low + aa, p.y) * smoothstep(top + aa, top - aa, p.y), edge = min(abs(p.y - top), abs(p.y - low));
  if (uLid > .9 && (edge > .13 || length(p) > .88)) discard; // kapalı gözde yalnızca kirpik çizgisi kalır, altından tüy görünür
  lid = mix(ink, lid, smoothstep(.1, .1 + aa * 2., edge));
  gl_FragColor = vec4(mix(lid, col, eye), 1.);
  #include <colorspace_fragment>
}`;

// Yaranın yeri (gövde ölçüsünde), d: dikişin yarı boyu, r: tıraş edilen alan
export const CUT = { x: -.54, y: .44, z: .2, d: .05, r: .21 }, stitchX = i => (i - 1.5) * .078;
// Boyunluk: saydam huni, başın çevresinde öne açılır
export function makeCone() {
  const g = new T.Group(), p = [[.36, -.2], [.5, 0], [.66, .22], [.8, .42]].map(q => new T.Vector2(...q)), s = mesh(new T.LatheGeometry(p, 56), new T.MeshStandardMaterial({ color: '#cfeefb', roughness: .15, transparent: true, opacity: .34, side: T.DoubleSide, depthWrite: false })); s.rotation.x = PI / 2; s.renderOrder = 4; s.castShadow = false;
  const edge = mesh(new T.TorusGeometry(.8, .018, 10, 64), shiny('#4aa3e0', .4), 0, 0, .42), neck = mesh(new T.TorusGeometry(.37, .032, 10, 44), shiny('#4aa3e0', .6), 0, 0, -.19); g.add(s, edge, neck); g.position.set(0, -.06, .04); return g;
}
export const shiny = (c, rough = .35) => new T.MeshStandardMaterial({ color: c, roughness: rough });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
const tube = (pts, r, m, seg = 16) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), seg, r, 6), m);

/* ---------- Röntgen gereçleri: bütün kediler aynı biçimleri kullanır ---------- */
let BONES = null; const UP = new T.Vector3(0, 1, 0);
function boneKit() {
  // Kemik kenarda parlak, ortada saydamdır; üst üste gelen kemikler aydınlanır (blending 2: toplayarak karıştır).
  const glow = (color, lo, hi) => new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: 2, uniforms: { c: { value: new T.Color(color) }, k: { value: new T.Vector2(lo, hi) } },
    vertexShader: 'varying vec3 n, v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 c; uniform vec2 k; varying vec3 n, v; void main() { float e = 1. - abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(c, mix(k.x, k.y, e * e)); }' });
  return { soft: glow('#a9e6c9', .12, .5), bone: glow('#d8f2ff', .22, .85), hot: glow('#ffb347', .8, 1), arch: new T.TorusGeometry(.17, .022, 8, 20, 2), ghost: glow('#2f86b8', .1, .5), metal: new T.MeshBasicMaterial({ color: '#ffffff' }), dark: new T.MeshBasicMaterial({ color: '#0b2a3f' }), rod: new T.CylinderGeometry(1, 1, 1, 12), ball: new T.SphereGeometry(1, 20, 14), vert: new T.SphereGeometry(.058, 12, 8), rib: new T.TorusGeometry(1, .075, 8, 40), eye: new T.TorusGeometry(.105, .022, 8, 28), tooth: new T.ConeGeometry(.018, .05, 6), button: new T.CylinderGeometry(.095, .095, .03, 28).rotateX(PI / 2), hole: new T.CylinderGeometry(.014, .014, .02, 10).rotateX(PI / 2) };
}

/* ---------- Kedi ---------- */
export class Cat {
  constructor({ coat, stage }) {
    const k = this.coat = COAT[coat], [size, hs] = SIZE[stage], S = getShapes(); this.key = coat + stage; this.size = size; this.headSize = hs;
    const A = new T.Color(k.a), B = new T.Color(k.b), C = new T.Color(k.c), PINK = new T.Color('#ff9aa0'), mix = (c, to, v) => c.clone().lerp(to, clamp(v));
    const stripe = (v, w) => step(w, w * .45, abs(((v % 1) + 1.5) % 1 - .5));
    this.root = new T.Group(); this.pose = new T.Group(); this.root.add(this.pose); this.pose.scale.setScalar(size);

    const head = (x, y, z) => {
      const eye = min(hypot(abs(x) - .27, y - .03, (z - .47) * .8), 1), muzzle = step(.34, .2, hypot(x * .95, (y + .22) * 1.1, max(0, .3 - z)));
      let c = A;
      if (k.stripes) c = mix(c, B, (y > .2 ? stripe(x * 5.2 + .5, .26) * step(.2, .3, y) * step(.46, .3, abs(x)) : 0) + stripe(y * 5 + z * 1.5, .27) * step(.44, .52, abs(x)) * step(.4, .2, z) + stripe(y * 4.4, .27) * step(0, -.2, z));
      if (k.patches) c = mix(c, B, step(.05, .16, noise(x * 1.15 + 1.2, y * 1.1, z * .9 + .4)) * step(-.06, .04, x + .3 * step(.1, .5, y)));
      if (k.points) c = mix(c, B, step(.52, .2, hypot(x, (y + .08) * 1.15, (z - .55) * .8)) * .9);
      if (k.tuxedo) c = mix(c, C, step(.05, .025, abs(x)) * step(-.1, 0, y) * step(.42, .3, y) * step(.2, .4, z));
      if (!k.points) c = mix(c, C, muzzle); if (k.stripes) c = mix(c, C, step(.1, .05, abs(hypot(abs(x) - .27, y - .03) - .19)) * .35 * step(.2, .4, z));
      return { c, len: (.062 + .085 * step(.34, .62, abs(x)) * step(.2, -.2, y) * step(.4, .1, z)) * step(.17, .3, eye) * (1 - .78 * muzzle * step(.35, .5, z)) + .006, comb: [x * 1.4, y > 0 ? .5 : -.5, -.9] };
    };
    const body = (x, y, z) => {
      const belly = step(.36, .2, abs(x) + max(0, .5 - y) * .25 + .2 * step(1.08, .82, y)) * step(.05, .24, z); let c = A;
      if (k.stripes) c = mix(c, B, stripe(y * 4.6 + abs(z) * .7, .25) * step(.18, .3, abs(x) + max(0, -z)) * (1 - belly));
      if (k.patches) c = mix(c, B, step(.02, .14, noise(x * 1.2 + 2.6, y * 1.1 + .7, z * 1.2)));
      if (k.points) c = mix(c, B, step(.35, .02, y) * .35);
      return { c: k.points || k.patches ? c : mix(c, C, belly), len: .08 + .06 * step(.66, 1, y) * step(.05, .3, z), comb: [x * .3, -1, -.15] };
    };
    const limb = (x, y) => ({ c: k.points ? mix(A, B, step(-.2, -.6, y)) : k.stripes ? mix(mix(A, B, stripe(y * 5.5, .2) * .8), C, step(-.5, -.62, y)) : k.tuxedo ? mix(A, C, step(-.38, -.48, y)) : A, len: .05 - .026 * step(-.45, -.62, y) + .02 * step(-.2, 0, y), comb: [0, -1, .1] });
    const foot = () => ({ c: k.points ? B : k.patches ? A : C, len: .022, comb: [0, -.3, 1] });
    const tail = (x, y) => ({ c: k.points ? B : k.stripes ? mix(A, B, stripe(y * 4.5, .28) + step(1.05, 1.15, y)) : k.patches ? mix(A, B, step(.5, .62, y)) : k.tuxedo ? mix(A, C, step(1.05, 1.15, y)) : A, len: .1, comb: [0, 1, 0] });
    const ear = (x, y, z, nx, ny, nz) => { const inner = nz > .15 ? step(.17, .1, abs(x) + y * .28) : 0; return { c: mix(mix(k.points ? B : A, PINK, inner), C, inner * step(.2, .04, y) * .85), len: inner > .1 ? .015 + .1 * step(.2, .02, y) : .04, comb: [inner > .1 ? .5 : 0, 1, inner * .5] }; };

    const add = (name, shape, paint, parent, opt) => { const f = this[name] = new Fur(shape, paint, opt); parent.add(f.group); (this.furs ??= []).push(f); return f.group; };
    const bodyG = this.bodyG = new T.Group(); bodyG.position.set(0, .3, -.1); this.pose.add(bodyG); add('body', S.body, body, bodyG).position.set(0, -.3, .1);
    this.neck = new T.Group(); this.pose.add(this.neck); this.headG = new T.Group(); this.neck.add(this.headG); this.headG.scale.setScalar(hs); add('head', S.head, head, this.headG);
    this.legs = [-1, 1].map(d => { const g = add(d < 0 ? 'legL' : 'legR', S.leg, limb, this.pose, { shells: .6 }); g.position.set(d * .19, .77, .36); return g; });
    [-1, 1].forEach(d => { const g = add(d < 0 ? 'pawL' : 'pawR', S.paw, foot, this.pose, { shells: .55 }); g.position.set(d * .47, .1, .36); g.rotation.y = d * .4; });
    this.hind = [-1, 1].map(d => { const g = add(d < 0 ? 'hindL' : 'hindR', S.leg, limb, this.pose, { shells: .6 }); g.visible = false; return g; }); // yürürken görünür
    add('tail', S.tail, tail, this.pose, { shells: .8, moving: true }).position.set(0, .16, -.5);
    this.ears = [-1, 1].map(d => { const g = add(d < 0 ? 'earL' : 'earR', S.ear, ear, this.headG, { shells: .5 }); g.position.set(d * .35, .34, -.03); g.rotation.set(-.08, d * .35, -d * .34); g.scale.x = d; g.userData.z = -d * .34; return g; });

    const lid = k.points ? mix(A, B, .2) : k.stripes ? mix(A, C, .55) : A; this.eyeU = { ...LIGHT, uIris: { value: new T.Color(/^b[0-4]/.test(stage) ? '#5f9fd8' : k.eye) }, uLidCol: { value: lid }, uGaze: { value: new T.Vector2() }, uLid: { value: 0 }, uHappy: { value: 0 }, uPupil: { value: .7 } };
    const eg = new T.SphereGeometry(1, 40, 28), em = new T.ShaderMaterial({ vertexShader: eyeVert, fragmentShader: eyeFrag, uniforms: this.eyeU });
    for (const d of [-1, 1]) { const e = mesh(eg, em, d * .272, .03, .452); e.scale.set(.172, .172, .1); e.rotation.set(-.08, d * .46, d * .16); this.headG.add(e); }

    const ink = this.ink = shiny(k.tuxedo ? '#1a1f24' : '#3a2320', .6);
    this.nose = mesh(new T.SphereGeometry(1, 20, 14), shiny('#ff7f88', .22)); this.nose.position.copy(onFace(0, -.105, -.004)); this.nose.scale.set(.058, .04, .032); this.headG.add(this.nose);
    const lip = d => tube([[0, -.15], [0, -.19], [d * .04, -.232], [d * .1, -.236], [d * .15, -.2]].map(([x, y]) => onFace(x, y, .012)), .0085, ink);
    // Köpek dişleri: yalnızca ağzına büyüteçle bakılırken görünür
    this.fangs = new T.Group(); this.fangs.stain = new T.Group(); for (const d of [-1, 1]) { const f = mesh(new T.ConeGeometry(.017, .075, 10), shiny('#fffdf4', .25), d * .042, 0, 0); f.rotation.x = PI; const q = mesh(new T.SphereGeometry(.021, 10, 8), shiny('#b98a2e', .8), d * .042, .026, .004); q.scale.y = .85; this.fangs.add(f); this.fangs.stain.add(q); } this.fangs.add(this.fangs.stain); this.fangs.hair = new T.Group(); this.fangs.hair.visible = false; for (const [x, a] of [[-.02, .5], [.012, -.35], [.03, .9]]) this.fangs.hair.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(x - .025, -.045, .012), new T.Vector3(x, -.05 + a * .012, .02), new T.Vector3(x + .025, -.045 - a * .02, .012)]), 10, .003, 5), shiny(k.b, .9))); this.fangs.add(this.fangs.hair); this.fangs.stain.visible = false; this.fangs.visible = false; this.headG.add(this.fangs);
    this.mouth = new T.Group(); this.mouth.add(lip(-1), lip(1)); this.headG.add(this.mouth);
    this.open = new T.Group(); this.open.position.copy(onFace(0, -.265, -.035)); this.open.add(mesh(new T.SphereGeometry(1, 20, 14), shiny('#7a1f2b', .7)), mesh(new T.SphereGeometry(.7, 16, 12), shiny('#ff8b95', .4), 0, -.35, .42)); this.headG.add(this.open); this.openZ = this.open.position.z; this.fangs.position.copy(this.open.position).add(new T.Vector3(0, .005, .085));
    this.tongue = mesh(new T.SphereGeometry(1, 16, 12), shiny('#ff8b95', .35)); this.tongue.position.copy(onFace(0, -.25, .01)); this.tongue.scale.set(.045, .012, .06); this.headG.add(this.tongue);
    const wm = new T.MeshBasicMaterial({ color: k.tuxedo ? '#ffffff' : '#fffdf6', transparent: true, opacity: .85 });
    for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const a = onFace(d * .17, -.17 - i * .04); this.headG.add(tube([a, new T.Vector3(d * .42, a.y + .05 - i * .035, a.z - .02), new T.Vector3(d * .72, a.y + .05 - i * .09, a.z - .2)], .004, wm, 10)); }

    this.look = null; this.mode = 'idle'; this.mood = 'normal'; this.p = { yaw: 0, pitch: 0, roll: 0, squat: 0, walk: 0, gait: 0, rear: 0, loaf: 0, bow: 0, flop: 0, flat: 0, tu: 0, flick: 0, lid: 0, happy: 0, bend: 0, sleep: 0, jaw: 0, lick: 0, squash: 0, vs: 0, paw: [0, 0], ear: [0, 0], curl: 0, round: 0, turn: 0, lean: 0 };
    this.t = random() * 9; this.next = { blink: 2, ear: 3, glance: 2 }; this.glance = [0, 0]; this.hops = []; this.heading = 0; this.mess = 0;
    this.sync(0);
  }
  // Durum: hastalık ve aksesuar
  dress({ ill = null, look = '', mess = 0, mud = 0, mild = false }) { // mild: kontrole gelen kedide kalan küçük iz
    if (!this.bathing && (abs(mud - (this.mud ?? 0)) >= 5 || (!mud && this.mud))) this.setMud(mud);
    if (look !== this.lookId) {
      this.lookId = look; if (this.wear) this.wear.parent.remove(this.wear); this.wear = null;
      const g = new T.Group(), gold = shiny('#ffc53d', .25);
      if (look === 'tasma') { const t = mesh(new T.TorusGeometry(.365, .058, 14, 44), shiny('#e23b2e', .45)); t.rotation.x = PI / 2 - .22; g.add(t, mesh(new T.SphereGeometry(.075, 18, 14), gold, 0, -.11, .43)); g.position.set(0, .74, .19); }
      if (look === 'papyon') { const m = shiny('#7b4fc9', .5); for (const d of [-1, 1]) { const w = mesh(new T.ConeGeometry(.15, .26, 20), m, d * .14); w.rotation.z = d * PI / 2; w.scale.z = .5; g.add(w); } g.add(mesh(new T.SphereGeometry(.06, 16, 12), gold)); g.position.set(0, .66, .56); }
      if (look === 'cicek') { const c = ['#ff7f86', '#ffffff', '#8b62d6', '#ffffff', '#ff7f86']; c.forEach((f, i) => { const a = (i - 2) * .42, o = new T.Group(); o.position.set(sin(a) * .5, .46 + cos(a) * .12, .2); o.rotation.set(-.5, a * .6, -a); for (let n = 0; n < 5; n++) { const b = n / 5 * 2 * PI, l = mesh(new T.SphereGeometry(.045, 12, 8), shiny(f, .6), cos(b) * .055, sin(b) * .055, 0); l.scale.z = .5; o.add(l); } o.add(mesh(new T.SphereGeometry(.035, 12, 8), gold, 0, 0, .02)); g.add(o); }); }
      if (look === 'fular') { const m = shiny('#1f8fb0', .8), w = shiny('#ffffff', .8), t = mesh(new T.TorusGeometry(.365, .062, 14, 44), m); t.rotation.x = PI / 2 - .22; const d = mesh(new T.ConeGeometry(.3, .42, 3), m, 0, -.2, .43); d.rotation.set(-.12, PI, PI); d.scale.z = .22; g.add(t, d); for (const [x, y] of [[-.1, -.1], [.1, -.1], [0, -.2], [0, -.04]]) { const o = mesh(new T.SphereGeometry(.026, 10, 8), w, x, y, .495 - y * .04); o.scale.z = .4; g.add(o); } g.position.set(0, .73, .2); }
      if (look === 'kep') { const m = shiny('#e9fbff', .7), r = shiny('#ef5a45', .5), t = mesh(new T.CylinderGeometry(.3, .25, .2, 32), m, 0, .57, .04); g.add(t, mesh(new T.CylinderGeometry(.262, .255, .06, 32), shiny('#0f7c86', .6), 0, .49, .04), mesh(new T.BoxGeometry(.13, .042, .03), r, 0, .59, .315), mesh(new T.BoxGeometry(.042, .13, .03), r, 0, .59, .315)); g.rotation.x = -.1; }
      if (look) { (look === 'cicek' || look === 'kep' ? this.headG : this.bodyG).add(g); this.wear = g; g.traverse(o => { o.castShadow = true; }); }
    }
    if (ill !== this.ill || mild !== this.mild) {
      this.mild = mild; this.ill = ill; this.fangs.stain.visible = ill === 'dis'; this.fangs.hair.visible = ill === 'tuy'; this.wet = 1; this.nose.material.color.set(ill === 'nezle' || ill === 'alerji' ? '#e8323a' : '#ff7f88'); this.sign?.removeFromParent(); this.sign = null; this.drip?.removeFromParent(); this.fleas?.removeFromParent(); this.drip = this.fleas = null;
      if (ill === 'nezle') { this.drip = mesh(new T.SphereGeometry(.03, 14, 10), new T.MeshStandardMaterial({ color: '#9fe0f5', roughness: .1, transparent: true, opacity: .85 })); this.headG.add(this.drip); this.sign = new T.Group(); for (const x of mild ? [.3] : [.3, -.3]) { const d = mesh(new T.SphereGeometry(.026, 12, 10), new T.MeshStandardMaterial({ color: '#bfeefa', roughness: .1 }), x, -.15, .5); d.scale.y = 1.6; this.sign.add(d); } this.headG.add(this.sign); }
      if (ill === 'kulak') { this.sign = new T.Group(); const m = shiny('#3b2416', .9); for (const [x, y] of [[-.02, .12], [.04, .07], [-.05, .05], [.02, .17]].slice(0, mild ? 2 : 4)) this.sign.add(mesh(new T.SphereGeometry(.022, 8, 6), m, x, y, .11)); this.ears[1].add(this.sign); }
      if (ill === 'goz') { this.sign = new T.Group(); const w = mesh(new T.SphereGeometry(1, 20, 14), new T.MeshStandardMaterial({ color: '#ff5a66', transparent: true, opacity: mild ? .22 : .42, roughness: .3 }), .272, .03, .456); w.scale.set(.178, .192, .102); const d = mesh(new T.SphereGeometry(.032, 12, 10), new T.MeshStandardMaterial({ color: '#bfeefa', roughness: .1 }), .3, -.17, .5); d.scale.y = 1.7; this.sign.add(w); if (!mild) this.sign.add(d); this.headG.add(this.sign); }
      if (ill === 'pati') { this.sign = new T.Group(); const d = mesh(new T.ConeGeometry(.025, .2, 8), shiny('#6b3f1d', .7), .02, .2, .2); d.rotation.set(.5, 0, -.4); const r = mesh(new T.SphereGeometry(.06, 12, 10), shiny('#ff6b6b', .7), 0, .115, .15); r.scale.y = .4; this.sign.add(...mild ? [r] : [d, r]); this.pawR.group.add(this.sign); }
      if (ill === 'pire') { this.fleas = new T.Group(); const m = shiny('#1b1412', .8), g = new T.SphereGeometry(.017, 8, 6); for (let i = 0; i < (mild ? 4 : 14); i++) { const f = mesh(g, m); f.userData.p = [random() * 9, (random() - .5) * 1.1, .25 + random() * .75]; this.fleas.add(f); } this.pose.add(this.fleas); }
      // Kuyruk altındaki pirinç tanesi gibi parçalar, çenedeki kızarıklık
      if (ill === 'parazit') { this.sign = new T.Group(); const m = shiny('#fff6dc', .6), g = new T.SphereGeometry(.02, 10, 8); for (const [x, y, z, a] of [[0, 0, 0, .3], [.07, .05, -.03, 1.2], [-.05, .08, .03, -.5], [.03, -.07, .03, .9], [-.06, -.04, .05, 2]].slice(0, mild ? 2 : 5)) { const o = mesh(g, m, x, y, z); o.scale.set(1, 1.9, 1); o.rotation.z = a; this.sign.add(o); } this.sign.position.set(.44, .03, .63); this.bodyG.add(this.sign); }
      if (ill === 'alerji') { this.sign = new T.Group(); const m = new T.MeshStandardMaterial({ color: '#ff4d57', roughness: .8, transparent: true, opacity: .6 }); for (const [x, y, r] of [[-.01, .03, .065], [-.15, .07, .05], [.13, .06, .055], [.07, -.03, .035], [-.08, -.02, .03]].slice(0, mild ? 2 : 5)) { const o = mesh(new T.SphereGeometry(1, 14, 10), m, x, y, 0); o.scale.set(r, r * .7, .05); this.sign.add(o); } this.sign.position.set(0, -.36, .6); this.headG.add(this.sign); }
      if (ill === 'tuy') { this.sign = new T.Group(); const m = shiny(this.coat.b, .95); for (const [x, y, r] of [[0, 0, .05], [.13, -.1, .04], [-.08, -.13, .035], [.06, .12, .03]].slice(0, mild ? 2 : 4)) { const pts = []; for (let i = 0; i < 26; i++) { const a = i * .9, q = r * (.55 + .45 * sin(i * 2.3)); pts.push(new T.Vector3(x + cos(a) * q, y + sin(a) * q, sin(i * 1.7) * r * .5)); } this.sign.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 90, .006, 5), m)); } this.sign.position.set(-.27, .36, .63); this.bodyG.add(this.sign); }
    }
    this.fault(); if (ill === 'tuy') mess = max(mess, .85);
    if (mess > this.mess + .12 || mess < this.mess - .4) { this.mess = mess; for (const f of this.furs) f.setMess(mess); }
  }
  // Çamur patilerden yukarı doğru, benek benek yayılır
  setMud(v) {
    this.mud = v; const m = clamp(v / 100), low = { pawL: .5, pawR: .5, legL: .15, legR: .15, hindL: .15, hindR: .15, body: 0, tail: -.1, head: -.42, earL: -.6, earR: -.6 };
    for (const n in low) { const f = this[n], p = f.geo.attributes.rest, b = f.bath.array; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), up = n === 'body' ? .45 - y : n.startsWith('leg') || n.startsWith('hind') ? -y * .9 - .25 : n === 'head' ? -y * .5 : 0; b[i * 3] = m < .25 ? 0 : step(.1, .42, low[n] + up + (m - .55) * .9 + noise(x * 2.3 + 1.7, y * 2.1, z * 2.4) * .42) * min(1, m * 1.3); b[i * 3 + 1] = b[i * 3 + 2] = 0; } f.bath.needsUpdate = true; }
  }
  wash(at, radius, mode, power) { let sum = 0, all = 0; for (const f of this.furs) { if (at && !f.group.visible) continue; all += f.pos.count; sum += f.wash(at && f.group.worldToLocal(at.clone()), radius / this.size, mode, power); } return sum / all; }
  // İskelet yalnızca röntgen kamerasında (1. katman) görünür. Kemikler kedinin parçalarına bağlıdır, onunla kıpırdar.
  bones() {
    if (this.xr) return; this.xr = {}; const S = getShapes(), B = BONES ??= boneKit(), bone = (g, geo, x = 0, y = 0, z = 0, m = B.bone) => { const o = mesh(geo, m, x, y, z); o.layers.set(1); g.add(o); return o; };
    const rod = (g, a, b, r) => { const p = new T.Vector3(...a), q = new T.Vector3(...b), o = bone(g, B.rod); o.position.copy(p).lerp(q, .5); o.scale.set(r, p.distanceTo(q), r); o.quaternion.setFromUnitVectors(UP, q.sub(p).normalize()); for (const e of [a, b]) bone(g, B.ball, ...e).scale.setScalar(r * 1.45); return o; };
    for (const k of ['head', 'body', 'legL', 'legR', 'pawL', 'pawR', 'earL', 'earR']) bone(this[k].group, S[k.replace(/[LR]$/, '')], 0, 0, 0, B.ghost);
    const h = this.headG; bone(h, B.ball, 0, .1, -.06).scale.set(.43, .29, .4); bone(h, B.ball, 0, -.12, .24).scale.set(.19, .12, .2); for (const d of [-1, 1]) { const o = bone(h, B.arch, d * .24, -.02, .16); o.rotation.set(.1, d * .5, d > 0 ? -.9 : PI + .9); } for (const d of [-1, 1]) { { const o = bone(h, B.eye, d * .19, .05, .32); o.rotation.set(0, d * .45, d * -.3); o.scale.set(1.15, 1.3, 1); } rod(h, [d * .06, -.32, .34], [d * .27, -.2, .06], .03); for (let i = 0; i < 3; i++) bone(h, B.tooth, d * (.03 + i * .045), -.235, .42 - i * .02).scale.set(1, i === 1 ? 1.7 : 1, 1); }
    const b = new T.Group(); b.position.set(0, -.3, .1); this.bodyG.add(b); for (let i = 0; i < 9; i++) bone(b, B.vert, 0, 1.28 - i * .125, -.1 - sin(i / 8 * PI) * .12); for (let i = 0; i < 5; i++) { const r = bone(b, B.rib, 0, 1.08 - i * .105, .02); r.rotation.x = PI / 2 + .25; r.scale.set(.27 + sin(i / 4 * PI * .8) * .1, .24, 1); } rod(b, [0, 1.06, .27], [0, .74, .33], .028);
    for (const d of [-1, 1]) { const o = bone(b, B.rib, d * .15, .3, 0); o.scale.set(.14, .17, 1); o.rotation.set(.3, d * .5, 0); rod(b, [d * .2, .3, .02], [d * .43, .34, .22], .042); rod(this.pose, [d * .44, .36, .3], [d * .46, .12, .22], .036); }
    this.legs.forEach((g, i) => { rod(g, [0, -.04, 0], [0, -.31, .01], .04); if (i) { this.xr.ok = new T.Group(); this.xr.broken = new T.Group(); g.add(this.xr.ok, this.xr.broken); rod(this.xr.ok, [0, -.35, .01], [0, -.6, .03], .034); rod(this.xr.broken, [.01, -.35, .01], [-.045, -.45, .02], .034); rod(this.xr.broken, [.07, -.485, .02], [0, -.6, .03], .034); for (const [x, y, r] of [[.09, -.42, .016], [-.085, -.5, .014], [.015, -.468, .02]]) bone(this.xr.broken, B.ball, x, y, .03).scale.setScalar(r); this.xr.broken.traverse(o => { if (o.material) o.material = B.hot; }); this.xr.soft = new T.Group(); g.add(this.xr.soft); for (const [x, y, r] of [[-.03, -.43, .062], [.05, -.45, .07], [.0, -.5, .066], [.06, -.51, .05]]) bone(this.xr.soft, B.ball, x, y, .015, B.soft).scale.setScalar(r); this.xr.bump = bone(g, B.ball, 0, -.47, .02); this.xr.bump.scale.set(.056, .075, .056); } else rod(g, [0, -.35, .01], [0, -.6, .03], .034); for (let k = -1; k < 2; k++) rod(g, [k * .035, -.63, .07], [k * .055, -.67, .17], .015); });
    for (const q of [this.pawL, this.pawR]) for (let k = -1; k < 2; k++) rod(q.group, [k * .04, 0, -.05], [k * .065, -.02, .15], .018);
    this.xr.tail = Array.from({ length: 9 }, () => bone(this.pose, B.vert)); for (const o of this.xr.tail) o.scale.setScalar(.6);
    this.xr.button = new T.Group(); this.xr.button.position.set(0, .56, .34); bone(this.xr.button, B.button, 0, 0, 0, B.metal); for (const [x, y] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) bone(this.xr.button, B.hole, x * .028, y * .028, .02, B.dark); this.pose.add(this.xr.button); this.fault();
  }
  // mend: kontrolde kırığın hâli. yeni: uçların çevresinde yumuşak kemik, kaynak: birleşmiş, küçük tümsek kalmış
  fault() { const x = this.xr; if (!x) return; const open = this.ill === 'kirik' || this.mend === 'yeni'; x.broken.visible = open; x.ok.visible = !open; x.soft.visible = this.mend === 'yeni'; x.bump.visible = this.mend === 'kaynak'; x.button.visible = this.ill === 'yutma'; }
  // Sargı: 0 açık, 1 tam sarılı
  wrap(n) {
    if (!this.cast && n > 0) { this.cast = new T.Group(); const m = shiny('#ffffff', .9), e = shiny('#ffe3e0', .9); for (let i = 0; i < 9; i++) { const o = mesh(new T.TorusGeometry(.155, .042, 10, 28), i % 3 ? m : e, 0, -.6 + i * .048, .01); o.rotation.set(PI / 2 + (i % 2 ? .12 : -.12), 0, 0); o.castShadow = true; this.cast.add(o); } this.legs[1].add(this.cast); }
    this.cast?.children.forEach((o, i) => { o.visible = i < Math.round(n * 9); });
  }
  // Yara: gövdenin yanında durur, x ekseni yara boyunca, y dikiş yönü, z deriden dışarı. look: operasyon.js görünümü, null ise hiçbir iz kalmaz.
  operate(look) {
    const key = JSON.stringify(look); if (key === this.opKey) return; const was = this.opLook; this.opKey = key; this.opLook = look;
    if (!look) { this.body.regrow(); if (this.cut) this.cut.visible = false; if (this.cone) this.cone.visible = false; return; }
    const c = this.cut ?? this.makeCut(), u = c.userData; c.visible = true;
    if (!was || look.shave < was.shave) this.body.regrow(); if (look.shave) this.body.shave(u.at, CUT.r * 1.25, look.shave);
    c.position.copy(u.at).addScaledVector(u.n, .05 - .042 * look.shave); u.halo.material.opacity = .36 * look.red; u.halo.scale.set(.19 * (.8 + .2 * look.red), .095 * (.7 + .3 * look.red), .012);
    u.gap.scale.set(.145, .004 + .026 * look.open, .012); u.gap.material.color.set(look.open > .02 ? '#d9606b' : '#e09a98'); u.gap.visible = look.red > 0;
    u.dirt.visible = look.dirt > .02; u.dirt.children.forEach((o, i) => { o.scale.setScalar(u.dirt.children.length * look.dirt > i ? 1 : .001); });
    u.threads.forEach((o, i) => { o.visible = i < look.stitches; });
    if (look.cone && !this.cone) { this.cone = makeCone(); this.headG.add(this.cone); } if (this.cone) this.cone.visible = look.cone;
  }
  makeCut() {
    const c = this.cut = new T.Group(), P = this.body.geo.attributes.rest, N = this.body.geo.attributes.normal, near = []; for (let i = 0; i < P.count; i++) near.push([hypot(P.getX(i) - CUT.x, P.getY(i) - CUT.y, P.getZ(i) - CUT.z), i]);
    near.sort((a, b) => a[0] - b[0]); const at = new T.Vector3(), n = new T.Vector3(), v = new T.Vector3(); let sum = 0; for (const [d, i] of near.slice(0, 6)) { const w = 1 / (d + .01); at.addScaledVector(v.fromBufferAttribute(P, i), w); n.addScaledVector(v.fromBufferAttribute(N, i), w); sum += w; } at.divideScalar(sum); n.normalize();
    c.lookAt(n); c.rotateZ(-.12); const halo = mesh(new T.SphereGeometry(1, 28, 16), new T.MeshStandardMaterial({ color: '#ff8a90', roughness: .8, transparent: true, depthWrite: false })), gap = mesh(new T.SphereGeometry(1, 28, 14), shiny('#c9404c', .45), 0, 0, .006), dirt = new T.Group(), dm = shiny('#6b4a2c', .95);
    for (const [x, y, r] of [[-.1, .035, .013], [.07, .045, .016], [.12, -.02, .012], [-.05, -.045, .015], [.02, -.035, .011], [-.14, -.01, .01], [.03, .03, .01]]) { const o = mesh(new T.SphereGeometry(r, 9, 7), dm, x, y, .01); dirt.add(o); }
    const m = shiny('#2b6fd0', .5), threads = Array.from({ length: 4 }, (_, i) => { const g = new T.Group(), x = stitchX(i); g.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0, -CUT.d, -.004), new T.Vector3(0, -CUT.d * .5, .016), new T.Vector3(0, CUT.d * .5, .016), new T.Vector3(0, CUT.d, -.004)]), 14, .0055, 8), m), mesh(new T.SphereGeometry(.0105, 10, 8), m, 0, CUT.d * .55, .018)); for (const a of [-.7, .5]) { const e = mesh(new T.CylinderGeometry(.0035, .0035, .034, 6), m, Math.sin(a) * .017, CUT.d * .55 + cos(a) * .014, .022); e.rotation.z = -a; g.add(e); } g.position.x = x; return g; });
    c.add(halo, gap, dirt, ...threads); c.userData = { at, n, halo, gap, dirt, threads }; this.body.group.add(c); return c;
  }
  hop(to, high = .35, time = .42) { this.hops.push({ to, high, time, t: 0 }); }
// Yürüyerek gider. Kum kabı gibi yüksek yere son adımda atlar, oradan inerken önce yere atlar.
  goTo(x, z, y = 0, speed = 1.25, straight = false) {
    if (!straight && this.route) { const o = this.hops.at(-1)?.to ?? this.root.position; for (const [a, b] of this.route(o.x, o.z, x, z)) this.goTo(a, b, 0, speed, true); }
    const p = this.root.position, last = this.hops.at(-1)?.to ?? p, dx = x - last.x, dz = z - last.z, d = hypot(dx, dz); if (d < .08 && abs(p.y - y) < .01) return;
    const face = Math.atan2(dx, dz), on = k => ({ x: last.x + dx * k, z: last.z + dz * k }), jump = min(.6, d * .5) / (d || 1), up = (last.y ?? 0) > .03, tall = last.y > 1, a = tall ? min(1.3, d) / (d || 1) : up ? jump : 0, b = y ? 1 - jump : 1;
    if (up) this.hops.push({ to: on(a), high: .22, time: tall ? .5 : .34, t: 0, face }); if (b > a) this.hops.push({ to: on(b), walk: speed, t: 0, face }); if (y) this.hops.push({ to: { x, z, y }, high: .26, time: .38, t: 0, face });
  }
  get busy() { return this.hops.length > 0 || !!this.act; }
  // Öğrenilmiş numara: kısa bir hareket, bitince kendiliğinden eski duruşuna döner
  trick(name) { if (name === 'zipla') { const p = this.root.position; this.p.vs -= 2; return this.hop({ x: p.x, z: p.z }, 1.05, .7); } this.act = { name, t: 0, len: { pati: 1.1, selam: 1.7, yat: 1.7, don: 1 }[name] }; }
  actTick(dt) {
    const a = this.act, p = this.p; p.lie = 0; p.spin = 0; if (!a) return; a.t += dt; const k = min(1, a.t / a.len), e = min(1, sin(k * PI) * 2.2);
    if (a.name === 'pati') p.paw[1] = .8 * e; else if (a.name === 'selam') p.paw[1] = (1.05 + .22 * sin(a.t * 17)) * e; else if (a.name === 'yat') p.lie = e; else p.spin = k * k * (3 - 2 * k) * PI * 2;
    if (k >= 1) { this.act = null; p.lie = p.spin = 0; }
  }
  stride(d) { const p = this.p, n = Math.floor(p.gait * 4); p.gait += d; if (Math.floor(p.gait * 4) > n) this.onStep?.(); }
  boing(v = 1) { this.p.vs += v * 3.2; }
  swat(i, amount = 1) { this.p.paw[i] = amount; this.pawT = .22; }
  skins() { return this.furs.map(f => f.skin); }

  update(dt, night) {
    const p = this.p, t = this.t += dt, eat = this.mode === 'eat', sleep = this.mode === 'sleep' && !this.hops.length, sad = this.mood === 'sad' || this.mood === 'sick';
    const h = this.hops[0]; let air = 0; const was = p.turn;
    if (h?.walk) { // adım sayısı gidilen yola bağlıdır: pati yerde kaymaz
      const o = this.root.position, dx = h.to.x - o.x, dz = h.to.z - o.z, d = hypot(dx, dz); this.heading = h.face; const ready = max(0, cos(wrap(h.face - p.turn))) ** 2, v = h.walk * (.45 + .55 * this.size) * min(1, .3 + d * 2.2) * min(1, .25 + (h.t += dt) * 2) * ready, go = min(d, v * dt);
      if (d > 1e-4) { o.x += dx / d * go; o.z += dz / d * go; } o.y = ease(o.y, 0, 14, dt); this.stride(go / (.8 * this.size)); if (d - go < .012) { this.hops.shift(); if (!this.hops.length) { o.y = 0; if (!h.to.x && !h.to.z) this.heading = 0; } }
    } else if (h) {
      if (!h.from) { h.from = this.root.position.clone(); const dx = h.to.x - h.from.x, dz = h.to.z - h.from.z; if (h.face !== undefined) this.heading = h.face; else if (hypot(dx, dz) > .05) this.heading = clamp(Math.atan2(dx, dz + .5), -1.1, 1.1); }
      h.t = min(1, h.t + dt / h.time); air = sin(h.t * PI); this.root.position.set(h.from.x + (h.to.x - h.from.x) * h.t, h.from.y + ((h.to.y ?? 0) - h.from.y) * h.t + air * h.high, h.from.z + (h.to.z - h.from.z) * h.t);
      if (h.t === 1) { this.hops.shift(); this.p.vs -= 2.6; this.onLand?.(); if (!this.hops.length) this.root.position.y = h.to.y ?? 0; }
    } else if (!this.stay) this.heading = ease(this.heading, 0, 3, dt);
    p.turn = wrap(p.turn + wrap(this.heading - p.turn) * (1 - Math.exp(-(h?.walk || abs(wrap(this.heading - p.turn)) > .9 ? 5.5 : 9) * dt))); const spun = abs(wrap(p.turn - was));
    p.walk = ease(p.walk, h?.walk || this.up ? 1 : 0, h?.walk ? 9 : 6, dt); if (p.walk > .05) this.stride(spun * .16); p.rear = ease(p.rear, this.rear ?? 0, 6, dt); for (const [k, v] of [['loaf', this.stalk || this.hops.length ? 12 : 3], ['bow', 4], ['flop', 4], ['flat', 9], ['tu', 5], ['flick', 6]]) p[k] = ease(p[k], this[k] ?? 0, v, dt);
    // Yaylanma
    p.vs += (-p.squash * 170 - p.vs * 11) * dt; p.squash = clamp(p.squash + p.vs * dt, -.25, .25);

    // Kendi kendine küçük hareketler
    const n = this.next; for (const k in n) n[k] -= dt;
    if (n.blink < 0) { n.blink = 1.8 + random() * 3.5; this.blink = .16; } this.blink = max(0, (this.blink ?? 0) - dt);
    if (n.ear < 0) { n.ear = 1.5 + random() * 4; p.ear[random() < .5 ? 0 : 1] = 1; }
    if (this.ill === 'kulak' && random() < dt * 1.5) p.ear[1] = 1.3;
    if (n.glance < 0) { n.glance = 1.5 + random() * 3; this.glance = random() < .45 ? [0, 0] : [(random() - .5) * 1.1, (random() - .5) * .5]; }
    let yaw = this.glance[0], pitch = -this.glance[1], gx = 0, gy = 0;
    if (this.look) { const o = this.neck.getWorldPosition(V1), dx = this.look.x - o.x, dy = this.look.y - o.y, dz = max(.35, this.look.z - o.z); yaw = clamp(Math.atan2(dx, dz) - p.turn, -.62, .62); pitch = clamp(-Math.atan2(dy, hypot(dx, dz)), -.45, .22); gx = clamp(dx * .3, -.2, .2); gy = clamp(dy * .25, -.16, .16); }
    if (sad) pitch += .22; pitch -= (this.lift ?? 0) * .4;
    p.bend = ease(p.bend, eat ? this.dip ?? 1 : this.nod ?? 0, 6, dt); p.sleep = ease(p.sleep, sleep ? 1 : 0, 2.6, dt);
    const awake = 1 - p.sleep, calm = 1 - p.bend;
    p.yaw = ease(p.yaw, yaw * awake * calm, this.look ? 9 : 4, dt); p.pitch = ease(p.pitch, pitch * awake * calm, this.look ? 9 : 4, dt); p.roll = ease(p.roll, (this.tilt ?? 0) * awake, 5, dt);
    p.happy = ease(p.happy, this.mood === 'happy' || eat ? 1 : 0, 12, dt); const slow = this.lidTo != null && !sleep, shut = this.blind ? 1 : slow ? this.lidTo : sleep ? 1 : this.mood === 'happy' || (eat && this.chewing) ? 1 : this.blink > 0 ? 1 : sad ? .28 : 0;
    p.lid = ease(p.lid, shut, slow ? 4 : this.blink > 0 ? 40 : 16, dt); this.eyeU.uLid.value = p.lid; this.eyeU.uHappy.value = sleep || this.blind ? 0 : p.happy * (shut === 1 && this.blink <= 0 ? 1 : 0); this.eyeU.uPupil.value = ease(this.eyeU.uPupil.value, night || this.look ? 1 : .55, 4, dt);
    this.eyeU.uGaze.value.set(ease(this.eyeU.uGaze.value.x, gx || yaw * .12, 10, dt), ease(this.eyeU.uGaze.value.y, gy || -pitch * .1, 10, dt));
    p.jaw = ease(p.jaw, this.jaw ?? 0, 22, dt); p.lick = ease(p.lick, this.licking ? .5 + .5 * sin(t * 13) : 0, 18, dt);
    this.pawT = max(0, (this.pawT ?? 0) - dt); for (const i of [0, 1]) { if (!this.pawT) p.paw[i] = ease(p.paw[i], 0, 7, dt); p.ear[i] = ease(p.ear[i], 0, 7, dt); }
    p.squat = ease(p.squat, this.squat ?? 0, 5, dt); p.round = ease(p.round, this.ill === 'mide' || this.ill === 'parazit' ? 1 : 0, 3, dt); p.lean = ease(p.lean, this.leanTo ?? 0, 5, dt);
    if (this.ill === 'kirik') p.paw[1] = max(p.paw[1], .2); this.shake = max(0, (this.shake ?? 0) - dt); this.actTick(dt); this.sync(air);
  }
  sync(air) {
    const p = this.p, t = this.t, b = p.bend, z = max(p.sleep, (p.lie ?? 0) * .85, p.loaf * .7), bo = p.bow, breath = sin(t * (z > .5 ? 1.5 : 2.6)) * (z > .5 ? .026 : .013), sq = p.squash - air * .06;
    this.root.rotation.y = p.turn + (p.spin ?? 0); this.pose.rotation.z = -p.lean * .12 + p.squat * sin(t * 38) * .006 + (this.stalk ? p.loaf * sin(t * 17) * .05 : 0); const q = p.squat; this.pose.rotation.x = -q * .13 + p.rear * .1;
    // Kedi yürüyüşü: sol arka, sol ön, sağ arka, sağ ön. Pati yolun çoğunda yerdedir, sonra kalkıp öne geçer.
    const w = p.walk * (1 - z) * (1 - b), beat = p.gait * PI * 2, foot = o => { const u = ((p.gait + o) % 1 + 1) % 1; if (u < .68) return [.44 - .88 * u / .68, 0]; const v = (u - .68) / .32; return [-.44 + .88 * (v * v * (3 - 2 * v)), sin(v * PI)]; };
    this.pose.rotation.z += w * sin(beat) * .028; this.pose.position.y = w * (cos(beat * 2) * .014) + p.flop * .44 * this.size; this.pose.position.x = -p.flop * 1.05 * this.size; this.pose.rotation.z -= p.flop * (1.42 + sin(t * 2.2) * .05);
    this.pose.scale.set(this.size * (1 - sq * .5), this.size * (1 + sq), this.size * (1 - sq * .5));
    this.bodyG.rotation.x = b * .4 + z * .2; const fat = 1 + p.round * .12; this.bodyG.scale.set((1 + breath * .8 + z * .1) * fat, 1 + breath - z * .28 - q * .17, (1 + breath + z * .1) * fat); this.bodyG.position.y = .3 - z * .08; if (w > .001) { this.bodyG.rotation.x += w * (1.2 + bo * .34); this.bodyG.rotation.y = w * sin(beat) * .06; this.bodyG.position.y += w * .43; this.bodyG.scale.x *= 1 - w * .2; this.bodyG.scale.z *= 1 - w * .2; } else this.bodyG.rotation.y = 0; this.bodyG.position.z = -.1 - w * .22;
    const chew = b * p.jaw * .05;
    this.neck.position.set(p.lean * .05, 1.52 + breath * .8 - b * .8 - z * .96 - q * .2 - chew + this.headSize * .06 - .06 - w * (.17 + bo * .56 - cos(beat * 2 + .8) * .012) + p.rear * .06, 0.17 + b * .5 + z * .52 + w * (.46 + bo * .14));
    this.headG.rotation.set(p.pitch + b * .34 + z * .12, p.yaw + z * .25, p.roll - p.lean * .2 + z * .22);
    if (this.shake) { const a = min(1, this.shake * 2.5), s = sin(t * 27); this.headG.rotation.z += s * .34 * a; this.headG.rotation.y += sin(t * 27 + .8) * .25 * a; this.bodyG.rotation.y += sin(t * 27 - 1.1) * .22 * a; this.pose.rotation.z += sin(t * 27 - .6) * .05 * a; }
    this.legs.forEach((g, i) => { const lift = p.paw[i]; g.rotation.set(-lift * 1.75 - z * 1.25 - b * .1, 0, (i ? -1 : 1) * lift * .25); g.position.y = .77 - z * .5 - q * .06; g.position.z = .36 + z * .14 + lift * .12;
      if (w > .001) { const lame = i === 1 && this.ill === 'kirik', [a, up] = lame ? [.5 + sin(beat) * .08, .5] : foot(i ? .25 : .75).map((v, k) => v + ((k ? 0 : 1.2) - v) * bo); g.rotation.x = g.rotation.x * (1 - w) - a * w; g.rotation.z *= 1 - w; g.position.y = g.position.y * (1 - w) + (.75 - (1 - cos(a)) * .3 + up * .13 - bo * .3) * w; g.position.z += w * .04; } });
    this.hind.forEach((g, i) => { g.visible = w > .03; if (!g.visible) return; const [a, up] = foot(i ? .5 : 0).map(v => v * (1 - bo)); g.rotation.x = -a * .95; g.position.set((i ? 1 : -1) * (.36 - w * .15), .73 - (1 - cos(a)) * .3 + up * .11, -.5 + (1 - w) * .4); g.scale.set(1.08, .3 + .7 * w, 1.15); });
    [this.pawL, this.pawR].forEach((f, i) => { f.group.visible = w < .85; f.group.position.set((i ? 1 : -1) * (.47 - w * .26), .1, .36 - w * .8); f.group.scale.setScalar(1 - w * .6); });
    this.tail.group.position.set(0, .16 + w * .62, -.5 - w * .22);
    this.ears.forEach((g, i) => { g.rotation.z = g.userData.z + (i ? -1 : 1) * (p.ear[i] * sin(t * 34) * .16 + (this.mood === 'sad' || this.mood === 'sick' ? .38 : 0) * (1 - z) + p.flat * .62); g.rotation.x = -.08 - p.flat * .45; });
    const gape = this.fangs.visible ? 1 : 0; this.open.position.z = this.openZ + gape * .05; this.open.scale.set(.06 + p.jaw * .012 + gape * .018, .004 + p.jaw * .055 + gape * .03, .03); this.open.visible = p.jaw > .04; this.mouth.position.y = p.jaw * .008; this.tongue.visible = p.lick > .05; this.tongue.rotation.x = 1.1 - p.lick * 1.8;
    if (this.drip) { const k = t * .45 % 1; this.drip.position.set(.02, -.15 - k * .14, this.nose.position.z + .03 - k * .02); this.drip.scale.setScalar(max(.001, (.6 + k * .8 - step(.85, 1, k)) * (this.wet ?? 1))); }
    this.fleas?.children.forEach(f => { const [o, x, y] = f.userData.p, k = (t * 1.7 + o) % 1, j = Math.floor(t * 1.7 + o); const fx = clamp(x + sin(j * 7.1 + o) * .3, -.4, .4); f.position.set(fx, y + sin(k * PI) * .28 + sin(j * 3.3) * .15, .62 - abs(fx) * .45 + (y < .7 ? .02 : -.12)); });
    this.bendTail(z, b);
  }
  // Kuyruk her karede eğriye göre yeniden örülür.
  bendTail(z, b) {
    const f = this.tail, P = f.pos.array, N = f.nor.array, R = f.geo.attributes.rest.array, RN = shapes.tail.attributes.normal.array, m = 14, n = 26, t = this.t, happy = this.mood === 'happy' ? 1.6 : 1;
    let x = 0, y = 0, zz = 0, az = 0, up = -.35; const ds = 1.25 / n;
    for (let i = 0; i <= n; i++) {
      const v = i / n, sway = sin(t * 1.5 * happy - v * 2.6) * .5 * v * (1 - z * .8) + sin(t * 9 - v * 2.4) * .75 * v * this.p.flick;
      up = -.15 + v * 2.1 * (1 - z) - z * .1 + this.p.squat * .7 + max(this.p.walk, this.p.tu) * (.75 - v * .55); az = .9 + v * 1.5 + z * v * 1.9 + sway;
      const cu = cos(up), dir = [sin(az) * cu, sin(up), -cos(az) * cu]; if (y < .02 && dir[1] < 0) dir[1] = 0;
      const sx = [cos(az), 0, sin(az)], sy = [dir[2] * sx[1] - dir[1] * sx[2], dir[0] * sx[2] - dir[2] * sx[0], dir[1] * sx[0] - dir[0] * sx[1]];
      for (let j = 0; j < m; j++) { const k = (i * m + j) * 3, a = R[k], c = R[k + 2], na = RN[k], nb = RN[k + 1], nc = RN[k + 2]; for (let q = 0; q < 3; q++) { P[k + q] = [x, y, zz][q] + sx[q] * a + sy[q] * c; N[k + q] = sx[q] * na + sy[q] * nc + dir[q] * nb; } }
      if (this.xr && i % 3 === 1) this.xr.tail[(i - 1) / 3]?.position.set(x, y + .16, zz - .5);
      x += dir[0] * ds; y += dir[1] * ds; zz += dir[2] * ds;
    }
    f.pos.needsUpdate = f.nor.needsUpdate = true;
  }
  dispose() { for (const f of this.furs) f.dispose(); this.root.removeFromParent(); }
}
const V1 = new T.Vector3(), wrap = a => Math.atan2(sin(a), cos(a));
