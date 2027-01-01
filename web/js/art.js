// Tüm çizimler. Her işlev SVG metni döndürür.
const INK = '#173640';
const COAT = {
  sari: { a: '#f79a3e', b: '#d9701c', c: '#fff3df', stripes: 1 },
  gri: { a: '#9fb0ba', b: '#6d818d', c: '#f3f7f8', stripes: 1 },
  smokin: { a: '#3b4650', b: '#28313a', c: '#ffffff', line: '#10181d' },
  krem: { a: '#f7e3c4', b: '#8a6350', c: '#fff8ec', points: 1 },
  benekli: { a: '#fffaf0', b: '#ef8b35', c: '#fffaf0', patches: 1 },
};
const SIZE = { yavru: [92, 62, 1], genc: [128, 66, .94], yetiskin: [158, 78, .92] }; for (let i = 0; i < 6; i++) SIZE['b' + i] = [58 + i * 6, 44 + i * 3, .82 + i * .03];

export function cat({ coat, stage, mood, ill, look, blind }) {
  const k = COAT[coat], [h, w, hs] = SIZE[stage], hy = 296 - h - 34 * hs, round = ill === 'parazit' || ill === 'mide' ? 14 : 0;
  const L = `stroke="${k.line ?? INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"`;
  const line = `fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"`;
  const ear = k.points ? k.b : k.a, W = w + round;
  const eyes = mood === 'sleep' || blind ? `<path ${line} d="M-46 4q14 12 28 0M18 4q14 12 28 0"/>`
    : mood === 'happy' ? `<path ${line} d="M-46 8q14-18 28 0M18 8q14-18 28 0"/>`
    : [-32, 32].map(x => `<g class="eye"><ellipse cx="${x}" cy="2" rx="15" ry="${mood === 'sad' || mood === 'sick' ? 13 : 18}" fill="#fff" stroke="${INK}" stroke-width="4"/><ellipse cx="${x}" cy="4" rx="10" ry="12" fill="#1d8a7c"/><ellipse cx="${x}" cy="5" rx="6" ry="9" fill="${INK}"/><circle cx="${x + 4}" cy="-2" r="4" fill="#fff"/></g>`).join('')
      + (mood === 'sad' || mood === 'sick' ? `<path ${line} d="M-50-20l26-9M50-20l-26-9"/>` : '');
  const mouth = mood === 'sad' || mood === 'sick' || ill ? 'M-12 42q12-12 24 0' : 'M-16 32q8 11 16 0q8 11 16 0';
  const tufts = ill === 'tuy' ? `<path ${line} d="M${-W + 6} 236l-16-6 12 14-16 4M${W - 6} 226l16-8-10 16 16 2"/>` : '';
  const dots = ill === 'pire' ? [[-30, 238], [22, 220], [-4, 262], [34, 254], [-38, 214]].map(([x, y], i) => `<circle class="flea" style="animation-delay:${i * .17}s" cx="${x}" cy="${y}" r="4.5" fill="${INK}"/>`).join('') : '';
  return `<svg viewBox="0 0 300 312" aria-hidden="true"><g transform="translate(150 0)">
<ellipse cx="0" cy="299" rx="${W + 34}" ry="10" fill="${INK}" opacity=".18"/>
<path class="tail" ${L} fill="${k.points ? k.b : k.a}" d="M${W - 14} 282c44 8 60-24 46-62-6-16-26-10-22 6 6 24-2 34-26 30z"/>
<path ${L} fill="${k.a}" d="M-34 ${hy + 34}C${-W} ${hy + 74} ${-W - 8} 296 ${-W + 16} 296H${W - 16}C${W + 8} 296 ${W} ${hy + 74} 34 ${hy + 34}z"/>
<ellipse cx="0" cy="${296 - h * .42}" rx="${W * .5}" ry="${h * .36}" fill="${k.c}"/>
${k.patches ? `<path fill="${k.b}" d="M${W - 6} 280q-34-10-22-52q14-4 20 12z"/>` : ''}
${k.stripes ? `<path fill="none" stroke="${k.b}" stroke-width="7" stroke-linecap="round" d="M${-W + 8} 250h16M${-W + 4} 270h18M${W - 8} 250h-16M${W - 4} 270h-18"/>` : ''}
<g ${L} fill="${k.points ? k.b : k.c}"><path d="M-36 296c-6-22 30-22 26 0z"/><path d="M10 296c-4-22 32-22 26 0z"/></g>
${tufts}${dots}
${ill === 'mide' ? `<path class="ache" ${line} style="stroke:#d8432f" d="M-6 252c-12-14 16-22 18-4s-32 18-30-6 34-26 44-6"/>` : ''}
<g class="head"><g transform="translate(0 ${hy}) scale(${hs})">
<g ${L} fill="${ear}"><path d="M-72-14L-70-84Q-68-92-60-86L-16-56z"/><path d="M72-14L70-84Q68-92 60-86L16-56z"/></g>
<path fill="#ff9d9d" d="M-60-34l0-34 24 18zM60-34l0-34-24 18z"/>
<path ${L} fill="${k.a}" d="M0-62C54-62 88-32 88 8 88 46 48 62 0 62S-88 46-88 8C-88-32-54-62 0-62z"/>
${k.patches ? `<path fill="${k.b}" d="M8-59C56-58 85-30 85 4 60 10 30-10 8-59z"/>` : ''}
${k.points ? `<ellipse cx="0" cy="20" rx="46" ry="34" fill="${k.b}" opacity=".8"/>` : `<path fill="${k.c}" d="M0 6C22 8 44 22 40 40 34 58 16 59 0 59S-34 58-40 40C-44 22-22 8 0 6z"/>`}
${k.stripes ? `<path fill="none" stroke="${k.b}" stroke-width="8" stroke-linecap="round" d="M0-54v22M-20-50l3 16M20-50l-3 16M-82 14h16M82 14H66"/>` : ''}
${eyes}
<path fill="${ill === 'nezle' ? '#e23b2e' : '#ff7f86'}" stroke="${INK}" stroke-width="3" stroke-linejoin="round" d="M-9 20h18q0 10-9 12q-9-2-9-12z"/>
<path ${line} d="${mouth}"/>
<path ${line} style="stroke-width:3" d="M-58 26l-34-6M-58 36l-34 6M58 26l34-6M58 36l34 6"/>
${ill === 'nezle' ? '<path class="drip" fill="#7fd3ee" stroke="#173640" stroke-width="2.5" d="M8 32q10 14 0 18q-10-4 0-18z"/>' : ''}
${mood === 'happy' ? '<circle cx="-58" cy="24" r="10" fill="#ff8d8d" opacity=".6"/><circle cx="58" cy="24" r="10" fill="#ff8d8d" opacity=".6"/>' : ''}
</g></g>
${look === 'tasma' ? `<path fill="none" stroke="#e23b2e" stroke-width="12" stroke-linecap="round" d="M-38 ${hy + 60 * hs}q38 20 76 0"/><circle cx="0" cy="${hy + 60 * hs + 18}" r="10" fill="#ffc53d" stroke="${INK}" stroke-width="4"/>` : ''}
${look === 'fular' ? `<path fill="#1f8fb0" stroke="${INK}" stroke-width="4" stroke-linejoin="round" d="M-38 ${hy + 56 * hs}q38 18 76 0l-38 46z"/>` : ''}
${look === 'kep' ? `<path fill="#e9fbff" stroke="${INK}" stroke-width="4" stroke-linejoin="round" d="M-34 ${hy - 54 * hs}l-6-26q40-18 80 0l-6 26z"/><path stroke="#ef5a45" stroke-width="7" d="M0 ${hy - 54 * hs - 26}v18M-9 ${hy - 54 * hs - 17}h18"/>` : ''}
${look === 'papyon' ? `<g transform="translate(0 ${hy + 60 * hs + 12})" fill="#7b4fc9" stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path d="M0 0L-32-16V16zM0 0L32-16V16z"/><circle r="8" fill="#ffc53d"/></g>` : ''}
${look === 'cicek' ? `<g transform="translate(0 ${hy - 52 * hs})" stroke="${INK}" stroke-width="3">${[[-34, 10, '#ff7f86'], [-12, 0, '#fff'], [12, 0, '#7b4fc9'], [34, 10, '#ff7f86']].map(([x, y, f]) => `<g transform="translate(${x} ${y})" fill="${f}">${[0, 72, 144, 216, 288].map(r => `<circle cx="0" cy="-8" r="6.5" transform="rotate(${r})"/>`).join('')}<circle r="5" fill="#ffc53d"/></g>`).join('')}</g>` : ''}
</g></svg>`;
}

