
## Site model Phase 2 (built 2026-10-17)
- Ground is now the MassGIS spring 2025 aerial (flown 3/18 to 4/23/2025, leaves off): 15 cm around the lot (about 600 ft), about 0.85 m out to 0.55 mi, draped on USGS 3DEP bare earth (1 m near, 5 m far). Height exaggeration slider 1x to 5x. Ground at the house 233.5 ft NAVD88; relief within half a mile is about 20 ft below to 47 ft above the house
- Color infrared layer from the MassGIS 2025 CIR tile service (same flight). The 4-band JPEG 2000 download bucket was blocked from the build sandbox
- Trees and neighbor houses from USGS LiDAR MA_ME_MA_QL2_UTM18_L1_2015 (EPT, about 7 pts/m², no building class): 1,002 trees (139 evergreen, picked from the 2025 infrared), 24 neighbor buildings fitted as gable boxes. Tallest canopy about 123 ft; typical big trees 70 to 95 ft
- LiDAR is from 2015: trees within about 300 ft were checked by eye against the 2025 photo and 14 that are gone were removed (open lawn west/south of the neighbors, and where a newer house went in SE across the street). Houses built after 2015 (e.g. the pool house to the south) show only in the photo
- Trees cast shadows in the sun tool; bare crowns let about half through on Mar 20 and Dec 21. Tap a tree or neighbor house for height and distance
- Solar planner now ray-traces through trees, neighbor houses and terrain (Beer-Lambert through crowns: bare deciduous 0.06/m, in leaf May-Oct 0.20/m, evergreen 0.30/m) and cuts sky light by what blocks each part of the sky
- Best-spot rerun (3 x 430 W ground mount, 40° tilt, due south): spot moved from about (u -7, v -36) to (u 9, v -20), roughly 20 ft behind the south half of the house; 1,693 → 1,267 kWh/yr (26% shade loss, was 1.6%). 6 panels: 3,393 → 2,588 kWh/yr. House roof (east face, 23°): 1,335 → 1,239. Attached-garage roof (8/12, 172°): 1,682 → 1,483
- Not done: PVWatts v8 calibration (developer.nrel.gov unreachable from the sandbox) and OSM via Overpass (connection reset). Calibration URLs: open rack tilt 40 az 180, array_type=0; roof tilt 37 az 172, array_type=1 (37° matches a 9/12 garage roof facing 172°)
- Data files are published alongside the page (p2/near.jpg, far.jpg, cir.jpg, meta.json, grids.json)

## Update 2026-10-19: navigation pass + neighbor shed removed (artifact version 15)
- White shed (house frame u 60, v -36) removed: Alex says it's the neighbor's. The model had it straddling the north lot line. Removed from the 3D model, labels, sizes, tap/search, garage obstacle list and solar/garden shade boxes. Only the brown shed (8' x 10', ~80 sf, u 16 v -48) remains
- Knock-on: accessory-building total now uses 80 sf, not 160. Garage A (detached 14' x 24') goes from special permit to by right (336 + 80 = 416 of 462 sf). Garage C still needs a special permit (576 + 80 = 656). Coverage uses 926 + 245 + 80 + garage
- Explore tab: Sun & shade, Measure & mark, Terrain & trees and All layers are now collapsible (closed by default, open state remembered); closed headers show status (e.g. "Jun 21 · 3:00 pm"). Search results open the right section
- Plan tab split into Garage / Solar / Garden / Land switcher, one tool at a time. Solar panels and garden beds only show in the model on their own tool. Garage options are a 2-column chip grid; picked option's description and the verdict sit right under them; zoning moved below the planner. Solar verdict moved up under the mount choice. Garden bed planner moved above the soil reference
- Map controls: zoom in, zoom out, reset view buttons (bottom right on PC, under the compass on phone). Keys: + / - zoom, 0 reset, \ hide panel, / search. Shift-drag pans
- PC: panel can be hidden with the arrow button for a full-screen model; "28 River Park" button brings it back (remembered)
- Phone: bigger touch targets on toggles, segment buttons and tool buttons

