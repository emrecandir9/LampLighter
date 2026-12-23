# voices.py <chatterbox dir> <takes dir> <out dir> [id or id=take ...]: picks the take of every line that sounds most like the character (tools/cast), gives all of Emre's lines one and the same voice, and puts it in its own radio. Run from the project root.
import sys, json, subprocess, os, zlib, numpy as np, soundfile as sf, mlx.core as mx
from scipy.signal import butter, sosfilt, resample_poly
from mlx_audio.tts.utils import load_model; from mlx_audio.tts.models.chatterbox.s3tokenizer import log_mel_spectrogram
M, K, O = sys.argv[1:4]; pick = dict((a.split('=') + [None])[:2] for a in sys.argv[4:]); os.makedirs(O, exist_ok=True); SR = 24000; HERE = os.path.dirname(os.path.abspath(__file__))
L = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "import {LINES} from './lamplighter/src/script.js'; console.log(JSON.stringify(LINES))"]))
BEST = {'l1': 3, 's14': 0, 'o6': 0, 's10': 0, 'f3': 0, 'f5': 1, 'p5': 0, 'f1': 0, 'p7': 0, 'p8': 2, 'p10': 1, 'l5': 1, 'l12': 1}  # chosen by ear
CUT = {'l12': 1.9}  # seconds of throat clearing before the first word
PITCH = {'E': (80, 122), 'W': (170, 260), 'O': (125, 195)}
bp = lambda x, lo, hi, n=2: sosfilt(butter(n, [lo, hi], 'band', fs=SR, output='sos'), x)
def comp(x, th=.12, r=3.):  # simple levelling so quiet words survive engine noise
    e = np.sqrt(sosfilt(butter(1, 12, fs=SR, output='sos'), x * x).clip(1e-9)); return x * np.where(e > th, (th / e) ** (1 - 1 / r), 1)
def f0(x):  # median pitch and its spread in semitones, by autocorrelation
    y = resample_poly(x, 1, 3); F = []
    for i in range(0, len(y) - 512, 160):
        w = y[i:i + 512] * np.hanning(512); a = np.correlate(w, w, 'full')[511:]
        if a[0] > .02: q = a[20:115] / a[0]; j = q.argmax(); q[j] > .45 and F.append(8000 / (j + 20))
    return (np.median(F), np.std(12 * np.log2(np.array(F) / np.median(F)))) if len(F) > 5 else (0, 0)
def trim(a): i = np.where(np.abs(a) > .012 * np.abs(a).max() + .004)[0]; return a[max(0, i[0] - 600):i[-1] + 1800]
def hush(x):  # turns down gasps: long stretches without a sung pitch, away from the words on either side
    y = resample_poly(x, 1, 3); n = len(y) // 80; V = np.zeros(n, bool); g = np.ones(n)
    for i in range(n - 4):
        w = y[i * 80:i * 80 + 320]; a = np.correlate(w - w.mean(), w - w.mean(), 'full')[319:]; V[min(n - 1, i + 2)] = a[0] > .015 and a[20:115].max() / a[0] > .42
    on = np.where(V)[0]
    for p, q in zip(on[:-1], on[1:]):
        if q - p > 26: g[p + 7:q - 13] = .1
    return x * np.interp(np.arange(len(x)), np.arange(n) * 240 + 120, np.convolve(np.pad(g, 2, 'edge'), np.ones(5) / 5, 'valid'))
