# Download MassGIS 2025 orthos (coq2025_jp2, 1500 m tiles, 15 cm, EPSG:6347) in the 20 mile box and
# save each at the resolutions the mosaics need: 4 m everywhere, 1 m near the house, 0.5 m very near.
import json, os, sys, zipfile, io, urllib.request, time
from multiprocessing import Pool
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
B = "https://s3.us-east-1.amazonaws.com/download.massgis.digital.mass.gov/"
HE, HN = 710807, 4659072
M1 = (HE - 7500, HE + 7500, HN - 7500, HN + 7500)
M05 = (HE - 1500, HE + 1500, HN - 1500, HN + 1500)
OUT = "/home/user/img/t"
os.makedirs(OUT, exist_ok=True)

def hit(E, N, b): return E < b[1] and E + 1500 > b[0] and N < b[3] and N + 1500 > b[2]

def one(t):
    k, E, N, _ = t
    base = f"{OUT}/{E}_{N}"
    if os.path.exists(base + "_4.png"): return 0
    for a in range(4):
        try:
            z = urllib.request.urlopen(B + k, timeout=120).read(); break
        except Exception as e:
            if a == 3: print("fail", k, e, flush=True); return 1
            time.sleep(5)
    zf = zipfile.ZipFile(io.BytesIO(z)); n = [x for x in zf.namelist() if x.endswith(".jp2")][0]
    raw = zf.read(n)
    need05, need1 = hit(E, N, M05), hit(E, N, M1)
    im = Image.open(io.BytesIO(raw)); im.reduce = 1 if need05 else 2 if need1 else 4; im.load()
    im = im.convert("RGB")   # band 4 is near-infrared; RGBA resize would premultiply by it
    if need05: im.resize((3000, 3000), Image.LANCZOS).save(base + "_05.png")
    if need1: im.resize((1500, 1500), Image.LANCZOS).save(base + "_1.png")
    im.resize((375, 375), Image.LANCZOS).save(base + "_4.png")
    return 0

if __name__ == "__main__":
    T = json.load(open("ma_tiles.json"))
    T.sort(key=lambda t: (t[1] - HE) ** 2 + (t[2] - HN) ** 2)
    t0 = time.time(); done = 0
    with Pool(4) as p:
        for r in p.imap_unordered(one, T):
            done += 1
            if done % 25 == 0: print(done, len(T), round(time.time() - t0), flush=True)
    print("ALL DONE", round(time.time() - t0), flush=True)
