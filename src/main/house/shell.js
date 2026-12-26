// ---------- HOUSE ----------
const house = new THREE.Group(); scene.add(house);
house.rotation.y = Math.atan2(0.9892,-0.1469);           // plan right -> north, plan down -> east (toward the road)
const local = new THREE.Group(); local.position.set(-19.0,1,-12.17); house.add(local);

// Exterior colors taken from the street and showing photos: white vinyl siding, burgundy shutters and door, brown-gray shingles.
const wallMat1 = new THREE.MeshLambertMaterial({color:0xeef0ed});
const wallMat2 = new THREE.MeshLambertMaterial({color:0xe7ebee});
const trimMat  = new THREE.MeshLambertMaterial({color:0xfbfaf6});
const glassMat = new THREE.MeshLambertMaterial({color:0x8fb8cf, transparent:true, opacity:0.45, depthWrite:false});
const screenMat= new THREE.MeshLambertMaterial({color:0x2c3330, transparent:true, opacity:0.28, depthWrite:false, side:THREE.DoubleSide});
const roofMat  = new THREE.MeshLambertMaterial({color:0x6b635b});
const brickMat = new THREE.MeshLambertMaterial({color:0xffffff})   /* colored brick by brick in addons/materials.js */;
const brickOldMat=new THREE.MeshLambertMaterial({color:0x6b5a50}), crownMat=new THREE.MeshLambertMaterial({color:0x6f6b63}), stepMat=new THREE.MeshLambertMaterial({color:0x9a958a});
const slabMat  = new THREE.MeshLambertMaterial({color:0xcfccc4});
const shutterMat=new THREE.MeshLambertMaterial({color:0x6e2c36});
const doorMat  = new THREE.MeshLambertMaterial({color:0x4a2128});
const edgeMat  = new THREE.LineBasicMaterial({color:0x2a2f2c, transparent:true, opacity:0.55});

