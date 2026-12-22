// ---------- DRIVEWAY (traced from the aerial) ----------
const drive=new THREE.Group(); local.add(drive);
drive.add(flat(Z.drive,GY+0.15,0x3c3f42,0.9,5));
drive.add(ribbon(Z.drive.concat([Z.drive[0]]),0.35,GY+0.3,0x9aa0a4,0.9));

