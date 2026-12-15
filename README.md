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
1. Re-read the live artifact first, because other sessions also edit it.
2. Publish `artifact/x/all.js` (and `index.html` if it changed).
3. Bump the `all.js?b=` stamp in `index.html` on every `all.js` publish, or browsers keep serving the old file.
4. Commit here with the artifact version id in the message.
