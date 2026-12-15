// 12/15/26 cinematic score: string-like pad, sub bass, timpani pulse, plucked arpeggio and bells through a hall reverb.
// Each era has its own chord, tempo and energy; every chapter opens on a low boom with a cymbal swell.
const ERA={ice:[38,45,52,57,64],native:[45,52,57,60,64],old:[50,57,62,66,69],bw:[40,47,55,59,62],k66:[48,55,59,64,67],now:[41,48,57,60,64],warm:[43,50,59,62,69]};
const TEMPO={ice:60,native:72,old:88,bw:66,k66:100,now:78,warm:84}, ENERGY={ice:.4,native:.6,old:.85,bw:.5,k66:.95,now:.65,warm:1};
const MU={ctx:null,m:null,bus:null,on:false,era:null,pad:null,tm:0,nt:0,st:0,lvl:0.5,
  init(){ if(this.ctx) return true; const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return false; try{
    const c=this.ctx=new AC(), m=this.m=c.createGain(); m.gain.value=0; const cp=c.createDynamicsCompressor(); cp.threshold.value=-18; cp.ratio.value=4; cp.attack.value=0.01; cp.release.value=0.3; m.connect(cp); cp.connect(c.destination);
    const bus=this.bus=c.createGain(); bus.connect(m);
    const len=c.sampleRate*3.2|0, ir=c.createBuffer(2,len,c.sampleRate); for(let ch=0;ch<2;ch++){ const d=ir.getChannelData(ch); for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.2); }
    const rv=c.createConvolver(); rv.buffer=ir; const wet=c.createGain(); wet.gain.value=0.55; bus.connect(rv); rv.connect(wet); wet.connect(m);
    const dl=c.createDelay(1.5), fb=c.createGain(), dw=c.createGain(); dl.delayTime.value=0.375; fb.gain.value=0.32; dw.gain.value=0.22; this.echo=c.createGain(); this.echo.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(dw); dw.connect(bus);
    this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate); const nd=this.noise.getChannelData(0); for(let i=0;i<nd.length;i++) nd[i]=Math.random()*2-1;
    return true; }catch(e){ return false; } },
  ramp(v,s){ if(!this.ctx) return; const g=this.m.gain, t=this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value,t); g.linearRampToValueAtTime(v,t+s); },
  start(){ if(!this.init()) return; this.ctx.resume&&this.ctx.resume(); this.on=true; this.ramp(this.lvl,2); clearInterval(this.tm); this.nt=this.ctx.currentTime+0.1; this.tm=setInterval(()=>this.tick(),80); },
  stop(){ this.on=false; clearInterval(this.tm); this.tm=0; if(!this.ctx) return; this.ramp(0,1.4); const t=this.ctx.currentTime; this.pad&&this.pad.forEach(o=>{ try{ o.stop(t+1.6); }catch(e){} }); this.pad=null; this.era=null; },
  duck(on){ if(this.on) this.ramp(on?this.lvl*0.55:this.lvl,0.5); },
  hz:n=>440*Math.pow(2,(n-69)/12),
  env(g,t,a,peak,d){ g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(peak,t+a); g.gain.exponentialRampToValueAtTime(0.0001,t+a+d); },
  set(k){ if(!this.ctx||!this.on||this.era===k) return; this.era=k; this.st=0; const c=this.ctx, t=c.currentTime, ns=ERA[k]||ERA.now;
    if(this.pad){ this.pad.forEach(o=>{ o.g.gain.setValueAtTime(o.g.gain.value,t); o.g.gain.linearRampToValueAtTime(0,t+2.5); try{ o.stop(t+2.7); }catch(e){} }); }
    const lp=c.createBiquadFilter(); lp.type='lowpass'; lp.Q.value=0.7; lp.frequency.setValueAtTime(300,t); lp.frequency.linearRampToValueAtTime(700+900*(ENERGY[k]||.6),t+6); lp.connect(this.bus);
    const lfo=c.createOscillator(), lg=c.createGain(); lfo.frequency.value=0.07; lg.gain.value=260; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(t);
    const voices=[]; ns.slice(1,5).forEach((n,i)=>[-7,7].forEach(dt=>{ const o=c.createOscillator(), g=c.createGain(); o.type='sawtooth'; o.frequency.value=this.hz(n); o.detune.value=dt; g.gain.value=0; g.gain.linearRampToValueAtTime(0.026,t+3); o.connect(g); g.connect(lp); o.start(t); o.g=g; voices.push(o); }));
    const sub=c.createOscillator(), sg=c.createGain(); sub.type='sine'; sub.frequency.value=this.hz(ns[0]-12); sg.gain.value=0; sg.gain.linearRampToValueAtTime(0.16,t+3); sub.connect(sg); sg.connect(this.m); sub.start(t); sub.g=sg; voices.push(sub);
    lfo.g={gain:{value:0,setValueAtTime(){},linearRampToValueAtTime(){}}}; voices.push(lfo); this.pad=voices; this.hit(t+0.05); },
  hit(t){ const c=this.ctx; if(!c) return; t=t||c.currentTime;
    const o=c.createOscillator(), g=c.createGain(); o.type='sine'; o.frequency.setValueAtTime(70,t); o.frequency.exponentialRampToValueAtTime(32,t+1.4); this.env(g,t,0.01,0.55,1.8); o.connect(g); g.connect(this.m); g.connect(this.bus); o.start(t); o.stop(t+2);
    const n=c.createBufferSource(), hp=c.createBiquadFilter(), ng=c.createGain(); n.buffer=this.noise; hp.type='highpass'; hp.frequency.value=5000; ng.gain.setValueAtTime(0.0001,t); ng.gain.linearRampToValueAtTime(0.05,t+0.9); ng.gain.exponentialRampToValueAtTime(0.0001,t+3.2); n.connect(hp); hp.connect(ng); ng.connect(this.bus); n.start(t); n.stop(t+3.3); },
  drum(t,v){ const c=this.ctx, o=c.createOscillator(), g=c.createGain(); o.type='sine'; o.frequency.setValueAtTime(110,t); o.frequency.exponentialRampToValueAtTime(48,t+0.35); this.env(g,t,0.005,v,0.5); o.connect(g); g.connect(this.m); g.connect(this.bus); o.start(t); o.stop(t+0.6); },
  pluck(t,n,v,d){ const c=this.ctx, o=c.createOscillator(), f=c.createBiquadFilter(), g=c.createGain(); o.type='triangle'; o.frequency.value=this.hz(n); f.type='lowpass'; f.frequency.setValueAtTime(3200,t); f.frequency.exponentialRampToValueAtTime(500,t+d); this.env(g,t,0.004,v,d); o.connect(f); f.connect(g); g.connect(this.bus); g.connect(this.echo); o.start(t); o.stop(t+d+0.1); },
  tick(){ if(!this.on||!this.era||!this.ctx) return; const c=this.ctx, ns=ERA[this.era], e=ENERGY[this.era]||.6, sp=60/(TEMPO[this.era]||76)/4;
    if(document.hidden){ this.nt=c.currentTime+0.1; return; }
    while(this.nt<c.currentTime+0.3){ const t=this.nt, s=this.st++, b=s%16, bar=Math.floor(s/16);
      if(bar>=1||e>.8){   // the first bar of a chapter is pad and boom only, then the pulse comes in
        if(b===0||(b===8&&e>.5)) this.drum(t,b===0?0.32:0.2); if(e>.85&&(b===6||b===14)) this.drum(t,0.12);
        const arp=[ns[1],ns[2],ns[3],ns[4],ns[3]+12,ns[4],ns[3],ns[2]].map(x=>x+12);
        if(e>=.55&&s%2===0) this.pluck(t,arp[(s/2)%8],0.07+0.04*e,0.5);
        else if(e>.9&&s%2) this.pluck(t,arp[((s-1)/2+4)%8],0.04,0.35);
        if(b===0&&bar%2===1) this.pluck(t,ns[4]+24,0.05,2.6); }
      this.nt+=sp; } } };
