// Mama yağmuru: tek parmakla oynanan mini oyun. Kedi parmağı izler, sağlıklı mamalar tutulur, zehirli olanlardan kaçılır.
// Yalnızca puanı bildirir; ödülü klinik.js verir.
export const TIME = 45;
const GOOD = ['balik', 'tavuk', 'kuru', 'yas'];
export const BAD = {
  sogan: 'Soğan ve sarımsak kedilerin kanına zarar verir.', cikolata: 'Çikolata kediler için zehirlidir, bir parçası bile.', uzum: 'Üzüm ve kuru üzüm kedilere verilmez, böbreklerine zarar verebilir.',
};
const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const svg = t => 'data:image/svg+xml,' + encodeURIComponent(t.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" '));

export async function rain({ host, cat, icon, snd, buzz, calm, onEnd }) {
  host.innerHTML = `<canvas aria-label="Mama yağmuru oyunu. Kediyi sola ve sağa kaydır." tabindex="0"></canvas><div class="rain-top"><strong id="rain-n" role="status">0</strong><span id="rain-life" aria-label="Can"></span><i><b></b></i><button class="close" data-stop aria-label="Oyunu bırak">×</button></div><p class="rain-tip" role="status"></p>`; host.hidden = false;
  const c = host.querySelector('canvas'), g = c.getContext('2d'), tip = host.querySelector('.rain-tip'), bar = host.querySelector('b'), num = host.querySelector('#rain-n'), life = host.querySelector('#rain-life');
  const names = [...GOOD, ...Object.keys(BAD)], [me, ...pics] = await Promise.all([load(cat.startsWith('<svg') ? svg(cat) : cat), ...names.map(n => load(svg(icon(n))))]), pic = Object.fromEntries(names.map((n, i) => [n, pics[i]]));
  let w = 0, h = 0, x = .5, want = .5, vx = 0, t = 0, last = 0, next = .4, score = 0, lives = 3, combo = 0, over = false, jump = 0, sick = 0, drag = null, wait = 2.4, learned = '', tipT = 0;
  const drops = [], pops = [], keys = new Set(), abort = new AbortController(), on = (el, e, f) => el.addEventListener(e, f, { signal: abort.signal });
  const say = (text, sec) => { tip.textContent = text; tipT = sec; };
  function size() { const b = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); w = b.width; h = b.height; c.width = w * d; c.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); }
  const breath = () => { drag = null; keys.clear(); if (t > 0 || wait < 2.4) wait = 2.4; }; // dönünce yeniden say
  const stat = () => { num.textContent = score; life.textContent = '♥'.repeat(lives) + '♡'.repeat(3 - lives); };
  function finish(quit) { if (over) return; over = true; abort.abort(); host.hidden = true; host.textContent = ''; onEnd(quit ? null : { score, learned, dead: lives < 1 }); }
  on(c, 'pointerdown', e => { if (drag) return; try { c.setPointerCapture(e.pointerId); } catch { /* yapay olay */ } drag = { x: e.clientX, id: e.pointerId }; }); on(c, 'pointermove', e => { if (drag?.id !== e.pointerId) return; want = Math.max(.07, Math.min(.93, want + (e.clientX - drag.x) / w * 1.25)); drag.x = e.clientX; });
  for (const e of ['pointerup', 'pointercancel']) on(c, e, ev => { if (drag?.id === ev.pointerId) drag = null; });
  on(window, 'keydown', e => { if (/^Arrow(Left|Right)$/.test(e.key)) { keys.add(e.key); e.preventDefault(); } else if (e.key === 'Escape') finish(true); }); on(window, 'keyup', e => keys.delete(e.key)); on(window, 'resize', () => { const was = h; size(); if (was && h !== was) for (const d of drops) { d.y *= h / was; d.v *= h / was; } breath(); }); on(document, 'visibilitychange', breath);
  on(host.querySelector('[data-stop]'), 'click', () => finish(true));
  size(); stat(); c.focus({ preventScroll: true }); say('Parmağını kaydır: mamaları tut, soğan, çikolata ve üzümden kaç!', 3.6);
  function tick(now) {
    if (over) return; requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000); last = now; if (document.hidden) return;
    const S = Math.min(w * .42, h * .27, 200), I = S * .36, floor = h - S * .16;
    if (wait > 0) wait -= dt; else t += dt;
    for (const k of keys) want = Math.max(.07, Math.min(.93, want + (k === 'ArrowLeft' ? -1 : 1) * dt * 1.1));
    const was = x; x += (want - x) * (1 - Math.exp(-dt * 16)); vx = vx * .8 + (x - was) / Math.max(dt, .001) * .2; jump = Math.max(0, jump - dt * 3); sick = Math.max(0, sick - dt);
    if (wait <= 0 && t < TIME - 1.6 && (next -= dt) < 0) {
      const hard = t / TIME, bad = Math.random() < .2 + hard * .16 && drops.at(-1)?.good !== false, list = bad ? Object.keys(BAD) : GOOD, side = drops.at(-1)?.x ?? .5;
      next = (calm ? .95 : .72) - hard * .32; drops.push({ kind: list[Math.floor(Math.random() * list.length)], good: !bad, x: Math.max(.09, Math.min(.91, side + (Math.random() - .5) * .95)), y: -I, v: (.34 + hard * .26 + Math.random() * .06) * h, a: Math.random() * 6 });
    }
    // Ağız hizasında yakalanır; iyi mamada pay geniş, zehirlide dardır.
    for (let i = drops.length; i--;) {
      const d = drops[i]; if (wait > 0) break; d.y += d.v * dt; d.a += dt * 1.6; const mouth = floor - S * .62;
      if (d.y > mouth - I * .5 && d.y < floor - S * .1 && Math.abs(d.x - x) * w < S * (d.good ? .46 : .27)) {
        drops.splice(i, 1);
        if (d.good) { combo++; const n = combo >= 5 ? 2 : 1; score += n; jump = 1; snd.bite(combo); buzz(12); pops.push({ x: d.x * w, y: mouth, t: 0, text: '+' + n, c: '#0f7c86' }); if (combo === 5) say('Seri! Artık her mama 2 puan.', 2); }
        else { combo = 0; lives--; sick = .9; learned = d.kind; snd.oops(); buzz(120); say(BAD[d.kind], 3.2); pops.push({ x: d.x * w, y: mouth, t: 0, text: '♥−', c: '#c22f1c' }); }
        stat();
      } else if (d.y > floor) { if (d.good) combo = 0; drops.splice(i, 1); }
    }
    if ((tipT -= dt) < 0) tip.textContent = ''; bar.style.width = `${Math.max(0, 1 - t / TIME) * 100}%`;
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#8fdcf2'); sky.addColorStop(1, '#e9fbff'); g.fillStyle = sky; g.fillRect(0, 0, w, h); g.fillStyle = '#fff';
    for (const [a, b, r] of [[.18, .2, 26], [.27, .185, 34], [.36, .205, 24], [.72, .34, 22], [.8, .325, 30], [.88, .345, 20]]) { g.beginPath(); g.arc(a * w, b * h, r, 0, 7); g.fill(); }
    g.fillStyle = '#8cc96b'; g.beginPath(); g.ellipse(w * .25, h + 20, w * .8, S * .75, 0, 0, 7); g.fill(); g.fillStyle = '#6fb457'; g.beginPath(); g.ellipse(w * .8, h + 30, w * .85, S * .62, 0, 0, 7); g.fill();
    for (const d of drops) { const cx = d.x * w; if (!d.good) { g.fillStyle = 'rgba(194,47,28,.2)'; g.beginPath(); g.arc(cx, d.y, I * .68, 0, 7); g.fill(); } g.save(); g.translate(cx, d.y); g.rotate(Math.sin(d.a) * .25); if (pic[d.kind]) g.drawImage(pic[d.kind], -I / 2, -I / 2, I, I); g.restore(); }
    g.fillStyle = 'rgba(23,54,64,.2)'; g.beginPath(); g.ellipse(x * w, floor, S * .36, S * .07, 0, 0, 7); g.fill();
    g.save(); g.translate(x * w, floor - Math.sin(jump * Math.PI) * S * .12); g.rotate(sick ? Math.sin(sick * 40) * .09 : Math.max(-.22, Math.min(.22, vx * .16))); g.scale(1 + jump * .05, 1 - jump * .05); if (me) g.drawImage(me, -S / 2, -S * .97, S, S); g.restore();
    g.font = `800 ${Math.round(I * .55)}px 'Baloo 2', sans-serif`; g.textAlign = 'center'; for (let i = pops.length; i--;) { const p = pops[i]; p.t += dt; g.globalAlpha = Math.max(0, 1 - p.t / .8); g.fillStyle = p.c; g.fillText(p.text, p.x, p.y - p.t * 60); if (p.t > .8) pops.splice(i, 1); } g.globalAlpha = 1;
    if (wait > 0 && wait < 2.4) { g.fillStyle = '#173640'; g.font = `800 ${Math.round(S * .6)}px 'Baloo 2', sans-serif`; g.fillText(wait > .4 ? Math.ceil((wait - .4) / .67) : 'Başla!', w / 2, h * .48); }
    if (lives < 1 && !sick || t >= TIME) finish(false);
  }
  last = performance.now(); requestAnimationFrame(tick);
  return { stop: () => finish(true) };
}
