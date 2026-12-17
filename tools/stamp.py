# Content-hash cache busting: rewrites the ?b= stamps in artifact/index.html (n/boot.js, x/all.js)
# to the first 10 hex digits of each file's sha256, so a stamp changes exactly when its file does.
# Also syntax-checks every script with node --check before you publish. Run: python3 tools/stamp.py
import hashlib, os, re, subprocess, sys, tempfile
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'artifact')
idx = os.path.join(A, 'index.html')
s = open(idx, encoding='utf-8').read()
ok = True
def check(name, code, module=False):
    global ok
    with tempfile.NamedTemporaryFile('w', suffix='.mjs' if module else '.js', delete=False, encoding='utf-8') as f: f.write(code)
    r = subprocess.run(['node', '--check', f.name], capture_output=True, text=True); os.unlink(f.name)
    if r.returncode: ok = False; print('SYNTAX ERROR in', name, '\n', r.stderr.strip()[:800])
for rel in ['n/boot.js', 'x/all.js']:
    code = open(os.path.join(A, rel), encoding='utf-8').read()
    check(rel, code, module=rel.startswith('n/'))
    h = hashlib.sha256(code.encode('utf-8')).hexdigest()[:10]
    s, n = re.subn(re.escape(rel) + r'\?b=[0-9a-z]+', rel + '?b=' + h, s)
    print(f'{rel:12} b={h}  ({n} reference{"s" if n != 1 else ""})')
for i, (attrs, body) in enumerate(re.findall(r'<script([^>]*)>(.*?)</script>', s, re.S)):
    if 'importmap' in attrs or 'application/json' in attrs or not body.strip(): continue
    check(f'index.html inline script #{i}', body, module='module' in attrs)
open(idx, 'w', encoding='utf-8').write(s)
print('syntax ok' if ok else 'FIX THE SYNTAX ERRORS ABOVE'); sys.exit(0 if ok else 1)
