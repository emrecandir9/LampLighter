# assets.py <raw maps dir> <out dir>: shrinks the source maps, turns lunar elevation into a normal map, packs the star catalogue.
import sys, json, numpy as np, struct
from PIL import Image; Image.MAX_IMAGE_PIXELS = None
import tifffile
from concurrent.futures import ThreadPoolExecutor
R, O = sys.argv[1], sys.argv[2]
def j(src, dst, w, q=82, gray=False):
    im = Image.open(f'{R}/{src}').convert('L' if gray else 'RGB')
    if im.width != w: im = im.resize((w, w // 2), Image.LANCZOS)
    im.save(f'{O}/{dst}.jpg', quality=q, optimize=True, progressive=False)
jobs = [('8k_earth_daymap.jpg','earth',8192,80),('8k_earth_nightmap.jpg','earth_night',4096,84,True),('8k_earth_clouds.jpg','earth_clouds',4096,84,True),('8k_moon.jpg','moon',8192,72,True),('8k_mars.jpg','mars',4096,80),('8k_mercury.jpg','mercury',2048,82,True),('4k_venus_atmosphere.jpg','venus',2048,86),('8k_jupiter.jpg','jupiter',4096,80),('8k_saturn.jpg','saturn',2048,88),('2k_uranus.jpg','uranus',1024,92),('2k_neptune.jpg','neptune',2048,88),('8k_stars_milky_way.jpg','milkyway',4096,80)]
def normal():
    h = tifffile.imread(f'{R}/ldem_16_uint.tif').astype(np.float32) * 0.5  # half-metre steps
    im = Image.fromarray(h).resize((4096, 2048), Image.BICUBIC); h = np.asarray(im); print('moon relief m', h.min(), h.max())
    lat = (0.5 - (np.arange(2048) + .5) / 2048) * np.pi; px = 1737400 * np.pi / 2048
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px * np.maximum(.05, np.cos(lat))[:, None]); dy = np.gradient(-h, axis=0) / px
    k = 3.0; e = lambda d: np.clip(127.5 + 127.5 * (d * k / np.sqrt(1 + (d * k) ** 2)), 0, 255).astype(np.uint8)
    Image.fromarray(np.dstack([e(-dx), e(-dy), np.full(h.shape, 255, np.uint8)])).save(f'{O}/moon_n.jpg', quality=86, subsampling=0)
def stars():
    d = json.load(open(f'{R}/stars.6.json'))['features']; out = []
    for f in d:
        ra, de = f['geometry']['coordinates']; p = f['properties']; out.append((ra % 360, de, float(p['mag']), float(p['bv'] or .6)))
    out.sort(key=lambda s: s[2]); a = np.array(out, np.float32); open(f'{O}/stars.json', 'w').write('[\n' + ',\n'.join(json.dumps([round(float(x), 3 if i < 2 else 2) for i, x in enumerate(s)], separators=(',', ':')) for s in out) + '\n]\n'); print('stars', a.shape, 'brightest', a[0], 'faintest', a[-1])
with ThreadPoolExecutor(6) as ex:
    fs = [ex.submit(j, *a) for a in jobs] + [ex.submit(normal), ex.submit(stars)]; [f.result() for f in fs]
