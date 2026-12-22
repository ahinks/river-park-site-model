// ---------- per frame: depth range and fog follow the zoom; keep the view over town ----------
window.__fh=d=>{
  if(!WALKING){ const far=Math.max(6000,d*14), near=clamp(d/250,2,120);   // 12/10/26: nearer plane pushed out for more depth precision (less flicker between layers)
    if(Math.abs(camera.far-far)>1||Math.abs(camera.near-near)>0.01){ camera.far=far; camera.near=near; camera.updateProjectionMatrix(); }
    if(scene.fog){ scene.fog.near=Math.max(1400,d*1.7); scene.fog.far=Math.max(3200,d*5.5); }
    const t=controls.target, RX=T3D.rext||EXT, cx=clamp(t.x,RX[0]-2000,RX[1]+2000), cz=clamp(t.z,RX[2]-2000,RX[3]+2000);
    if(cx!==t.x||cz!==t.z){ camera.position.x+=cx-t.x; camera.position.z+=cz-t.z; t.x=cx; t.z=cz; }
    { const g=TH(camera.position.x,camera.position.z)+Math.max(25,d*0.02); if(camera.position.y<g){ camera.position.y=g; }
      if(Math.hypot(t.x,t.z)>3200&&DEM.ok){ const gy=TH(t.x,t.z), dy=(gy-t.y)*0.12; if(Math.abs(dy)>0.05){ t.y+=dy; camera.position.y+=dy; } } }
    if((typeof P2==='object'&&P2.ready&&P2.on?2890:0)!==U.hole.value) terrainRefresh();
    const away=Math.hypot(t.x,t.z)>3200; controls.minDistance=!away?15:(dmesh.visible?700:1200);   // sharp tiles arrive a moment after you stop
    if(d>4500) labelSprites.forEach(s=>{ s.visible=false; });
    tiltB.querySelector('b').textContent=polar()<0.12?'3D':'2D';
  }
  patchTick(d); placePins(d);
};

