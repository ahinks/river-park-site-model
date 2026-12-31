//@include data/site-data.js
(function(){
//@include scene/setup.js
//@include scene/site.js
//@include house/shell.js
//@include house/gambrel.js
//@include house/siding.js
//@include scene/yard.js
//@include land/septic.js
//@include land/zoning.js
//@include plan/garage.js
//@include scene/driveway.js
//@include scene/sizes.js
//@include house/basement.js
//@include ui/controls.js
//@include maps/tile-bundles.js
//@include maps/area-map.js
//@include book/property-file.js
//@include book/home-book.js
//@include book/pins.js
//@include scene/sun.js
//@include ui/pointer.js
//@include ui/inspect.js
//@include ui/presets-tabs.js
//@include ui/home-tab.js
//@include ui/search.js
//@include ui/sheet-camera.js
//@include plan/solar.js
//@include terrain/ground.js
//@include terrain/trees-neighbors.js
//@include terrain/drape.js
//@include terrain/solar-shade.js
//@include terrain/load.js
//@include plan/garden.js
//@include land/trace-tool.js
//@include land/tree-reach.js
//@include land/buried-lines.js
//@include land/network.js
//@include land/tool-hooks.js
//@include walk/setup.js
//@include walk/collision.js
//@include walk/rooms-stairs.js
//@include walk/glide.js
//@include walk/view.js
//@include walk/controls.js
//@include house/paint.js
// ======================================================================================================
// 10/25/26: HOME BOOK ON THE MAP, SAVED VIEWS, EMERGENCY VIEW, BACKUP, HOME ASSISTANT KIT
// Shutoffs and systems carry a floor and a spot (u, v in house-frame feet), drawn as badges you can see
// through walls. Saved views live in the home book ("views"); Emergency is built in. Backups and the Home
// Assistant kit are zip files built here (stored, not compressed) and offered through the downloads capability.
// ======================================================================================================
{
//@include book/records-on-map.js
//@include book/emergency.js
//@include book/saved-views.js
//@include book/zip.js
//@include book/backup.js
//@include book/home-assistant-kit.js
//@include book/wiring.js
}

/* 12/3/26: Google Earth style navigation, the town map and places inside the 3D view, one Layers tab */
(function(){
//@include town/setup.js
//@include town/navigation.js
//@include town/town-terrain.js
//@include town/flood-lot.js
//@include town/sharp-tiles.js
//@include town/place-pins.js
//@include town/per-frame.js
//@include town/layers-tab.js
})();

/* 12/4/26 Home OS v1: living sky, quality presets, flood water, time travel, seasons, sound, story tour, arrival,
   Home dashboard, smart home plan, Ask the house, house data export. Hooks into ux.js through window.__T3. */
(function(){
//@include sky/setup.js
//@include sky/living-sky.js
//@include sky/quality.js
//@include sky/flood-water.js
//@include sky/time-travel.js
//@include sky/seasons.js
//@include sky/sound.js
//@include sky/weather.js
//@include sky/per-frame.js
//@include sky/layers-tab.js
//@include sky/story-tour.js
//@include sky/arrival.js
//@include home/dashboard.js
//@include sky/start.js
})();

/* 12/8/26 Home OS v1.1: freeze & storm watch, energy & bills tracker, "Can I build here?".
   Runs inside the main page script after ux2.js, so it can use the lot model (SEP, Z, GEO, L, OBST, BOOK ...). */
(function(){
//@include home/setup.js
//@include home/storm-watch.js
//@include home/energy-bills.js
//@include plan/build-check.js
//@include terrain/sharp-far-ring.js
//@include home/start.js
//@include home/today-deep-links.js
})();

//@include bridge.js

})();
