# music.py <out dir> [cue ...]: composes and renders the score. One six-note theme, nine settings.
import sys, os, subprocess, numpy as np, soundfile as sf
from scipy.signal import fftconvolve, butter, sosfilt
SR = 44100; O = sys.argv[1]; os.makedirs(O, exist_ok=True); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
N = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def n(s): # 'Bb3'
    k = N[s[0]]; i = 1
    while s[i] in '#b': k += 1 if s[i] == '#' else -1; i += 1
    return k + 12 * (int(s[i:]) + 1)
class Mix:
    def __init__(s, dur, bpm, tail=6, seed=1): s.d = dur; s.b = 60 / bpm; s.n = int((dur + tail) * SR); s.dry = np.zeros((s.n, 2)); s.wet = np.zeros((s.n, 2)); s.r = np.random.default_rng(seed)
    def put(s, x, t, pan=0., send=.4, g=1.):
        i = int(max(0, t) * SR); x = x[:s.n - i]
        if len(x) <= 0: return
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4); st = np.column_stack([x * l, x * r]) * g * 1.3; s.dry[i:i + len(x)] += st; s.wet[i:i + len(x)] += st * send
    def piano(s, m, t, dur=3., v=.5, pan=None, send=.5):
        f = hz(m); L = int(min(9, dur + 3.5) * SR); tt = np.arange(L) / SR; x = np.zeros(L); B = 3.5e-4 * (f / 260) ** .8
        for k in range(1, 15):
            fk = f * k * np.sqrt(1 + B * k * k)
            if fk > 9000: break
            a = v ** (1 + .10 * k) * np.exp(-.42 * (k - 1) * (1.25 - .6 * v)) * (1 if k != 7 else .3); d = 3.6 * (220 / f) ** .45 / (1 + .32 * (k - 1)); ph = s.r.random() * 6.28
            x += a * (np.sin(2 * np.pi * fk * 1.00035 * tt + ph) * .6 + np.sin(2 * np.pi * fk * .9996 * tt + ph) * .5) * (.7 * np.exp(-tt / d) + .3 * np.exp(-tt / (d * 3)))
        nz = sosfilt(butter(2, [180, 1400 + 1500 * v], 'band', fs=SR, output='sos'), s.r.standard_normal(L)) * np.exp(-tt / .018) * .16 * v; x = (x + nz) * np.minimum(1, tt / .004); rel = np.where(tt > dur, np.exp(-(tt - dur) / .5), 1); s.put(x * rel, t + s.r.normal(0, .009), (m - 62) / 40 if pan is None else pan, send, .24)
    def strings(s, m, t, dur, v=.4, pan=None, att=1.2, bright=1., send=.5, players=5):
        f = hz(m); L = int((dur + 2.2) * SR); tt = np.arange(L) / SR; env = np.minimum(1, tt / att) ** 1.4 * np.where(tt > dur, np.exp(-(tt - dur) / .7), 1); base = (m - 60) / 34 if pan is None else pan
        for p in range(players):
            det = 2 ** (s.r.normal(0, 7) / 1200); vib = .0028 * np.sin(2 * np.pi * (4.7 + s.r.random()) * tt + s.r.random() * 6.28) * np.minimum(1, tt / 1.5); ph = 2 * np.pi * np.cumsum(f * det * (1 + vib)) / SR + s.r.random() * 6.28; x = np.zeros(L); K = min(18, int(7500 / f))
            for k in range(1, K + 1): fk = f * k; x += np.sin(k * ph + k) / k * np.exp(-(fk / (900 + 1700 * bright)) ** 1.1 * .7) * (1 + .5 * np.exp(-((fk - 520) / 200) ** 2))
            s.put(x * env * (1 + .06 * np.sin(2 * np.pi * .3 * tt + p)), t + s.r.random() * .04, np.clip(base + (p - 2) * .16, -.9, .9), send, .085 * v)
    def choir(s, m, t, dur, v=.4, send=.7):
        f = hz(m); L = int((dur + 3) * SR); tt = np.arange(L) / SR; env = np.minimum(1, tt / 1.8) ** 1.5 * np.where(tt > dur, np.exp(-(tt - dur) / 1.), 1)
        for p in range(5):
            vib = .005 * np.sin(2 * np.pi * (5 + .7 * s.r.random()) * tt + s.r.random() * 6) * np.minimum(1, tt / 2); ph = 2 * np.pi * np.cumsum(f * 2 ** (s.r.normal(0, 9) / 1200) * (1 + vib)) / SR; x = np.zeros(L)
            for k in range(1, min(22, int(5200 / f)) + 1):
                fk = f * k; a = sum(g * np.exp(-((fk - c) / w) ** 2) for c, w, g in ((650, 130, 1), (1080, 130, .55), (2650, 260, .16), (3300, 300, .08))) + .25 * (k == 1); x += a * np.sin(k * ph + s.r.random() * 6) / k ** .35
            s.put(x * env, t + s.r.random() * .08, (p - 2) * .35, send, .10 * v)
    def pluck(s, m, t, v=.4, pan=0., send=.6, d=1.3):
        f = hz(m); L = int(3 * SR); tt = np.arange(L) / SR; x = sum(np.sin(2 * np.pi * f * k * (1 + .0004 * k * k) * tt) * np.exp(-tt * (k ** .8) / d) / k ** 1.3 * (1 if k % 3 else .4) for k in range(1, 10) if f * k < 9000); s.put(x * np.minimum(1, tt / .002), t + s.r.normal(0, .006), pan, send, .17 * v)
    def glass(s, m, t, v=.3, pan=0.):
        f = hz(m); L = int(6 * SR); tt = np.arange(L) / SR; x = sum(a * np.sin(2 * np.pi * f * r * tt + r) * np.exp(-tt / d) for r, a, d in ((1, 1, 2.4), (2.01, .35, 1.5), (3.03, .13, .8), (5.1, .05, .3))); s.put(x * np.minimum(1, tt / .012), t, pan, .9, .13 * v)
    def sub(s, m, t, dur, v=.5): f = hz(m); L = int((dur + 1.5) * SR); tt = np.arange(L) / SR; s.put((np.sin(2 * np.pi * f * tt) + .25 * np.sin(4 * np.pi * f * tt) + .08 * np.sin(6 * np.pi * f * tt)) * np.minimum(1, tt / .9) * np.where(tt > dur, np.exp(-(tt - dur) / .45), 1), t, 0, .08, .20 * v)
    def drum(s, t, v=.5, f0=58, d=.5, pan=0.): L = int(2.2 * SR); tt = np.arange(L) / SR; ph = 2 * np.pi * np.cumsum(f0 * (1 + 1.1 * np.exp(-tt / .028))) / SR; x = np.sin(ph) * np.exp(-tt / d) + sosfilt(butter(2, [90, 1100], 'band', fs=SR, output='sos'), s.r.standard_normal(L)) * np.exp(-tt / .05) * .45; s.put(x * np.minimum(1, tt / .002), t, pan, .45, .5 * v)
    def swell(s, t, dur, v=.3, lo=300, hi=5000): L = int((dur + 1) * SR); tt = np.arange(L) / SR; e = np.where(tt < dur, (tt / dur) ** 2.6, np.exp(-(tt - dur) / .25)); s.put(sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), s.r.standard_normal(L)) * e, t, 0, .7, .12 * v)
    # one voice for each place
    def oud(s, m, t, dur=2., v=.4, pan=0., send=.5):  # short neck, plucked hard, a wooden body
        f = hz(m); L = int(2.6 * SR); tt = np.arange(L) / SR; x = sum(np.sin(2 * np.pi * f * k * (1 + .0002 * k * k) * tt + k) * np.exp(-tt * (1.1 + .55 * k)) * abs(np.sin(k * .55)) / k ** .7 for k in range(1, 22) if f * k < 7000); x = x + sosfilt(butter(2, [150, 900], 'band', fs=SR, output='sos'), s.r.standard_normal(L)) * np.exp(-tt / .012) * .5; s.put(x * np.minimum(1, tt / .0015), t + s.r.normal(0, .008), pan, send, .30 * v)
    def flute(s, m, t, dur, v=.4, pan=0., send=.7):
        f = hz(m); L = int((dur + .8) * SR); tt = np.arange(L) / SR; env = np.minimum(1, tt / .16) * np.where(tt > dur, np.exp(-(tt - dur) / .16), 1); vib = .005 * np.sin(2 * np.pi * 4.9 * tt) * np.clip((tt - .35) / .7, 0, 1); ph = 2 * np.pi * np.cumsum(f * (1 + vib)) / SR; x = np.sin(ph) + .22 * np.sin(2 * ph) + .08 * np.sin(3 * ph) + sosfilt(butter(2, [f * .9, min(9000, f * 2.6)], 'band', fs=SR, output='sos'), s.r.standard_normal(L)) * .16; s.put(x * env, t, pan, send, .42 * v)
    def horn(s, m, t, dur, v=.4, pan=0., send=.7):
        f = hz(m); L = int((dur + 1.4) * SR); tt = np.arange(L) / SR; env = np.minimum(1, tt / .22) ** 1.3 * np.where(tt > dur, np.exp(-(tt - dur) / .3), 1)
        for p in (-1, 0, 1): ph = 2 * np.pi * f * 2 ** (p * 4 / 1200) * tt + p; x = sum(np.sin(k * ph) * np.exp(-(k - 1) * (.95 - .45 * env * v)) for k in range(1, 12) if f * k < 5000); s.put(x * env, t + abs(p) * .03, pan + p * .15, send, .34 * v)
    def fiddle(s, m, t, dur, v=.4, pan=0., trem=0.):
        f = hz(m); L = int((dur + 1.) * SR); tt = np.arange(L) / SR; env = np.minimum(1, tt / .5) * np.where(tt > dur, np.exp(-(tt - dur) / .3), 1) * (1 - trem * (.5 + .5 * np.sin(2 * np.pi * 7.5 * tt))); ph = 2 * np.pi * np.cumsum(f * (1 + .006 * np.sin(2 * np.pi * 5.4 * tt) * np.clip(tt / 1.2, 0, 1))) / SR; x = sum(np.sin(k * ph + k * k) / k ** 1.1 * (1 + .8 * np.exp(-((f * k - 1100) / 500) ** 2)) for k in range(1, 16) if f * k < 8500); s.put(x * env, t, pan, .8, .30 * v)
    def bell(s, m, t, dur=2., v=.4, pan=0.):  # struck iron
        f = hz(m); L = int(5 * SR); tt = np.arange(L) / SR; x = sum(a * np.sin(2 * np.pi * f * q * tt + q) * np.exp(-tt / d) for q, a, d in ((1, 1, 1.6), (2.76, .55, .9), (5.4, .30, .45), (8.93, .16, .2))); s.put(x * np.minimum(1, tt / .001), t, pan, .7, .16 * v)
    # the lamp's own signal, short, short, long: the same three notes everywhere, each place with its own voice
    def lamp(s, voice, t, v=.4, up=0, k=1.):
        for q, (m, d) in enumerate(((69, .45), (69, .45), (74, 2.4))): voice(m + up, t + q * .55 * k, d * k, v)
    def out(s, name, loop=False, rev=3.4, wet=.55, level=.085, fade=None):
        L = int(rev * 1.9 * SR); tt = np.arange(L) / SR; ir = []
        for c in range(2): z = s.r.standard_normal(L); a = sosfilt(butter(1, 1600, fs=SR, output='sos'), z) * np.exp(-tt * 6.9 / rev) * 1.6 + sosfilt(butter(1, 1600, 'high', fs=SR, output='sos'), z) * np.exp(-tt * 6.9 / (rev * .45)) * .5; ir.append(a * np.minimum(1, tt / .022))
        w = np.column_stack([fftconvolve(s.wet[:, c], ir[c])[:s.n] for c in range(2)]); w = sosfilt(butter(2, 130, 'high', fs=SR, output='sos'), w, axis=0); y = s.dry + w * wet * .06; e = int(s.d * SR)
        if loop: tail = y[e:].copy(); y = y[:e].copy(); k = min(len(tail), e); y[:k] += tail[:k]; ov = int(2 * SR); y = np.vstack([y, y[:ov]])
        elif fade: k = int(fade * SR); y[-k:] *= np.linspace(1, 0, k)[:, None] ** 2
        act = np.sqrt((y ** 2).mean(1)); y *= level / np.sqrt(np.mean(y[act > .02 * act.max()] ** 2)); y = np.tanh(y * 1.15) / 1.15; y = np.clip(y, -.97, .97); sf.write(f'{O}/{name}.wav', y, SR); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{O}/{name}.wav', '-b:a', '112k', f'{O}/{name}.mp3'], check=True); os.remove(f'{O}/{name}.wav'); print(name, round(len(y) / SR, 1), 's', flush=True)
