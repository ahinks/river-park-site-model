# Site model add-ons (12/8/26, artifact version 1796748699-3048)

> 12/22/26: the code now lives in `src/` and is assembled by `node build.mjs` (see README). In the older notes below, "x/name.js" means `src/addons/name.js`, and "main script" means the parts listed in `src/main/main.js`.

## How new features are built now
- Main script ends with a bridge, `window.RP` (scene, local, BOOK, INFO, INSPECT, placeStart, TH, trees, tNear, texCir ...). Add a name there when an add-on needs it.
- Each feature is its own artifact file under `x/`, loaded after the main script: `x/kit.js` (helpers: RPX.ready, addTool, onFrame, onPick, dash, ring, label), `x/stakeout.js`, `x/repairs.js`, `x/look.js`, `x/x.css`.
- Plan tools: `PLAN_IDS` array replaces the two hardcoded lists; `RPX.addTool(id,label,html,onVis,before)` adds a chip and section.
- To change a feature: edit_version with path x/<file>.js. index.html stays untouched.

## Find it (Plan > Find it)
- Artifact frame blocks geolocation, so no GPS. Tool picks the best two corners (house, porch, shed) and gives two tape lengths, plus a square-off-the-wall method. Back-solve: type measured tapes, it shows the real spot and saves a map pin.
- Check: well "look here first" gives 27'1" from the north front corner and 44'9" from the porch-end front corner, same as the 1966 driller.

## Repairs (Plan > Repairs, Home book > Repairs)
- New home book collection `fixes` (title, item, pri 1-4, status Open/Planned/Done/Fixed at closing, area, cost, who, notes, floor, u, v, files). 27 rows from the 10/21/26 inspection written 12/8 (ids insp-00..26). Not in page code, so public-link viewers don't see it.
- Pins x-ray through walls, colored by priority. Basement spots (water heater, boiler, panel) approximate.

## Look
- Near terrain gets tiling detail that fades out by 220 ft. Grass tufts while walking, masked by the color-infrared photo, colored from the aerial. Trees: multi-lobe crowns, tiered evergreens, bare branches when leaves are off, sway while walking. Graphics Battery (or phone on Auto) uses less.
- Not checked visually: the cloud check can't run WebGL or reach the three.js CDN.

## LiDAR terrain (x/terrain.js, version 1796750415-a5b4)
- Lot (±600 ft) and ring (to 2900 ft) were already USGS 3DEP 1 m LiDAR heights; checked against the 1 m tiles: median diff 0.0 ft near, 0.05 ft far.
- Town hills (t3dem.json, decoded from colored MassGIS tiles) were off by median 8 ft, p90 20 ft. New p5/t3dem50.json: 50 ft grid from USGS 1 m DEM (MA_ME_MA_QL2_UTM18_L1_2015, tiles x70-71 y466-468, 4 m overview, 12 m smoothing). Connecticut/gaps keep old values. Loaded on computers and Graphics High only, via __T3.reloadDEM.
- Relief textures p5/relief-near.png (±660 ft, 1.72 ft/px, from 1 m) and relief-far.png (±2900 ft, 5.66 ft/px, from 4 m): R=dh/dx, G=dh/dz, value 0.5+slope*0.5, row 0 = north (flipY false). Shading follows the sun light; replaces the baked NW vertex hillshade. Town gets the same from the 50 ft grid.
- Fetch scripts in /mnt/project-files/site-model-src/dem/ (S3 range reads of the COG overviews with tifffile). World to UTM18: xf.py (LCC MA mainland + T3D.xf), fit error 4 mm.

