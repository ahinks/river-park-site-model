# 12/15/26 round 2: smoother camera, 1966 house never shows sunk, snow keeps line contrast. Usage: python3 smooth-patch.py FILE (all.js or story source; index.html/work.html for snow)
import sys
fn=sys.argv[1]; s=open(fn).read(); n0=s
def rep(a,b):
    global s
    c=s.count(a)
    if c!=1: sys.exit(f'{fn}: expected 1 of {a[:80]!r}, found {c}')
    s=s.replace(a,b)
if 'function camTick' in s:
    # gentle sine ease (peak speed 1.6x average, was 3x with cubic), spin eased the same way
    rep("j.el+=dt; const k=Math.min(1,j.el/j.ms), e=easeIO(k), s=j.s;","j.el+=dt; const k=Math.min(1,j.el/j.ms), e=0.5-0.5*Math.cos(Math.PI*k), s=j.s;")
    rep("s.az+(az1-s.az)*e+j.spin*k); }","s.az+(az1-s.az)*e+j.spin*e); }")
    # follow filter that is the same at any frame rate
    rep("const c=camState(), f=Math.min(1,dt/350),","const c=camState(), f=1-Math.exp(-dt/350),")
    rep("if(k<1) CAM.raf=requestAnimationFrame(camTick); else CAM.job=null; }","if(k<1) CAM.raf=requestAnimationFrame(camTick); else { CAM.job=null; CAM.endT=performance.now(); } }")
    # the slow orbit eases in after a camera move instead of starting at full speed
    rep("const a=(c.drift==null?0.025:c.drift)*dt/1000, tg=ctl.target,","const rq=Math.min(1,(t-(CAM.endT||0))/2500), a=(c.drift==null?0.025:c.drift)*dt/1000*rq*rq*(3-2*rq), tg=ctl.target,")
    # 1966: the house is hidden while it waits to rise, so it never shows sunk in the ground
    rep("o.position.y=o.userData.lsY-44; }); shadow();","o.position.y=o.userData.lsY-44; o.visible=false; }); shadow();")
    rep("if(y0==null) return; const from=o.position.y;","if(y0==null) return; o.visible=true; const from=o.position.y;")
    rep("if(o.userData.lsY!=null){ o.position.y=o.userData.lsY; o.userData.lsY=null; } }); shadow(); RP.requestRender(); }","if(o.userData.lsY!=null){ o.position.y=o.userData.lsY; o.userData.lsY=null; } o.visible=true; }); shadow(); RP.requestRender(); }")
    # pausing in the 1966 chapter before the rise brings the house up instead of leaving it hidden
    rep("function setPlay(on){ P.run=on;","function setPlay(on){ if(!on&&P.i>=0&&CH[P.i]&&CH[P.i].k==='pins'&&HP().some(o=>o.userData.lsY!=null&&!o.visible)) houseRise(); P.run=on;")
if 'const SEASON_GLSL' in s:
    # snow keeps the ground's light and dark, so roads, lot lines and shadows still read
    rep("c=mix(c,vec3(0.93,0.95,0.98)*(0.80+0.3*l),uSnow);","c=mix(c,vec3(0.93,0.95,0.98)*(0.42+0.75*l),uSnow*(0.35+0.65*smoothstep(0.12,0.5,l)));")
open(fn,'w').write(s); print('ok',fn)