const CRACKS = ['M96 120l20 18-12 16 26 14', 'M130 168l22-16 12 20 24-14', 'M104 154l-26 8 4 20-20 8', 'M188 158l14 18 26-10M116 138l12-26 18 4'];
export const egg = warmth => `<svg viewBox="0 0 290 330" aria-hidden="true">
<ellipse cx="145" cy="306" rx="118" ry="14" fill="${INK}" opacity=".18"/>
<path fill="#fff" stroke="${INK}" stroke-width="6" d="M145 14C200 14 246 110 246 186S202 294 145 294 44 262 44 186 90 14 145 14z"/>
<path fill="#e9f1f1" d="M224 116c12 26 19 50 19 70 0 74-42 105-98 105-30 0-58-10-76-32 70 22 154-6 155-143z"/>
<g fill="#ef5a45"><circle cx="112" cy="84" r="12"/><circle cx="186" cy="112" r="17"/><circle cx="82" cy="216" r="16"/><circle cx="190" cy="226" r="12"/><circle cx="140" cy="250" r="8"/></g>
<g fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${CRACKS.slice(0, Math.floor(warmth / 22)).map(d => `<path d="${d}"/>`).join('')}</g>
<path fill="#d9843b" stroke="${INK}" stroke-width="6" stroke-linejoin="round" d="M20 250q125 50 250 0q4 62-50 62H70q-54 0-50-62z"/>
<path fill="none" stroke="#a65a1e" stroke-width="5" stroke-linecap="round" d="M44 276l40 18M96 282l44 16M160 298l46-16M214 290l34-16"/></svg>`;