# theme in D minor / F major:  A  D' | E' F' E' C' | A ... answer  G A Bb | C' A F
TH = [(0, 'A4', 1.5), (1.5, 'D5', .5), (2, 'E5', 1), (3, 'F5', 1.5), (4.5, 'E5', .5), (5, 'C5', 1), (6, 'A4', 2), (8, 'G4', 1.5), (9.5, 'A4', .5), (10, 'Bb4', 1), (11, 'D5', 1), (12, 'C5', 1.5), (13.5, 'A4', .5), (14, 'F4', 2)]
TH2 = [(0, 'A4', 1.5), (1.5, 'D5', .5), (2, 'E5', 1), (3, 'F5', 1), (4, 'A5', 2), (6, 'G5', 1), (7, 'E5', 1), (8, 'F5', 1.5), (9.5, 'E5', .5), (10, 'D5', 1), (11, 'C5', 1), (12, 'D5', 4)]
CH = {'Dm': 'D2 A2 D3 F3 A3 E4', 'Bb': 'Bb1 F2 D3 F3 A3 D4', 'F': 'F2 C3 F3 A3 C4 G4', 'C': 'C2 G2 E3 G3 C4 D4', 'Gm': 'G1 D2 Bb2 D3 G3 A3', 'Am': 'A1 E2 A2 C3 E3 G3', 'F/A': 'A1 F2 C3 F3 A3 C4', 'C/E': 'E2 G2 C3 E3 G3 D4', 'Bbm9': 'Bb1 F2 C3 D3 F3 A3', 'A': 'A1 E2 A2 C#3 E3 A3', 'D': 'D2 A2 D3 F#3 A3 E4', 'G': 'G1 D2 G2 B2 D3 A3'}
ch = lambda k: [n(x) for x in CH[k].split()]
def title():
    s = Mix(16 * 4 * 60 / 66, 66, seed=3); b = s.b
    for i, k in enumerate(['Dm', 'Bb', 'F', 'C/E'] * 2 + ['Gm', 'Dm', 'Bb', 'C'] + ['Dm', 'Bb', 'F/A', 'C']):
        c = ch(k); t = i * 4 * b; s.sub(c[0], t, 4 * b, .5); [s.strings(m, t, 4 * b, .34, att=1.8, bright=.35) for m in c[1:5]]; [s.piano(c[j] + (12 if j < 2 else 0), t + q * b, 2, .22 + .05 * (q == 0)) for q, j in ((0, 1), (1, 3), (2, 4), (3, 5))]
    for r, th in ((0, TH), (4, TH), (12, TH2)): [s.piano(n(m), (r * 4 + t) * b, d * b * 1.2, .5) for t, m, d in th]
    for i in range(8): s.glass(n(['A5', 'E6', 'D6', 'G5'][i % 4]), (32 + i * 2 + 1) * b, .22, (-1) ** i * .5)
    s.out('title', True)