def static(n, rng): return bp(rng.standard_normal(n), 700, 4200) * (.05 + .10 * (np.interp(np.arange(n), np.arange(0, n + 900, 900), rng.random(n // 900 + 2)[:len(np.arange(0, n + 900, 900))]) > .45))
def fx(who, id, x, rng):
    x = x / (np.sqrt(np.mean(x[np.abs(x) > .01] ** 2)) + 1e-9) * .12
    if id == 'a2': x = x[:int(len(x) - .02 * SR)]; n = int(.55 * SR); x[-n:] *= np.where(np.sin(np.arange(n) / SR * 2 * np.pi * 13) > -.3, 1, .12)
    x = np.concatenate([np.zeros(int(.03 * SR)), x, np.zeros(int(.18 * SR))])
    if who == 'E':
        y = comp(bp(x, 230, 3900)); y = np.tanh(y * 3.2) * .34 + .5 * y; y += bp(rng.standard_normal(len(x)), 500, 3600) * .005; n = int(.035 * SR); y[-n:] += bp(rng.standard_normal(n), 900, 5000) * .06 * np.linspace(1, .2, n)
        if id == 'a2': y = np.concatenate([y[:-int(.2 * SR)], static(int(.7 * SR), rng) * np.linspace(1, 0, int(.7 * SR)) ** .5])
        if id == 'a4': n = int(.9 * SR); y = np.concatenate([static(n, rng) * .8, y]); q = int(1.0 * SR); y[n:n + q] += static(q, rng) * np.linspace(.7, 0, q)
    elif who == 'W':
        y = comp(bp(x, 110, 9500, 1)); d = np.zeros_like(y)
        for ms, g in ((7, .16), (13, -.10), (23, .07)): s = int(ms * SR / 1000); d[s:] += y[:-s] * g
        y = y * .9 + d
    else:
        t = np.arange(len(x)) / SR; w = t + .0011 * np.sin(2 * np.pi * .9 * t) + .0002 * np.sin(2 * np.pi * 7 * t); y = np.interp(w, t, x); y = np.tanh(comp(bp(y, 320, 3200, 3)) * 5) * .4; y -= .44 * bp(y, 2500, 4000, 1); y += bp(rng.standard_normal(len(x)), 300, 5000) * .006; c = rng.random(len(x)) > .99985; y += bp(c * rng.standard_normal(len(x)) * .6, 800, 6000)
    return y / (np.sqrt(np.mean(y[np.abs(y) > .01] ** 2)) + 1e-9) * .13
m = load_model(M); to16 = lambda a: mx.array(resample_poly(a, 2, 3).astype(np.float32))
emb = lambda a: (lambda e: e / np.linalg.norm(e))(np.array(m.ve.embeds_from_wavs([to16(a)], sample_rate=16000))[0])
ref = {w: sf.read(f'{HERE}/cast/{w}.wav')[0] for w in 'EWO'}; E = {w: emb(a) for w, a in ref.items()}
CE = m.prepare_conditionals(mx.array(ref['E'].astype(np.float32)), SR)
def same(a): mel = log_mel_spectrogram(to16(a))[None]; tok, _ = m._s3_tokenizer(mel, mx.array([mel.shape[2]])); return trim(np.array(m.s3gen(speech_tokens=tok, ref_dict=CE.gen, finalize=True)).reshape(-1).astype(np.float64))
dur = json.load(open(f'{O}/voices.json')) if os.path.exists(f'{O}/voices.json') else {}
for id, v in L.items():
    if pick and id not in pick: continue
    who, n, T = v[0], len(v[1]), []
    for k in range(9):
        p = f'{K}/{id}-{k}.wav'
        if not os.path.exists(p) or int(pick.get(id) or BEST.get(id, k)) != k: continue
        a = trim(sf.read(p)[0]); h, s = f0(a); lo, hi = PITCH[who]; rate = len(a) / SR / (n * .066 + .3); T.append((float(E[who] @ emb(a)) - (0 if lo < h < hi else .25) - .25 * max(0, abs(np.log(rate)) - .25) + .012 * min(s, 5), k, a, h))
    if not T: print(id, 'NO TAKE'); continue
    sc, k, a, h = max(T, key=lambda t: t[0]); a = hush(same(a)) if who == 'E' else a; a = a[int(CUT.get(id, 0) * SR):]; y = np.clip(fx(who, id, a, np.random.default_rng(zlib.crc32(id.encode()))), -.98, .98)
    p = f'{O}/{id}'; sf.write(p + '.wav', y, SR); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p + '.wav', '-ac', '1', '-b:a', '56k', p + '.mp3'], check=True); os.remove(p + '.wav'); dur[id] = round(len(y) / SR, 2)
    print(f'{id} take {k}  score {sc:.2f}  match {float(E[who] @ emb(a)):.2f}  pitch {h:.0f} Hz  {dur[id]} s', flush=True)
json.dump({k: dur[k] for k in L if k in dur}, open(f'{O}/voices.json', 'w')); print(len(dur), 'lines', round(sum(dur.values())), 's')
