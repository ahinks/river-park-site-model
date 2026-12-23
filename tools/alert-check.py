"""Freeze and storm check for 28 River Park Drive.
Primary source: AccuWeather (Wilbraham, MA key 2250807, the nearest AccuWeather
location to the house, about 5 mi north). The scheduled task saves the
AccuWeather connector's daily forecast and government alert responses to files
and passes them in. Without them it falls back to the NWS point forecast.
Prints one JSON line:
{"alert": bool, "title": str, "lines": [...], "todo": [...], "key": str, "source": str}
Run: python3 -I alert-check.py [--accu DAILY.json] [--gov ALERTS.json]
                               [--test] [--state PATH]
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

def arg(name):
    return args[args.index(name) + 1] if name in args else None

lines, todo, keys = [], [], []
freeze = storm = False
accu, gov = arg("--accu"), arg("--gov")

def num(v):
    m = re.search(r"-?\d+(\.\d+)?", str(v or ""))
    return float(m.group()) if m else None

if accu and os.path.exists(accu):
    source = "AccuWeather"
    days = json.load(open(accu)).get("dailyForecast") or []
    # Next two nights (today and tomorrow), then storms over the next 2 days
    for dd in days[:2]:
        lo = num((dd.get("night") or {}).get("temperature"))
        if lo is not None and lo <= HARD_FREEZE_F:
            freeze = True
            lines.append(f"{dd.get('dayOfWeek','')} {dd.get('displayDate','')} night: low {int(lo)}°F")
            keys.append(f"freeze:{dd.get('date','')[:10]}")
            break
    # Full alert objects come from the government alert call and from the
    # daily response's top level "alerts". The per day "alerts" arrays hold
    # only id strings that point back to those, so they are not read here.
    alerts = []
    if gov and os.path.exists(gov):
        alerts += json.load(open(gov)).get("alerts") or []
    alerts += json.load(open(accu)).get("alerts") or []
    for dd in days[:2]:
        for part in ("day", "night"):
            p = dd.get(part) or {}
            ex = p.get("extended") or {}
            when = f"{dd.get('dayOfWeek','')} {'night' if part == 'night' else ''}".strip()
            g = num(ex.get("gustsValue", ex.get("gusts")))
            if g is not None and g >= GUST_MPH:
                storm = True
                lines.append(f"{when}: gusts to {int(g)} mph")
                keys.append(f"gust:{dd.get('date','')[:10]}:{part}")
            sn = num(ex.get("snowValue", ex.get("snow")))
            if sn is not None and sn >= SNOW_IN:
                storm = True
                lines.append(f"{when}: snow {sn:g} in")
                keys.append(f"snow:{dd.get('date','')[:10]}:{part}")
    seen = set()
    for a in alerts:
        if not isinstance(a, dict):
            continue
        name = a.get("alertName") or a.get("name") or a.get("category") or ""
        if isinstance(name, dict):
            name = name.get("localized") or name.get("english") or ""
        if not name or a.get("isActive") is False or name in seen:
            continue
        seen.add(name)
        storm = True
        lines.append(f"Alert: {name}")
        keys.append(f"gov:{name}")
else:
    source = "National Weather Service point forecast"
    raw = subprocess.run(["curl", "-s", "-m", "30", "-A", "site-model-weather", URL],
                         capture_output=True, text=True).stdout
    j = json.loads(raw)
    d, t = j["data"], j["time"]
    hazards = [h for h in (d.get("hazard") or []) if h]
    names, labels = t["startPeriodName"], t["tempLabel"]
    temps, texts = d["temperature"], d["text"]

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
                  "lines": lines, "todo": todo[:4], "key": key,
                  "source": source}))
