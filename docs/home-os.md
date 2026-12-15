# Home OS (site model), v1.1 2026-12-08, artifact version 1796736062-e58c

## What it is
The site model is now the hub for everything digital about 28 River Park Drive. v1 (12/4) added immersion (terrain, sky, water, time, seasons, sound, story tour, arrival), live weather, and the smart-home foundation (dashboard, phased device plan, Ask the house, house data export). v1.1 (12/8) adds a freeze and storm watch, an energy and bills tracker, and a "Can I build here?" plan tool. No devices are bought yet; the plan grows as they are.

## Where things are
- Home tab top: dashboard (greeting with the viewer's first name from the user capability, date, weather card when the feed is on, Freeze & storm watch, sunrise and sunset for today, maintenance status, smart home progress, flood zone), Ask the house, Story of your land, Save house data (.json).
- Home tab: Energy & bills (new), then Smart home plan: 4 phases (Foundation, Protect the house, Security, Wired extras) built from the gear list (Plan > Network). Status lifecycle Idea > Planned > Bought > Installed > Connected. Typical price ranges are my estimates, labeled.
- Plan tab: new first tool "Build here?" (then Garage, Solar, Garden, Land, Trees, Buried, Network).
- Home book: new Bills tab (collection `bills`).
- Layers tab: Through time slider (1857, 1870, 1893, 1894, 1912, 1952, 1979, 1990s, 2025) with crossfade, owner of the lot that year, what to look for; history pins later than the year dim. Flood water slider (215-245 ft NAVD88) with presets (river at LiDAR flight, yard low spot 225.3, FEMA 100-yr 228.6, house ground 233.48) and a readout of wet lot area and house margin. Display: season (spring/summer/fall/winter, photo layers only), graphics (Auto/High/Balanced/Battery), ambient sound (off by default), Live sky (real-time sun).
- 3D: town-wide hills; living sky follows Sun & shade, or the real time of day when Live sky is on (dawn, dusk, night with stars, ground dims at night); arrival fly-in once per browser session (skipped with reduced motion or a #view).

## Freeze & storm watch (v1.1)
- Code: ux3.js watch*. Card under the weather strip on the Home dashboard.
- With a fresh weather reading (< 6 h): events for hard freeze (low <= 20F), freeze (<= 32F), snow/ice, heavy rain (pop >= 80, not "chance"), wind (gusts >= 40 or "windy"), each with a short what-to-do list. Rain links to the flood view at 228.6 ft.
- Without weather (current state): says live weather is paused and shows only the checklist.
- "Winter ready" checklist, Nov 10 to Mar 31, 8 items tied to this house: outside faucets, bulkhead gaps (inspection 2.8.1), steel basement windows, boiler service (5.1.1), know the water and gas shutoffs, stake septic lids and well cap, power outage plan (no power = no well water and no heat), gutters (4.1.1). Checked state resets each winter; stored in db doc meta/ready for editors (shared), else localStorage.

## Energy & bills (v1.1)
- Home book collection `bills`: util (Electric/Gas/Other), end (period end date), days, use (kWh or therms), cost, notes, files (bill PDF). Quick-add form on the Home tab for editors.
- Tiles: latest electric kWh/day, gas therms/day, last-12-month spend. Charts: per-day use per bill (one hue, no dual axis), hover tooltips with dates, use, $/unit and normal outdoor temp.
- Gas weather model: therms = base x days + k x HDD, least squares, both >= 0, needs 3+ bills with a spread of cold and warm. Shows base (hot water, cooking) and k (heat), and draws an "expected for the weather" tick per bill. That's the baseline for measuring smart-home or insulation upgrades.
- HDD: estimated daily heating degree-days per month from NOAA 1991-2020 normal daily means at Bradley (27.1 29.6 37.8 49.5 60.0 68.9 74.3 72.5 64.8 53.0 42.3 32.6 F) with a normal spread; about 5,800 a year. It compares bills with a normal month, not actual weather; swap in real temperatures once a weather source exists.
- Bills are in the house data export and Ask the house manifest.

## Can I build here? (v1.1)
- Code: ux3.js bh*. Plan tool "Build here?". Pick a project: small shed, big shed or garage, addition, pool, swing set, garden bed, fence. The lot is painted at 1 ft cells (green fits, amber permit or care, red no, gray already built), and "Tap a spot" gives a verdict with reasons.
- Rules: zoning Table 7.2 (R-4 front 60, side 35, rear 40, coverage 25%); §7.3.1 small sheds (< 170 sf, < 12 ft) 5 ft side and rear, front setback still applies; §7.3.2 small buildings total <= 200 sf (existing shed 128 sf assessor / 160 sf aerials, so about 40-70 sf left); §7.43 pools follow the house setbacks. Title 5 310 CMR 15.211 from the new tank and Eljen field (tank 10 ft from foundations; SAS 10 ft from slab, 20 ft from cellar wall or in-ground pool). 780 CMR R105.2: no permit for sheds <= 200 sf or fences <= 7 ft; pools over 24 in need a permit. MassDEP 100 ft wetland buffer (only the back north corner). Planning rules (labeled as mine): swing set 6 ft clear zone (CPSC guidance) and 5 ft off the septic; garden 10 ft off the septic and 50 ft from the well; 10 ft well access for buildings; tax-map lines are not a survey.
- Verdict also flags low ground (< 228 ft) and mapped buried lines within 4 ft.
- Not modeled: septic reserve area; true lot lines (Land Court plan 17235-G would fix).

## Live weather (added 12/4, paused 12/5)
- Paused at Alex's request: the scheduled task "River Park live weather" (trig_01EkWbH29zwj96mfTyDaoVkB) is disabled, and ux2.js has `const WX_OFF=true` so the page doesn't read old readings. The Display toggle is now "Live sky" (real-time sun only).
- To bring back: pick a cheaper feed (an API, or a small Haiku-model task, still to decide), set WX_OFF=false, re-enable or replace the task. The freeze watch picks it up automatically.
- Design when on: NWS point forecast for 42.0554,-72.4526 (forecast.weather.gov MapClick JSON; observations from Westover AFB). The task uploads a JSON asset (kind "rp-weather"); the page reads the newest via the assets capability every 10 min. Only the owner and Editors can list assets, so public-link viewers don't see weather.

## Data and method
- t3dem.json: 545×492 grid, 100 ft cells over the region extent (ext3d.json), int16 decifeet relative to house ground 233.48 ft. Built by elev/dem.py from MassGIS LiDAR_Elevation_Symbolized tiles (z14, color ramp decoded in 3 segments: G 144-192; R 52-152; B 0-140) calibrated to 4 summits from the MassGIS basemap (Minnechoag 853/881/993, Rattlesnake Hill 1020; fit within 7 ft) and the USGS LiDAR far grid around the house (agrees within ~6 ft median). Inside ±2900 ft the exact LiDAR grid is used, feathered over 1500 ft. Valleys have ~10-15 ft steps (smoothed). Connecticut has no data (filled smooth; imagery there drawn neutral).
- Town plane shader (ux.js patchTown): hole inside ±2890 ft where the LiDAR lot meshes draw; season tint/saturation/snow; night darkening; no-data pixels shown as neutral land. patchGround applies season/night to lot ground materials.
- Water: two meshes from the LiDAR near (4 ft) and far (20 ft) grids; per-vertex depth = level - ground; discard where dry; fades at the edge of the LiDAR area. A flat "bathtub" level, labeled as such.
- Code: ux.js (terrain, window.__T3), ux2.js (v1, window.__hos), ux3.js (v1.1, window.__hos3), ux2.css + ux3.css; build_ux.py inserts them, adds the bills schema and Bills tab, and adds 'build' to the plan tools.
- Before republishing, diff the live index.html against a local rebuild: other sessions sometimes edit the live page (12/5 weather pause did).

## Capabilities
- Declared: assets, db (read/write interact, so public link viewers can't read the home book), downloads, user (profile), sample (Ask the house).
- Ask the house sends a house manifest (systems, maintenance, shutoffs, rooms, breakers, bills, contacts, devices, history, flood, current weather) to Claude with tools: fly_to_place, show_map_year, set_flood_level. Memoryless; last 3 exchanges kept.
- Not declared yet: mcp. Declaring a connector bars public sharing, and the page is public.

## Home Assistant path (when devices arrive)
1. Buy Phase 1 (rack, hub, APs); set statuses in the gear list as things arrive.
2. Run Home Assistant (dedicated box or VM) with Zigbee/Thread radio.
3. Add HA's Model Context Protocol Server integration; expose only chosen entities.
4. Add it to claude.ai as a custom connector; decide on sharing (household only).
5. Then: declare mcp with the connector's exact name and tools, map gear rows to entity ids (manifest already has ha_entity_id slots), show live states on the 3D gear and add controls to Ask the house.
- An outdoor weather sensor in HA could later replace the NWS feed; HA temperature sensors in the basement could drive the freeze watch directly; an energy monitor could feed the bills baseline daily.
- The HA kit download (Plan > Network) already makes floor-plan SVGs, a dashboard and an areas checklist.

## Ideas parked
- Tone mapping (ACES) skipped to keep paint colors true.
- Seasons on drawn maps off on purpose.
- Possible next: sun-hours map, home inventory, manuals and warranties with reminders, house-sitter sheet, window glow at night and real moon, live river level (needs a feed; nearby USGS gauge not checked yet).
