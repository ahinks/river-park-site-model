# Topo tiles for x/tiles.js: MassGIS 1:25,000 USGS topo scans (MA, state plane NAD83 m) plus USGS
# historical 1:24,000 GeoTIFFs for Connecticut (NAD27 polyconic, collared). Mosaic in MA state plane,
# then cut the same quadtree as the aerials (levels 0-6) into /home/user/topo/out/t.
import os, sys, glob, json, math
import numpy as np
from PIL import Image
sys.path.insert(0, "/home/user/img/work")
from xf import w2sp, ilcc, lcc
Image.MAX_IMAGE_PIXELS = None
H = 105600.0
RAD = {0: H * 2, 1: H * 2, 2: H * 2, 3: H * 2, 4: H * 1.5, 5: 52800, 6: 21120}
OUT = "/home/user/topo/out/t"
DLAT, DLON = float(os.environ.get("DLAT", "0")), float(os.environ.get("DLON", "0"))  # NAD83 -> NAD27, arc-seconds

def ma_into(rgb, box, res):
    e0, e1, n0, n1 = box; Hh, W = rgb.shape[:2]
    for f in glob.glob("/home/user/topo/ma/*.tif"):
        t = [float(x) for x in open(f[:-4] + ".tfw").read().split()]
        px, ex, ny = t[0], t[4] - t[0] / 2, t[5] - t[3] / 2   # tfw is pixel centers -> edges
        im = Image.open(f).convert("RGB"); s = px * im.size[0]
        if ex > e1 or ex + s < e0 or ny < n0 or ny - s > n1: continue
        if (np.asarray(im).min(2) >= 250).mean() > 0.95: continue   # blank sheet outside Massachusetts
        k = round(s / res); im = im.resize((k, k), Image.LANCZOS if res > px else Image.BICUBIC)
        c0 = round((ex - e0) / res); r0 = round((n1 - ny) / res)
        a = np.asarray(im); rr0, cc0 = max(0, r0), max(0, c0); rr1, cc1 = min(Hh, r0 + k), min(W, c0 + k)
        if rr1 > rr0 and cc1 > cc0: rgb[rr0:rr1, cc0:cc1] = a[rr0 - r0:rr1 - r0, cc0 - c0:cc1 - c0]

# Clarke 1866 polyconic, as the USGS GeoTIFFs store it
A27, F27 = 6378206.4, 1 / 294.9786982139006; E2 = 2 * F27 - F27 * F27
def merid(p):
    e4, e6 = E2 * E2, E2 ** 3
    return A27 * ((1 - E2 / 4 - 3 * e4 / 64 - 5 * e6 / 256) * p - (3 * E2 / 8 + 3 * e4 / 32 + 45 * e6 / 1024) * np.sin(2 * p)
                  + (15 * e4 / 256 + 45 * e6 / 1024) * np.sin(4 * p) - (35 * e6 / 3072) * np.sin(6 * p))
def poly(lat, lon, lon0):
    p = np.radians(lat); E = np.radians(lon - lon0) * np.sin(p); N = A27 / np.sqrt(1 - E2 * np.sin(p) ** 2); c = N / np.tan(p)
    return c * np.sin(E), merid(p) + c * (1 - np.cos(E))

def lcc27(lat, lon, p1, p2, pf, l0):
    e = math.sqrt(E2); r = math.radians
    m = lambda p: np.cos(p) / np.sqrt(1 - E2 * np.sin(p) ** 2)
    tt = lambda p: np.tan(np.pi / 4 - p / 2) / ((1 - e * np.sin(p)) / (1 + e * np.sin(p))) ** (e / 2)
    n = (math.log(m(r(p1))) - math.log(m(r(p2)))) / (math.log(tt(r(p1))) - math.log(tt(r(p2)))); F = m(r(p1)) / (n * tt(r(p1)) ** n)
    rf = A27 * F * tt(r(pf)) ** n; rho = A27 * F * tt(np.radians(lat)) ** n; th = n * np.radians(lon - l0)
    return rho * np.sin(th), rf - rho * np.cos(th)

def proj(t):
    k = list(t[34735]); d = t.get(34736); g = {}
    for i in range(1, k[3] + 1):
        key, loc, cnt, val = k[4 * i:4 * i + 4]; g[key] = d[val] if loc == 34736 else val
    if g[3075] == 22:
        lon0, lat0 = g[3080], g[3081]; M0 = merid(math.radians(lat0)) if lat0 else 0.0
        return lambda la, lo: (lambda xy: (xy[0], xy[1] - M0))(poly(la, lo, lon0))
    if g[3075] == 8:
        return lambda la, lo: lcc27(la, lo, g[3078], g[3079], g[3085], g[3084])
    raise ValueError(g[3075])

