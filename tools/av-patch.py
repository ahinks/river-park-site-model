# 12/15/26 land story: calm canoe, opt-in narrator, cinematic score. Usage: python3 av-patch.py FILE MU_JS
import sys,re
fn,mu=sys.argv[1],open(sys.argv[2]).read().strip()
s=open(fn).read()
def rep(a,b,cnt=1):
    global s
    n=s.count(a)
    if n!=cnt: sys.exit(f'expected {cnt} of: {a[:90]!r}, found {n}')
    s=s.replace(a,b)
# 1. canoe: short reach that ends at the camp, arc-length motion, damped heading, bob and roll
old_p=s[s.index("  g.userData.paddle=ms=>{ const n=path.length;"):]
old_p=old_p[:old_p.index("  return g; }")]
rep(old_p,"""  { const lo=ci>=8?ci-8:ci+8, raw=(lo<ci?path.slice(lo,ci+1):path.slice(ci,lo+1).reverse());
    const sm=raw.map((p,i)=>{ const a=raw[Math.max(0,i-2)], b=raw[Math.min(raw.length-1,i+2)]; return i===0||i===raw.length-1?p:[(a[0]+p[0]*2+b[0])/4,(a[1]+p[1]*2+b[1])/4]; });
    const L=[0]; for(let i=1;i<sm.length;i++) L.push(L[i-1]+Math.hypot(sm[i][0]-sm[i-1][0],sm[i][1]-sm[i-1][1])); const tot=L[L.length-1]||1;
    const at=d=>{ d=Math.max(0,Math.min(tot,d)); let i=1; while(i<L.length-1&&L[i]<d) i++; const r=(d-L[i-1])/((L[i]-L[i-1])||1), a=sm[i-1], b=sm[i]; return [a[0]+(b[0]-a[0])*r,a[1]+(b[1]-a[1])*r]; };
    const place=(d,yaw)=>{ const p=at(d), q=at(d+14), t=performance.now()/1000; let want=Math.atan2(-(q[1]-p[1]),q[0]-p[0]); if(yaw==null) yaw=want; let dA=want-yaw; dA=Math.atan2(Math.sin(dA),Math.cos(dA)); yaw+=dA*0.06;
      canoe.position.copy(at3(p[0],p[1],0.4+Math.sin(t*1.3)*0.12)); canoe.rotation.set(Math.sin(t*0.9)*0.025,yaw,Math.sin(t*1.3+1)*0.015,'YXZ');
      canoe.children.forEach((c,j)=>{ if(j&&c.geometry.type==='CylinderGeometry') c.rotation.x=Math.sin(t*2.2+j)*0.22; }); return yaw; };
    let yaw=null; place(0,null);
    g.userData.paddle=ms=>{ yaw=null; tween(ms,k=>{ const u=0.5*k+0.5*Math.sin(k*Math.PI/2); yaw=place(u*tot,yaw); }); }; }
""")
rep("c.userData.paddle(19000)","c.userData.paddle(20000)")
rep("camTrack(()=>c.userData.canoe.position,650,0.9,17000,0.45)","camTrack(()=>c.userData.canoe.position,220,1.0,17500,0.18)")
# 1b. the site map is a flat plane at y 0 that hides the river valley (terrain about -9 there): keep camp props on top of it
a=s.index("function mkCamp(){"); b=s.index("// 3. a working mill")
body=s[a:b].replace("at3(","at3c(").replace("function mkCamp(){","function mkCamp(){ const at3c=(x,z,dy)=>{ const v=at3(x,z,dy); v.y=Math.max(v.y,dy||0); return v; };",1)
body=body.replace("at3c(p[0],p[1],0.4+Math.sin(t*1.3)*0.12)","at3c(p[0],p[1],1+Math.sin(t*1.3)*0.12)")
s=s[:a]+body+s[b:]
# 2. narrator is opt-in and separate from music
rep("const VO={ok:'speechSynthesis' in window&&typeof SpeechSynthesisUtterance!=='undefined',tok:0,voice:null};",
    "const VO={ok:'speechSynthesis' in window&&typeof SpeechSynthesisUtterance!=='undefined',tok:0,voice:null,on:RPX.LS.get('rp-ls-voice','0')==='1'};")
