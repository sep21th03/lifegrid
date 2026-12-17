<script>
/* =====================================================================
   LẮP RÁP + TƯƠNG TÁC + VÒNG LẶP
   Cử chỉ: chạm/kéo trên hồ → sóng; vuốt dọc nhanh → cuộn nội dung; chạm cây → rung cành.
   ===================================================================== */
let tt=0,rt=0,ent=0,last=0,sy=0,syS=0,frameN=0,fpsAcc=0,fpsN=0;
const ray=new T.Raycaster(),ndc=new T.Vector2(),WPLANE=new T.Plane(V(0,1,0),0),_hit=V(0,0,0);
const CAM_POS=V(0,12.5,29),CAM_LOOK=V(0,0,-7);
const FRAME=.58;
let VW=390,VH=844;
function applyView(){const hv=Math.round(VH*FRAME);cam.aspect=VW/hv;cam.setViewOffset(VW,hv,0,syS*.34,VW,VH);cam.updateProjectionMatrix()}
function resize(){const w=app.clientWidth,h=app.clientHeight;if(!w||!h)return;VW=w;VH=h;R.setSize(w,h,false);applyView();if(waterMesh)rtResize()}
new ResizeObserver(resize).observe(app);

function assemble(){ground=buildGround();buildWater();buildLife();scene.updateMatrixWorld(true)}

HW.setQuality=q=>{
  S.q=q;R.setPixelRatio(Math.min(devicePixelRatio||1,[1,1.5,2][q]));
  RT.rs=[.3,.5,.7][q];RT.fs=[.3,.6,.8][q];RT.on=q>0;waterMat.uniforms.uRefr.value=q>0?1:0;
  const sz=[1024,2048,2048][q];sun.castShadow=q>0;if(sun.shadow.mapSize.x!==sz){sun.shadow.mapSize.set(sz,sz);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
  simInit([72,96,128][q]);lifeQuality(q);resize();
  $('#qual').querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.v===q))};
HW.replay=()=>{ent=0};

/* ---- tương tác con trỏ ---- */
function pointerNDC(e){const r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(ndc,cam)}
function waterPoint(e){pointerNDC(e);if(!ray.ray.intersectPlane(WPLANE,_hit))return null;if(bedDepth(_hit.x,_hit.z)<.12)return null;return _hit}
function treePick(e){pointerNDC(e);const h=ray.intersectObjects(treeHits,false)[0];return h?h.object.userData.tree:null}
let pd=null,fling=0;
cv.addEventListener('pointerdown',e=>{
  fling=0;pd={x:e.clientX,y:e.clientY,t0:performance.now(),m:0,s0:scrollEl.scrollTop,ly:e.clientY,lt:performance.now(),vy:0,lw:null};
  try{cv.setPointerCapture(e.pointerId)}catch(_){}
  const tr=treePick(e);if(tr){treeTap(tr);return}
  const w=waterPoint(e);if(w){pd.lw=w.clone();waterTouch(w.x,w.z,1);koiScare(w.x,w.z)}});
cv.addEventListener('pointermove',e=>{
  if(!pd)return;const dx=e.clientX-pd.x,dy=e.clientY-pd.y,now=performance.now(),el=now-pd.t0;
  if(pd.m===0&&Math.hypot(dx,dy)>12){pd.m=(Math.abs(dy)>Math.abs(dx)*2.2&&Math.abs(dy)/Math.max(el,1)>.45)?2:1}
  if(pd.m===2){scrollEl.scrollTop=pd.s0-dy;const dt=Math.max(1,now-pd.lt);pd.vy=pd.vy*.6+(e.clientY-pd.ly)/dt*.4;pd.ly=e.clientY;pd.lt=now;return}
  if(pd.m===1){const w=waterPoint(e);if(!w)return;
    if(!pd.lw){pd.lw=w.clone();return}
    const d=w.distanceTo(pd.lw);if(d>.36){const n=Math.min(10,Math.floor(d/.36)),sp=Math.min(1.5,d/Math.max(.016,(now-pd.lt)/1000)/6);
      for(let k=1;k<=n;k++){const u=k/n;waterDrag(lerp(pd.lw.x,w.x,u),lerp(pd.lw.z,w.z,u),sp)}koiScare(w.x,w.z);pd.lw.copy(w);pd.lt=now}}});
const endP=()=>{if(pd&&pd.m===2&&Math.abs(pd.vy)>.2)fling=-pd.vy*16;pd=null};
cv.addEventListener('pointerup',endP);cv.addEventListener('pointercancel',()=>pd=null);
app.addEventListener('wheel',e=>{if(e.target===cv){scrollEl.scrollTop+=e.deltaY;e.preventDefault()}},{passive:false});
scrollEl.addEventListener('scroll',()=>{sy=scrollEl.scrollTop;const h=$('#hint3d');if(h)h.style.opacity=sy>30?0:1},{passive:true});

/* ---- vòng lặp ---- */
const FREE={on:false,p:V(0,5,5),l:V(0,0,0),fov:44};
function frame(dt){
  rt+=dt;if(S.anim)tt+=dt;U.uT.value=tt;
  if(fling){scrollEl.scrollTop+=fling;fling*=Math.pow(.92,dt*60);if(Math.abs(fling)<.3)fling=0}
  U.uWind.value+=((S.anim?1:0)-U.uWind.value)*Math.min(1,dt*2);
  ent=Math.min(1,ent+dt/2.6);const e=1-Math.pow(1-ent,3);
  const bx=Math.sin(tt*.11)*.5,by=Math.sin(tt*.083)*.12;
  if(FREE.on){cam.position.copy(FREE.p);cam.lookAt(FREE.l);cam.fov=FREE.fov;cam.clearViewOffset();cam.aspect=VW/VH;cam.updateProjectionMatrix()}
  else{cam.position.set(CAM_POS.x+bx,CAM_POS.y+by+(1-e)*2.2,CAM_POS.z+(1-e)*4);cam.lookAt(CAM_LOOK.x+bx*.4,CAM_LOOK.y,CAM_LOOK.z);
  syS+=(sy-syS)*Math.min(1,dt*10);if(Math.abs(sy-syS)>.05||frameN<2)applyView()}
  sky.position.copy(cam.position);
  simUpdate(dt);lifeUpdate(tt,dt)}
function loop(n){requestAnimationFrame(loop);if(document.hidden)return;const dt=Math.min(.05,(n-last)/1000);last=n;frame(dt);frameN++;renderWorld(frameN%2===1);
  fpsAcc+=dt;fpsN++;if(fpsAcc>=1){const f=$('#fps');if(f)f.textContent=Math.round(fpsN/fpsAcc);fpsAcc=0;fpsN=0}}
try{
  if(sp_.has('q'))S.q=clamp(+sp_.get('q')||0,0,2);
  assemble();HW.setQuality(S.q);HW.ready=true;
  if(sp_.has('still'))S.anim=false;
  last=performance.now();requestAnimationFrame(loop)
}catch(err){console.error(err);$('#hint3d').textContent='Trình duyệt không hỗ trợ khung cảnh 3D.'}
window.HWD={FREE,cam,scene,R,S,HW,frame,trees,koi,falls,floats,setT:v=>{tt=v;rt=v},setEnt:v=>{ent=v},render:()=>renderWorld(true),waterTouch,koiScare,SIM,bedDepth,lakeS,terrainH,treeHits};
</script>
</body>
</html>
