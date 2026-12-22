#!/bin/sh
# Rebuild the Hold the House section of artifact/x/all.js from addons/hold-src.js.
# The section sits between the start and end marker comments; anything other add-ons appended after it is kept.
set -e
cd "$(dirname "$0")/.."
python3 - <<'P'
m='/* ===== x/hold.js (Hold the House easter egg; source addons/hold-src.js) ===== */'
e='/* ===== end x/hold.js ===== */'
p='artifact/x/all.js'; s=open(p).read(); src=open('addons/hold-src.js').read()
block=m+'\n'+src+e+'\n'
i=s.find(m)
if i<0: s=s.rstrip('\n')+'\n\n'+block
else:
    j=s.find(e,i); assert j>=0, 'end marker missing'
    s=s[:i]+block+s[j+len(e)+1:]
open(p,'w').write(s)
P
node --check artifact/x/all.js
