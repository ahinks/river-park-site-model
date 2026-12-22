# Rebuilds src/data/tile-index.json, which tells the page which flat map bundles (t/<layer>/<key>.json) live in the
# artifact's upload storage. Bundles it does not name are served as ordinary artifact files.
#
#   python3 tools/tile-index.py files.json assets.json
#
# files.json:  the JSON answer of list_files for a version that still serves the bundles (path and sha256 of each)
# assets.json: the JSON answer of list_assets (opaque_id and sha256 of each upload)
# A bundle is matched to its upload by content hash, so the index can only point at an exact copy.
# Prints the served files that are now redundant: remove them in the publish that ships the new index.
import json, os, sys
files, assets = (json.load(open(p)) for p in sys.argv[1:3])
ids = {a['sha256']: a['opaque_id'] for a in assets['assets']}
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'data', 'tile-index.json')
index = json.load(open(out)) if os.path.exists(out) else {}
for f in files['files']:
    p = f['path']
    if p.startswith('t/') and p.count('/') == 2 and f.get('sha256') in ids:
        index[p[2:-5]] = ids[f['sha256']]
with open(out, 'w') as o:
    json.dump(dict(sorted(index.items())), o, indent=0); o.write('\n')
served = {f['path'] for f in files['files']}
print(json.dumps([f't/{k}.json' for k in sorted(index) if f't/{k}.json' in served]))
