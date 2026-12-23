# Records lines with VoxCPM2 from one short reference clip per character and mood (tools/cast/v). Runs locally.
# python tools/cast.py <tr|en> <model dir> <out dir> <seeds, e.g. 1,2> [part/of] [ids]   -> <out>/<id>-<seed>.wav (takes that exist are kept)
import os, re, sys, time, numpy as np, soundfile as sf, mlx.core as mx
from mlx_audio.tts.utils import load_model
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); from acting import EMRE, MORE, TR_FIX; from direction import FEEL
lang, model, out, seeds = sys.argv[1:5]; k, n = map(int, (sys.argv[5] if len(sys.argv) > 5 else '0/1').split('/')); only = sys.argv[6].split(',') if len(sys.argv) > 6 else None
src = open(H + '/../src/script.js').read(); who = dict(re.findall(r"^  (\w+): \[['\"](\w)", src, re.M)); L = []
if lang == 'tr':
    for l in open(H + '/lines_tr.txt'):
        if l.strip(): a = l.rstrip('\n').split('|'); L.append((a[0], a[-1]))
else:
    import subprocess, json
    J = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"import {{ LINES }} from '{H}/../src/script.js'; console.log(JSON.stringify(LINES))"])); L = [(i, re.sub('Emr(è|ay|e)\\b', 'Emreh', v[-1])) for i, v in J.items() if v[0] == 'E']
say = lambda t: t if lang == 'en' else re.sub(r"\bWick\b", 'Vik', t)
AWE = re.compile('awe|whisper|hush|wonder|stunned|moved|soft|tender|overwhelm', re.I); AGE = {'O', 'A', 'B', 'X', 'N'}
def play(i, w):
    if lang == 'tr' and i in TR_FIX and int(sd) > 2: return TR_FIX[i][:2]
    if w == 'E': return EMRE[i]
    d = MORE.get(i) or FEEL.get(i, 'natural, conversational'); d = ' '.join(d.split()[:28]); return ('awe' if w == 'W' and AWE.search(d) else 'calm', d)
os.makedirs(out, exist_ok=True); m = load_model(model); L = [x for x in L if not only or x[0] in only]
for sd in seeds.split(','):
    for q, (i, t) in enumerate(L):
        p = f'{out}/{i}-{sd}.wav'
        if q % n != k or os.path.exists(p): continue
        w = who[i]; mood, d = play(i, w); mood = mood if os.path.exists(f'{H}/cast/v/{w}-{lang}-{mood}.wav') else 'calm'; mx.random.seed(int(sd) * 1000 + q); t0 = time.time()
        t = TR_FIX[i][2] if lang == 'tr' and int(sd) > 2 and len(TR_FIX.get(i, ())) > 2 else t; r = list(m.generate(text=say(t), ref_audio=f'{H}/cast/v/{w}-{lang}-{mood}.wav', instruct=d, inference_timesteps=14, max_tokens=60 + len(t) * 3)); a = np.concatenate([np.array(x.audio).reshape(-1) for x in r]); sf.write(p, a, r[0].sample_rate)
        print(i, sd, f'{len(a) / r[0].sample_rate:.1f}s in {time.time() - t0:.0f}s', flush=True); mx.clear_cache()
