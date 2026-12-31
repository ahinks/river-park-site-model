# Site model: rules for coding agents

A 3D model of one house plus its home book. It runs as one container on the owner's NAS, and as a claude.ai page. Read [docs/MAINTAINING.md](docs/MAINTAINING.md) before changing how it is hosted, updated or backed up. `README.md` covers the page's code.

## Commands
- Build: `node build.mjs`. Run it after any edit in `src/` and commit `artifact/` with it.
- Server tests: `npm ci --prefix docker && npm test --prefix docker`
- Hosted page in a browser: `npm ci --prefix tests && node docker/localize.mjs && node docker/test/browser.cjs`
- 3D page: `npm test --prefix tests`, or `cd tests && node smoke.cjs <name>` for one view.

## Rules
- Edit `src/`, never `artifact/`. A new page feature is a new file in `src/addons/`, listed in `all.js`.
- The page reaches the outside only through `claude.use(...)`. `docker/web/host.js` must answer whatever the page calls. Keep page code the same for both hosts.
- The server has no packages. Keep it that way unless Node truly can't do the job.
- Nothing on the hosted page may load from another site. The browser test fails if it does.
- Private records, backups, photos and map packs never go in git. The home book lives in the volume.
- Never ask for, print or commit a token or password. The owner enters them in Portainer.
- Never store or log Home Assistant readings.
- Ask the owner before touching the live stack, its volume or the live claude.ai page. Take a backup before anything that changes stored data.
- Changing what is stored must keep old records and old backup files readable.
- If behavior, settings or steps change, update `docs/MAINTAINING.md` in the same change.
- In text the owner reads: plain words, no dashes between clauses.
