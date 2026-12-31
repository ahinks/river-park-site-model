# Maintaining the site model

How the house model is hosted, changed, updated, backed up and fixed. It assumes no particular AI tool: everything here is plain files, Node and Docker. The short rules for coding agents are in [AGENTS.md](../AGENTS.md).

## The system

```
 phone or laptop ── http://<NAS>:8092 ──> river-park container (Node, no packages)
                                            ├─ page, libraries, fonts      in the image
                                            ├─ home book + photos + maps   in the volume, /data
                                            ├─ weather  <── National Weather Service, every 15 min
                                            └─ sensors  <── Home Assistant, only when a page asks
```

| Part | Where | Notes |
|---|---|---|
| The page | `src/`, built into `artifact/` by `node build.mjs` | Same code on the NAS and on claude.ai |
| The server | `docker/server.mjs` | Pages, files, `/api/*` |
| Home book storage | `docker/store.mjs` | SQLite in `/data/home-book.db`, attachments in `/data/files` |
| Import and map pack | `docker/import.mjs`, `docker/zip.mjs` | What Setup does with a file |
| Weather, Home Assistant | `docker/weather.mjs`, `docker/home-assistant.mjs` | One file per source |
| The seam | `docker/web/host.js` | Answers `claude.use(...)`, see below |
| Offline copy | `docker/localize.mjs` | Points libraries and fonts at local copies |
| Container | `Dockerfile`, `docker/stack.yml` | The stack Portainer runs |

**The seam is the design.** The page reaches the outside only through `claude.use(name)`. On claude.ai, claude.ai answers. At home, `host.js` answers with the same shapes: `db`, `assets`, `downloads`, `user` and `mcp`. So a page feature is written once and works in both places. If a feature needs a call that `host.js` lacks, add it there and in `server.mjs`, with a test. Page code asks `window.RP_HOST` only for wording.

## Install (once)

1. Portainer, **Images, Build a new image**: name `river-park:1`, **Upload** `river-park-app.tar` (made by `sh docker/pack.sh`), Dockerfile path `Dockerfile`, **Build the image**. The NAS needs internet for this step.
2. **Stacks, Add stack**: name `river-park`, paste `docker/stack.yml`, add settings, **Deploy the stack**.
3. Open `http://<NAS>:8092`. Setup asks for `river-park-maps.zip` and a home book backup. Make the backup on the claude.ai page, signed in: Home, House health, Back up.

After the backup is in, edit the home book only on the NAS. The two copies do not sync.

### Settings
They live in Portainer: Stacks, river-park, Editor, Environment variables.