export const shell = () => `<svg viewBox="0 0 300 120" aria-hidden="true"><path fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round" d="M40 10l34 26 30-30 38 32 36-32 34 32 48-28c6 66-50 106-110 106S34 76 40 10z"/><g fill="#ef5a45"><circle cx="100" cy="72" r="12"/><circle cx="196" cy="66" r="15"/><circle cx="148" cy="94" r="8"/></g></svg>`;

const P = (d, f) => `<path d="${d}"${f ? ` fill="${f}"` : ''}/>`;
const ICON = {
  tok: P('M5 15h30l-4 15H9z', '#ef5a45') + P('M9 15c0-9 22-9 22 0', '#b9743a'),
  temiz: P('M20 4c8 11 12 16 12 22a12 12 0 0 1-24 0c0-6 4-11 12-22z', '#6fd0ea'),
  mutlu: P('M20 34C2 22 5 7 13 7c4 0 6 3 7 5 1-2 3-5 7-5 8 0 11 15-7 27z', '#ff7f86'),
  enerji: P('M23 3L8 23h10l-3 14 17-21H21z', '#ffc53d'),
  saglik: P('M15 5h10v10h10v10H25v10H15V25H5V15h10z', '#3bb58a'),
  scoop: P('M5 20h20v10q-10 8-20 0z', '#6fd0ea') + P('M25 22L36 8') + P('M10 25v5M15 25v6M20 25v5'),
  top: '<circle cx="20" cy="20" r="15" fill="#ef5a45"/>' + P('M8 12q14 4 20 20M7 22q10 2 14 12M16 6q14 6 18 18'),
  home: P('M4 20L20 5l16 15v16H4z', '#ffc53d') + P('M15 36V24h10v12z', '#fff'),
  balkon: P('M4 12q5-9 16-9t16 9z', '#ef5a45') + P('M5 22h30v14H5z', '#fff') + '<path d="M12 22v14M20 22v14M28 22v14" fill="none" stroke="#173640" stroke-width="2.5"/>' + P('M20 21q-7-1-6-7 6 0 6 7 0-7 6-7 1 6-6 7z', '#5dbb63'),
  saksi: P('M10 22h20l-3 14H13z', '#d9774f') + P('M20 22q-11-2-10-13 10 1 10 13 0-12 10-13 1 11-10 13z', '#5dbb63'),
  kamera: P('M5 13h7l3-5h10l3 5h7v20H5z', '#7b4fc9') + '<circle cx="20" cy="22" r="8" fill="#fff"/><circle cx="20" cy="22" r="4.5" fill="#6fd0ea"/>',
  banyo: P('M4 20h32c0 9-5 14-11 14H15C9 34 4 29 4 20z', '#6fcbe6') + '<circle cx="13" cy="16" r="5" fill="#fff"/><circle cx="21" cy="13" r="6" fill="#fff"/><circle cx="29" cy="17" r="4" fill="#fff"/>',
  comb: P('M4 10h32v9H4z', '#ffc53d') + P('M8 19v13M14 19v13M20 19v13M26 19v13M32 19v13'),
  mendil: P('M6 9q7-4 14 0t14 0v22q-7 4-14 0t-14 0z', '#8fdcf2') + P('M20 25q-7-5-4-8 2-2 4 1 2-3 4-1 3 3-4 8z', '#ff5d6c'),
  tuy: P('M30 5Q11 7 9 25q0 4 3 4Q30 27 32 9z', '#ff9aa0') + '<path d="M6 35L25 13M13 19l1 6M18 14l1 6" stroke="#173640" stroke-width="2.5"/>',
  kediler: P('M3 34V17l3 4h6l3-4v17z', '#ffb35c') + P('M19 34V10l5 5h7l5-5v24z', '#b9c6cc') + '<path d="M7 26v1M11 26v1M25 21v1M30 21v1M26 27q1.5 1.500 3 0" stroke="#173640" stroke-width="2.500"/>',
  moon: P('M26 5a16 16 0 1 0 9 22A14 14 0 0 1 26 5z', '#ffc53d'),
  sun: '<circle cx="20" cy="20" r="8" fill="#ffc53d"/>' + P('M20 3v5M20 32v5M3 20h5M32 20h5M8 8l3 3M29 29l3 3M32 8l-3 3M11 29l-3 3'),
  stetoskop: P('M9 5v9a8 8 0 0 0 16 0V5M17 22v4a8 8 0 0 0 15 2v-6') + '<circle cx="32" cy="18" r="5" fill="#6fd0ea"/>',
  termometre: P('M16 6a4 4 0 0 1 8 0v18a8 8 0 1 1-8 0z', '#fff') + '<circle cx="20" cy="30" r="3.5" fill="#ef5a45"/>' + P('M20 27V13'),
  buyutec: '<circle cx="17" cy="17" r="12" fill="#c9eef8"/>' + P('M26 26l10 10'),
  el: P('M11 22V11a3 3 0 0 1 6 0v7V7a3 3 0 0 1 6 0v11V9a3 3 0 0 1 6 0v15c0 8-4 12-10 12S11 33 5 24c-1-4 3-5 6-2z', '#ffd9bd'),
  coin: '<circle cx="20" cy="20" r="15" fill="#ffc53d"/><ellipse cx="20" cy="23" rx="6" ry="5" fill="#d98a12"/><circle cx="13" cy="16" r="1.6" fill="#d98a12"/><circle cx="20" cy="13" r="1.6" fill="#d98a12"/><circle cx="27" cy="16" r="1.6" fill="#d98a12"/>',
  shop: P('M6 16h28v19H6z', '#fff') + P('M4 16l4-11h24l4 11q-4 5-8 0-4 5-8 0-4 5-8 0-4 5-8 0z', '#ef5a45') + P('M16 35V25h8v10', '#6fd0ea'),
  card: P('M7 4h26v32H7z', '#fff') + P('M20 10v10M15 15h10') + P('M12 26h16M12 31h10'),
  kuru: P('M10 6h20l3 29H7z', '#0f7c86') + '<circle cx="20" cy="22" r="7" fill="#ffc53d"/>',
  yas: P('M5 13h30v17q-15 6-30 0z', '#3bb58a') + '<ellipse cx="20" cy="13" rx="15" ry="5" fill="#d98a5a"/>',
  tavuk: P('M8 24C6 10 24 2 32 12c6 9-6 18-14 16l-6 6a3 3 0 0 1-5-2 3 3 0 0 1-1-5z', '#f0b469'),
  su: P('M8 14h24l-3 20H11z', '#fff') + P('M10 20h20l-2 11H12z', '#6fd0ea') + P('M20 3q5 6 0 9-5-3 0-9z', '#6fd0ea'),
  tirmik: P('M18 4h4v20h-4z', '#ffc53d') + P('M8 23h24v5H8z', '#ef5a45') + P('M9 28h3v7H9zM18 28h4v7h-4zM28 28h3v7h-3z', '#ef5a45'),
  rontgen: P('M5 5h30v30H5z', '#173640') + '<g stroke="#bfeefa"><path d="M20 10v20M13 14q7-4 14 0M12 20q8-4 16 0M13 26q7-4 14 0"/></g>',
  defter: P('M8 5h24v30H8z', '#6fd0ea') + P('M13 5v30M4 12h7M4 20h7M4 28h7') + P('M19 14h8M19 20h8M23 26v0'),
  firca: P('M4 22h32v6H4z', '#6fd0ea') + P('M5 22v-8M10 22v-8M15 22v-8M20 22v-8') + P('M7 11q5-5 11 0'),
  makas: P('M8 6l12 20M32 6L20 26') + '<circle cx="14" cy="31" r="5.5" fill="#ef5a45"/><circle cx="26" cy="31" r="5.5" fill="#ef5a45"/>',
  odul: P('M12 18c-7-3-6-11 1-10 2-6 12-6 14 0 7-1 8 7 1 10 3 9-19 9-16 0z', '#ffc53d') + P('M20 26v9M14 35h12'),
  sahne: P('M4 6h32v5q-4 4-8 0-4 4-8 0-4 4-8 0-4 4-8 0z', '#ef5a45') + P('M5 13v18q6-6 5-17M35 13v18q-6-6-5-17', '#ef5a45') + P('M8 34h24', '#ffc53d') + P('M20 17l2 4 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z', '#ffc53d'),
  sut: P('M12 13l4-8h8l4 8v22H12z', '#fff') + P('M12 21h16v8H12z', '#6fd0ea'),
  fare: P('M6 26c0-14 22-16 26 0z', '#9fb0ba') + '<circle cx="14" cy="14" r="5" fill="#ff9d9d"/>' + P('M32 26q6 0 4-10M11 21v.1'),
  olta: P('M5 35L24 6q8 0 8 12') + P('M32 18c7 6 5 14 0 17-5-3-7-11 0-17z', '#ef5a45'),
  papyon: P('M20 20L5 11v18zM20 20l15-9v18z', '#7b4fc9') + '<circle cx="20" cy="20" r="4" fill="#ffc53d"/>',
  cicek: '<g fill="#ff7f86"><circle cx="20" cy="11" r="6"/><circle cx="29" cy="18" r="6"/><circle cx="25" cy="28" r="6"/><circle cx="15" cy="28" r="6"/><circle cx="11" cy="18" r="6"/></g><circle cx="20" cy="20" r="5" fill="#ffc53d"/>',
  egg: P('M20 4c8 0 13 12 13 20a13 12 0 0 1-26 0C7 16 12 4 20 4z', '#fff') + '<circle cx="15" cy="18" r="2.5" fill="#ef5a45"/><circle cx="25" cy="25" r="3" fill="#ef5a45"/>',
  phone: P('M11 3h18v34H11z', '#6fd0ea') + P('M18 32h4M20 10v12M15 18l5 5 5-5'),
  ses: P('M5 15h7l9-8v26l-9-8H5z', '#ffc53d') + P('M26 14q5 6 0 12M30 9q10 11 0 22'),
  klinik: P('M5 17L20 5l15 12v18H5z', '#fff') + P('M17 15h6v5h5v6h-5v5h-6v-5h-5v-6h5z', '#ef5a45'),
  yildiz: P('M20 4l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z', '#ffc53d'),
  hediye: P('M6 17h28v18H6z', '#ef5a45') + P('M4 11h32v7H4z', '#ff8a72') + P('M20 11v24M20 11C10 9 11 2 16 4c3 1 4 7 4 7s1-6 4-7c5-2 6 5-4 7z', '#ffc53d'),
  kutu: P('M6 15h28v19H6z', '#d6a468') + P('M6 15l-3-7 15 2 2 5M34 15l3-7-15 2-2 5', '#f0d9a8'), tarti: P('M5 24h30v9H5z', '#ffffff') + P('M9 24c0-8 22-8 22 0z', '#9fdbe8') + P('M15 29h10'),
  biberon: P('M12 15h16v17a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z', '#fffdf6') + P('M12 23h16v9a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z', '#bfeefa') + P('M11 11h18v4H11z', '#7b4fc9') + P('M16 11c0-3 2-3 2-6h4c0 3 2 3 2 6z', '#ffb9ae'),
  iz: P('M6 5h28v30H6z', '#fffdf6') + '<g fill="#ef5a45" stroke="none"><ellipse cx="20" cy="25" rx="6.500" ry="5.500"/><circle cx="11.500" cy="19" r="2.700"/><circle cx="17" cy="14" r="2.800"/><circle cx="23" cy="14" r="2.800"/><circle cx="28.500" cy="19" r="2.700"/></g>',
  album: P('M7 5h26v30H7z', '#7b4fc9') + P('M12 5v30') + P('M23 25c-8-5-6-11-2-11 1 0 2 1 2 2 0-1 1-2 2-2 4 0 6 6-2 11z', '#ff9aa0'),
  balik: P('M6 20c6-11 18-11 24-2l6-6v16l-6-6c-6 9-18 9-24-2z', '#6fd0ea') + '<circle cx="13" cy="18" r="1.6" fill="#173640"/>' + P('M19 14q4 6 0 12'),
  sogan: P('M20 9c4 4 14 7 14 15 0 7-6 11-14 11S6 31 6 24c0-8 10-11 14-15z', '#c76bb0') + P('M20 9q-3-4 1-6M20 10c-6 8-6 18-3 25M20 10c6 8 6 18 3 25'),
  cikolata: P('M8 5h24v30H8z', '#7a4526') + P('M20 5v30M8 15h24M8 25h24'),
  uzum: '<g fill="#8b62d6"><circle cx="13" cy="15" r="5.5"/><circle cx="23" cy="14" r="5.5"/><circle cx="31" cy="17" r="5"/><circle cx="17" cy="23" r="5.5"/><circle cx="26" cy="24" r="5.5"/><circle cx="21" cy="32" r="5"/></g>' + P('M22 9q0-4 5-6'),
  fular: P('M4 10q16 8 32 0v6L20 35 4 16z', '#1f8fb0') + '<g fill="#fff" stroke="none"><circle cx="14" cy="19" r="2"/><circle cx="26" cy="19" r="2"/><circle cx="20" cy="26" r="2"/></g>',
  kep: P('M6 10q14-8 28 0l-3 20H9z', '#e9fbff') + P('M9 25h22v6H9z', '#0f7c86') + P('M20 11v8M16 15h8', '#ef5a45'),
  minder: '<ellipse cx="20" cy="24" rx="17" ry="10" fill="#7b4fc9"/><ellipse cx="20" cy="22" rx="10" ry="5" fill="#ffe3ea"/>',
  bayrak: P('M3 9q17 9 34 0') + P('M6 11l8 2-5 10z', '#ef5a45') + P('M16 13h8l-4 12z', '#0f7c86') + P('M26 13l8-2-3 12z', '#ffc53d'),
  tirmalama: P('M6 32h28v4H6z', '#c9803f') + P('M16 12h8v20h-8z', '#ead2a0') + P('M16 18h8M16 24h8') + P('M9 5h22v7H9z', '#3bb58a'),
  akvaryum: P('M5 9h30v24H5z', '#a9e6f6') + P('M12 22c4-6 10-6 13 0l4-4v8l-4-4c-3 6-9 6-13 0z', '#ef5a45'),
  fener: P('M20 2v7') + P('M20 9l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z', '#ffc53d'),
  menu: P('M7 11h26M7 20h26M7 29h26'),
  tasma: '<ellipse cx="20" cy="16" rx="15" ry="10" fill="none" stroke="#ef5a45" stroke-width="5"/><circle cx="20" cy="29" r="6" fill="#ffc53d"/>',
  asi: P('M12 22L24 10l6 6-12 12z', '#6fd0ea') + P('M15 25L5 35M21 7l12 12M29 13l6-6M32 4l5 5'),
};
export const icon = id => `<svg class="icon" viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${ICON[id]}</svg>`;

