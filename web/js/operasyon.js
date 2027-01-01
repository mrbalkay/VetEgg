// Küçük operasyon: yaralı kedi uyutulur, yarası dikilir, boyunluk takılır. Kontrolde dikişler alınır.
// DOM'suzdur. Sahne (stage3d.js) adımları, kedi (cat3d.js) görünümü, panel (app.js) yazıları buradan okur.
export const STITCHES = 4;
export const STEPS = {
  dik: [
    { id: 'uyut', name: 'Uyut', tool: 'maske', say: 'Uyku maskesini burnuna tut' },
    { id: 'tiras', name: 'Tıraş et', tool: 'tiras', near: true, say: 'Uyudu, hiçbir şey hissetmiyor. Yaranın çevresini tıraş et' },
    { id: 'temizle', name: 'Temizle', tool: 'pamuk', near: true, say: 'Yarayı ilaçlı pamukla nazikçe sil' },
    { id: 'dikis', name: 'Dik', tool: 'igne', near: true, say: 'İğneyi alttaki halkadan üsttekine sürükle' },
    { id: 'huni', name: 'Boyunluk', tool: 'huni', say: 'Bitti! Yarasını yalamasın diye boyunluğunu tak' },
  ],
  al: [
    { id: 'kes', name: 'Dikişleri al', tool: 'makas', near: true, say: 'Makası her dikişin üstünde tut' },
    { id: 'cikar', name: 'Boyunluğu çıkar', tool: 'el', say: 'Boyunluğu tut ve yukarı çek' },
  ],
};
// Yaranın görünümü. shave: tıraşlı deri, dirt: kir, red: kızarıklık, open: yaranın açıklığı, stitches: duran dikiş
export const LOOKS = {
  yara: { shave: 0, dirt: 1, red: 1, open: 1, stitches: 0, cone: false },
  yeni: { shave: 1, dirt: 0, red: .5, open: 0, stitches: STITCHES, cone: true }, // operasyondan hemen sonra
  pembe: { shave: .6, dirt: 0, red: .6, open: 0, stitches: STITCHES, cone: true }, // kontrolde henüz iyileşmemiş
  silindi: { shave: .6, dirt: 0, red: .2, open: 0, stitches: STITCHES, cone: true }, // kontrolde çevresi temizlendi
  iyi: { shave: .5, dirt: 0, red: .12, open: 0, stitches: STITCHES, cone: true },
  bitti: { shave: .5, dirt: 0, red: .12, open: 0, stitches: 0, cone: false },
};
export const look = id => typeof id === 'string' && Object.hasOwn(LOOKS, id) ? LOOKS[id] : null;
// Operasyon sürerken görünüm: n, biten iş (her adım 1). Dikiş adımında her dikiş yarayı biraz daha kapatır.
export function during(mode, n) {
  const at = i => Math.min(1, Math.max(0, n - i));
  if (mode === 'al') return { ...LOOKS.iyi, stitches: STITCHES - Math.floor(at(0) * STITCHES + 1e-6), cone: n < 2 - 1e-6 };
  const sewn = Math.floor(at(3) * STITCHES + 1e-6); return { shave: at(1), dirt: 1 - at(2), red: 1 - at(2) * .5, open: 1 - sewn / STITCHES, stitches: sewn, cone: n >= 5 - 1e-6 };
}
