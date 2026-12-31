# 28 River Park site model

Source for the 3D site model and home book, published as a claude.ai artifact (slug `616203d8-e0ef-4ad4-8fb9-8a95324fdf03`) and hosted at home in Docker.

**Running, changing, updating and backing up the home copy: [docs/MAINTAINING.md](docs/MAINTAINING.md).** Rules for AI coding tools: [AGENTS.md](AGENTS.md).

## How it fits together
Edit `src/`, run `node build.mjs`, and it writes the files the page serves into `artifact/`. Never edit those by hand. The build needs only Node: it joins the source files, syntax-checks every script, and sets each `?b=` cache stamp to a hash of its file.

| Folder | What it is |
|---|---|
| `src/index.html` | The page skeleton. Pulls in the styles, markup and scripts below. |
| `src/main/main.js` | Table of contents for the main script. Its parts are grouped by subject: `scene`, `house`, `land`, `plan`, `terrain`, `town`, `sky`, `walk`, `book`, `home`, `ui`, `maps`. |
| `src/addons/all.js` | Table of contents for the add-ons. Each one is self-contained and talks to the main script only through `window.RP`. |
| `src/markup/`, `src/styles/`, `src/boot/`, `src/engine/` | Panel tabs and property file, CSS, startup scripts, and the three.js r170 engine. |
| `src/data/tile-index.json` | Which flat map bundles live in upload storage (see Map files). |
| `artifact/` | Build output, plus the images in `d/`. |
| `tools/` | Python scripts: terrain and LiDAR (`dem/`), aerial and topo tiles (`pipeline/`), the map file index (`tile-index.py`) and the freeze and storm alert (`alert-check.py`). |
| `docker/`, `Dockerfile` | The home server: the same page with its own storage, weather and Home Assistant link. |
| `scans/` | The room scan viewer, a separate private artifact (slug `820b1472-be63-4487-84ed-c482dcddd00e`). Spark 2.4.0 + three.js 0.180 from jsDelivr. Reads splat files from the project's `scans/` and `uploads/` folders through the `files` capability; the room each scan belongs to is kept in its db (`rooms/<room>`). |
| `docs/` | Build notes: how add-ons hook into `window.RP`, the data sources, known gotchas, and the Google Calendar maintenance events. |

An include is a line of its own: `//@include path`, `/*@include path*/` or `<!--@include path-->`, relative to the file it is in. The build stops if a source file is included twice or not at all.

**The parts of the main script share one scope.** They are joined in the order `main.js` lists them, inside the same function, so a `const` in one part is visible in the parts after it. Order matters. New features should be add-ons: add a file to `src/addons/`, list it in `all.js`, and expose anything it needs in `src/main/bridge.js`.

## Not in this repo
- The roughly 480 generated map files (aerial and topo tiles, DEMs, flood drape, flat map bundles). They live in the artifact and in the map pack (`river-park-maps.zip`, kept with the project's files); `tools/` can rebuild the tiles and terrain.
- The home book data. It lives in the artifact's private database. The page saves a monthly records snapshot to the artifact's own storage, and Home > House health > Back up downloads the full .zip with photos and PDFs.

## Map files
One artifact version holds at most 512 files and 256 MiB. Uploads to the artifact have a separate allowance of 5,000 files and 1 GiB, and the page reads them at `/_blob/<id>`, signed out visitors included. A second artifact can't hold them: the page is not allowed to load files from one.

The largest flat map bundles (`t/<layer>/<key>.json`) are uploads, listed in `src/data/tile-index.json`. Any bundle the index does not name is served as a normal artifact file. **Do not delete those uploads.** To move more:
1. Upload the files to the artifact as assets, unchanged.
2. Run `python3 tools/tile-index.py files.json assets.json` and build.
3. Publish, open the page at `#file-check`, and only then remove the served copies the tool printed.

## Publishing to claude.ai
1. Re-read the live artifact first, because other sessions also edit it. If a sha256 from list_files differs from `artifact/` on main, bring that change into `src/` before you build.
2. `node build.mjs`
3. `cd tests && npm install --omit=dev && npm test` runs the real 3D smoke test (below). Publish only on green.
4. Publish the files the build says it wrote, then commit here with the artifact version id in the message.

## Tests
`tests/smoke.cjs` serves `artifact/` locally and opens 21 scenarios in headless Chromium with SwiftShader WebGL: desktop, phone, classic engine, porch, land story, showcase, photo mode, then and now, Hold the House, snow preview, the house report PDF (built and checked), the shared weather reading (write and read), and the map file check. three.js and jsPDF come from npm instead of the CDN, and `claude.use` is stubbed. It fails on any page error. Screenshots and the sample PDF land in `tests/out/`. GitHub runs it on every push that touches `src/`, `artifact/` or `tests/`, after checking that `artifact/` is what `src/` builds (`.github/workflows/smoke.yml`).

Map tiles are not in the repo, so the ground in screenshots is flat color there. That is expected.

## Hold the House (easter egg, 12/15/26)
Source: `src/addons/hold.js`. Ways in: knock three times on the front door while walking, search "hold the house" or "zombies", or the link hash `#hold-the-house`. It uses `RP.WK`, `RP.HS`, `RP.walkEnter`/`walkExit` from the bridge and `window.__wTapHook` in the walk tap handler. Debug handle: `window.RPHold`.

## Home Assistant sensors
`src/addons/home-assistant.js` shows basement sensors on the Home tab, read through the viewer's own "Home Assistant" connector. It is off until the db doc `meta/ha` is `{on:true}`. To turn it on: add `{server:"Home Assistant", tools:["homeassistant__GetLiveContext"]}` to the artifact's `mcp` declaration, then set that doc. Readings are never saved. Power comes from a Refoss EM16P: name its channels as in `SLOTS`, without the word "power", which the integration adds. `prototypes/ha/` is the separate preview page.
