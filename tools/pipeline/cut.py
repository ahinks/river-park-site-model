# Build UTM mosaics (4 m / 1 m / 0.5 m) from the fetched MassGIS tiles plus Sentinel-2 (Connecticut, gaps),
# then cut a quadtree of 512 px WebP tiles in the model's world frame (feet, x east, z south, house at 0,0).
import os, sys, glob, json, math
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from xf import w2sp, ilcc
from utm import ll2utm
Image.MAX_IMAGE_PIXELS = None
HE, HN = 710807, 4659072
T = "/home/user/img/t"; OUT = "/home/user/img/out/a"; os.makedirs(OUT, exist_ok=True)
H = 105600.0                      # 20 miles in feet
RAD = {0: H * 2, 1: H * 2, 2: H * 2, 3: H * 2, 4: H * 1.5, 5: 52800, 6: 21120, 7: 7920, 8: 3168}

def mosaic(box, res, suf):
    e0, e1, n0, n1 = box; W = int((e1 - e0) / res); Hh = int((n1 - n0) / res)
    rgb = np.zeros((Hh, W, 3), np.uint8); a = np.zeros((Hh, W), np.uint8)
    for f in glob.glob(f"{T}/*_{suf}.png"):
        E, N = map(int, os.path.basename(f).split("_")[:2])
        im = np.asarray(Image.open(f).convert("RGB")); s = im.shape[0]
        c0 = round((E - e0) / res); r0 = round((n1 - (N + 1500)) / res)
        rr0, cc0 = max(0, r0), max(0, c0); rr1, cc1 = min(Hh, r0 + s), min(W, c0 + s)
        if rr1 <= rr0 or cc1 <= cc0: continue
        sub = im[rr0 - r0:rr1 - r0, cc0 - c0:cc1 - c0]; m = sub.max(2) > 0   # band 4 is near-infrared, not alpha
        rgb[rr0:rr1, cc0:cc1][m] = sub[m]; a[rr0:rr1, cc0:cc1][m] = 255
    return rgb, a

def s2_into(rgb, a, box, res):
    # Sentinel-2 TCI (10 m, UTM 18N) fills where MassGIS has no data; colors matched on the overlap. Row bands keep memory low.
    import tifffile
    e0, e1, n0, n1 = box; Hh, W = a.shape
    S = [(tifffile.imread(f), oe, on) for f, oe, on in [("/home/user/img/s2/S2C_18TYM_20250401_0_L2A.tif", 699960, 4700040), ("/home/user/img/s2/S2C_18TXM_20250401_0_L2A.tif", 600000, 4700040)]]
    xs = e0 + np.arange(W) * res + res / 2
    def band(r0, r1):
        ys = n1 - np.arange(r0, r1) * res - res / 2
        out = np.zeros((r1 - r0, W, 3), np.uint8); ok = np.zeros((r1 - r0, W), bool)
        for im, oe, on in S:
            ri = ((on - ys) / 10).astype(int); ci = ((xs - oe) / 10).astype(int)
            R = np.where((ri >= 0) & (ri < im.shape[0]))[0]; C = np.where((ci >= 0) & (ci < im.shape[1]))[0]
            if not len(R) or not len(C): continue
            blk = im[np.ix_(ri[R], ci[C])]; v = (blk.sum(2) > 0) & ~ok[np.ix_(R, C)]
            o = out[np.ix_(R, C)]; o[v] = blk[v]; out[np.ix_(R, C)] = o; k = ok[np.ix_(R, C)]; k |= v; ok[np.ix_(R, C)] = k
        return out, ok
    # color match from a sample of overlap rows
    sx, sy = [], []
    for r0 in range(0, Hh, 1500):
        f, ok = band(r0, min(Hh, r0 + 40)); m = ok & (a[r0:r0 + 40] > 0)
        sx.append(f[m][::7]); sy.append(rgb[r0:r0 + 40][m][::7])
    sx = np.concatenate(sx).astype(np.float32); sy = np.concatenate(sy).astype(np.float32)
    g = sy.std(0) / np.maximum(1, sx.std(0)); b = sy.mean(0) - g * sx.mean(0)
    print("s2 match", g, b, len(sx), flush=True)
    for r0 in range(0, Hh, 1000):
        r1 = min(Hh, r0 + 1000); f, ok = band(r0, r1); m = ok & (a[r0:r1] == 0)
        rgb[r0:r1][m] = np.clip(f[m].astype(np.float32) * g + b, 0, 255).astype(np.uint8); a[r0:r1][m] = 255
    del S
    return rgb, a