| Setting | What it is |
|---|---|
| `HA_URL` | Home Assistant's address as the container sees it, such as `http://192.168.1.10:8123` |
| `HA_TOKEN` | A long-lived access token from a Home Assistant user that is **not** an administrator (that user's profile, Security) |
| `SITE_PASSWORD` | Optional. Any user name works. Without it, anyone on the home network can open and change the home book |
| `SITE_HOSTS` | Optional. Names the site may be opened by, comma separated. IP addresses always work |
| `SITE_VERSION` | The image number. This is also how you go back |
| `SITE_IMAGE` | Where images come from. `river-park` is one built on the NAS |

The owner types every password and token. A tool never asks for one, prints one or commits one. Keep the site off the internet: it is plain HTTP and holds private records.

## Change something

1. `git checkout -b <topic>` from `main`.
2. Edit, then `node build.mjs`. Commit `artifact/` with the source; CI fails if they differ.
3. Look at it: `npm ci --prefix docker` once, then
   `node docker/localize.mjs && DATA_DIR=/tmp/river-park SITE_DIR=docker/site node docker/server.mjs` and open http://localhost:8092/?go. Add the map file at `/setup` to see the real ground.
4. Test (below), open a pull request, merge on green.
5. Update the NAS.

| To change | Go to |
|---|---|
| A feature on the page | A new file in `src/addons/`, listed in `src/addons/all.js`. Expose what it needs in `src/main/bridge.js` |
| House, rooms, yard | `src/main/house/`, `src/addons/interior.js`, `src/addons/yard-finish.js` |
| Home book sections and fields | `SCHEMA` in `src/main/book/home-book.js`. Records have no fixed columns, so a new field needs no migration |
| A sensor | One line in `SLOTS` in `src/addons/home-assistant.js`. The server reads the same list |
| Another data source | One file in `docker/` shaped like `weather.mjs`: write a document, and every open page follows it |
| Map files | Rebuild with `tools/`, then make a new map pack: a `.zip` of the files at their served paths plus `river-park-maps.json` holding `{"files": <count>}` |
| Server settings | `docker/server.mjs` (last block), `docker/stack.yml`, and the table above |

### Tests
| Command | Checks |
|---|---|
| `npm test --prefix docker` | The server: storage, import, access rules, Home Assistant, weather. Seconds |
| `node docker/localize.mjs && node docker/test/browser.cjs` | The hosted page in a real browser, with nothing loading from outside. Needs `npm ci --prefix tests` |
| `MAPS=river-park-maps.zip BOOK=backup.zip node docker/test/browser.cjs` | The same with real files |
| `npm test --prefix tests` | Every view of the 3D page |

GitHub runs all but the real-file one on each push, and also starts the container and checks that data survives an update.

## Update the NAS

Every version has a number, so going back is one setting: `SITE_VERSION`. The home book and maps are in the volume and stay put.

**From GitHub (best once set up).** When `main` changes and the tests pass, GitHub stores the image as `ghcr.io/ahinks/river-park-site-model:<number>`. The number is the "Home server" run number on the Actions page. Then: Stacks, river-park, Editor, set `SITE_VERSION` to it, Update the stack.
One-time setup by the owner: a GitHub classic token with only `read:packages`, added in Portainer under Registries as a custom registry (`ghcr.io`, user `ahinks`), and `SITE_IMAGE=ghcr.io/ahinks/river-park-site-model` in the stack. These images are for Intel and AMD NAS models. On an ARM one, build on the NAS.

**By hand.** `sh docker/pack.sh`, build the tar in Portainer as `river-park:<next number>`, set `SITE_VERSION`, Update the stack.

Done when the container says healthy, `/setup` shows the same record count as before, and the model opens. If `docker/stack.yml` changed, paste it into the Editor too.

## Back up and restore

- **Every day** the server copies its database to `/data/backups` and keeps 14. Same disks, and no photos.
- **For real safety** press Back up on the page (Home, House health) now and then and keep the .zip off the NAS. It has every record and photo. To restore, add it at `/setup`.
- An import first saves a copy as `/data/backups/before-import-*.db`. To undo one: stop the stack, put that file in place of `/data/home-book.db`, delete `home-book.db-wal` and `home-book.db-shm`, start the stack.
- `river-park-maps.zip` is in the project's files. Keep a copy: rebuilding it takes hours.

## Home Assistant

- **Sensors on the model.** Set `HA_URL` and `HA_TOKEN`, update the stack. The card under House health shows sensors whose Home Assistant name matches `SLOTS` exactly, such as `Basement temperature`. Everything else is dropped by the server. The token never reaches a browser.
- **The model inside Home Assistant.** Settings, Dashboards, Add dashboard, Webpage, `http://<NAS>:8092`. It shows only when Home Assistant is opened at the same address as `HA_URL`.
- Readings can show that nobody is home. Never store or log them. Leak and freeze alarms belong in Home Assistant itself.

## Fix something

Read the container's log in Portainer first.

| Symptom | Cause and fix |
|---|---|
| Page does not open | Stack stopped, or the Synology firewall blocks 8092 |
| `does not know the name` | Open it by IP address, or add the name to `SITE_HOSTS` |
| Update fails to find the image | `SITE_VERSION` names an image that was never built, or the GitHub token expired |
| Ground is flat color, maps blank | Maps are missing. Check `/setup`, then open the page with `#file-check` |
| Home Assistant refuses the token | Make a new token, set `HA_TOKEN`, update the stack |
| Home Assistant does not answer | Check `HA_URL` from the container's side; the Synology firewall may block containers |
| No weather | The NAS has no internet, or the weather service changed its answer. Last reading hides after 6 hours |
| Blank dashboard in Home Assistant | It is open at a different address than `HA_URL` |

## The claude.ai page

It stays up as a separate copy until the owner retires it. Its publishing steps are in the main README. Differences at home: weather is the National Weather Service in place of AccuWeather, "Ask the house" is hidden because it needs Claude, everyone is one user in History, and Hold the House scores and storm checklist ticks start fresh because the backup leaves them out.