export const tray = (n, pees = 0, bare = false) => `<svg viewBox="0 0 220 120" aria-hidden="true"><ellipse cx="110" cy="108" rx="104" ry="10" fill="${INK}" opacity=".18"/>
<path fill="#f3e2b8" stroke="${INK}" stroke-width="5" d="M18 48q92-30 184 0l-6 22H24z"/>
${[[50, 50], [166, 50], [106, 56]].slice(0, pees).map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="17" ry="8" fill="${bare && !n && i === pees - 1 ? '#d9a93a' : '#cdb070'}" stroke="${INK}" stroke-width="3"/>`).join('')}
${[[74, 48], [138, 52], [106, 38]].slice(0, n).map(([x, y]) => `<g transform="translate(${x} ${y})"><path fill="#8a5a34" stroke="${INK}" stroke-width="4" stroke-linejoin="round" d="M-22 12c-4-12 6-12 8-14-2-12 10-10 12-22 10 6 12 14 8 20 10 2 14 14 8 18-8 6-30 6-36-2z"/><path class="stink" fill="none" stroke="#5b7d2a" stroke-width="4" stroke-linecap="round" d="M-14-22q-6-8 0-16M14-24q6-8 0-16"/></g>`).join('')}
<path fill="#ef5a45" stroke="${INK}" stroke-width="5" stroke-linejoin="round" d="M12 52q98 32 196 0l-10 50q-88 12-176 0z"/></svg>`;

export const room = () => `<svg class="room" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<path fill="var(--wall)" d="M0 0h1200v560H0z"/><path fill="var(--wall2)" d="M0 400h1200v160H0z"/><path fill="#fff" d="M0 390h1200v14H0zM0 546h1200v20H0z"/>
<path fill="var(--floor)" d="M0 566h1200v234H0z"/><path stroke="var(--floor2)" stroke-width="5" d="M0 640h1200M0 720h1200M200 566l-60 234M480 566l-24 234M740 566l24 234M1000 566l60 234"/>
<ellipse cx="600" cy="694" rx="300" ry="62" fill="#ef5a45"/><ellipse cx="600" cy="690" rx="256" ry="48" fill="#ff8a72"/>
<g stroke="${INK}" stroke-width="6" stroke-linejoin="round">
<g class="wall"><path class="sky" fill="#a9e4f3" d="M396 90h150v190H396z"/><path fill="#fff" d="M386 278h170v18H386z"/><path fill="none" d="M471 90v190M396 184h150"/>
<path fill="#fff" d="M668 100h124v160H668z"/><path fill="#ef5a45" stroke="none" d="M718 126h24v24h24v24h-24v24h-24v-24h-24v-24h24z"/><path d="M692 218h76M704 238h52" stroke-linecap="round"/></g>
<path fill="#d9843b" d="M60 210h250v18H60zM900 190h240v18H900z"/>
<path fill="#0f7c86" d="M86 130h40v80H86z"/><path fill="#ef5a45" d="M126 146h30v64h-30z"/><path fill="#fff" d="M156 124h36v86h-36z"/><path fill="#6fd0ea" d="M226 160h50v50h-50zM234 144h34v16h-34z"/>
<path fill="#fff" d="M926 130h54v60h-54z"/><path fill="#ff7f86" d="M1000 146h40v44h-40z"/><path fill="#3bb58a" d="M1086 150c-40-10-30-60-6-60 0-34 44-34 44 0 26 6 22 56-14 60z"/><path fill="#ef5a45" d="M1072 150h50l-8 40h-34z"/>
<path fill="#d9843b" d="M960 640h180v26H960z"/><path fill="#ffe3a8" d="M1024 380h48v260h-48z"/><path fill="none" d="M1024 420l48 14M1024 460l48 14M1024 500l48 14M1024 540l48 14M1024 580l48 14"/><path fill="#ef5a45" d="M976 350h144v32H976z"/>
<path fill="#fff" d="M70 470h230v170H70z"/><path fill="#6fd0ea" d="M56 446h258v28H56z"/><path d="M185 474v166M164 550v26M206 550v26" stroke-linecap="round"/></g></svg>`;