def w2utm(X, Z):
    lat, lon = ilcc(*w2sp(X, Z)); return ll2utm(lat, lon)

def cut(L, src, box, res, fallback=None):
    S = 2 * H / 2 ** L; n = 2 ** L; img = Image.fromarray(src); done = []
    e0, e1, n0, n1 = box
    for j in range(n):
        for i in range(n):
            x0, z0 = -H + i * S, -H + j * S
            cx, cz = max(x0, min(0, x0 + S)), max(z0, min(0, z0 + S))
            if math.hypot(cx, cz) > RAD[L]: continue
            q = []
            for X, Z in [(x0, z0), (x0, z0 + S), (x0 + S, z0 + S), (x0 + S, z0)]:   # UL, LL, LR, UR
                E, N = w2utm(X, Z); q += [(E - e0) / res, (n1 - N) / res]
            xs, ys = q[0::2], q[1::2]
            if max(xs) < 0 or min(xs) > src.shape[1] or max(ys) < 0 or min(ys) > src.shape[0]: continue
            t = img.transform((512, 512), Image.QUAD, q, Image.BICUBIC)
            if fallback is not None:
                ta = np.asarray(t); hole = ta.sum(2) == 0
                if hole.mean() > 0.002:
                    fb = Image.open(fallback(L, i, j)).resize((512, 512), Image.BICUBIC) if fallback(L, i, j) else None
                    if fb is not None: ta = ta.copy(); ta[hole] = np.asarray(fb)[hole]; t = Image.fromarray(ta)
            p = f"{OUT}/{L}/{j}"; os.makedirs(p, exist_ok=True)
            t.save(f"{p}/{i}.webp", quality=74, method=5); done.append([i, j])
    print("level", L, len(done), flush=True); return done

def parent_crop(L, i, j):
    # quarter of the parent tile, for gaps in the finer mosaics
    p = f"{OUT}/{L-1}/{j//2}/{i//2}.webp"
    if not os.path.exists(p): return None
    im = Image.open(p); h = 256; q = im.crop(((i % 2) * h, (j % 2) * h, (i % 2) * h + h, (j % 2) * h + h))
    tmp = f"/tmp/pc_{L}_{i}_{j}.png"; q.save(tmp); return tmp

if __name__ == "__main__":
    idx = {}
    B4 = (664000, 758000, 4612000, 4706000)
    rgb, a = mosaic(B4, 4, "4"); rgb, a = s2_into(rgb, a, B4, 4)
    for L in range(0, 6): idx[L] = cut(L, rgb, B4, 4, parent_crop if L else None)
    del rgb, a
    B1 = (HE - 7500, HE + 7500, HN - 7500, HN + 7500)
    rgb, a = mosaic(B1, 1, "1")
    for L in (6, 7): idx[L] = cut(L, rgb, B1, 1, parent_crop)
    del rgb, a
    B05 = (HE - 1500, HE + 1500, HN - 1500, HN + 1500)
    rgb, a = mosaic(B05, 0.5, "05")
    idx[8] = cut(8, rgb, B05, 0.5, parent_crop)
    json.dump({"H": H, "px": 512, "lv": {str(k): v for k, v in idx.items()}}, open(f"{OUT}/index.json", "w"), separators=(",", ":"))
    print("DONE")
