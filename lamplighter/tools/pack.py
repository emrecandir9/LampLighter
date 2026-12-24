# Puts chosen takes on the radio and into the game. python tools/pack.py <tr|en> <picks.json: {id: wav path}> -> assets/voice[/tr]/<id>.mp3 and voices.json. Run from the project root (lamplighter/lamplighter).
import sys, json, re, os, subprocess, zlib, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
lang, picks = sys.argv[1], json.load(open(sys.argv[2])); SR = 48000; H = os.path.dirname(os.path.abspath(__file__)); O = H + '/../assets/voice' + ('/tr' if lang == 'tr' else ''); os.makedirs(O, exist_ok=True)
src = open(H + '/../src/script.js').read(); who = dict(re.findall(r"^  (\w+): \[['\"](\w)", src, re.M))
def bp(x, lo, hi, n=2): return sosfilt(butter(n, [lo, hi], 'band', fs=SR, output='sos'), x)
def comp(x, th=.10, r=2.6): e = np.sqrt(sosfilt(butter(1, 10, fs=SR, output='sos'), x * x).clip(1e-9)); return x * np.where(e > th, (th / e) ** (1 - 1 / r), 1)
def rms(x): return np.sqrt(np.mean(x[np.abs(x) > .01] ** 2)) + 1e-9
def trim(a): i = np.where(np.abs(a) > .012 * np.abs(a).max() + .003)[0]; return a[max(0, i[0] - 3600):i[-1] + 4800]
def static(n, rng): k = n // 1800 + 2; return bp(rng.standard_normal(n), 700, 4200) * (.05 + .10 * (np.interp(np.arange(n), np.arange(k) * 1800, rng.random(k)) > .45))
def fade(x, a=.008, b=.05): p, q = int(a * SR), int(b * SR); x[:p] *= np.linspace(0, 1, p); x[-q:] *= np.linspace(1, 0, q); return x
def fx(w, i, x, rng):
    x = fade(x / rms(x) * .12)
    if i == 'a2': x = x[:-int((.42 if lang == 'tr' else .12) * SR)]; n = int(.55 * SR); x[-n:] *= np.where(np.sin(np.arange(n) / SR * 2 * np.pi * 13) > -.3, 1, .12)  # the Moon cuts the signal
    x = np.concatenate([np.zeros(int(.03 * SR)), x, np.zeros(int(.18 * SR))]); N = rng.standard_normal(len(x))
    if w == 'W':  # in the cabin: a small room, nothing else
        y = comp(bp(x, 95, 14000, 1)); d = np.zeros_like(y)
        for ms, g in ((7, .13), (13, -.08), (23, .06)): s = int(ms * SR / 1000); d[s:] += y[:-s] * g
        y = y * .92 + d
    elif w == 'O':  # an old tape
        t = np.arange(len(x)) / SR; y = np.interp(t + .0009 * np.sin(2 * np.pi * .9 * t) + .00015 * np.sin(2 * np.pi * 7 * t), t, x); y = comp(bp(y, 240, 3900)); y = np.tanh(y * 3) * .36; y += bp(N, 400, 5000) * .0022; y += bp((rng.random(len(x)) > .99993) * N * .6, 800, 6000)
    else:  # a good radio, far away: the chest of the voice stays, the air above goes
        lo, hi = (170, 5200) if w == 'E' else (210, 4300); y = comp(bp(x, lo, hi)); y = np.tanh(y * 2.4) * .30 + .45 * y; y += bp(N, 500, 3600) * .0014; n = int(.03 * SR); y[-n:] += bp(rng.standard_normal(n), 900, 5000) * .035 * np.linspace(1, .2, n)
        if i == 'a2': n = int(.7 * SR); y = np.concatenate([y[:-int(.2 * SR)], static(n, rng) * np.linspace(1, 0, n) ** .5])
        if i == 'a4': n = int(.9 * SR); y = np.concatenate([static(n, rng) * .4, y]); q = int(SR); y[n:n + q] += static(q, rng) * np.linspace(.35, 0, q)
    return np.clip(y / rms(y) * .13, -.98, .98)
def loud(f): return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', 'apad=pad_dur=1,ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
J = O + '/voices.json'; dur = json.load(open(J)) if os.path.exists(J) else {}
for i, p in picks.items():
    a, sr = sf.read(p); a = a.mean(1) if a.ndim > 1 else a; a = resample_poly(a, SR, sr) if sr != SR else a; y = fx(who[i], i, trim(a), np.random.default_rng(zlib.crc32(i.encode()))); w = f'{O}/{i}.wav'; sf.write(w, y, SR); g = np.clip(-19.8 - loud(w), -9, 9); y = y * 10 ** (g / 20); y = np.where(np.abs(y) > .7, np.sign(y) * (.7 + .28 * np.tanh((np.abs(y) - .7) / .28)), y); sf.write(w, y, SR)  # every line equally loud to the ear
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-ac', '1', '-ar', '44100', '-b:a', '64k', f'{O}/{i}.mp3'], check=True); os.remove(w); dur[i] = round(len(y) / SR, 2)
json.dump({k: dur[k] for k in who if k in dur}, open(J, 'w')); print(len(dur), 'lines', round(sum(dur.values())), 's')
