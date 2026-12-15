# Applies the 12/15/26 land story polish to a fresh copy of x/all.js (or story sources). Usage: python3 story-patch.py file
import sys
f=sys.argv[1]; s=open(f).read()
R=[
("const dt=Math.min(100,t-CAM.last); CAM.last=t;","const dt=Math.min(1000,t-CAM.last); CAM.last=t;"),
("const f=t=>{ if(!P.el) return; const dt=Math.min(100,t-P.last); P.last=t; const c=CH[P.i];","const f=t=>{ if(!P.el) return; const dt=Math.min(1000,t-P.last); P.last=t; const c=CH[P.i];   // real time, so a slow frame rate never stretches the film"),
("function setPlay(on){ P.run=on; P.auto=on; P.manual=false; P.last=performance.now(); const b=P.el&&P.el.querySelector('.pp');",
 "function setPlay(on){ P.run=on; P.auto=on; P.manual=false; P.last=performance.now(); P.el&&P.el.classList.toggle('run',on); const b=P.el&&P.el.querySelector('.pp');"),
("function open(i){ if(SND.on) MU.init();","function open(i){ document.body.classList.add('ls-cine'); if(SND.on) MU.init();"),
("function close(){ cancelAnimationFrame(P.raf); hush();","function close(){ document.body.classList.remove('ls-cine'); cancelAnimationFrame(P.raf); hush();"),
("@media (min-width:900px){.ls{left:calc(50% + 175px);width:min(560px,calc(100vw - 420px))}}",
 "@media (min-width:900px){.ls{width:min(600px,calc(100vw - 40px))}}\n.ls-cine #panel,.ls-cine .mapctl,.ls-cine #hint,.ls-cine #compass,.ls-cine #tech-hud,.ls-cine .tabbar,.ls-cine #today,.ls-cine #rp-coach{opacity:0!important;pointer-events:none!important;transition:opacity .8s ease}\n.ls.run .ls-p .s:not(.on){display:none}.ls.run .ls-p .s.on{font-size:16.5px;line-height:1.5;animation:lsSub .7s ease both}@keyframes lsSub{from{opacity:0;transform:translateY(6px)}}\n@media (prefers-reduced-motion:reduce){.ls.run .ls-p .s.on{animation:none}}"),
("@media (min-width:900px){.ls-yr{left:calc(50% + 175px);width:calc(100vw - 400px)}}","@media (min-width:900px){.ls-yr{width:calc(100vw - 40px)}}"),
("camTrack(()=>c.userData.canoe.position,150,1.12,17000,0.7)","camTrack(()=>c.userData.canoe.position,650,0.9,17000,0.45)"),
("[4800,()=>{ const f=groups.farm; if(f&&f.userData.plow){ f.userData.plow(15000); camTrack(()=>f.userData.team.position,110,1.16,10500,0.6); } }]",
 "[4800,g=>{ const f=groups.farm; if(g.userData.label) g.userData.label.visible=false; bg('aerial'); if(f&&f.userData.plow){ f.userData.plow(15000); camTrack(()=>f.userData.team.position,150,1.08,10500,0.5); } }]"),
("[15500,g=>{ const at=g.userData.at; if(at) camMove([at[0],at[1],2400,0.78,null],5000,0.2); }]",
 "[15500,g=>{ if(g.userData.label) g.userData.label.visible=true; bg('m1870'); const at=g.userData.at; if(at) camMove([at[0],at[1],2400,0.55,null],5000,0.2); }]"),
("m.userData.spin(); const [x,z]=m.userData.c; camMove([x+20,z+20,190,1.2,null,gY(x,z)+10],6500,0.6);","m.userData.spin(); bg('aerial'); const [x,z]=m.userData.c; camMove([x+20,z+20,300,1.1,null,gY(x,z)+10],6500,0.5);"),
("[17500,()=>{ const [cx,cz]=T3.ll2w(42.056,-72.415); camMove([cx,cz,15000,0.85,null],5500,0.15); }]","[17500,()=>{ bg('m1870'); const [cx,cz]=T3.ll2w(42.056,-72.415); camMove([cx,cz,15000,0.85,null],5500,0.15); }]"),
("new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0.8,depthWrite:false,side:T.DoubleSide,fog:false})); sheet.renderOrder=5;",
 "new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0.8,depthWrite:false,depthTest:false,side:T.DoubleSide,fog:false})); sheet.renderOrder=5;"),
("s1=lab('Twohig farm, 1869 (approx.)',{h:60}); s1.position.set(c[0],y+30,c[1]); g.add(s1);","s1=lab('Twohig farm, 1869 (approx.)',{h:60}); s1.position.set(c[0],y+30,c[1]); g.add(s1); g.userData.label=s1;"),
("g.userData.at=[c[0],c[1],2600,0.72,null]; g.userData.swap=","g.userData.at=[c[0],c[1],2600,0.55,null]; g.userData.swap="),
("camTrack(()=>b.userData.dot.position,950,0.72","camTrack(()=>b.userData.dot.position,850,0.52"),
("dur:OWN.length*2400+2500,src:'Hampden Registry deeds and Land Court certificates; atlases 1857 to 1912.',at:[hw.x,hw.z,1400,0.7,null]","dur:OWN.length*2400+2500,src:'Hampden Registry deeds and Land Court certificates; atlases 1857 to 1912.',at:[hw.x,hw.z,1400,0.5,null]"),
("[[2800,()=>camMove([hw.x,hw.z,900,0.85,null]","[[2800,()=>camMove([hw.x,hw.z,900,0.6,null]"),
]
EXTRA=[]
try:
  exec(open('/home/user/rp/story-patch-extra.py').read())
except FileNotFoundError: pass
n=0
for a,b in R+EXTRA:
  c=s.count(a)
  if c==1: s=s.replace(a,b); n+=1
  elif s.count(b)>=1: pass
  else: print('MISSING',a[:80])
open(f,'w').write(s); print('applied',n)