def ct_into(rgb, box, res, files=None):
    e0, e1, n0, n1 = box; Hh, W = rgb.shape[:2]
    for f in files or sorted(glob.glob("/home/user/topo/ct/*.tif") + glob.glob("/home/user/topo/ct2/*.tif")):
        im = Image.open(f); t = im.tag_v2; sx = t[33550][0]; X0, Y0 = t[33922][3], t[33922][4]; fwd = proj(t)
        a = np.asarray(im.convert("RGB")); h, w = a.shape[:2]
        # quad cell from the image center (7.5 minute grid, NAD27)
        cx, cy = X0 + w / 2 * sx, Y0 - h / 2 * sx
        # invert center roughly by search on a coarse grid
        la = np.linspace(41.5, 42.2, 300)[:, None]; lo = np.linspace(-73.2, -71.8, 600)[None, :]
        X, Y = fwd(la, lo); k = np.argmin((X - cx) ** 2 + (Y - cy) ** 2); clat, clon = la[k // 600, 0], lo[0, k % 600]
        q = 0.125; la0 = math.floor(clat / q) * q; lo0 = math.floor(clon / q) * q
        # mosaic pixels of this cell
        def sp(lat, lon): return lcc(lat, lon)
        cs = [sp(la0 - DLAT / 3600, lo0 - DLON / 3600), sp(la0 + q - DLAT / 3600, lo0 + q - DLON / 3600)]
        E_lo, E_hi = min(c[0] for c in cs) - 300, max(c[0] for c in cs) + 300; N_lo, N_hi = min(c[1] for c in cs) - 300, max(c[1] for c in cs) + 300
        c_a, c_b = max(0, int((E_lo - e0) / res)), min(W, int((E_hi - e0) / res)); r_a, r_b = max(0, int((n1 - N_hi) / res)), min(Hh, int((n1 - N_lo) / res))
        if c_b <= c_a or r_b <= r_a: continue
        for r in range(r_a, r_b, 256):
            rr = np.arange(r, min(r + 256, r_b)); cc = np.arange(c_a, c_b)
            Es = e0 + (cc + 0.5) * res; Ns = n1 - (rr + 0.5) * res
            EE, NN = np.meshgrid(Es, Ns)
            lat, lon = ilcc_v(EE, NN); lat27 = lat + DLAT / 3600; lon27 = lon + DLON / 3600
            ok = (lat27 >= la0) & (lat27 < la0 + q) & (lon27 >= lo0) & (lon27 < lo0 + q)
            x, y = fwd(lat27, lon27); pc = (x - X0) / sx; pr = (Y0 - y) / sx
            ok &= (pc >= 0) & (pc < w - 1) & (pr >= 0) & (pr < h - 1)
            # bilinear
            i0 = np.clip(pc.astype(int), 0, w - 2); j0 = np.clip(pr.astype(int), 0, h - 2); fx = (pc - i0)[..., None]; fy = (pr - j0)[..., None]
            v = (a[j0, i0] * (1 - fx) * (1 - fy) + a[j0, i0 + 1] * fx * (1 - fy) + a[j0 + 1, i0] * (1 - fx) * fy + a[j0 + 1, i0 + 1] * fx * fy)
            blk = rgb[rr[0]:rr[-1] + 1, c_a:c_b]; ok &= blk.max(2) == 0; blk[ok] = v[ok].astype(np.uint8)   # MassGIS wins where it has data
        print("ct", os.path.basename(f), la0, lo0, flush=True)

# vectorised inverse LCC (MA mainland, NAD83) built from xf's constants
import xf
def ilcc_v(E, N):
    x = E - 200000; y = xf.rho0 - (N - 750000); rho = np.sign(xf.n) * np.hypot(x, y); th = np.arctan2(x, y); t = (rho / (xf.a * xf.F)) ** (1 / xf.n)
    phi = np.pi / 2 - 2 * np.arctan(t)
    for _ in range(8): phi = np.pi / 2 - 2 * np.arctan(t * ((1 - xf.e * np.sin(phi)) / (1 + xf.e * np.sin(phi))) ** (xf.e / 2))
    return np.degrees(phi), np.degrees(th / xf.n + xf.l0)

def build(box, res):
    e0, e1, n0, n1 = box; W = int((e1 - e0) / res); Hh = int((n1 - n0) / res)
    rgb = np.full((Hh, W, 3), 0, np.uint8); ma_into(rgb, box, res); ct_into(rgb, box, res); return rgb

def cut(L, src, box, res):
    S = 2 * H / 2 ** L; n = 2 ** L; img = Image.fromarray(src); done = []; e0, e1, n0, n1 = box
    for j in range(n):
        for i in range(n):
            x0, z0 = -H + i * S, -H + j * S
            cx, cz = max(x0, min(0, x0 + S)), max(z0, min(0, z0 + S))
            if math.hypot(cx, cz) > RAD[L]: continue
            q = []
            for X, Z in [(x0, z0), (x0, z0 + S), (x0 + S, z0 + S), (x0 + S, z0)]:
                E, N = w2sp(X, Z); q += [(E - e0) / res, (n1 - N) / res]
            t = img.transform((512, 512), Image.QUAD, q, Image.BICUBIC)
            ta = np.asarray(t)
            if ta.max() == 0: continue
            if (ta.sum(2) == 0).any():   # outside the maps: plain paper
                ta = ta.copy(); ta[ta.sum(2) == 0] = (236, 233, 222); t = Image.fromarray(ta)
            p = f"{OUT}/{L}/{j}"; os.makedirs(p, exist_ok=True); t.save(f"{p}/{i}.webp", quality=80, method=5); done.append([i, j])
    print("level", L, len(done), flush=True); return done

if __name__ == "__main__":
    HE, HN = w2sp(0, 0); idx = {}
    B8 = (80000, 162000, 826000, 909000)
    rgb = build(B8, 8)
    Image.fromarray(rgb[::4, ::4]).save("/home/user/topo/preview8.png")
    if "--preview" in sys.argv: sys.exit()
    for L in range(0, 5): idx[L] = cut(L, rgb, B8, 8)
    del rgb
    B2 = (HE - 17500, HE + 17500, HN - 17500, HN + 17500)
    rgb = build(B2, 2.546)
    for L in (5, 6): idx[L] = cut(L, rgb, B2, 2.546)
    json.dump({"H": H, "px": 512, "lv": {str(k): v for k, v in idx.items()}}, open(f"{OUT}/index.json", "w"), separators=(",", ":"))
    print("DONE")
