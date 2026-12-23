# world maps for part two: colour maps from the approved USGS files, relief as normal maps (same coding as moon_n.jpg)
import sys, os, numpy as np; from PIL import Image; Image.MAX_IMAGE_PIXELS = None; import tifffile; from PIL import ImageFilter
R, O = sys.argv[1:3]; want = sys.argv[3:]
def nrm(h, rad, k, dst, w=4096, q=84):
    im = Image.fromarray(h.astype(np.float32)).resize((w, w // 2), Image.BICUBIC); h = np.asarray(im); n = w // 2; lat = (.5 - (np.arange(n) + .5) / n) * np.pi; px = rad * np.pi / n
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px * np.maximum(.05, np.cos(lat))[:, None]); dy = np.gradient(-h, axis=0) / px
    e = lambda d: np.clip(127.5 + 127.5 * (d * k / np.sqrt(1 + (d * k) ** 2)), 0, 255).astype(np.uint8); Image.fromarray(np.dstack([e(-dx), e(-dy), np.full(h.shape, 255, np.uint8)])).save(f'{O}/{dst}.jpg', quality=q, subsampling=0); print(dst, os.path.getsize(f'{O}/{dst}.jpg') // 1000, 'KB', h.min(), h.max())
def col(src, dst, w, q=82, f=None):
    a = tifffile.imread(f'{R}/{src}'); a = a if a.ndim == 2 or a.shape[-1] in (3, 4) else np.moveaxis(a, 0, -1); a = a[..., :3] if a.ndim == 3 else a; print(src, a.shape, a.dtype); im = Image.fromarray(a).resize((w, w // 2), Image.LANCZOS); im = f(im) if f else im; im.save(f'{O}/{dst}.jpg', quality=q); print(dst, os.path.getsize(f'{O}/{dst}.jpg') // 1000, 'KB')
def fill(im):  # Voyager never saw the far north: carry the last lit rows on, softened
    a = np.asarray(im.convert('L')).astype(np.float32); bad = a < 6; w = a.shape[1]; m = np.where(bad, np.nan, a); c = np.nanmean(m); rng = np.random.default_rng(3); n = np.asarray(Image.fromarray(rng.normal(0, 1, (32, 64)).astype(np.float32)).resize(im.size, Image.BICUBIC)); f = np.where(bad, 0, 1).astype(np.float32); low = a[:, :][(a > 6)]; base = np.percentile(low, 22); k = np.asarray(Image.fromarray((f * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(45))).astype(np.float32) / 255; k = np.clip((k - .5) * 2, 0, 1) * f; a = a * k + (base + n * 7 + rng.normal(0, 5, a.shape)) * (1 - k); return Image.fromarray(a.clip(0, 255).astype(np.uint8))
def mars(): m = np.fromfile(f'{R}/mola.img', '>i2').reshape(2880, 5760); m = np.roll(m, 2880, 1); nrm(m, 3396000, 6., 'mars_n')
def venus():
    a = tifffile.imread(f'{R}/venus_topo.tif').astype(np.float32); bad = a < -9000; a[bad] = np.nan; row = np.nanmean(a, 1); row = np.where(np.isnan(row), 0, row); a = np.where(np.isnan(a), row[:, None], a); nrm(a, 6051800, 9., 'venus_n', 2048)
J = {'mars': mars, 'venus': venus, 'io': lambda: col('io.tif', 'io', 2048), 'europa': lambda: col('europa.tif', 'europa', 4096, 78), 'titan': lambda: col('titan.tif', 'titan', 2048, 84), 'triton': lambda: col('triton.tif', 'triton', 2048, 84, fill)}
for k in want: J[k]()
