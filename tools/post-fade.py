# 12/15/26: mill signposts fade out as the camera closes in (gone under about 1,500 ft from the view target). Usage: python3 post-fade.py FILE
import sys
fn=sys.argv[1]; s=open(fn).read()
a="L.position.y=h+260; s.add(L); return s; });\n  g.userData.st=st; const [cx,cz]=T3.ll2w(42.056,-72.415);"
b="""L.position.y=h+260; s.add(L); s.traverse(o=>{ if(!o.material) return; o.onBeforeRender=(r,sc,cam)=>{ let d=1e9; try{ d=cam.position.distanceTo(RP.controls.target); }catch(e){} const k=Math.max(0,Math.min(1,(d-3000)/4000)); o.material._pre=o.material.opacity; o.material.opacity*=k*k*(3-2*k); }; o.onAfterRender=()=>{ if(o.material._pre!=null){ o.material.opacity=o.material._pre; o.material._pre=null; } }; }); return s; });\n  g.userData.st=st; const [cx,cz]=T3.ll2w(42.056,-72.415);"""
if s.count(a)!=1: sys.exit('anchor count %d'%s.count(a))
open(fn,'w').write(s.replace(a,b)); print('ok',fn)
