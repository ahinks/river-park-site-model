## Site model: walk mode (built 2026-10-22, artifact version 21; phone fixes versions 22 and 23; faster touch controls version 24; turn direction version 25)

First-person walk through the house and yard at true scale. Entry: Explore tab > "Walk around" (under Views), search "walk" or any room name, or "Walk here" on any yard/tree/neighbor card. Exit with the X button or Esc; the camera flies back to the view you left and restores your layers.

### Scale
- Model units are feet. Eye height = height x 0.936 (6' 0" tall -> eyes at 5' 7.4"). Height picker 3' 0" to 6' 8", remembered per browser
- Walk 4.4 ft/s (3 mph), Shift to jog 11 ft/s on a keyboard. Lens 58° vertical by default, scroll or pinch to zoom (resets each walk)
- Entering walk forces true scale: floors joined (explode 0), terrain exaggeration 1x; both restored on exit

### Controls
- Look direction (version 25, Alex said left and right were backwards): dragging or swiping right now turns you right, on touch and mouse. Up/down drag is unchanged (drag down tilts the view up, like pulling the scene)
- PC: WASD or arrows (Q/E or Left/Right turn), drag to look, click a spot to glide there (ring + distance readout under the cursor), Page Up / Page Down for stairs, compass = face north, +/- lens, 0 = exit to Lot view
- Phone/tablet (version 24, Alex asked for faster finger navigation):
  - Stick speed follows how far you push: about 1.5 ft/s at a nudge, 8 ft/s (about 5 mph) at the ring, and pulling your thumb past the ring runs up to 22 ft/s (15 mph). A label above the stick shows Walk / Jog / Run and mph; the stick turns yellow when running. Stick right strafes right
  - Swipe to turn: one full-width swipe turns you about 180°
  - Tap a spot to go there: glide at 28 ft/s, capped at 1.5 s
  - Pinch to zoom the lens
- HUD: Exit, where you are (floor + room from the listing plans), up/down stairs, Go to (18 spots: front yard, driveway at the street, driveway by the porch, back yard, back deck, pool deck, shed; front entry, living room, kitchen, dining, porch; upstairs hall, primary, back and front bedrooms; basement family and utility rooms)

### How it works
- Collision uses the model's own meshes (walls, glass, porch screens and knee walls, rails, decks, stairs, shed, neighbor houses, planned garage/solar/garden when shown) with short body rays at knee, chest and head height; LiDAR tree trunks and the pool water are circles. Max step 19 in. (the model has no porch or deck steps)
- Ground outside the house is the USGS 3DEP surface; terrain writes depth while walking so hills hide what is behind them
- Doorways drawn closed in the model are passable: front door, and the porch's two screen doors placed from the listing plan (back door to the deck at u -4.6 to -0.55, front door at u -15.3 to -11.7)
- No stairwells are modeled, so stairs are portals: walk into the main stair from the front entry (up), into the basement stair from the 1st-floor hall (down), into the hall stair opening upstairs (down), or up the basement stair treads (up)
- While walking: sky dome, see-through window glass (sun patches come through), see-through deck rails, lighter ceiling bounce indoors, roof underside shown as drywall upstairs and on the porch, basement pieces outlined, labels hidden

### Phone black screen: cause and fixes
- Cause (found 2026-10-22 from the on-screen error Alex sent: "Cannot read properties of null (reading 'sun')"): garden beds saved in the phone's browser from an earlier visit. At startup the Garden panel tried to show their sun hours before they were computed, which threw and stopped the rest of the startup, so the 3D view never drew. The bug predates walk mode (also in version 20); clean test browsers never hit it
- Version 23 fix: the Garden panel shows "Checking the sun…" and computes the saved beds' sun hours once the LiDAR trees load
- Version 23 safety net: startup is a boot() step scheduled early; if any later part throws, the 3D view still starts with what loaded and the error shows in the banner
- Version 22 (kept): on-screen red banner for load/runtime errors and lost WebGL context (with Reload); no extra light in walk mode (adding one rebuilds every shader); walk mode renders at 1.5x pixel ratio on phones/tablets
- Tested with saved-state combos (garden beds, heat map, solar array, garage with apartment, plan tab, network tool, front trees shown, panel hidden, custom height): all load and walk

### Known limits
- Interior is the listing floor plan extruded (walls, doors, windows); no furniture, trim or interior ceilings beyond the slabs and roof underside
- Basement layout still approximate (Alex flagged it as wrong; fix pending)
- Ground texture is the 15 cm aerial, so it looks soft at eye level
