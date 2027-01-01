#!/usr/bin/env python3
"""Oyunun gerçek ses kayıtlarını hazırlar: keser, süzer, eşitler, tek dosyada birleştirir.

Çalıştırma: python3 -I araclar/ses.py <FSD50K kliplerini tutan klasör>
Gerekenler: numpy, ffmpeg. Klasörde <numara>.wav dosyaları olmalı.
Çıktılar: web/ses/ses-<iz>.mp3, web/js/sesler.js, web/sw.js içindeki dosya adı. Kayıt eklenirse web/ses/KAYNAKLAR.md de güncellenir.
"""
import hashlib, json, re, subprocess, sys, tempfile, wave
from pathlib import Path
import numpy as np

SR, GAP = 32000, .12
# ad: [hedef seviye (dB), [(kayıt, başlangıç, bitiş, {hp, lp: süzgeç Hz})...]]
CLIPS = {
    # kedi sesleri: yetişkin perdesinde, oyun yaşa göre inceltir
    'miyav': [-15, [(64005, 0, .6), (64017, .04, .6), (262312, .03, .55), (110011, .25, 1.45), (412017, .3, 1.05)]],
    'mir': [-17, [(262308, .05, .5), (415107, .08, .8), (200336, 5.17, 5.85), (200336, 6.07, 6.68), (200336, 7.72, 8.36)]],
    'kisa': [-17, [(262313, 0, .5), (262314, .02, .8), (64018, .0, .62), (200336, 9.88, 10.28), (200336, 3.44, 4.18)]],
    'uzgun': [-17, [(64015, 0, 9), (370160, .9, 1.65), (370160, 2.78, 3.8)]],
    'hapsu': [-15, [(418158, 2.18, 2.75), (418158, 5.1, 5.75)]],
    'kus': [-24, [(434024, 5.36, 5.66), (434024, 6.38, 6.7), (434024, 8.28, 8.72), (434024, 15.43, 15.95)]],
    # yemek ve su
    'kitir': [-17, [(415060, .84, 1.05), (415060, 1.08, 1.3), (415060, 1.34, 1.66), (415060, 1.9, 2.06), (415060, 4.17, 4.3), (162822, .63, .76), (162822, 2.02, 2.24), (162822, 2.4, 2.6)]],
    'sapir': [-19, [(365651, 2.52, 2.78), (365651, 3.3, 3.5), (365651, 3.84, 4.0), (365651, 5.2, 5.4), (365651, 6.64, 6.92), (73023, 2.3, 2.56)], {'hp': 180}],
    'lik': [-18, [(180941, 4.11, 4.38), (180941, 4.76, 5.0), (180941, 5.38, 5.64), (180941, 5.68, 5.96), (180941, 6.92, 7.18), (180941, 7.88, 8.12), (180941, 9.46, 9.7)], {'hp': 200, 'lp': 4800}],
    'yala': [-24, [(213347, 3.9, 4.22), (213347, 4.26, 4.58), (213347, 5.36, 5.68), (213347, 7.64, 8.0)], {'giris': 0.03, 'hp': 500}],
    'dok': [-16, [(407131, 1.1, 1.66), (366066, .34, 1.1), (366066, 1.1, 1.9)], {'hp': 200}],
    'dokSu': [-20, [(404086, .9, 1.6), (404086, 1.7, 2.4)], {'hp': 200}],
    # kum kabı
    'kaz': [-15, [(162254, 7.2, 7.64), (162254, 7.66, 8.02), (162254, 8.08, 8.46), (162254, 8.5, 8.94), (162254, 8.98, 9.4), (162254, 10.02, 10.5)], {'giris': 0.035, 'hp': 250}],
    'damla': [-25, [(199387, .2, 1.0), (199387, 1.2, 2.1), (199387, 2.9, 3.9)], {'giris': 0.04, 'hp': 300}],
    # oyun ve oda
    'tirmik': [-18, [(104008, .22, .66), (104008, .84, 1.14)], {'giris': 0.008, 'hp': 250}],
    'pati': [-22, [(108843, 1.18, 1.44), (108843, 1.74, 2.1), (108843, 2.47, 2.72), (108843, 3.42, 3.66)], {'hp': 70}],
    'top': [-16, [(13959, 0, .4)], {'hp': 60}],
    'vik': [-20, [(379234, .68, .8), (379234, .86, 1.0)], {'hp': 400}],
    'vin': [-19, [(395368, .03, .3), (59995, 0, .3)], {'hp': 250}],
    'hisir': [-22, [(82383, .05, .6), (334214, 2.0, 2.45)], {'giris': 0.015, 'hp': 500}],
    'tarak': [-21, [(389247, .34, .5), (389247, .66, .83), (389247, 1.02, 1.18), (389247, 1.38, 1.54), (389247, 1.9, 2.06), (389247, 2.28, 2.44)], {'giris': 0.025, 'hp': 500, 'lp': 9000}],
    'makas': [-18, [(401595, 6.24, 6.5), (401595, 7.05, 7.3), (401595, 8.75, 8.92)], {'hp': 500}],
    'deklansor': [-15, [(404846, .36, .7)], {'hp': 200}],
    # banyo
    'dus': [-20, [(365657, 1, 1.6), (365657, 3, 3.6), (365657, 5, 5.6)], {'giris': 0.14, 'hp': 250}],
    'sicrat': [-16, [(431627, 4.3, 5.5), (431627, 12.6, 13.9)], {'giris': 0.02, 'hp': 150}],
    'kopuk': [-22, [(431627, 7.1, 7.4), (431627, 8.0, 8.3), (431627, 17.2, 17.5), (431627, 22.4, 22.7)], {'giris': 0.025, 'hp': 250}],
    'havlu': [-20, [(14186, 1.12, 1.45), (14186, 2.06, 2.3), (14186, 2.9, 3.14)], {'giris': 0.035, 'hp': 120}],
}
# mırlama: iki nefes alıp verme, sonu başına bağlanır; yankısız tekrar için sonuna baştan biraz eklenir
PURR = (401825, 4.68, 10.82, .1)

