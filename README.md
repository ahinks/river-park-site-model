# 28 River Park site model

Source for the 3D site model and home book, published as a claude.ai artifact (slug `616203d8-e0ef-4ad4-8fb9-8a95324fdf03`).

## Layout
| Folder | What it is |
|---|---|
| `artifact/` | Files served by the artifact that change often: `index.html` (main page), `x/all.js` (every add-on in one script), `n/boot.js` (three.js r170 engine), `d/` (images). |
| `addons/` | Readable source of each add-on. They are merged into `artifact/x/all.js`; new add-ons are appended there as one IIFE. |
| `tools/` | Python scripts: terrain and LiDAR (`dem/`), aerial and topo tile pipeline (`pipeline/`), the weather feed (`weather-make.py`) and the freeze and storm alert (`alert-check.py`). |
| `scans/` | The room scan viewer, a separate private artifact (slug `820b1472-be63-4487-84ed-c482dcddd00e`). Spark 2.4.0 + three.js 0.180 from jsDelivr. Reads splat files from the project's `scans/` and `uploads/` folders through the `files` capability; the room each scan belongs to is kept in its db (`rooms/<room>`). |
| `docs/` | Build notes: how add-ons hook into `window.RP`, the data sources, known gotchas, and the Google Calendar maintenance events. |

## Not in this repo
- The roughly 430 generated map files (aerial and topo tiles, DEMs, flood drape). They live only in the artifact; `tools/` can rebuild them.
- The home book data. It lives in the artifact's private database. The page saves a monthly records snapshot to the artifact's own storage, and Home > House health > Back up downloads the full .zip with photos and PDFs.

## Publishing
1. Re-read the live artifact first, because other sessions also edit it (compare sha256 from list_files with `artifact/`).
2. `python3 tools/stamp.py` sets the `?b=` cache stamps in `index.html` to content hashes of `n/boot.js` and `x/all.js` and syntax-checks every script. No more manual stamp bumps.
3. `cd tests && npm install --omit=dev && npm test` runs the real 3D smoke test (below). Publish only on green.
4. Publish `artifact/x/all.js` and `artifact/index.html`, then commit here with the artifact version id in the message.

## Tests
`tests/smoke.cjs` serves `artifact/` locally and opens 13 scenarios in headless Chromium with SwiftShader WebGL: desktop, phone, classic engine, porch, land story, showcase, photo mode, then and now, Hold the House, snow preview, the house report PDF (built and checked), and the shared weather reading (write and read). three.js and jsPDF come from npm instead of the CDN, and `claude.use` is stubbed. It fails on any page error. Screenshots and the sample PDF land in `tests/out/`. GitHub runs it on every push that touches `artifact/` or `tests/` (`.github/workflows/smoke.yml`).

Map tiles are not in the repo, so the ground in screenshots is flat color there. That is expected.

## Hold the House (easter egg, 12/15/26)
Source `addons/hold-src.js`, appended to the end of `artifact/x/all.js` by `tools/append-hold.sh` (rerun it after every edit of the source). Ways in: knock three times on the front door while walking, search "hold the house" or "zombies", or the link hash `#hold-the-house`. It uses `RP.WK`, `RP.HS`, `RP.walkEnter`/`walkExit` from the bridge and `window.__wTapHook` in the walk tap handler. Debug handle: `window.RPHold`.
