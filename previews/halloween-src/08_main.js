<script>
/* =====================================================================
   LẮP RÁP CẢNH + TƯƠNG TÁC + VÒNG LẶP
   ===================================================================== */
let treeObj,treeHit,houseTrees=[];
const INIT_PUMPKINS=[[0,0],[1,1],[2,2],[3,3]];
function assemble(){
  buildGrass();buildStones();buildHouse();
  const TX=-2.9,TZ=-2.2;
  treeObj=buildTree({x:TX,z:TZ,scale:1.2});world.add(treeObj.group);
  world.add(aoDecal(8.4,8.4,TX,TZ,.95));
  treeHit=new T.Mesh(new T.CylinderGeometry(3.6,2.6,11,10),new T.MeshBasicMaterial({visible:false}));treeHit.position.set(TX,gh(TX,TZ)+5.4,TZ);treeHit.userData.tree=true;world.add(treeHit);
  placeLanterns(treeObj,8);
  /* cây khô xa quanh đồi nhà ma */
  [[HOUSE.x+9,HOUSE.z+4,.0],[HOUSE.x-9.5,HOUSE.z+6,.4],[-14,-24,.9]].forEach(([x,z,s],i)=>{const t=buildTree({x,z,levels:3,budget:58,roots:false,moss:0,leaves:0,H:5.2,limbs:[[.2,.5,.6,3.4],[2.9,.4,.7,3.2],[-1.2,.8,.9,2.6],[1.8,.6,1,2.2]]});t.group.scale.setScalar(1.1+i*.15);world.add(t.group);houseTrees.push(t)});
  INIT_PUMPKINS.forEach(([slot,expr])=>{const P=makePumpkin(slot,expr,slot%2===0);P.spawn=1;P.act=-50+slot;P.born=-100+slot});
  buildGhost();buildBats();buildFog();buildRays();buildFlies();buildLeavesFall();buildSparkles();buildMagicProps();
  scene.updateMatrixWorld(true);
}

/* ---- trạng thái ---- */
let tt=0,rt=0,ent=0,last=0,sy=0,treeShake=0,magicT=-1,magicDur=4.4,magicRun=0,moonPulse=0,litCount=0,runeSpin=0;
const ray=new T.Raycaster(),ndc=new T.Vector2();let pd=null,yaw=0,yawT=0,idleT=0,pxn=0,pyn=0,hover=false;
const clock={dt:0};

function easeOutBack(x){const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)}
const flick=(t,ph)=>.86+.13*Math.sin(t*7.3+ph)+.08*Math.sin(t*13.7+ph*2)+.05*Math.sin(t*23.1+ph*3);

/* ---- hành động cấp ứng dụng ---- */
HW.spawnPumpkin=expr=>{
  const used=new Set(pumpkins.map(p=>p.slot));let slot=-1;for(let i=0;i<PK_SLOTS.length;i++)if(!used.has(i)){slot=i;break}
  if(slot<0){const old=pumpkins.slice().sort((a,b)=>a.born-b.born)[0];slot=old.slot;removePumpkin(old)}
  const P=makePumpkin(slot,expr,rr()<.5);P.born=rt;P.spawn=0;P.act=rt;P.flare=1;
  const w=P.root.position;spark(V(w.x,w.y+.5*P.s,w.z),46,[0xff8a32,0xffc46b,0xa78bfa,0xf3e9dc],3.2,1.5,.28,-1.4,1,.7);shockRing(w.x,w.z,0xff8a32,3.2*P.s+1.4,1.0);
  ghost.curious=1.5;return P};
HW.lightLantern=()=>{
  const L=lanterns.find(l=>l.target<1);if(!L)return 0;L.target=1;L.t0=rt;litCount++;L.v+=.9;
  const w=new T.Vector3();L.body.getWorldPosition(w);spark(w,34,[L.col,0xffd9a0,0xf3e9dc,0xa78bfa],2.2,1.5,.24,-.6,1,.9);
  shockRing(w.x+0,w.z,L.col,2.2,1.0);return litCount};
