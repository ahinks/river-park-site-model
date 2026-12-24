/* ===== x/glass.js ===== */
;(function(){
/* 12/11/26 Glass menus. Panels, map controls, cards and the readout become see-through frosted glass:
   lower opacity, stronger blur and colour lift, a light top edge. The render loop only draws when
   something changes, so the blur costs nothing while the view is still. Phones and low-core devices
   get a lighter blur. Turned off by Display > Glass menus, and by the system's reduce-transparency setting. */
RPX.ready(RP=>{
const LS=RPX.LS, $=id=>document.getElementById(id), root=document.documentElement;
const S=':is(.panel,.insp,.area,.popen,.mapctl,.compass,.hint,.wk-bar,.placebar,.p3card,.en-tip,.mapwrap .legend,.keys,.bmload,#tech-hud)';
const css=`
:root.glass{--glass:rgb(248 251 250 / .7);--glass-line:rgb(255 255 255 / .6);--glass-hi:rgb(255 255 255 / .7);--glass-tour:rgb(18 26 30 / .5)}
:root.glass[data-theme="dark"]{--glass:rgb(14 20 18 / .76);--glass-line:rgb(255 255 255 / .13);--glass-hi:rgb(255 255 255 / .16)}
@media (prefers-color-scheme:dark){:root.glass:not([data-theme="light"]){--glass:rgb(14 20 18 / .76);--glass-line:rgb(255 255 255 / .13);--glass-hi:rgb(255 255 255 / .16)}}
:root.glass ${S}{background:var(--glass)!important;border-color:var(--glass-line)!important;
  -webkit-backdrop-filter:blur(26px) saturate(1.8) brightness(1.05);backdrop-filter:blur(26px) saturate(1.8) brightness(1.05);
  box-shadow:inset 0 1px 0 var(--glass-hi),0 10px 34px rgb(0 0 0 / .22)!important}
/* dark: hold the backdrop down so a bright sky or lawn behind the glass never washes out the text */
:root.glass[data-theme="dark"] ${S}{-webkit-backdrop-filter:blur(26px) saturate(1.3) brightness(.55);backdrop-filter:blur(26px) saturate(1.3) brightness(.55)}
@media (prefers-color-scheme:dark){:root.glass:not([data-theme="light"]) ${S}{-webkit-backdrop-filter:blur(26px) saturate(1.3) brightness(.55);backdrop-filter:blur(26px) saturate(1.3) brightness(.55)}}
:root.glass #tech-hud{border-radius:8px;padding:5px 9px;border:1px solid var(--glass-line)}
:root.glass .tour{background:var(--glass-tour)!important;-webkit-backdrop-filter:blur(26px) saturate(1.6);backdrop-filter:blur(26px) saturate(1.6);box-shadow:inset 0 1px 0 rgb(255 255 255 / .14)}
:root.glass .insp header,:root.glass .tabbar{background:transparent!important;-webkit-backdrop-filter:none;backdrop-filter:none}
:root.glass.lite ${S},:root.glass.lite .tour{-webkit-backdrop-filter:blur(12px) saturate(1.4);backdrop-filter:blur(12px) saturate(1.4)}
:root.glass.lite{--glass:rgb(248 251 250 / .78)}
:root.glass.lite[data-theme="dark"]{--glass:rgb(14 20 18 / .82)}
@media (prefers-color-scheme:dark){:root.glass.lite:not([data-theme="light"]){--glass:rgb(14 20 18 / .82)}}
@media (prefers-reduced-transparency:reduce){:root.glass ${S},:root.glass .tour{background:var(--panel)!important;-webkit-backdrop-filter:none;backdrop-filter:none}}
@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){:root.glass ${S}{background:var(--panel)!important}}`;
const st=document.createElement('style'); st.id='x-glass'; st.textContent=css; document.head.appendChild(st);
const lite=(window.devicePixelRatio>1.6&&Math.min(screen.width,screen.height)<700)||(navigator.hardwareConcurrency||8)<=4;
let on=LS.get('rp-glass','1')==='1';
function apply(){ root.classList.toggle('glass',on); root.classList.toggle('lite',on&&lite); }
apply();
const live=$('ds-live'), lab=live&&live.closest('label');
if(lab&&!$('ds-glass')){ const l=document.createElement('label'); l.className='layer';
  l.innerHTML='<input type="checkbox" id="ds-glass"><span class="sw" style="background:linear-gradient(135deg,#fff,#bcd7e6)"></span><span class="n">Glass menus</span><span class="d">see-through panels</span>';
  lab.before(l); const cb=l.querySelector('input'); cb.checked=on; cb.addEventListener('change',()=>{ on=cb.checked; LS.set('rp-glass',on?'1':'0'); apply(); }); }
});
})();

