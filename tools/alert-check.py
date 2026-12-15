"""Freeze and storm check for 28 River Park Drive.
Reads the NWS point forecast and prints one JSON line:
{"alert": bool, "title": str, "lines": [...], "todo": [...], "key": str}
Run: python3 -I alert-check.py [--test] [--state PATH]
--test forces a sample alert (for checking delivery). State file stops the
same alert from repeating on consecutive mornings.
"""
import json, re, subprocess, sys, os

URL = "https://forecast.weather.gov/MapClick.php?lat=42.0554&lon=-72.4526&FcstType=json"
HARD_FREEZE_F = 20      # [DEFAULT] overnight low at or below this
GUST_MPH = 45           # [DEFAULT] damaging gusts
SNOW_IN = 4             # [DEFAULT] plowable snow in one period

args = sys.argv[1:]
test = "--test" in args
state = args[args.index("--state") + 1] if "--state" in args else \
    "/mnt/project-files/site-model-src/alert-state.json"

raw = subprocess.run(["curl", "-s", "-m", "30", "-A", "site-model-weather", URL],
                     capture_output=True, text=True).stdout
j = json.loads(raw)
d, t = j["data"], j["time"]
hazards = [h for h in (d.get("hazard") or []) if h]
names, labels = t["startPeriodName"], t["tempLabel"]
temps, texts = d["temperature"], d["text"]

lines, todo, keys = [], [], []
freeze = storm = False

# Next two nights
for i in range(min(4, len(names))):
    if labels[i] == "Low":
        try: lo = int(temps[i])
        except (TypeError, ValueError): continue
        if lo <= HARD_FREEZE_F:
            freeze = True
            lines.append(f"{names[i]}: low {lo}°F")
            keys.append(f"freeze:{names[i]}")
            break

for h in hazards:
    storm = True
    lines.append(f"NWS: {h}")
    keys.append(f"nws:{h}")

for i in range(min(4, len(texts))):
    txt = texts[i] or ""
    g = [int(x) for x in re.findall(r"gust as high as (\d+) mph", txt)]
    if g and max(g) >= GUST_MPH:
        storm = True
        lines.append(f"{names[i]}: gusts to {max(g)} mph")
        keys.append(f"gust:{names[i]}")
    s = re.findall(r"snow accumulation of (\d+) to (\d+) inches", txt)
    if s and int(s[-1][1]) >= SNOW_IN:
        storm = True
        lines.append(f"{names[i]}: snow {s[-1][0]} to {s[-1][1]} in")
        keys.append(f"snow:{names[i]}")

if test:
    freeze = storm = True
    lines = ["TEST ONLY: sample alert to check delivery"] + lines
    keys = ["test"]

if freeze:
    todo += ["Outdoor spigot: confirm it is shut off inside and drained",
             "Bulkhead: hatch and inner door closed tight",
             "Basement: check the well tank and pipes by the back wall are above 40°F"]
if storm:
    todo += ["Power out means no well water and no boiler: fill jugs and the tub",
             "Charge phones, find flashlights",
             "Pull in loose yard items; check the pool cover"]

key = "|".join(keys)
last = ""
if os.path.exists(state) and not test:
    try: last = json.load(open(state)).get("key", "")
    except Exception: pass
alert = bool(keys) and key != last
if alert and not test:
    json.dump({"key": key}, open(state, "w"))
if not keys and os.path.exists(state):
    json.dump({"key": ""}, open(state, "w"))

title = ("Hard freeze" if freeze else "") + (" and " if freeze and storm else "") + \
        ("storm" if storm else "") + " ahead at River Park"
print(json.dumps({"alert": alert, "title": title.strip()[:1].upper() + title.strip()[1:],
                  "lines": lines, "todo": todo[:4], "key": key}))