HW.magic=()=>{magicT=0;magicRun++;moonPulse=1;scatterBats(1.2);ghostBoo(.7)};
HW.setFog=b=>fogPlanes.forEach(m=>m.visible=b);
HW.setBats=b=>{batsOn=b};
HW.setQuality=q=>{R.setPixelRatio(Math.min(devicePixelRatio||1,[1,1.5,2][q]));const s=[1024,2048,2048][q];if(moonL.shadow.mapSize.x!==s){moonL.shadow.mapSize.set(s,s);if(moonL.shadow.map){moonL.shadow.map.dispose();moonL.shadow.map=null}}grass.count=[900,1800,2400][q];resize()};
HW.replay=()=>{ent=0;pumpkins.forEach(P=>{P.spawn=0})};
let batsOn=true;

function ghostBoo(k=1){ghost.boo=0;ghost.booK=k;scatterBats(.8*k);spark(ghost.root.position,40,[0xa78bfa,0xf3e9dc,0xc8b8ff],3.4,1.4,.26,-.4,1,.5)}
function pumpkinHop(P){if(P.hop>=0)return;P.hop=0;P.flare=1;P.act=rt;const w=P.root.position;spark(V(w.x,w.y+P.s*1.1,w.z),26,[0xff8a32,0xffc46b,0xfff0d0],2.6,1.0,.24,-1.8,.8,.9);ghost.curious=1}
function treeTap(){treeShake=1;U.uG.value=1;leafBurst(26);scatterBats(1);lanterns.forEach(L=>{L.v+=rnd(1.2,2.2)*(rr()<.5?1:-1)});
  spark(V(treeHit.position.x,treeHit.position.y+3.2,treeHit.position.z+.8),22,[0xc8641c,0xe98a2d,0xa78bfa],1.6,1.4,.2,-1.4,1.4,.1)}

/* ---- tương tác con trỏ ---- */
function pointerNDC(e){const r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(ndc,cam)}
function hitTest(e){
  pointerNDC(e);const objs=[...PK_HIT,ghost.hit,treeHit,...lanterns.map(l=>l.cast)];
  const h=ray.intersectObjects(objs,false)[0];if(!h)return null;const o=h.object;
  if(o.userData.ref)return{k:'pumpkin',P:o.userData.ref};if(o.userData.ghost)return{k:'ghost'};if(o.userData.tree)return{k:'tree'};return{k:'tree'}}
