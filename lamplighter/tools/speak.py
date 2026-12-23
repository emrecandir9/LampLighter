# speak.py <Qwen3-TTS VoiceDesign dir> <takes dir> <how many> [ids...]: acts every line of src/script.js several times. Run from the project root.
import sys, json, subprocess, os, time, numpy as np, soundfile as sf, mlx.core as mx
from direction import CAST, FEEL; from acting import MORE; from mlx_audio.tts.utils import load_model
M, O, N, only = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4:]; os.makedirs(O, exist_ok=True); m = load_model(M)
L = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "import {LINES} from './lamplighter/src/script.js'; console.log(JSON.stringify(LINES))"]))
for id, v in L.items():
    if only and id not in only: continue
    text = v[2] if len(v) > 2 else v[1]; k = 0
    for i in range(N * 3):
        while os.path.exists(f'{O}/{id}-{k}.wav'): k += 1
        if not only and k >= N: break
        mx.random.seed(1000 + k * 37 + i * 1009 + len(text)); r = list(m.generate_voice_design(text=text, instruct=CAST[v[0]] + (MORE.get(id) or FEEL[id]), language='English', max_tokens=int(60 + len(text) * 2.6))); a = np.concatenate([np.array(x.audio) for x in r]); d = len(a) / r[0].sample_rate
        if d > 2.2 + len(text) * .125: continue  # rambled
        sf.write(f'{O}/{id}-{k}.wav', a, r[0].sample_rate); k += 1
        if only and i >= N - 1: break
    print(id, k, flush=True)
