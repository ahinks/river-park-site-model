# Site model: historic maps, town map in 3D, controls (updated 2026-12-08, artifact version 1796742374-7906)

## How to get around
- Mouse: left-drag moves the ground, right-drag or Shift+drag tilts and turns, scroll zooms toward the pointer, double-click flies in. Compass click turns north up.
- Map buttons (bottom right): zoom in/out, 2D/3D (T), whole town (G), reset to lot (0).
- Phone: one finger moves, two fingers zoom, turn and tilt.
- Sections are Explore, Layers, Places, Plan, Home (keys 1 to 5). Maintenance count badge sits on Home; M still opens it.

## Where the old maps are
- Flat map: Places > "Flat map with filters & old maps" > Background list; Compare list for a swipe divider; Flood zones checkbox.
- 3D: Layers > "Town map under the 3D view" (also re-skins the lot's ground).
- Plan tab: Flood risk, Owners of your land, Before the house 1894/1912.

## Coverage (12/4)
- Today's maps (street, aerial 2025, LiDAR relief, LiDAR slope, USGS topo 1979, aerial 1990s, FEMA flood) cover a region box around every pin: lat 42.025 to 42.158, lon -72.554 to -72.356 (region.json), z10-15 outside town, full detail inside town and near home.
- Historic maps (1857, 1870, 1894, 1912 atlases, 1893/1944/1958 topos, 1951-52 aerial) cover Hampden only (plus the quads' own extents).

## Resolution audit (12/8)
| Surface | Before | After | Limit |
|---|---|---|---|
| Lot ground, ±610 ft (p2/near.jpg) | 0.48 ft/px | same | Already at the 2025 imagery's native 15 cm |
| Ring around the lot, ±2900 ft (2025 aerial) | 2.8 ft/px (far.jpg 2048) | 1.4 ft/px (p2/far4k.jpg 4096, z18) | Loaded only on desktops or Graphics = High; phones keep 2048 |
| 3D detail patch away from home | tiles to z17, 2048 canvas | tiles to z18, 4096 canvas on desktop/High | Aerial, slope, FEMA have z18 |
| Flat map + 3D, 1979 topo | z16 | z17 within 2 mi of the house | z18 from the service is just upsampled |
| Flat map + 3D, 1990s B&W photos | z17 | z18 within 1 mi of the house | About native 0.5 m |
| 1894 Richards atlas | z15 from a 3000 px copy (4.2 m/px) | Full-res scan (1.17 m/px): z15-16 town-wide, z17 within 2 mi; 3D near/far textures from z17 | Done 12/8 |
| 1912 Richards atlas | z15 (4.6 m/px) | Full-res (1.7 m/px): z15-16; z10-14 rebuilt from the new z15 so the paper color matches across zooms; 3D textures from z16 | Done 12/8 |
| 1870 Beers atlas | z15 (3.1 m/px) | Full-res (2.3 m/px): z15-16 | Only 1.33x; done 12/8 |
| 1857 Walling | z15 | same | Our scan already was the full-res original |
| Town-wide 3D textures (p4) | 4096 modern, 2048 historic | same | Modern at the single-texture limit; historic 2048 already matches native |
- Scripts: addzoom.py <layer> <service> <z> <radius_mi> [q] merges deeper MassGIS tiles into bundles. hires/: o2n.py / o2n2.py fit old-scan → full-res-scan affines (hires/o2n.json); chain.py reproduces each layer's existing z15 warp (1894: gcp1894 two-page fit + v94_use.json field, diff 1.9; 1912: gcp1912 order 2 + v_m1912.json field, diff 2.1; 1870: rewarp CFG + F70.npy); build_hi.py <key> <Zmin> <Zmax> [radius] renders new zooms from the full-res scan through that exact warp, keeping the old alpha/clipping; lowz.py <key> rebuilds z10-14 from z15; cmp.py makes before/after crops.
- Full-res files (in Alex's Downloads and hires/): hampden-1894-richards-p62-left/right.jpg stitched to hires/m1894_full.jpg (10788x7040, ark 70797x264 canvas index 61 "image 62"); hampden-1912-richards-plate15.jpg (ark cr56qw63h canvas index 17 "image 18", id 9019vw256, x 5300 to end; 7,366 matches to the old copy); hampden-1870-beers-p41-wilbraham.jpg (ark fn109m314 canvas index 40, id wd378h684); hampden-1857-walling.jpg (crop, same res as before). Wrong pages, not used: hampden-1870-beers-p40.jpg (Longmeadow), hampden-1894-richards.jpg (Blandford), hampden-1912-richards-right.jpg (Plate 14).
- Lesson: SIFT "inliers" can lock onto repeated plate furniture (legend, index map, tabs). Check each scan by eye and test 2-3 known spots before building.
- Digital Commonwealth is blocked from the cloud shell; fetch via the built-in browser (IIIF region URLs: iiif.digitalcommonwealth.org/iiif/2/<id>/<x,y,w,h>/full/0/default.jpg), save to Downloads one file per call (each triggers a save prompt), then stage from the connected Downloads folder.
- Garage planner: the planned garage now draws only while Plan > Garage is open.

## Alignment (12/4)
- Method for 1870/1894/1912: render at z15, block-match MassGIS Base_Streets road lines (roads15.npy) to the old map's dark line work, filter outliers, thin-plate correction field, re-warp from the scans (refine.py + dfield.py, then align2.py). Score = mean distance (px at z15, ~3.5 m/px) from today's roads to the nearest old dark line, capped at 8; lower is better.
- 1894 Richards: 5.1 → 3.7 px; median local shift ~40 m → ~12-15 m. Pages fitted separately (gcp1894.json).
- 1912 Richards: 4.2 → 2.95 px.
- 1870 Beers: affine 4.97 → 4.41 with F70.npy (41 vectors). About 40-50 m.
- 1857 Walling (12/4 second pass, r1857.py): road matching fails (faint lines, pink paper), so hand-read junctions on the scan and modern intersections computed from NBR.roads. Split at the cloth fold strip (scan x 712-755): west half affine on 4 points, residuals ~10 m; east half affine on 6 points, residuals 30-85 m (map distortion). Seam strip pixels are left transparent.
- USGS topos and the 1951-52 aerial were already aligned.
- rewarp.py accepts a .npy field (2×H×W pixel offsets) as well as vector JSON.

## 1870 proposed railroad
- rr1870_line.json traced from the re-warped 1870 tiles. Flat map (always, legend) and 3D (dashed line with pins). Pin at 42.0613,-72.4498, about 2,250 ft north of the house.

## Drawn map sources
Leventhal Center (Boston Public Library) via Digital Commonwealth, no known copyright restrictions: 1857 Walling (commonwealth:9s161909b, image id 9s1619103), 1870 Beers (fn109m314, Wilbraham page index 40), 1894 Richards (70797x264, Hampden spread index 61 "image 62", pages 124-125), 1912 Richards (cr56qw63h, Plate 15 at index 17).

## Pins
Fishing and history pins, mill sites, old grist and saw mill pond, blanket factory, charcoal kilns, sand pit and haul road, 1870s proposed railroad, two quarry candidates (south Chapin Rd, Ames Rd; LiDAR reading). Drawn-map positions are approximate.

## Plans tab
No blueprints exist online. Building Dept (Wendel Hulbert, 413-566-2151 x250) for permit 53's back side and later permits; the Plante family may have builder sketches. Open: model front setback about 50 ft vs permit 40 ft; shed 128 sf assessor vs 160 sf model.

## Build notes
- Base is index.orig.html (includes the other session's HOWTO maintenance links). Check the live version before republishing; diff the live index.html against a local rebuild.
- Publishing: per-call limit 64 MiB and 256 files; only re-send changed bundles. layers.json is read by build.py (bundle lists), not served.
- In build.py's area-map JS, group names gR, gC are taken; railroad group is gRR.
- Helpers: crops.py (crop any layer at z with lat/lon readout), g57.py (project modern junctions onto the 1857 scan).

## Still open
- 1951-52 aerials (UMass MacConnell): UMass asks that publishing or redistribution go through UMass SCUA; the artifact is public.
