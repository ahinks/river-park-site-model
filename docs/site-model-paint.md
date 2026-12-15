## Site model update 2026-10-23: paint color picker (artifact version 27)

- Explore tab has a new "Paint colors" section, between "Terrain & trees" and "All layers". It's also in search ("paint") and on the house tap card ("Try paint colors")
- Palettes: Current (white vinyl, burgundy shutters and door), Sage (SW Evergreen Fog 9130, SW Alabaster 7008 trim, keep the burgundy), Sage, black (Tricorn Black SW 6258 shutters and door), Warm greige (BM Revere Pewter HC-172, BM White Dove OC-17 trim, SW Urbane Bronze 7048 shutters and door), Keep the white (BM Essex Green shutters, BM Caliente AF-290 door; Essex Green code not confirmed)
- Each part (siding, trim, shutters, front door) has a color swatch. Changing one makes a "Custom" palette. The choice is remembered per browser
- "See the front" jumps to the street view. The roof and brick chimney stay as they are
- How it works: the outside faces of the walls, gable ends, rear dormer and the band between floors are split onto their own siding material at load. A face counts as outside if a point 0.35 ft out from it is off the main footprint or above the gambrel. Interior walls keep their original color in walk mode. The porch counts as outside, so the house wall inside the porch is painted too
- Trim and shutter colors also show on the few trim pieces visible from inside (window casings, dormer fascia)
- Colors come from the paint makers' published values. Screen color is approximate
- House build year: Alex says the house is 1965. The model's property file and house card still say 1974 (per the assessor); not changed yet