function doPick(e){const h=hitTest(e);if(!h)return;if(h.k==='pumpkin')pumpkinHop(h.P);else if(h.k==='ghost')ghostBoo(1);else if(h.k==='tree')treeTap()}
cv.addEventListener('pointerdown',e=>{pd={x:e.clientX,y:e.clientY,m:0,y0:yawT,s0:scrollEl.scrollTop};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{
  const r=cv.getBoundingClientRect();pxn=(e.clientX-r.left)/r.width*2-1;pyn=(e.clientY-r.top)/r.height*2-1;
  if(!pd){hover=!!hitTest(e);cv.style.cursor=hover?'pointer':'default';return}
  const dx=e.clientX-pd.x,dy=e.clientY-pd.y;
  if(!pd.m&&Math.hypot(dx,dy)>8)pd.m=Math.abs(dx)>=Math.abs(dy)?1:2;
  if(pd.m===1){yawT=clamp(pd.y0+dx/r.width*2.2,-.55,.55);idleT=0}
  else if(pd.m===2){scrollEl.scrollTop=pd.s0-dy}});
const endP=e=>{if(pd&&!pd.m)doPick(e);pd=null};
cv.addEventListener('pointerup',endP);cv.addEventListener('pointercancel',()=>pd=null);
app.addEventListener('wheel',e=>{if(e.target===cv){scrollEl.scrollTop+=e.deltaY;e.preventDefault()}},{passive:false});
scrollEl.addEventListener('scroll',()=>{sy=scrollEl.scrollTop;const h=$('#hint3d');if(h)h.style.opacity=sy>30?0:1},{passive:true});

/* ---- kích thước: vùng hiển thị 3D ảo nằm ở phần trên, mặt đất tiếp tục kéo dài dưới nội dung ---- */
const FRAME=.56;
function resize(){const w=app.clientWidth,h=app.clientHeight;if(!w||!h)return;R.setSize(w,h,false);const hv=Math.round(h*FRAME);cam.aspect=w/hv;cam.setViewOffset(w,hv,0,sy*.34,w,h);cam.updateProjectionMatrix()}
new ResizeObserver(resize).observe(app);

/* ---- vòng lặp ---- */
const ZERO=V(0,0,0),_w=new T.Vector3(),_p2=new T.Vector3(),CAM_LOOK=V(.1,4.9,0);
function frame(dt){
  rt+=dt;if(S.anim)tt+=dt;U.uT.value=tt;U.uG.value*=Math.exp(-dt*1.1);
  ent=Math.min(1,ent+dt/2.8);const e=1-Math.pow(1-ent,3);
  const camX=pxn*.35,camY=-pyn*.12;
  cam.position.set(camX,3.4+(1-e)*1.8+camY,17.6+(1-e)*5);cam.lookAt(CAM_LOOK.x+camX*.25,CAM_LOOK.y,0);
  if(!pd){idleT+=dt;if(idleT>2.5)yawT*=Math.exp(-dt*1.2)}yaw+=(yawT-yaw)*Math.min(1,dt*6);world.rotation.y=yaw;
  sky.position.copy(cam.position);
  /* mặt trăng thở + xung ma thuật */
  moonPulse=Math.max(0,moonPulse-dt*.7);moonHalo.forEach((h,i)=>{h.material.opacity=[.42,.45,.35][i]*(1+Math.sin(tt*.4+i)*.06+moonPulse*.9)});
  moon.scale.setScalar(1+moonPulse*.04);
  rays.forEach(r=>{r.m.material.opacity=r.op*(.75+.25*Math.sin(tt*.35+r.ph))*(1+moonPulse*1.5)});
  /* cây */
  treeShake*=Math.exp(-dt*2.4);treeObj.group.rotation.z=Math.sin(rt*26)*.012*treeShake;treeObj.group.rotation.x=Math.sin(tt*.5)*.002;
  /* bí ngô */
  const order=pumpkins.slice().sort((a,b)=>b.act-a.act);
  pumpkins.forEach(P=>{
    P.spawn=Math.min(1,P.spawn+dt/(S.anim?1.0:.01));const sc=Math.max(.0001,easeOutBack(P.spawn));
    let hy=0,sq=1,spin=0;if(P.hop>=0){P.hop+=dt;const u=P.hop/.8;if(u>=1)P.hop=-1;else{hy=Math.sin(Math.min(1,Math.max(0,(u-.1)/.8))*Math.PI)*.9*P.s;sq=u<.12?1-.16*(u/.12):u>.9?1-.14*Math.sin((u-.9)/.1*Math.PI):1+.07*Math.sin(u*Math.PI);spin=Math.sin(u*Math.PI)*.5}}
    P.flare=Math.max(0,P.flare-dt*.7);const fl=flick(tt,P.ph)*(1+P.flare*.7),bs=P.s;
    P.body.scale.set(P.base.x*sc/Math.sqrt(sq),P.base.y*sc*sq,P.base.z*sc/Math.sqrt(sq));P.body.position.y=P.off*P.base.y*sc+hy;
    P.root.rotation.y=PK_SLOTS[P.slot][3]+spin+Math.sin(tt*.3+P.ph)*.04;P.root.rotation.z=Math.sin(tt*.6+P.ph)*.008;
    P.M.flick.value=fl*(.9+.1*P.spawn);P.M.bright.value=.95*fl*(.4+.6*P.spawn);
    P.flame.scale.set(1+.1*Math.sin(tt*11+P.ph),1+.28*Math.sin(tt*9.3+P.ph*2)+.08*Math.sin(tt*21+P.ph),1+.1*Math.cos(tt*10+P.ph));P.flame.rotation.z=Math.sin(tt*5+P.ph)*.12;P.fg.material.opacity=Math.min(1,.75*fl);
    P.halo.material.opacity=.23*fl*P.spawn;P.spill.material.opacity=.32*fl*P.spawn;
    P.body.visible=P.root.visible=true});
  fogL.forEach((v,i)=>{const P=order[i];if(P){P.root.getWorldPosition(fogL[i]);fogI[i]=Math.min(1.4,flick(tt,P.ph)*(.35+P.flare*.6))*P.spawn}else{fogI[i]=0}});
  PL.forEach((l,i)=>{const P=order[i];if(!P){l.intensity=0;return}const w=P.root.position;l.position.set(w.x,w.y+P.s*.9,w.z+P.s*.35);l.intensity=(1.3+P.flare*1.8)*Math.pow(P.s,.6)*flick(tt,P.ph)*P.spawn;l.distance=7+P.s*3});
  /* đèn lồng */
  const litNow=lanterns.filter(l=>l.lit>.05).sort((a,b)=>b.t0-a.t0);
  lanterns.forEach(L=>{
    L.lit+=(L.target-L.lit)*Math.min(1,dt*(L.target>L.lit?2.6:1.2));const f=flick(tt,L.flick);
    const lt=L.lit;L.mat.emissiveIntensity=lt*(1.15+.2*f)*(magicT>=0?1.25:1);L.mat.color.setRGB(.17+.8*lt*.9,.11+.55*lt*.8,.27+.14*lt*(L.col===0xa78bfa?1:-.4));
    L.gl.material.opacity=lt*.62*f;L.gl2.material.opacity=lt*.5*f;L.gl.scale.setScalar(2.4+.2*f+Math.max(0,1-(rt-L.t0)*1.6)*1.4*lt);
    const wnd=Math.sin(tt*.7+L.az)*.35+Math.sin(tt*1.9+L.az*2)*.12+U.uG.value*Math.sin(tt*5+L.az)*1.4;
    L.v+=(-7.5*L.a-.6*L.v+wnd)*dt;L.a+=L.v*dt;L.a=clamp(L.a,-.9,.9);L.sw.rotation.z=L.a;L.sw.rotation.x=Math.sin(tt*.6+L.az)*.05+L.a*.3});
  LL.forEach((l,i)=>{const L=litNow[i];if(!L){l.intensity=0;return}L.body.getWorldPosition(_w);world.worldToLocal(_w);l.position.copy(_w);l.color.set(L.col===0xa78bfa?0x9d86ff:0xffa85a);l.intensity=L.lit*1.9*flick(tt,L.flick)});
  /* bóng ma */
  const G=ghost;const gp=ghostPath(tt);G.vel.copy(gp).sub(G.pos);G.pos.lerp(gp,Math.min(1,dt*4));
  let booK=0,spinA=0,scl=1.42,armUp=0,mouth=.22+.08*Math.sin(tt*1.1),eye=1;
  if(G.boo>=0){G.boo+=dt;const u=G.boo/1.7;if(u>=1){G.boo=-1}else{const k=G.booK;booK=Math.sin(u*Math.PI);spinA=easeInOut(Math.min(1,u*1.15))*6.2832;scl=1.42*(1+.18*booK*k);armUp=sstep(0,.2,u)*(1-sstep(.7,1,u));mouth=.3+1.5*armUp;eye=1+.45*armUp}}
  G.curious=Math.max(0,G.curious-dt);
  const mv=G.vel.clone().multiplyScalar(1/Math.max(dt,.001)*.12).clampLength(0,.9);
  G.wind.lerp(V(.5+Math.sin(tt*.6)*.25-mv.x*1.4,0,-.3+Math.cos(tt*.45)*.15-mv.z*1.4),Math.min(1,dt*2.5));ghostU.uWind.value.copy(G.wind);
  G.blink-=dt;if(G.blink<0){G.blink=2.4+rr()*3;G.bl=.18}G.bl-=dt;const ba=G.bl>0?Math.sin(G.bl/.18*Math.PI):0;
  ghostU.uEye.value=eye*(1-ba*.92)*(1+G.curious*.15);ghostU.uMouth.value=mouth;ghostU.uArm.value=armUp*.9+.14+Math.sin(tt*1.5)*.06;
  G.root.position.set(G.pos.x,G.pos.y+booK*.7+Math.sin(tt*1.7)*.12,G.pos.z+booK*.9);
  const faceCam=Math.atan2(cam.position.x-G.root.position.x,cam.position.z-G.root.position.z);
  G.yaw+=((faceCam*.8+clamp(mv.x*.8,-.5,.5))-G.yaw)*Math.min(1,dt*3);G.root.rotation.set(clamp(mv.z*.05,-.2,.2)+Math.sin(tt*1.1)*.03,G.yaw+spinA,clamp(-mv.x*.12,-.3,.3)+Math.sin(tt*.9)*.04);G.root.scale.setScalar(scl);
  G.halo.material.opacity=.42+.12*Math.sin(tt*1.3)+booK*.5;G.halo.scale.setScalar(5.2+booK*3);
  gLight.position.copy(G.root.position).add(V(0,.6,.8));gLight.intensity=1.5+.4*Math.sin(tt*1.3)+booK*3.2+(magicT>=0?1.2:0);
  const gy=gh(G.root.position.x,G.root.position.z),hh=Math.max(0,G.root.position.y-gy);G.blob.position.set(G.root.position.x,gy+.05,G.root.position.z);G.blob.scale.set(2.8+hh*.16,2.8+hh*.16,1);G.blob.material.opacity=.5/(1+hh*.18);
  /* ma thuật */
  if(magicT>=0){magicT+=dt;const u=magicT/magicDur,fade=u<.12?u/.12:1-sstep(.6,1,u);
    runeSpin+=dt*.5;runeM.material.opacity=fade*.95;const rs=Math.min(11,1.5+u*14);runeM.scale.set(rs,rs,1);runeM.rotation.z=runeSpin;runeM.position.y=gh(0,3.4)+.1;
    ghostU.uRim.value.lerp(new T.Color(0xa8c96c),Math.min(1,dt*3));
    if(Math.floor(magicT*14)!==Math.floor((magicT-dt)*14)){
      for(let k=0;k<3;k++){const a=magicT*3+k*2.094,r=Math.max(.6,rs*.42*(1-u*.4));spark(V(Math.cos(a)*r,.2,3.4+Math.sin(a)*r*.55),2,[0xa8c96c,0xa78bfa,0xd7e8a0],1.6,1.8,.26,.9,.2,2.4)}
      spark(G.root.position,3,[0xa8c96c,0xa78bfa,0xf3e9dc],1.4,1.4,.22,-.5,1,.2)}
    if(magicT<.1||(Math.floor(magicT*2.2)!==Math.floor((magicT-dt)*2.2)))shockRing(0,3.4,[0xa8c96c,0xa78bfa,0xd7e8a0][Math.floor(magicT*2.2)%3],rs*.9,1.2);
    pumpkins.forEach(P=>{P.flare=Math.max(P.flare,fade*.8)});lanterns.forEach(L=>{if(L.lit>.3)L.v+=Math.sin(magicT*9+L.az)*.04});
    if(magicT>magicDur*.55&&magicT-dt<=magicDur*.55)pumpkins.forEach(P=>{if(P.hop<0)P.hop=0});
    if(magicT>magicDur){magicT=-1;runeM.material.opacity=0}}
  else ghostU.uRim.value.lerp(new T.Color(0x9a86ff),Math.min(1,dt*1.5));
  /* vòng sóng */
  for(let i=rings.length-1;i>=0;i--){const m=rings[i],d=m.userData;d.t+=dt;const u=d.t/d.dur;m.scale.setScalar(.2+u*d.size);m.material.opacity=(1-u)*.8;if(u>=1){world.remove(m);m.material.dispose();rings.splice(i,1)}}
  /* cửa sổ nhà ma nhấp nháy */
  houseWin.forEach(w=>{const f=.75+.25*Math.sin(tt*2.3+w.ph)*Math.sin(tt*5.1+w.ph*2)+.1*Math.sin(tt*.8+w.ph);w.sp.material.opacity=.38*f;w.m.color.setHex(w.base).multiplyScalar(.8+.3*f)});
  /* sương mù: nhẹ nhàng cuộn */
  updateBats(tt,dt,batsOn);updateFlies(tt);updateLeaves(tt,dt);updateSparkles(dt);
  scene.fog.density=.0125+.0015*Math.sin(tt*.2);
}
const easeInOut=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
let running=true;
function loop(n){requestAnimationFrame(loop);if(document.hidden)return;const dt=Math.min(.05,(n-last)/1000);last=n;frame(dt);R.render(scene,cam)}

/* ---- khởi động ---- */
try{
  assemble();resize();HW.setQuality(S.q);HW.ready=true;
  if(sp_.has('still')){S.anim=false}
  last=performance.now();requestAnimationFrame(loop);
}catch(err){console.error(err);$('#hint3d').textContent='Trình duyệt không hỗ trợ khung cảnh 3D.';}
window.HWD={cam,scene,world,ghost:()=>ghost,pumpkins,lanterns,tree:()=>treeObj,setT:v=>{tt=v;rt=v},setEnt:v=>{ent=v},frame,render:()=>R.render(scene,cam),HW,bats,stones,gh,R,S};
</script>
</body>
</html>