i0=s.index("function pickVoice(){"); i1=s.index("\n",s.index("return v[0]; }",i0))
s=s[:i0]+"""function pickVoice(){ if(!VO.ok) return null; const v=speechSynthesis.getVoices().filter(x=>/^en(-|_)?/i.test(x.lang)); if(!v.length) return null;
  const us=x=>/en[-_]us/i.test(x.lang)?1:0, pref=[/online \\(natural\\)/i,/natural|neural/i,/premium/i,/enhanced/i,/google us english/i,/google uk english (fe)?male/i,/ava|zoe|evan|nathan|samantha/i,/network/i,/aria|jenny|guy|daniel/i];
  for(const r of pref){ const h=v.filter(x=>r.test(x.name)).sort((a,b)=>us(b)-us(a)||(b.localService?0:1)-(a.localService?0:1))[0]; if(h) return h; } return v.find(us)||v[0]; }"""+s[i1:]
rep("u.rate=0.95;","u.rate=0.92;")
rep("function narrate(c,j,wait){ hush();","function narrate(c,j,wait){ if(!VO.on||!VO.ok){ hush(); clearTimeout(P.voT); P.vo=false; return; } hush();")
rep("if(P.el&&SND.on) say(['Welcome home.'","if(P.el&&SND.on&&VO.on) say(['Welcome home.'")
rep("""<button class="snd" aria-pressed="${SND.on}" aria-label="Narration and music">${IC.snd}<span>${SND.on?'Sound on':'Sound off'}</span></button>""",
    """${VO.ok?`<button class="vo" aria-pressed="${VO.on}" aria-label="Narrator voice">${VO.on?'Narrator on':'Narrator off'}</button>`:''}<button class="snd" aria-pressed="${SND.on}" aria-label="Music">${IC.snd}<span>${SND.on?'Music on':'Music off'}</span></button>""")
rep("el.querySelector('.snd').onclick=()=>soundTo(!SND.on);","el.querySelector('.snd').onclick=()=>soundTo(!SND.on); const vb=el.querySelector('.vo'); if(vb) vb.onclick=()=>voiceTo(!VO.on);")
rep("b.querySelector('span').textContent=on?'Sound on':'Sound off'; }","b.querySelector('span').textContent=on?'Music on':'Music off'; }")
rep("function soundTo(on){","function voiceTo(on){ VO.on=on; RPX.LS.set('rp-ls-voice',on?'1':'0'); const b=P.el&&P.el.querySelector('.vo'); if(b){ b.setAttribute('aria-pressed',on); b.textContent=on?'Narrator on':'Narrator off'; }\n  if(on&&VO.ok){ try{ speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); }catch(e){} if(P.run&&P.i>=0) narrate(CH[P.i],P.say||0,200); } else { hush(); clearTimeout(P.voT); P.vo=false; } }\nfunction soundTo(on){")
rep(".ls-n .snd{margin-left:auto}.ls-n .snd[aria-pressed=false]{opacity:.7}",".ls-n .vo{margin-left:auto}.ls-n .snd{margin-left:6px}.ls-n .vo:only-of-type{margin-left:auto}.ls-n .snd[aria-pressed=false],.ls-n .vo[aria-pressed=false]{opacity:.7}")
rep('data-s="1">Play with sound</button>','data-s="1">Play with music</button>')
rep('Narration and music. Headphones help.','A film score plays. The narrator voice is optional on the card.')
# 3. new score, same interface
a=s.index("// generative score: a slow pad chord"); b=s.index("// dip to black between chapters")
s=s[:a]+mu+"\n"+s[b:]
open(fn,'w').write(s); print('ok',fn)
