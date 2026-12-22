const S = DATA.site, HS = DATA.house;
const stage = document.getElementById('stage');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let need=true, lastW=0;
var WALKING=false;   // first-person walk mode (see WALK below)

const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.appendChild(renderer.domElement);
renderer.domElement.addEventListener('webglcontextlost',e=>{ e.preventDefault(); window.__glErr&&window.__glErr("The phone took back the 3D view's graphics memory (this can happen after switching apps). Reload to bring it back."); });
renderer.domElement.addEventListener('webglcontextrestored',()=>{ const b=document.getElementById('gl-err'); if(b) b.hidden=true; need=true; });

const scene = new THREE.Scene();
function sceneBg(){ const c=getComputedStyle(document.documentElement).getPropertyValue('--scene').trim()||'#d7dfdb'; scene.background=new THREE.Color(c); scene.fog=new THREE.Fog(c,1400,3200); }
sceneBg();

const camera = new THREE.PerspectiveCamera(38, 1, 2, 6000);
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI*0.495; controls.minDistance = 15; controls.maxDistance = 2600;
controls.screenSpacePanning = false;

// light
const hemi=new THREE.HemisphereLight(0xf4f6ff, 0x5a5f48, 0.75); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff3e0, 0.75);
sun.position.set(-90, 160, 110); sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-110,right:110,top:110,bottom:-110,near:10,far:500});
sun.shadow.bias = -0.0005;
scene.add(sun);

const loader = new THREE.TextureLoader();
function tex(src){ const t=loader.load(src, ()=>requestRender()); t.encoding=THREE.sRGBEncoding; t.anisotropy=renderer.capabilities.getMaxAnisotropy(); return t; }