## 12/8/26 batch (version 1796754081-4bae)
- x/calendar.js: Home tab "Maintenance on your calendar", .ics via downloads. UID rp-maint-<id>@28riverpark so re-imports update in Apple/Outlook; Google Calendar import may duplicate.
- p5/t3dem50.json now includes Connecticut USGS 1 m LiDAR (scripts in site-model-src/dem/getct.py).
- Phone pass: LOWMEM halves town textures to 2048 px; touch devices use p5/near-m.jpg unless rp-q is high.
- x/lighting.js: Layers > Display "Lighting (test)" Classic/Natural (localStorage rp-light, default classic). Natural = Khronos PBR Neutral via CustomToneMapping, sun x1.45, hemi x0.78, contact shadows under trees and around the house. No three.js upgrade (r128 internals; WebGL can't be checked here).
- 12/8/26 bug: x/terrain.js put `#include <color_fragment>` mid-line, three.js only expands includes at line start, so the lot and ring ground shaders failed to compile (plain ground, beige hole in town view). Fixed in 1796762118-ac61. Rule: every #include on its own line.
- 12/9/26 Engine switch: index.html keeps main scripts as type="text/rp-main"; RPRUN() runs them. Default = n/boot.js (three r170 via importmap, shims for encoding/light units, Neutral tone mapping, GTAO on desktop, fitted shadows). Layers > Display "Graphics engine" (localStorage rp-engine 'classic' = old r128). Hash #current-engine / #next-engine force one.
- 12/9/26 x/tiles.js: Aerial 2025 town map = quadtree of 512 px tiles, a/index.json + a/s/*.webp sheets (80) + a/dem20.json. 20 mi square, levels 0-8, 0.5 m within 3168 ft. Sources: MassGIS coq2025 15 cm (band 4 is NIR, NOT alpha: convert RGB), Sentinel-2 10 m for CT/gaps (USDA NAIP host resets TLS from cloud). Pipeline: site-model-src/pipeline/fetch.py, cut.py.
- Gotchas: never set renderOrder on the tiles Group (groupOrder sorts it before the sky dome, which has depthTest off and paints over). Tiles strip patchTown's near-black->grey line (it speckles shadows). Hiding tFar from afar exposes a flat base plate; leave it.
- Browser pane caches artifact files: add ?v=N to the URL to see a new publish. Load takes ~60 s there.
- 12/9/26 Topo tiles (tp/, TileSet('tp') keyed to town map topo79): MassGIS images/usgs_topo25k_tiff (4 km tiles, MA state plane m, 2.55 m) + USGS HTMC 1:24,000 GeoTIFFs for CT and the state-line strip (NAD27; polyconic or LCC per GeoKey 3075). NAD27 offset measured by phase correlation vs MassGIS: DLAT=-0.083" DLON=-1.87" (run topo.py with those env vars). Pipeline: pipeline/topo.py, pack.py (8x8 sheets, q55, L4 inside 20 mi only).
- Artifact caps: 512 files and 256 MiB per version. After topo: ~491 files, ~254 MiB. Anything new must free space first (t/<layer>/ bundles still feed the 2D plan map, so keep them).
- 12/9/26 Flood zones over tiles: x/tiles.js draws p4/fema.webp as its own drape (town extent, 50%, skips the lot ring) whenever a tile set is on. Add-ons can't see main-script consts like T3D: use window.__T3.T3D (added). Images must load via fetch + createImageBitmap (an <img src> path failed here). Removed p4/aerial.webp and p4/topo79.webp (tiles replaced them).

## Motion and trees (12/9/26, x/motion.js)
- #mc-trees button in #mapctl drives #l-trees. Trees fade between 2200 and 3400 ft camera distance.
- Wind: onBeforeCompile on iDec/iEv (cache key |wind). Off on phones, Battery mode, reduced motion.
- Fly-in once per session (sessionStorage rp-intro). Panel ease in x.css (rp-in).

## Polish (12/10/26, x/polish.js)
- Map dissolve: wraps RP.renderer.render to grab the last screen frame in a microtask, shows it on canvas.xf-ov, fades after T3.setTown resolves. Wraps __T3.setTown and captures #t3-bg clicks.
- Play the day button (#xs-play) sweeps #stime (step 1 while playing).
- Story tour (window.__tour wrapped): house hidden before 1963, rises at the 1960s stop, l-nbr hidden pre-1963 and restored, autoRotate drift after 2.6 s, progress bar #tour-bar.
- Already existed before this: flyTo glides for pins, go() 900 ms eases for rooms, era crossfade between old maps, Through time slider, story tour.
- 12/10/26: tour has 16 stops (STOPS in main script; lab = label, build:1 = house rise). Dwell 17 s (22 s reduced), flyTo x1.8 via window.__flyK during the tour, dissolve 1.3 s. New stops sourced from the MHC 1982 Hampden reconnaissance survey, the page's deed research, and the NWS 1938 hurricane page.
- 12/10/26: tour now 24 stops, from 230 million years ago. fast:1 stops dwell 0.6x (Tour.dur()). Extra sources: NPS Dinosaur Trackway page, Wikipedia Lake Hitchcock, USGS GQ-678 (lake level ~202 ft near Springfield), CT Explored Avon Paleoindian site, Wikipedia Siege of Springfield, Hampden and 2011 tornado pages, NWS Aug 1955 page.
- 12/10/26 x/motion2.js: sliding tab pill (.xt-ind), word reveal in tour captions, year count-up, slow push-in during drift, Lake Hitchcock sheet (a/dem20.json, depthTest off, vertex alpha = depth below the 166 to 202 ft tilted level). A plain plane z-fought with tiles at 30k ft; the masked sheet fixed it.
- Coverage check 12/10/26: aerial (CT part is Sentinel-2 10 m), topo, terrain reach 20 mi. Flood zones are town only: hazards.fema.gov is blocked from the cloud container.
- 12/10/26 x/materials.js: shader patterns (object space, feet) on RP.roofMat, sideMat, sideMatC, deckMat (exposed on the bridge), plus a sun highlight on r170 only. Sky shader in main got fbm clouds (uCloud 0.42 + 0.5 x live cloud, uTime drift) and a warm sun-side horizon band.
- 12/10/26 x/basement2.js: basement items seen in Hinksy's 3 clips (bridge now exposes base, BF, BC, whiteApp). Spots marked ≈ placed by eye; room sizes unchanged. Laundry not seen in the clips.
- 12/10/26 later: 40 basement photos (IMG_1000021243-283). Laundry moved to east wall opposite the bifold door, boiler slid south to v~16.5, L bench on the north wall, grow tent by the stair framing. Wall assignments are a best guess from photo views; Hinksy to confirm with a sketch.

## 12/10/26 basement rebuilt (main script block + x/basement2.js)
Stair anchor: stair u 20.35–23.4, top v 12.3 (kitchen hall) down to v≈22.5. Bifold door sits in a CROSS wall at v 12.3–12.65 (u 14.5–20.35), door u 16.6–19.4, just west of the stair top. Laundry straight through it on the back wall (dryer 16.3–19.0, washer 19.2–21.9) under a window. Bar alcove u 0.7–14.5, v 0.7–12.3 (freezer, fridge, bar, curtained window). Workshop back-east: paneled wall+door u 25.3–34, L bench along back wall with return under east window. East wall: water heater, boiler (flue v 12.7), Generac + panel (v 15.4–19.8). Front-east corner: gas meter, well tank, softener, brine, grow tent by the stair's east studs. Rack at foot of stair (family side). Uncertain (by eye): panel wall, paneled door's purpose, cross wall exact v, bench length.

## 12/10/26 x/ground.js (ground surfaces, moving river, fall/winter)
- Chains onto tNear material after look.js det patch (needs userData.det). SURF_PRE at map_fragment sorts the aerial by color: turf (not gray, not blue), asphalt (dark gray), gravel (light gray). SURF_POST at color_fragment keeps paved areas plowed in winter and adds snow sparkle.
- River: ShaderMaterial ribbon 26 ft wide on RP.GEO.stream (GEO added to the RP bridge), draped with RP.TH, and it flows from the higher LiDAR end. Hidden unless the near aerial is showing.
- Seasons read input[name=ds-season]. Fall sets per-tree instance colors (decMat white). Winter sets snow 0.85, roof color e9eef2, an evergreen emissive, river ice, and falling-snow Points around the camera. Reduced motion freezes the river and the snow.

## 12/10/26 bulkhead (x/basement2.js, plus the ground cut-out in the main script)
- Assumed to sit outside the wood-paneled back-wall door (u 25.7–28.3). Concrete areaway u 25.0–29.3, v 0 to -6. Steps rise away from the house. A standard steel hatch (4'3" x 6', 2'6" high at the house) is in RP.local, so it shows in every view. Both basement hole polygons (makeHole, p2Hole) have a notch out to v -6.4. Position and size are estimates.

## 12/10/26 x/night.js + x/xray.js (497 files)
- night.js: a moon button (#mc-night) sets #stime to its max (21:00) and turns l-sun on; pressing again restores the previous time. House glass materials (transparent, bluish, opacity<0.6) get a warm emissive tint scaled by __T3.U.night. The screened-porch screens glow too. Glow sprites and ground pools sit at the front door (17.9,24.7), the deck door (6.2,-0.3) and the porch ceiling (-8,4.8). Those fixture spots are assumed.
- xray.js: an eye button (#mc-xray). TubeGeometry with depthTest off, APWA colors. Solid lines are from records (sewer, tank and field from the septic plan). Faded lines are estimated (well line, interior supply, all gas routes, the gas service to the street, the electric run). The well bore is drawn 109 ft deep, with bedrock at 57 ft (1966 record, likely).

## 12/10/26 z-fight fix, fades, peel, X-ray flow, technical look (500 files: AT THE 512 CAP SOON)
- Flood striping fixed in x/tiles.js: the flood sheet is now 200x200 and each vertex takes the max ground within half a cell, +5 ft. The main depth range is near=clamp(d/250,2,120).
- x/fade.js: after a UI tap it watches the children of scene/site/house/local/base for 1.6 s. Changed objects fade over 480 ms using per-mesh material clones. Groups with more than 300 meshes are skipped. It calls window.__peelHook.
- x/peel.js: spring (k210, c20) on f1/f2/roof/base y. Hidden levels lift as they fade (roof 22, f2 14, f1 8, base -10). f1, f2, roof and clipU were added to the RP bridge.
- x/xray.js: ShaderMaterial tubes with pulses moving along uv.x (gas service reversed so it flows street to meter). Interior X-ray lines don't follow the basement when Split.
- x/tech.js: EdgesGeometry outlines on house/base meshes, a mono HUD (lat/lon, HDG, TILT, ALT, scale bar), and Display toggle ds-tech (LS rp-tech, default on). The survey grid lives in the ground.js shader (window.__gridU).