def prologue():
    s = Mix(43, 60, seed=5)
    for t, k in ((0, 'Dm'), (8, 'Bb'), (15, 'Gm'), (22, 'A'), (30, 'Bb'), (36, 'F')): c = ch(k); s.sub(c[0], t, 7.5, .7); [s.strings(m, t, 7, .32 + .012 * t, att=2.5, bright=.15 + t * .012) for m in c[1:4]]
    for t, m, d in ((3, 'A3', 3), (6, 'F3', 2), (8, 'D4', 4), (12, 'C4', 2.5), (15, 'Bb3', 4), (19, 'G3', 3), (22, 'C#4', 6)): s.strings(n(m), t, d, .9, att=.9, bright=.6, players=3)
    s.swell(4.5, 4.5, .9, 60, 900); s.drum(9, .8, 40, 1.2); [s.drum(9 + i * 1.6, .32, 44, .6) for i in range(1, 9)]; s.swell(24, 6, .5)
    for t, m in ((30.5, 'A4'), (32, 'D5'), (32.8, 'E5'), (34, 'F5'), (36, 'E5'), (37, 'C5'), (38.5, 'A4')): s.piano(n(m), t, 3, .42)
    s.out('prologue', fade=3)
def cave():  # under the rock, and under a voice: a drone, a few low notes, the lamp theme on a far piano. Ends open, on A, and the round door answers it
    s = Mix(68, 60, seed=71)
    for t, k, d in ((0, 'Dm', 15), (14, 'Dm', 9), (22, 'Bb', 8), (29, 'F', 8), (36, 'Gm', 8), (43, 'Dm', 7), (49, 'Bb', 6), (54, 'A', 13)): c = ch(k); s.sub(c[0], t, d, .26); [s.strings(m, t, d, .20, att=3, bright=.14) for m in c[1:4]]
    for t, m, v in ((3, 'D3', .16), (3.4, 'A3', .12), (7, 'E3', .11), (7.6, 'D3', .14), (11, 'A2', .15)): s.oud(n(m), t, 4, v, -.1, .9)
    for t, m, d in TH: s.piano(n(m) - 12, 15.5 + t * 1.05, d * 2, .24, .1, .95)
    for i, k in enumerate(['F', 'F', 'Gm', 'Gm', 'Dm', 'Dm', 'Bb', 'A']): c = ch(k); [s.piano(c[j], 32.5 + i * 3.5 + q * 1.75, 4, .13, -.2, .9) for q, j in enumerate((1, 3))]
    for t, m, d in TH2[:7]: s.piano(n(m) - 12, 41 + t * 2, d * 3, .20, .15, .95)
    s.out('cave', fade=5, rev=5., wet=.8, level=.045)
