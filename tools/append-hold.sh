#!/bin/sh
# Rebuild the Hold the House tail of artifact/x/all.js from addons/hold-src.js
set -e
cd "$(dirname "$0")/.."
M='/* ===== x/hold.js (Hold the House easter egg; source addons/hold-src.js) ===== */'
python3 - "$M" <<'P'
import sys; m=sys.argv[1]; p='artifact/x/all.js'; s=open(p).read(); i=s.find(m)
s=(s[:i].rstrip('\n') if i>=0 else s.rstrip('\n'))+'\n\n'+m+'\n'+open('addons/hold-src.js').read()
open(p,'w').write(s)
P
node --check artifact/x/all.js
