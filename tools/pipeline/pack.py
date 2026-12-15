# pack out/t/<L>/<j>/<i>.webp into sheets like the aerials: one per level for 0-3, then 8x8 blocks (artifact file limit)
import json, os, math
from PIL import Image
SRC = "/home/user/topo/out/t"; DST = "/home/user/rp/tp"; os.makedirs(DST + "/s", exist_ok=True)
ix = json.load(open(SRC + "/index.json")); sheets = {}; lv = {}
for L, tiles in ix["lv"].items():
    L = int(L); lv[str(L)] = []
    for i, j in tiles:
        S = 2 * ix['H'] / 2 ** L; x0, z0 = -ix['H'] + i * S, -ix['H'] + j * S
        if L == 4 and math.hypot(max(x0, min(0, x0 + S)), max(z0, min(0, z0 + S))) > ix['H']: continue   # 20 mile circle only (size cap)
        if L <= 3: name, gx, gy, n = str(L), i, j, 2 ** L
        else: name, gx, gy, n = f"{L}_{i // 8}_{j // 8}", i % 8, j % 8, 8
        sheets.setdefault(name, (n, []))[1].append((i, j, L, gx, gy)); lv[str(L)].append([i, j, name, gx, gy])
for name, (n, items) in sheets.items():
    im = Image.new("RGB", (512 * n, 512 * n), (236, 233, 222))
    for i, j, L, gx, gy in items: im.paste(Image.open(f"{SRC}/{L}/{j}/{i}.webp"), (gx * 512, gy * 512))
    im.save(f"{DST}/s/{name}.webp", quality=55, method=6)
json.dump({"H": ix["H"], "px": 512, "lv": lv}, open(DST + "/index.json", "w"), separators=(",", ":"))
print(len(sheets), "sheets")