def launch():
    s = Mix(64 * 60 / 104, 104, seed=6); b = s.b
    for i, k in enumerate(['Dm', 'Dm', 'Bb', 'Bb', 'F', 'F', 'C', 'C', 'Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'A', 'A']):
        c = ch(k); t = i * 4 * b; g = .55 + .45 * i / 15; s.sub(c[0], t, 3.8 * b, .7); [s.strings(m, t, 3.8 * b, .30 * g, att=.5, bright=.6) for m in c[2:5]]
        for q in range(16): m = [c[2], c[4], c[3], c[4], c[5], c[4], c[3], c[4]][q % 8]; s.strings(m + 12 * (q % 8 == 4), t + q * b / 4, .09, (.5 + .35 * (q % 4 == 0)) * g, pan=(-1) ** q * .35, att=.02, bright=.8, players=2, send=.25)
        for q, v in ((0, .75), (1.5, .35), (2, .5), (3, .3), (3.5, .42)): s.drum(t + q * b, v * g, 52 if q else 46, .4, (q - 1.5) * .2)
    for r in (4, 12): [s.strings(n(m) - 12, (r * 4 + t) * b, d * b, 1.0, att=.18, bright=.9, players=4) for t, m, d in TH if r * 4 + t < 64]
    s.out('launch', True, 2.6, .45)
def dawn():
    s = Mix(38, 60, seed=7); s.swell(0, 2.6, .7)
    for t, k, d in ((2.6, 'F', 7), (9.6, 'C/E', 5), (14.6, 'Dm', 6), (20.6, 'Bb', 6), (26.6, 'F', 10)): c = ch(k); s.sub(c[0], t, d, .8); [s.strings(m, t, d, .55, att=1.0, bright=.8) for m in c[1:]]; [s.choir(m + 12, t, d, .45) for m in c[2:5]]
    for t, m, d in ((2.6, 'A4', 1.8), (4.4, 'D5', .8), (5.2, 'E5', 1.2), (6.4, 'F5', 2), (8.4, 'E5', 1), (9.6, 'C5', 2), (12, 'D5', 2.4), (14.6, 'F5', 2), (16.6, 'A5', 3.6), (20.6, 'G5', 2), (22.6, 'F5', 3), (26.6, 'C5', 8)): s.strings(n(m), t, d, 1.0, att=.35, bright=1.1); s.piano(n(m), t, d, .5)
    s.drum(2.6, .8, 42, 1.3); s.out('dawn', fade=5, rev=4.4)
def orbit():
    s = Mix(24 * 3 * 60 / 72, 72, seed=8); b = s.b
    for i, k in enumerate(['F', 'C/E', 'Dm', 'Bb', 'F/A', 'Gm', 'Bb', 'C'] * 3):
        c = ch(k); t = i * 3 * b; s.sub(c[0], t, 3 * b, .35); [s.strings(m + 12, t, 3 * b, .24, att=1.6, bright=.3) for m in c[2:5]]
        for q, j in enumerate((1, 3, 5, 4, 5, 3)): s.pluck(c[j] + 12, t + q * b / 2, .36 + .12 * (q == 0), (-1) ** q * .45)
        if i >= 8: s.glass(c[4] + 24, t + b * 1.5, .3, (-1) ** i * .6)
    for t, m, d in ((24, 'C5', 2), (26, 'F5', 1), (27, 'G5', 2), (29, 'E5', 1), (30, 'F5', 3), (33, 'D5', 3), (36, 'C5', 2), (38, 'A5', 1), (39, 'G5', 2), (41, 'D5', 1), (42, 'F5', 3), (45, 'E5', 3), (48, 'C5', 2), (50, 'F5', 1), (51, 'G5', 2), (53, 'E5', 1), (54, 'A5', 3), (57, 'F5', 3)): s.piano(n(m), t * b, d * b, .4)
    s.out('orbit', True, 4.2, .6)
def crossing():
    s = Mix(16 * 4 * 60 / 76, 76, seed=9); b = s.b
    for i, k in enumerate(['Bb', 'F/A', 'Gm', 'Dm', 'Bb', 'F', 'C/E', 'C'] * 2):
        c = ch(k); t = i * 4 * b; s.sub(c[0], t, 4 * b, .45); [s.strings(m, t, 4 * b, .32, att=1.5, bright=.4) for m in c[1:4]]
        for q in range(8): s.piano([c[1], c[3], c[4], c[5], c[4] + 12, c[5], c[4], c[3]][q] + (12 if q < 2 else 0), t + q * b / 2, 1.2, .26 + .06 * (q == 0), send=.6)
    [s.strings(n(m), (32 + t) * b, d * b, .75, att=.5, bright=.5, players=4) for t, m, d in TH]; [s.strings(n(m), (48 + t) * b, d * b, .8, att=.5, bright=.6, players=4) for t, m, d in TH2]; s.out('crossing', True, 3.8)
def descent():
    s = Mix(48 * 60 / 84, 84, seed=10); b = s.b
    for i, k in enumerate(['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'Am', 'Am', 'Dm', 'Bb', 'Gm', 'A']):
        c = ch(k); t = i * 4 * b; s.sub(c[0], t, 4 * b, .8); s.strings(c[2], t, 4 * b, .5, att=1.2, bright=.25); s.strings(c[3], t, 4 * b, .4, att=1.8, bright=.2)
        for q in range(8): s.pluck(c[[0, 2, 1, 2, 0, 2, 3, 2][q]] + 12, t + q * b / 2, .42 if q % 4 == 0 else .24, (-1) ** q * .3, .35, .5)
        s.drum(t, .45, 44, .7); s.drum(t + 2.5 * b, .22, 48, .4)
        if i % 2: s.glass(n('A5') if k != 'Bb' else n('F5'), t + 3 * b, .2, .5)
    s.out('descent', True, 3.)
def moon():
    s = Mix(80, 60, seed=11)
    for i, k in enumerate(['Dm', 'Bbm9', 'F', 'C/E', 'Gm', 'Dm', 'Bbm9', 'Am']): c = ch(k); t = i * 10; s.sub(c[0], t, 9.5, .5); [s.strings(m, t, 9, .26, att=3.5, bright=.12) for m in c[1:4]]; [s.piano(m, t + a, 4, v, send=.9) for a, m, v in ((.3, c[4] + 12, .34), (2.9, c[5], .26), (5.6, c[3] + 12, .24))]
    for t, m in ((21, 'A4'), (23, 'D5'), (24, 'E5'), (26, 'F5'), (61, 'A4'), (63, 'D5'), (64, 'E5'), (66.5, 'C5')): s.piano(n(m), t, 4, .36, send=1.)
    for i in range(9): s.glass(n(['A5', 'D6', 'E6', 'G5', 'C6'][i % 5]), 6 + i * 8.3, .16, (-1) ** i * .7)
    s.out('moon', True, 5.5, .8, .06)
def bloom():
    s = Mix(74, 72, seed=12); b = s.b; seq = ['Bb', 'F/A', 'Gm', 'C', 'F', 'C/E', 'Dm', 'Bb', 'F', 'C/E', 'Dm', 'Bb', 'F/A', 'Gm', 'Bb', 'C', 'F', 'F']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 4 * b; g = min(1, .28 + i * .07) if i < 15 else .75; s.sub(c[0], t, 4 * b, .7 * g + .1); [s.strings(m, t, 4 * b, .62 * g, att=.9, bright=.3 + .7 * g) for m in c[1:]]
        if i >= 4: [s.choir(m + 12, t, 4 * b, .6 * g) for m in c[2:5]]
        for q in range(8): s.pluck([c[1], c[3], c[4], c[5], c[3] + 12, c[5], c[4], c[3]][q] + 12, t + q * b / 2, .38 * g + .1, (-1) ** q * .5)
        if 8 <= i < 16: s.drum(t, .55, 44, .9); s.drum(t + 2 * b, .3, 50, .5)
    for r, th in ((0, [(8, 'C5', 2), (10, 'D5', 2), (12, 'E5', 4)]), (4, TH), (8, TH2), (12, TH)):
        for t, m, d in th: s.piano(n(m), (r * 4 + t) * b, d * b, .5); (r >= 8) and s.strings(n(m) + (12 if r == 12 else 0), (r * 4 + t) * b, d * b, 1.05, att=.3, bright=1.1)
    s.piano(n('F5'), 64 * b, 6, .5); s.piano(n('C6'), 66 * b, 6, .35); s.out('bloom', fade=5, rev=4.6)
def finale():
    s = Mix(78, 63, seed=13); b = s.b; seq = ['Dm', 'Bb', 'F', 'C/E', 'Bb', 'F/A', 'Gm', 'C', 'F', 'C/E', 'Dm', 'Bb', 'F/A', 'Bb', 'C', 'F', 'Dm', 'Dm', 'Bbm9']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 4 * b; g = [.3, .3, .35, .4, .5, .6, .7, .8, .95, 1, 1, .95, .85, .7, .6, .5, .35, .3, .25][i]; s.sub(c[0], t, 4 * b, .6 * g + .15); [s.strings(m, t, 4 * b, .6 * g, att=1.2, bright=.25 + .6 * g) for m in c[1:5]]; 7 <= i < 13 and [s.choir(m + 12, t, 4 * b, .5 * g) for m in c[2:5]]; [s.piano(c[j] + 12, t + q * b, 2, .26) for q, j in ((0, 1), (1, 3), (2, 4), (3, 5))]
    for r, th in ((0, TH), (4, TH), (8, TH2)): [(s.piano(n(m), (r * 4 + t) * b, d * b * 1.2, .5), r >= 8 and s.strings(n(m), (r * 4 + t) * b, d * b, .9, att=.35, bright=.9)) for t, m, d in th]
    for t, m in ((64, 'A4'), (66, 'D5'), (68, 'E5'), (71, 'A5')): s.piano(n(m), t * b, 5, .4)
    s.out('finale', fade=6, rev=4.6)
def dust():  # Mars in the storm: low drones, a slow heartbeat, a plucked figure that keeps losing its way
    s = Mix(84, 66, seed=21); b = s.b; seq = ['Dm', 'Dm', 'Bbm9', 'Dm', 'Gm', 'Dm', 'Bbm9', 'Am']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 10.4; s.sub(c[0], t, 10, .62); [s.strings(m - 12, t, 9.6, .34, att=3, bright=.10) for m in c[1:4]]; s.drum(t, .42, 40, 1.2); s.drum(t + b * 1.4, .22, 38, 1.); s.swell(t + 5, 5, .10, 200, 1600)
        for q in range(7): (q * 3 + i) % 4 and s.pluck([c[1], c[3], c[4], c[2], c[5], c[3], c[1]][q], t + q * b * 1.5, .24, (-1) ** q * .6, send=.9)
    [s.lamp(s.oud, i * 10.4 + 4.2, .5, -12) for i in (1, 5)]
    for i, m in ((3, 'D3'), (3.5, 'E3'), (3.8, 'F3'), (4.4, 'E3'), (6.2, 'A3'), (6.5, 'G3'), (6.9, 'F3'), (7.3, 'E3')): s.oud(n(m), i * 10.4, 2, .42, -.2)
    s.out('dust', True, 5., .75, .06)
def candor():  # the door opens: warm strings, the lamp theme on the piano
    s = Mix(82, 66, seed=22); b = s.b; seq = ['Bb', 'F/A', 'Gm', 'C', 'F', 'C/E', 'Dm', 'Bb', 'F/A', 'Gm', 'Bb', 'C', 'F', 'C/E', 'Dm', 'Bb', 'F', 'F', 'Dm', 'Bb', 'F', 'F']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 4 * b; g = min(.75, .3 + i * .05); s.sub(c[0], t, 4 * b, .5); [s.strings(m, t, 4 * b, .52 * g, att=1.4, bright=.2 + .4 * g) for m in c[1:5]]; [s.pluck(c[j] + 12, t + q * b, .26, (-1) ** q * .5) for q, j in ((0, 1), (1, 3), (2, 4), (3, 5))]
    for r, th in ((4, TH), (12, TH2)): [s.piano(n(m), (r * 4 + t) * b, d * b * 1.2, .42) for t, m, d in th]
    [s.lamp(s.oud, i * 4 * b + b, .42) for i in (0, 6, 13, 18)]
    s.out('candor', True, 4.6, .65, .07)
def bluesun():  # blue sunset
    s = Mix(38, 60, seed=23); b = s.b; seq = ['Bbm9', 'F/A', 'Gm', 'Bb', 'F', 'C/E', 'Bb', 'F', 'F']
    for i, k in enumerate(seq): c = ch(k); t = i * 4 * b; g = [.4, .5, .6, .75, .9, .9, .7, .5, .3][i]; s.sub(c[0], t, 4 * b, .6 * g + .1); [s.strings(m, t, 4 * b, .6 * g, att=1.6, bright=.2 + .6 * g) for m in c[1:5]]; [s.choir(m + 12, t, 4 * b, .42 * g) for m in c[2:4]]; [s.glass(c[j] + 24, t + q * b, .10, (-1) ** q * .7) for q, j in ((1, 3), (3, 4))]
    [s.piano(n(m), (8 + t) * b, d * b * 1.3, .5) for t, m, d in TH]
    s.out('bluesun', fade=6, rev=5.)
def forge():  # Mercury: slow iron pulse, heat shimmer, a figure that climbs from shade to shade
    s = Mix(80, 72, seed=24); b = s.b; seq = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'F/A', 'Gm', 'Am']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 12 * b; s.sub(c[0], t, 12 * b * .95, .6); [s.strings(m - 12 * (j == 0), t, 11.5 * b, .30, att=2.2, bright=.16) for j, m in enumerate(c[1:4])]
        for q in range(12): s.drum(t + q * b, .30 if q % 4 == 0 else .10, 46 if q % 4 == 0 else 62, .5); q % 3 != 2 and s.pluck([c[1], c[2], c[3], c[4], c[3], c[2]][q % 6] + (12 if q > 7 else 0), t + q * b, .20, (-1) ** q * .5, send=.7)
        s.glass(c[4] + 24, t + 6 * b, .07, .6); s.swell(t + 8 * b, 4 * b, .08, 300, 2200)
    [s.lamp(s.bell, i * 12 * b + 4 * b, .42) for i in (1, 4)]
    for i in range(8): [s.bell(ch(seq[i])[1] + 12, (i * 12 + q) * b, 1, .20 + .12 * (q == 0), .5) for q in (0, 3, 6, 10)]
    s.out('forge', True, 4.4, .7, .05)
def corona():  # the Sun up close: a huge quiet chord that never stands still
    s = Mix(34, 60, seed=25); b = s.b; seq = ['Dm', 'Bbm9', 'F/A', 'Gm', 'Bb', 'C', 'F', 'F']
    for i, k in enumerate(seq): c = ch(k); t = i * 4 * b; g = [.35, .5, .6, .7, .9, 1., .8, .4][i]; s.sub(c[0], t, 4 * b, .7 * g + .1); [s.strings(m, t, 4 * b, .62 * g, att=1.4, bright=.2 + .7 * g) for m in c[1:5]]; [s.choir(m + 12, t, 4 * b, .5 * g) for m in c[1:4]]; s.drum(t, .5 * g, 36, 1.8)
    s.out('corona', fade=5, rev=5.)
def veil():  # Venus from above: warm, floating, a slow waltz that never lands
    s = Mix(84, 76, seed=26); b = s.b; seq = ['F', 'Dm', 'Bbm9', 'C', 'F/A', 'Gm', 'Bb', 'C']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 12 * b; s.sub(c[0], t, 12 * b * .95, .42); [s.strings(m, t, 12 * b, .34, att=2.6, bright=.34) for m in c[1:4]]; s.choir(c[3] + 12, t + 3 * b, 9 * b, .22)
        for q in range(12): q % 3 == 0 and s.pluck(c[1 + q // 3 % 3], t + q * b, .22, -.4, send=.8); q % 3 and s.pluck(c[2 + (q % 3)] + 12, t + q * b, .13, .45, send=.9)
        s.glass(c[4] + 12, t + 1.5 * b, .10, .3); s.glass(c[3] + 12, t + 7.5 * b, .09, -.3); s.swell(t + 6 * b, 6 * b, .10, 250, 1500)
    [s.lamp(s.flute, i * 12 * b + 3 * b, .50, 12 * (i == 6)) for i in (0, 2, 6)]
    s.out('veil', True, 4.6, .6, .04)
def deep():  # the bottom of an ocean of air: pressure, very low, one bell from the city
    s = Mix(80, 54, seed=27); b = s.b; seq = ['Dm', 'Bbm9', 'Gm', 'Am', 'Dm', 'Bb', 'Gm', 'Am']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 8 * b; s.sub(c[0], t, 8 * b, .85); [s.strings(m - 12, t, 8 * b, .40, att=3., bright=.08) for m in c[1:4]]; s.drum(t, .55, 34, 2.6); s.drum(t + 4.5 * b, .28, 36, 2.2); s.glass(c[2] + 12, t + 2 * b, .16, .1); s.glass(c[1] + 12, t + 5 * b, .10, -.2); s.swell(t + 3 * b, 5 * b, .16, 90, 420)
    [s.lamp(s.bell, i * 8 * b + 2.6 * b, .50, -12, 1.5) for i in (1, 5)]
    s.out('deep', True, 5.2, .75, .05)
def storms():  # Jupiter: heavy brass weight, a turning wheel underneath
    s = Mix(84, 88, seed=28); b = s.b; seq = ['Dm', 'Bb', 'Gm', 'Am', 'Dm', 'F', 'Bb', 'C']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 14 * b; s.sub(c[0], t, 14 * b * .97, .9); [s.strings(m, t, 13 * b, .30, att=1.6, bright=.7) for m in c[0:3]]; [s.strings(m, t, 14 * b, .30, att=2.2, bright=.3) for m in c[2:5]]
        for q in range(14): s.drum(t + q * b, [.62, .14, .28, .14, .40, .16, .24][q % 7], [36, 55, 43, 55, 38, 55, 43][q % 7], 1.1 if q % 7 == 0 else .5); s.pluck(c[[1, 3, 4, 2, 3, 4, 3][q % 7]], t + q * b, .15, (-1) ** q * .5, send=.6)
        s.choir(c[4] + 12, t + 7 * b, 7 * b, .20); s.swell(t + 9 * b, 5 * b, .16, 160, 1400)
    [s.lamp(s.horn, i * 14 * b + 7 * b, .62, -12, 1.3) for i in (0, 4, 6)]
    for i in range(8): s.horn(ch(seq[i])[2], i * 14 * b, 4 * b, .5, -.3); s.horn(ch(seq[i])[1], i * 14 * b + 3.5 * b, 3.5 * b, .5, .3)
    s.out('storms', True, 4.6, .55, .05)
def under():  # Europa: nearly nothing. Drops, a held breath
    s = Mix(88, 48, seed=29); b = s.b; seq = ['Dm', 'Bbm9', 'F/A', 'Gm', 'Dm', 'Bb', 'Gm', 'C']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 8.5 * b; s.sub(c[0], t, 8 * b, .5); [s.strings(m, t, 8.5 * b, .20, att=3.6, bright=.10) for m in c[1:4]]; s.choir(c[2] + 12, t + 2 * b, 6 * b, .14)
        for q, g in ((0, .14), (.5, .12), (1, .16)): s.glass(c[4] + 12 + (5 if q == 1 else 0), t + (3 + q) * b, g, .4 - q * .7)
        s.glass(c[3] + 24, t + 6.4 * b, .06, -.6)
    s.out('under', True, 6., .85, .05)
def answer():  # they answer: the three notes spread through the whole sea
    s = Mix(62, 60, seed=30); b = s.b; seq = ['Dm', 'Bbm9', 'F', 'C', 'Dm', 'Bb', 'F/A', 'C', 'F', 'Bb', 'F', 'F', 'F']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 4.4 * b; g = min(1., .25 + i * .11) * (1 if i < 11 else .55); s.sub(c[0], t, 4.4 * b, .6 * g + .1); [s.strings(m, t, 4.4 * b, .55 * g, att=1.2, bright=.2 + .6 * g) for m in c[1:5]]; [s.choir(m + 12, t, 4.4 * b, .40 * g) for m in c[2:5]]
        for r in range(2):
            for q, h in ((0, 0), (.5, 0), (1, 7)): s.glass(c[3 + r % 2] + 12 + h, t + (r * 2.2 + q) * b, .20 * g + .05, (-1) ** r * .6 * (1 - q))
        s.pluck(c[1], t, .25 * g, 0, send=.8); i > 3 and s.drum(t, .5 * g, 36, 1.8)
    s.out('answer', fade=6, rev=5.)
def rings():  # Saturn: a slow waltz made of ice
    s = Mix(96, 92, seed=31); b = s.b; seq = ['F', 'C', 'Dm', 'Bb', 'F/A', 'Gm', 'Bb', 'C', 'Dm', 'Am', 'Bb', 'F', 'Gm', 'Dm', 'Bb', 'C']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 9 * b; s.sub(c[0], t, 9 * b * .97, .5); [s.strings(m, t, 9 * b, .24 + .06 * (i % 8 > 3), att=2.2, bright=.5) for m in c[1:5]]; i % 4 > 1 and s.choir(c[3] + 12, t, 9 * b, .20)
        for q in range(9): q % 3 and s.pluck(c[2 + q % 3] + 12, t + q * b, .13, (-1) ** q * .5, send=.7)
        for q, n in enumerate([4, 3, 2, 4, 3, 1][:4 + i % 3]): s.glass(c[n] + (24 if q % 2 else 12), t + (q * 1.5) * b, .10, .6 - q * .24)
    [s.lamp(s.glass, i * 9 * b + 4 * b, .34, 12) for i in (2, 8, 14)]
    s.out('rings', True, 5., .7, .06)
def glide():  # Titan: long wings, thick air
    s = Mix(98, 66, seed=32); b = s.b; seq = ['F', 'Gm', 'Dm', 'Bb', 'F/A', 'C', 'Dm', 'Bb', 'Gm', 'Am', 'Bb', 'C']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 9 * b; s.sub(c[0], t, 9 * b * .97, .6); [s.strings(m, t, 9 * b, .30, att=2.6, bright=.35) for m in c[1:5]]; i % 3 == 1 and s.choir(c[2] + 12, t, 9 * b, .22)
        for q, (n, o) in enumerate([(1, 0), (2, 0), (4, 0), (3, 12), (2, 12), (4, 0)]): s.piano(c[n] + o, t + q * 1.5 * b, 4, .20 + .05 * (q % 3 == 0), (q - 3) * .16)
    [s.lamp(s.flute, i * 9 * b + 3 * b, .46) for i in (2, 6, 8)]
    s.out('glide', True, 5., .65, .065)
MAJ, MIN = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17], [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17]
def tune(name, bpm, notes, chords, bars, bt, up, scale, lead, back):  # a small song from an old record: melody (scale step from D or F, beats) over plain chords. Each has its own band: lead plays the melody, back one bar of chords
    tot = bars * bt * 60 / bpm; s = Mix(tot * 2 + 1, bpm, seed=len(name)); b = s.b; base = (65 if scale is MAJ else 62) + up
    for r in range(2):
        for i in range(bars): back(s, [m + up for m in ch(chords[i % len(chords)])], r * tot + i * bt * b, b, r, i)
        t = r * tot
        for k, d in notes: lead(s, base + scale[k], t, d * b, r); t += d * b
    s.out(name, True, 2.4, .32, .07)
# a music box, alone in a quiet room
def box_lead(s, m, t, d, r): s.glass(m + 12, t, .62, .1); s.pluck(m + 24, t, .30, .1, .5, .7); r and s.choir(m, t, d, .16)
def box_back(s, c, t, b, r, i): [s.pluck(m + 12, t + q * .5 * b, .20, (-1) ** q * .3, .6, .9) for q, m in enumerate([c[1], c[2], c[3], c[4], c[3], c[2]])]
# a fiddle and a small dance band: one low step, two light ones
def ball_lead(s, m, t, d, r): s.fiddle(m, t, d * .94, .46, .15); r and s.fiddle(m - 12, t, d * .94, .20, -.35)
def ball_back(s, c, t, b, r, i): low = c[0] if c[0] > 34 else c[0] + 12; s.pluck(low, t, .95, -.2, .3, .8); s.sub(low, t, b * .8, .35); [s.piano(m + 12, t + q * b, .5, .26, -.3, .3) for q in (1, 2) for m in c[2:5]]
# rowers: a drum for the stroke, an oud, low voices that join in the second time
def oar_lead(s, m, t, d, r): s.oud(m, t, d, .62, .1); s.horn(m - 12, t, d * .9, .10 + .16 * r, -.2); r and [s.choir(m - k, t, d, .42) for k in (12, 24)]
def oar_back(s, c, t, b, r, i): s.drum(t, .62, 50, .6); s.drum(t + 2 * b, .34, 62, .35, .2); s.drum(t + 3.5 * b, .16, 90, .15, -.2); s.sub(c[0], t, 3.6 * b, .5); [s.oud(m, t + q * b, 1, .20, -.35) for q, m in ((1, c[2]), (1.5, c[3]), (3, c[2]))]
def lullaby(): tune('lullaby', 66, [(4, 1.5), (2, .5), (2, 1), (4, 1.5), (2, .5), (2, 1), (4, 1), (7, 1), (6, 1), (5, 2), (4, 1), (1, 1.5), (2, .5), (3, 1), (1, 1.5), (2, .5), (3, 1), (1, 1), (3, 1), (2, 1), (0, 3), (5, 1.5), (5, .5), (6, 1), (7, 2), (5, 1), (4, 1.5), (3, .5), (2, 1), (4, 3), (1, 1.5), (3, .5), (5, 1), (4, 2), (2, 1), (1, 1), (2, 1), (1, 1), (0, 3)], ['F', 'F', 'Dm', 'Bb', 'Gm', 'Gm', 'C', 'F', 'Bb', 'Dm', 'F/A', 'C', 'Gm', 'F', 'C', 'F'], 16, 3, 0, MAJ, box_lead, box_back)
def waltz(): tune('waltz', 108, [(2, 3), (4, 2), (7, 1), (6, 3), (4, 3), (3, 3), (5, 2), (8, 1), (7, 3), (5, 3), (9, 2), (8, 1), (7, 2), (5, 1), (6, 2), (5, 1), (4, 3), (3, 2), (2, 1), (1, 2), (4, 1), (0, 6), (2, 3), (4, 2), (7, 1), (9, 3), (8, 3), (7, 3), (5, 2), (3, 1), (4, 6), (3, 2), (5, 1), (4, 2), (2, 1), (1, 2), (2, 1), (1, 3), (0, 6)], ['F', 'Dm', 'C', 'C', 'Bb', 'Gm', 'Dm', 'Bb', 'F', 'Bb', 'C', 'F/A', 'Bb', 'C', 'F', 'F', 'F', 'Dm', 'F', 'C', 'Bb', 'Gm', 'F', 'F', 'Bb', 'F/A', 'Gm', 'C', 'F', 'F'], 30, 3, 2, MAJ, ball_lead, ball_back)
def rowing(): tune('rowing', 76, [(0, 1.5), (2, .5), (4, 2), (5, 1.5), (4, .5), (2, 2), (1, 1.5), (2, .5), (3, 1), (1, 1), (0, 4), (4, 1.5), (5, .5), (7, 2), (6, 1), (5, 1), (4, 2), (5, 1.5), (4, .5), (3, 1), (2, 1), (1, 4), (7, 1.5), (7, .5), (5, 1), (4, 1), (5, 1.5), (4, .5), (2, 2), (3, 1), (4, 1), (5, 1), (3, 1), (4, 4), (0, 1.5), (2, .5), (4, 2), (3, 1), (1, 1), (0, 2), (0, 4)], ['Dm', 'Gm', 'Gm', 'Dm', 'Bb', 'Dm', 'Gm', 'Am', 'Bb', 'Gm', 'Gm', 'Dm', 'Dm', 'Am', 'Dm'], 15, 4, -2, MIN, oar_lead, oar_back)
def cliff():  # Miranda: a long, long way down. High and thin, the floor far below
    s = Mix(94, 60, seed=33); b = s.b; seq = ['Dm', 'Bbm9', 'Gm', 'Dm', 'Am', 'Bbm9', 'Gm', 'A']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 11.5 * b; x = i / 7; s.sub(c[0], t, 11 * b, .28 + .5 * x); [s.strings(m + 12, t, 11.5 * b, .045 + .13 * x, att=3.4 - 2 * x, bright=.18 + .40 * x) for m in c[2:5]]; s.choir(c[3] + 12, t + 3 * b, 8 * b, .03 + .10 * x)
        for q in range(6): s.pluck(c[4 - q % 4] + 12 - (q // 4) * 12, t + q * 1.75 * b, .07 + .15 * x, .7 - q * .28, send=.9)
        s.glass(c[2] + 24, t + 5.5 * b, .08, .5); s.glass(c[1] + 24, t + 8.5 * b, .06, -.5)
    [s.lamp(s.horn, i * 11.5 * b + 4 * b, g, 0, 1.3) for i, g in ((0, .07), (3, .11), (6, .17))]
    # one long pull from the edge to the floor: the pulse closes in and the low half step leans harder, once, over the whole fall
    q = 0.
    while q < 90: x = q / 90; s.drum(q * b, .30 + .5 * x, 66, .32); s.drum((q + .28) * b, .14 + .32 * x, 60, .26); q += 2.4 - 1.5 * x
    for i, k in enumerate(seq):
        c = ch(k); t = i * 11.5 * b; x = i / 7; s.fiddle(c[3] + 12, t + b, 10 * b, .06 + .10 * x, .35, .6); s.strings(c[0] + 1, t + 8 * b, 3.4 * b, .16 + .34 * x, att=1.6, bright=.15 + .2 * x)
    s.swell(60 * b, 30 * b, .22, 160, 1700)
    s.out('cliff', True, 6., .75, .055)
def geyser():  # Triton: quick, cold, bright
    s = Mix(90, 104, seed=34); b = s.b; seq = ['Dm', 'Dm', 'Bb', 'F', 'Gm', 'Gm', 'C', 'Am', 'Dm', 'F', 'Bb', 'C', 'Gm', 'Bb', 'C', 'C', 'Dm', 'Bb', 'F']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 8 * b; s.sub(c[0], t, 8 * b * .95, .6); [s.strings(m, t, 8 * b, .26, att=1.2, bright=.6) for m in c[1:5]]
        for q in range(16): s.pluck(c[[1, 3, 4, 3, 2, 4, 3, 4][q % 8]] + (12 if q % 8 in (2, 5) else 0), t + q * .5 * b, .15 + .06 * (q % 4 == 0), (-1) ** q * .5, send=.5)
        for q in range(0, 8, 2): s.drum(t + q * b, .34 if q % 4 == 0 else .2, 46, .5)
        i % 2 and s.glass(c[4] + 12, t + 3 * b, .14, .4); i % 4 == 3 and s.swell(t + 5 * b, 3 * b, .14, 300, 3000)
    [s.lamp(s.bell, i * 8 * b + 2 * b, .34, 12, .8) for i in (1, 8, 16)]
    s.out('geyser', True, 4., .5, .06)
def far():  # Neptune and the listening place: almost nothing, very wide
    s = Mix(108, 54, seed=35); b = s.b; seq = ['Dm', 'Bb', 'F', 'Am', 'Gm', 'Dm', 'Bb', 'C']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 12 * b; s.sub(c[0], t, 12 * b, .6); [s.strings(m, t, 12 * b, .24, att=4, bright=.28) for m in c[1:4]]; s.choir(c[2] + 12, t + 2 * b, 10 * b, .16)
        for q, (n, o) in enumerate([(4, 0), (3, 12), (2, 12)]): s.piano(c[n] + o, t + (1 + q * 3.5) * b, 6, .24 - q * .04, (q - 1) * .3)
        i % 2 and s.glass(c[3] + 24, t + 6 * b, .07, .5)
    [s.lamp(s.horn, i * 12 * b + 5 * b, .40, 0, 1.6) for i in (0, 5)]
    s.out('far', True, 7., .8, .055)
def build():  # the shield: work, done well
    s = Mix(100, 84, seed=36); b = s.b; seq = ['F', 'C', 'Dm', 'Bb', 'F/A', 'Gm', 'C', 'F', 'Dm', 'Am', 'Bb', 'C', 'F', 'Bb', 'Gm', 'C', 'F']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 8 * b; s.sub(c[0], t, 8 * b * .95, .55); [s.strings(m, t, 8 * b, .24, att=1.8, bright=.4) for m in c[1:5]]
        for q in range(8): s.pluck(c[[1, 2, 4, 2, 3, 2, 4, 3][q]] + (12 if q == 4 else 0), t + q * b, .17, (-1) ** q * .4, send=.6)
        i % 2 == 0 and s.piano(c[4] + 12, t + 2 * b, 5, .24, .2); i > 7 and s.choir(c[2] + 12, t, 8 * b, .16)
    s.out('build', True, 4.5, .55, .06)
def storm():  # the front arrives
    s = Mix(88, 120, seed=37); b = s.b; seq = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'F', 'Gm', 'Am', 'Bb', 'Bb', 'C', 'C', 'Dm', 'F', 'Bb', 'C', 'Gm', 'Bb', 'C', 'Am', 'Dm', 'Dm']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 8 * b; s.sub(c[0], t, 8 * b * .95, .75); [s.strings(m, t, 8 * b, .32, att=.7, bright=.7) for m in c[1:5]]; s.choir(c[3] + 12, t, 8 * b, .24)
        for q in range(16): s.strings(c[[1, 2, 3, 2][q % 4]], t + q * .5 * b, .42 * b, .20, (-1) ** q * .3, att=.02, bright=.8)
        for q, a in enumerate([.6, .22, .3, .5, .22, .45, .25, .3]): s.drum(t + q * b, a, 42, .8, (-1) ** q * .25)
        i % 4 == 3 and s.swell(t + 4 * b, 4 * b, .22, 200, 4000)
    s.out('storm', True, 3.6, .42, .07)
def aurora():  # it goes round
    s = Mix(98, 60, seed=38); b = s.b; seq = ['F', 'C', 'Bb', 'F/A', 'Gm', 'Dm', 'Bb', 'C', 'F']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 10 * b; s.sub(c[0], t, 10 * b, .6); [s.strings(m + 12, t, 10 * b, .26, att=3, bright=.5) for m in c[1:5]]; [s.choir(m + 12, t, 10 * b, .22) for m in c[2:4]]
        for q in range(5): s.glass(c[1 + q % 4] + 24, t + (1 + q * 1.8) * b, .10, (q - 2) * .3)
        s.piano(c[4], t + 2 * b, 6, .26); s.piano(c[3] + 12, t + 5 * b, 6, .22)
    s.out('aurora', True, 6.5, .75, .06)
def goodbye():  # the ring at work, and home no bigger than a lamp
    s = Mix(104, 58, seed=39); b = s.b; seq = ['F', 'Dm', 'Bb', 'C', 'F/A', 'Bb', 'Gm', 'C', 'F']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 11 * b; s.sub(c[0], t, 11 * b, .5); [s.strings(m, t, 11 * b, .22, att=3, bright=.3) for m in c[1:4]]
        for q, (n, o, d) in enumerate([(3, 12, 0), (4, 12, 2), (2, 12, 3), (3, 0, 5), (1, 12, 7.5)]): s.piano(c[n] + o, t + d * b, 6, .32 - q * .03, (q - 2) * .15)
        i % 3 == 2 and s.choir(c[2] + 12, t, 11 * b, .16)
    s.out('goodbye', True, 5.5, .6, .06)
def starbow():  # almost as fast as light
    s = Mix(98, 112, seed=40); b = s.b; seq = ['Dm', 'Bb', 'F', 'C', 'Gm', 'Bb', 'F/A', 'C', 'Dm', 'F', 'Bb', 'Gm', 'C', 'C', 'Dm', 'Bb', 'F', 'C', 'Gm', 'Bb', 'C', 'F']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 8 * b; s.sub(c[0], t, 8 * b * .95, .6); [s.strings(m + 12, t, 8 * b, .24, att=1, bright=.7) for m in c[1:5]]; s.choir(c[3] + 12, t, 8 * b, .2)
        for q in range(16): s.pluck(c[1 + [0, 2, 1, 3, 2, 3, 1, 2][q % 8]] + 12 * (1 + (q % 4 == 3)), t + q * .5 * b, .18, (-1) ** q * .6, send=.7)
        for q in range(4): s.drum(t + q * 2 * b, .52 if q % 2 == 0 else .30, 44, .7)
        s.glass(c[4] + 24, t + 6 * b, .09, .4); i % 4 == 3 and s.swell(t + 4 * b, 4 * b, .16, 400, 6000)
    s.out('starbow', True, 5., .6, .062)
def hole():  # four million Suns, squeezed into the dark
    s = Mix(104, 50, seed=41); b = s.b; seq = ['Dm', 'Dm', 'Bbm9', 'Bbm9', 'Gm', 'Am', 'Bb', 'Dm']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 10 * b; s.sub(c[0] - 12 if c[0] > 40 else c[0], t, 10 * b, .85); [s.strings(m, t, 10 * b, .30, att=3.4, bright=.25) for m in c[0:4]]; [s.choir(m, t + b, 9 * b, .26) for m in c[1:4]]
        s.drum(t, .5, 34, 1.6); s.drum(t + 5 * b, .3, 32, 1.4); s.glass(c[3] + 24, t + 3 * b, .07, -.5); s.glass(c[2] + 24, t + 7 * b, .06, .5); s.swell(t + 5 * b, 5 * b, .10, 90, 700)
    s.out('hole', True, 8., .85, .06)
def lamps():  # there is a light. There are a lot of lights
    s = Mix(108, 56, seed=42); b = s.b; seq = ['Bb', 'F/A', 'Gm', 'Dm', 'Bb', 'F', 'C', 'C', 'F']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 11 * b; s.sub(c[0], t, 11 * b, .5); [s.strings(m + 12, t, 11 * b, .16 + .02 * i, att=3, bright=.5) for m in c[1:4]]; [s.choir(m + 12, t, 11 * b, .12 + .015 * i) for m in c[2:4]]
        for q in range(7): s.glass(c[1 + (q * 2) % 4] + 24 + 12 * (q % 3 == 2), t + (q * 1.5 + .5) * b, .09, ((q * 37) % 10 - 5) * .14)
        s.piano(c[4], t + b, 6, .26); s.piano(c[2] + 12, t + 6 * b, 6, .20)
    s.out('lamps', True, 7., .8, .058)
def home():  # rain on Cappadocia
    s = Mix(72, 54, seed=43); b = s.b; seq = ['F', 'C', 'Dm', 'Bb', 'F/A', 'C', 'F']
    for i, k in enumerate(seq):
        c = ch(k); t = i * 9 * b; s.sub(c[0], t, 9 * b, .4); [s.strings(m, t, 9 * b, .20, att=2.6, bright=.3) for m in c[1:4]]
        for q, (n, o, d) in enumerate([(2, 12, 0), (3, 12, 1.5), (4, 12, 2.5), (3, 12, 4), (1, 12, 5.5), (2, 12, 7)]): s.piano(c[n] + o, t + d * b, 5, .30 - q * .02, (q - 2) * .14)
        i > 2 and s.choir(c[3] + 12, t, 9 * b, .15)
    s.out('home', True, 5., .55, .06)
for c in sys.argv[2:]: globals()[c]()
