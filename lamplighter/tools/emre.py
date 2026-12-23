# emre.py <chatterbox dir> <takes dir> <how many> [ids...]: speaks Emre's lines straight in the voice of tools/cast/E.wav (a young American man; made with Kokoro). Run from the project root.
import sys, re, json, subprocess, os, numpy as np, soundfile as sf, mlx.core as mx; from mlx_audio.tts.utils import load_model
M, O, N, only = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4:]; os.makedirs(O, exist_ok=True); H = os.path.dirname(os.path.abspath(__file__)); m = load_model(M); a, sr = sf.read(f'{H}/cast/E.wav', dtype='float32')
L = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "import {LINES} from './lamplighter/src/script.js'; console.log(JSON.stringify(LINES))"]))
SOFT = {'p4', 'p5', 'p6', 'a4', 'f1', 'f3', 'f5', 'l5', 's10', 'b2', 'u13', 'g2', 'q16', 'h10', 'q14', 'z2', 'z4', 'y2', 'y4'}  # the tender ones get a little more feeling
SLOW = {'z2'}  # said one sentence at a time, with a breath between
for id, v in L.items():
    if v[0] != 'E' or only and id not in only: continue
    for k in range(N):
        p = f'{O}/E-{id}-{k}.wav'
        if os.path.exists(p) and not only: continue
        mx.random.seed(3 + k * 17); tx = (v[2] if len(v) > 2 else v[1]).replace('Emray', 'Emre').replace('Emre', 'Emreh'); ys = []
        for part in re.split(r'(?<=[.]) (?=So |We |Thank )', tx) if id in SLOW else [tx]: r = list(m.generate(text=part, audio_prompt=mx.array(a), audio_prompt_sr=sr, exaggeration=.97 if id in SOFT else .78, cfg_weight=.3 if id in SLOW else .37, temperature=.7, lang_code='en', verbose=False)); ys += [np.array(x.audio) for x in r] + [np.zeros(int(.45 * r[0].sample_rate), dtype='float32')]
        y = np.concatenate(ys[:-1]); sf.write(p, y, r[0].sample_rate); print(id, k, round(len(y) / r[0].sample_rate, 1), flush=True)