def read(d, k):
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(d / f'{k}.wav'), '-ac', '1', '-ar', str(SR), '-c:a', 'pcm_s16le', t.name], check=True)
        with wave.open(t.name) as w: return np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768

def band(x, hp=90, lp=None):
    f = np.fft.rfftfreq(len(x), 1 / SR); g = 1 / np.sqrt(1 + (hp / np.maximum(f, 1)) ** 8)
    if lp: g = g / np.sqrt(1 + (f / lp) ** 8)
    return np.fft.irfft(np.fft.rfft(x) * g, len(x))

def rms(x, n=int(.05 * SR)):
    if len(x) < n: return np.sqrt((x ** 2).mean())
    c = np.cumsum(np.r_[0, x ** 2]); return np.sqrt((c[n:] - c[:-n]).max() / n)

def fit(x, db):
    x = x * 10 ** (db / 20) / rms(x); p = abs(x).max(); return np.tanh(x / .9) * .9 if p > .9 else x

def main(src):
    d, root = Path(src), Path(__file__).resolve().parent.parent
    mark = np.zeros(int(.1 * SR)); mark[int(.05 * SR):int(.05 * SR) + 3] = .9  # eşleme işareti: kod çözücünün eklediği boşluk buradan ölçülür
    out, pos, where, cache = [mark], len(mark), {}, {}
    def add(x):
        nonlocal pos
        out.extend([x, np.zeros(int(GAP * SR))]); at = pos; pos += len(x) + int(GAP * SR)
        return [round((at - int(.05 * SR)) / SR, 4), round(len(x) / SR, 4)]
    for name, (db, parts, *opt) in CLIPS.items():
        where[name] = []
        for k, a, b in parts:
            if k not in cache: cache[k] = read(d, k)
            o = dict(opt[0] if opt else {}); soft = o.pop('giris', .004); x = band(cache[k], **o)[int(a * SR):int(b * SR)].copy()
            i, e = min(len(x) // 3, int(soft * SR)), min(len(x) // 3, int(max(.05, soft) * SR)); x[:i] *= np.linspace(0, 1, i); x[-e:] *= np.linspace(1, 0, e) ** (1 if soft > .1 else 2)
            where[name].append(add(fit(x, db)))
    k, a, b, cross = PURR; x = band(read(d, k), 45); n, c = int((b - a) * SR), int(cross * SR); s = int(a * SR)
    # telefon hoparlörü 200 Hz altını veremez: duyulan bölge öne çıkarılır
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); x = np.fft.irfft(X * (1 + 2.2 * np.exp(-((np.log2(np.maximum(f, 1) / 500)) / 1.3) ** 2)), len(x))
    body = x[s:s + n].copy(); w = np.linspace(0, 1, c); body[-c:] = x[s + n - c:s + n] * np.cos(w * np.pi / 2) + x[s - c:s] * np.sin(w * np.pi / 2)
    body = fit(body, -14); loop = add(np.r_[body, body[:c]]); loop[1] = round(n / SR, 4)
    y = np.concatenate(out); to = root / 'web/ses'; to.mkdir(exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        with wave.open(t.name, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', t.name, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '80k', str(to / 'yeni.mp3')], check=True)
    # ad içeriğe bağlıdır: önbellekteki eski ses yeni konum listesiyle karışmaz. sw.js listesine de bu ad yazılır.
    data = (to / 'yeni.mp3').read_bytes(); file = f'ses-{hashlib.sha256(data).hexdigest()[:8]}.mp3'
    for f in to.glob('ses-*.mp3'): f.unlink()
    (to / 'yeni.mp3').rename(to / file)
    sw = root / 'web/sw.js'; sw.write_text(re.sub(r"ses/ses-\w+\.mp3", f'ses/{file}', sw.read_text('utf8')), 'utf8')
    js = ',\n'.join(f'  {k}: {json.dumps(v)}' for k, v in where.items())
    (root / 'web/js/sesler.js').write_text('// araclar/ses.py üretir, elle değiştirme. Her kaydın ses dosyasındaki [başlangıcı, süresi]; eşleme işaretinden sonra saniye olarak.\n'
        f"export const DOSYA = 'ses/{file}';\n"
        f'export const KAYIT = {{\n{js},\n}};\nexport const MIRLAMA = {json.dumps(loop)};\n', encoding='utf8')
    print(f'{len(y) / SR:.1f} sn,', len(data) // 1024, 'KB')

if __name__ == '__main__': main(sys.argv[1])