## Update 2026-10-19 (later): yard re-measured from 7 aerial flights (artifact version 17)
- Sources: MassGIS tile services Massachusetts_Aerial_Imagery_2025, orthos2023, orthos2021, USGS_Orthos_2019 (all 15 cm, leaf-off spring), USGS_Orthos_2013_2014, imagery2015 (DigitalGlobe), DigitalGlobe_2011_2012; plus USGS 2015 QL2 LiDAR heights. Esri World Imagery, Esri Wayback and USGS NAIP were blocked from the sandbox
- Method: tiles reprojected into the model's house frame (u along the house toward north, v toward the road) at 0.25 ft/px; circle fit to the pool ledge per year; edges read from gridded crops and brightness profiles
- Pool: was 24' round at (37, -31.4). Now about 27' round (water ~26' across, top ledge ~29') centered (46.9, -34.6); center agrees within ~1 ft across 2019-2025. About 12 ft from the north lot line. Size inferred from the photos, not a spec sheet
- Pool deck: was 16' x 14' at u 30-46. Now ~19' wide (u 40.5-59.5), from v -9.5 to the pool ledge, dark rails on the house side and north side, stairs off the south end around v -12.5 to -15.5. LiDAR puts the deck ~3.5-4 ft up
- Shed: nothing at the old spot (16, -48) in any year. The one shed on the lot is ~10' x 16' (160 sf), ridge east-west, centered (38.8, -74.4): same shed as the 2011 MassGIS roof outline, visible 2021/2023/2025 (unclear in 2019). It sits ~2 ft past the far end of the new leach field
- Knock-on: shed now counts 160 sf (SHED_SF constant). Garage A goes back to special permit (336 + 160 = 496 > 462 sf) unless the shed goes or shrinks to ~126 sf. Coverage uses 926 + 245 + 160 + garage
- Driveway: old polygon was slanted (off up to ~9 ft at the road). Now straight, u -33.1 to -13.8 (~19' wide), v -2 to 88 (pavement edge), notched beside the porch; ~1,700 sf
- Rear deck: was 16' x 11'. Imagery suggests ~10' x 12' (u 0.2-9.8, v -0.1 to -12.2), medium confidence. 2025 photo shows a dark ~10' x 16' object over/next to the deck (gazebo or canopy?), not modeled
- Updated together: 3D geometry, labels, size list and dimension lines, tap cards, search, garage obstacles and accessory-cap check, solar shade boxes, solar/garden pool clearances, property file text
- Open: septic plan text said the leach field is "between the house and the pool"; with the corrected pool the modeled field sits behind the pool. Worth checking against the plan sheet

## Update 2026-10-19 (evening): tree fall reach, buried lines, network & smart home (artifact version 20)
Plan tab now has 7 tools: Garage, Solar, Garden, Land, Trees, Buried, Network.

### Trees (tree fall reach)
- Flags every 2015 LiDAR tree whose height (plus a growth allowance: 0 / +5 ft default / +10 ft) is at least its distance to the house, porch, rear deck, pool and deck, shed, driveway or a planned garage. Also flags trees within 1.5x their height of the house, and your trees that could reach a neighbor's house
- Result at +5 ft: 4 trees can reach the house or porch (1 the house itself, an ~85 ft tree about 75 ft away); 12 can reach the shed, 10 the pool and deck, 5 the driveway; 9 more within 1.5x height of the house; none of your trees can reach a neighbor's house
- Overlay (red/orange/yellow crown shells, fall lines to the nearest target) shows only while the Trees tool is open. Tree cards list what each tree can reach and which lot it stands on
- Caveat: height is not risk. Suggest an ISA Certified Arborist look at the red ones

### Buried lines
- New home book collection "buried" (fields: name, kind, status, owner, depth, notes, pts as "u,v u,v ..." in house-frame feet, files). APWA colors; status "Guess" draws dashed
- Seeded: "Water line from the well" as a guess, straight from the well cap (-3.6, 49.3) to the front wall by the pressure tank (34.8, 24.3), ~46 ft. Not located: electric service, gas service, cable/phone/fiber, softener dry well, pool pump power (each has a Trace button and a how-to-find tip)
- The 8/22/26 septic plan legend has water, electric and gas line symbols but none are drawn on sheet 1, so those routes are unknown
- Tools: Trace a line (tap bends, Finish), Check a spot (distances to every mapped line plus the septic tank, D-box, field and well casing; reminds about Dig Safe)
- Dig Safe facts used (mass.gov "About Dig Safe"): 811 or (888) 344-7233, 72 business hours' notice excluding weekends and holidays, ticket good 30 days, pre-mark in white, utilities only mark what they own, hand dig near marks (18 in. accuracy band), penalties up to $200,000 for gas and $1,000-$10,000 otherwise
- Buried lines are in the Utilities, Zoning and Survey presets

### Network & smart home
- New home book collection "net" (name, kind, floor, status, fov, range, make, model, IP, MAC, switch port, notes, u, v, yaw, files). Seeded 17 devices as status "Idea": rack and Home Assistant + Zigbee hub on the north wall of the basement utility side; AP 1 (1st floor ceiling, south half), AP 2 (2nd floor hall), AP 3 outdoor on the back wall (optional); cameras: driveway (front-south corner), doorbell, pool & back yard (back-north corner), back deck & south yard (porch back corner), north side; 5 leak sensors (water heater, well tank, softener, washer, boiler), basement temperature, well pressure
- Wi-Fi estimate per floor and yard, 2.4/5/6 GHz: free-space + exponent 2.4, walls from the listing floor plans (interior 3-5 dB, exterior 7-12, floor 10-16, foundation 18-30). At 5 GHz with the seed layout: basement 83% good (−67 dBm or better), 1st and 2nd floor 100%, yard 82% with AP 3 (about 32% without it)
- Cameras: view wedges clipped by the house, porch, chimney, shed and planned garage; all 8 key spots covered (front door, driveway by the house and at the street, back deck, pool stairs, shed door, north side, back yard south half)
- Cable runs from the rack: 9 runs, about 505 ft (one 1,000 ft box), longest about 93 ft; 16-port PoE switch with at least 120 W budget. Runs over 328 ft and buried runs are flagged
- Sensors: all 7 within about 40 ft and one floor of the hub
- Device cards: Move, Turn left/right 15° (cameras), Edit. Gear draws x-ray (through walls) and only while the Network tool is open
- Rack spot depends on where the internet line comes in; check providers on the FCC broadband map

### Still open
- Locate electric (overhead or underground?), gas meter and service, comms entry, softener dry well (ask for it on the septic as-built), pool pump power
- Basement 3D layout is still approximate; pressure tank position drives the well-line guess
