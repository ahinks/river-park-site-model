// ======================= ambient sound (off until you turn it on) =======================
const AU={ctx:null,on:false};
function noiseBuf(ctx){ const b=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate), d=b.getChannelData(0); let l=0; for(let i=0;i<d.length;i++){ const w=Math.random()*2-1; l=(l+0.02*w)/1.02; d[i]=w*0.4+l*3; } return b; }
function audioStart(){ if(AU.ctx){ AU.ctx.resume(); return; } const C=window.AudioContext||window.webkitAudioContext; if(!C) return; const ctx=new C(); AU.ctx=ctx;
  const master=ctx.createGain(); master.gain.value=0.55; master.connect(ctx.destination); AU.master=master; const buf=noiseBuf(ctx);
  const src=(f,q,type)=>{ const s=ctx.createBufferSource(); s.buffer=buf; s.loop=true; const fl=ctx.createBiquadFilter(); fl.type=type||'bandpass'; fl.frequency.value=f; fl.Q.value=q; const g=ctx.createGain(); g.gain.value=0; s.connect(fl); fl.connect(g); g.connect(master); s.start(); return g; };
  AU.river=src(520,0.7); AU.river2=src(1500,0.9); AU.wind=src(260,0.5,'lowpass');
  const chirp=()=>{ if(!AU.on) return; const day=skyEl>2&&SEASON!=='winter'; const t=ctx.currentTime;
    if(day&&AU.near>0.05){ const n=2+Math.floor(Math.random()*4), base=2600+Math.random()*1800; for(let k=0;k<n;k++){ const o=ctx.createOscillator(), g=ctx.createGain(), s=t+k*0.13;
        o.frequency.setValueAtTime(base,s); o.frequency.exponentialRampToValueAtTime(base*(1.25+Math.random()*0.4),s+0.09); g.gain.setValueAtTime(0,s); g.gain.linearRampToValueAtTime(0.05*AU.near,s+0.02); g.gain.exponentialRampToValueAtTime(0.0001,s+0.11);
        o.connect(g); g.connect(master); o.start(s); o.stop(s+0.13); } }
    else if(skyEl<-4&&(SEASON==='spring'||SEASON==='summer')&&AU.near>0.05){ for(let k=0;k<6;k++){ const o=ctx.createOscillator(), g=ctx.createGain(), s=t+k*0.06; o.frequency.value=SEASON==='spring'?2900:4300;
        g.gain.setValueAtTime(0,s); g.gain.linearRampToValueAtTime(0.025*AU.near,s+0.015); g.gain.linearRampToValueAtTime(0,s+0.045); o.connect(g); g.connect(master); o.start(s); o.stop(s+0.05); } }
    AU.tm=setTimeout(chirp,(day?1400:700)+Math.random()*(day?4200:900)); };
  AU.chirp=chirp; }
function audioTick(d){ if(!AU.on||!AU.ctx) return; const t=controls.target, dh=Math.hypot(t.x,t.z), near=clamp(1-(d-150)/2500,0,1)*clamp(1-(dh-600)/2500,0,1);
  AU.near=near; const now=AU.ctx.currentTime, set=(g,v)=>g.gain.setTargetAtTime(v,now,0.4);
  set(AU.river,0.22*near*(WATER.on?1.6:1)); set(AU.river2,0.06*near); set(AU.wind,0.05+0.25*clamp((d-1500)/12000,0,1)); }
function setAudio(on){ AU.on=on; LS.set('rp-snd',on?'1':'0'); if(on){ audioStart(); clearTimeout(AU.tm); AU.chirp&&AU.chirp(); } else if(AU.ctx){ AU.ctx.suspend(); clearTimeout(AU.tm); } if($('ds-snd')) $('ds-snd').checked=on; }
document.addEventListener('visibilitychange',()=>{ if(AU.ctx){ if(document.hidden) AU.ctx.suspend(); else if(AU.on) AU.ctx.resume(); } });

