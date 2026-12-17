<script>
/* =====================================================================
   SỰ SỐNG: cây, lá rơi/lá nổi, cá koi, đá phủ rêu, cỏ & lau, tia nắng
   ===================================================================== */
const TREE_DEFS=[
  {x:-11.8,z:8,H:11,lean:[1,-.1],pal:'red',leafN:1500,leaf:.66,shadow:true},
  {x:11.6,z:4,H:10.5,lean:[-1,-.1],pal:'orange',leafN:1500,leaf:.66,shadow:true},
  {x:-12.8,z:-8,H:11.5,lean:[1,.1],pal:'gold',leafN:1400,leaf:.66,shadow:true},
  {x:11.8,z:-13,H:11,lean:[-1,.1],pal:'red',leafN:1400,leaf:.66,shadow:true}
];
const FAR_TREES=[
  {x:-9.5,z:-22,H:8.5,lean:[1,0],pal:'orange',leafN:420,leaf:.8},{x:8,z:-24,H:9,lean:[-1,0],pal:'gold',leafN:420,leaf:.8},
  {x:-15,z:-19,H:9.5,lean:[1,0],pal:'red',leafN:420,leaf:.8},{x:15,z:-20,H:9.5,lean:[-1,0],pal:'orange',leafN:420,leaf:.8},
  {x:-3,z:-32,H:8,lean:[0,1],pal:'gold',leafN:380,leaf:.8},{x:5,z:-34,H:8.5,lean:[0,1],pal:'red',leafN:380,leaf:.8}];
const canopy=[];                 // điểm neo lá của cây gần, nằm phía trên mặt hồ
const fallM=[],floatM=[];let dynFall,dynFloat,glowSp=[],sparkP,sparkD=[],rays=[],motes,moteD=[],koi=[],rocks=[],grassMesh,reedMesh,litterMesh;
const falls=[],floats=[],queued=[];
let spawnT=0,leavesOn=true,koiOn=true,memCount=0,goalT=-1,goalHold=0;
const Q0=new T.Quaternion().setFromAxisAngle(V(1,0,0),-Math.PI/2),_qa=new T.Quaternion(),_qb=new T.Quaternion(),_qc=new T.Quaternion(),_M=new T.Matrix4(),_P=V(0,0,0),_Sc=V(1,1,1),_ax=V(0,0,0);
const ZERO_M=new T.Matrix4().makeScale(0,0,0);

function makeDyn(n){
  const geo=LEAF_G.clone(),aC=new Float32Array(n*3).fill(1),aA=new Float32Array(n*4),aP=new Float32Array(n),aO=new Float32Array(n).fill(1);for(let i=0;i<n;i++)aP[i]=rr();
  geo.setAttribute('aCol',new T.InstancedBufferAttribute(aC,3));geo.setAttribute('aAnc',new T.InstancedBufferAttribute(aA,4));geo.setAttribute('aPh',new T.InstancedBufferAttribute(aP,1));geo.setAttribute('aAO',new T.InstancedBufferAttribute(aO,1));
  const m=new T.InstancedMesh(geo,leafMat({wind:false,bright:1.08}),n);m.frustumCulled=false;noRay(m);m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for(let i=0;i<n;i++)m.setMatrixAt(i,ZERO_M);scene.add(m);m.userData.col=geo.attributes.aCol;m.userData.free=[...Array(n).keys()];return m}
function setCol(m,i,hex){_lc.setHex(hex);const a=m.userData.col;a.setXYZ(i,_lc.r,_lc.g,_lc.b);a.needsUpdate=true}
function canopyPick(nearX){let best=null;for(let k=0;k<14;k++){const a=canopy[Math.floor(rr()*canopy.length)];if(!a)continue;if(nearX!=null){if(!best||Math.abs(a.x-nearX)<Math.abs(best.x-nearX))best=a}else if(lakeS(a.x,a.z)>1.2)return a}return best||canopy[0]||V(0,8,0)}
function palHex(tree){const pal=LEAF_PALS[tree||pick(['red','orange','gold'])];let r=rr();for(const[p,w]of pal){if(r<w)return p;r-=w}return pal[0][0]}

function spawnFall(o={}){
  const m=dynFall;if(!m.userData.free.length)return null;const i=m.userData.free.pop(),a=o.at||canopyPick(o.nearX);
  const f={i,x:a.x+rnd(-.5,.5),y:a.y+rnd(-.3,.3),z:a.z+rnd(-.5,.5),vt:rnd(.8,1.3),ph:rnd(0,6.28),om:rnd(1.5,2.4),A:rnd(.35,.9),ax:rnd(0,6.28),yaw:rnd(0,6.28),spin:rnd(-1.1,1.1),size:(o.size||rnd(.55,.82)),t:0,mode:0,glow:!!o.glow,life:o.life||rnd(70,120),hex:o.hex||palHex(),big:o.big||1};
  setCol(m,i,f.hex);falls.push(f);return f}
function landOnWater(f){
  const j=dynFloat.userData.free.pop();if(j==null)return;
  const g={i:j,x:f.x,z:f.z,yaw:f.yaw,vyaw:rnd(-.4,.4),vx:0,vz:0,size:f.size,age:0,life:f.life,glow:f.glow,sp:-1,hex:f.hex,tx:0,tz:0};
  setCol(dynFloat,j,f.hex);floats.push(g);
  if(f.glow){const k=glowSp.findIndex(s=>!s.userData.used);if(k>=0){g.sp=k;glowSp[k].userData.used=true}}
  (f.glow||f.big>1)?waterTouch(f.x,f.z,.55):waterDroplet(f.x,f.z,.075+.04*rr(),.42)}
function leafPose(m,i,x,y,z,qd,s){_P.set(x,y,z);_Sc.set(s,s,s);_M.compose(_P,qd,_Sc);m.setMatrixAt(i,_M)}
function updateLeaves(t,dt){
  const wx=.38*(1+.4*Math.sin(t*.27)),wz=-.12;
  for(let k=falls.length-1;k>=0;k--){const f=falls[k];f.t+=dt;
    if(f.mode===0){
      const s=Math.sin(f.om*f.t+f.ph),c=Math.cos(f.om*f.t+f.ph);
      f.x+=(wx+Math.cos(f.ax)*f.A*c)*dt;f.z+=(wz+Math.sin(f.ax)*f.A*c)*dt;f.y-=f.vt*(.72+.38*Math.abs(s))*dt;f.yaw+=f.spin*dt;
      _qa.setFromAxisAngle(UPV,f.yaw);_ax.set(Math.cos(f.ax+1.5708),0,Math.sin(f.ax+1.5708));_qb.setFromAxisAngle(_ax,.8*s);_ax.set(Math.cos(f.ax),0,Math.sin(f.ax));_qc.setFromAxisAngle(_ax,.4*Math.sin(f.om*f.t*1.7+f.ph));
      _qa.multiply(_qb).multiply(_qc).multiply(Q0);leafPose(dynFall,f.i,f.x,f.y,f.z,_qa,f.size*f.big);
      const th=terrainH(f.x,f.z);
      if(f.y<=Math.max(th,0)+.03){
        if(th<-.1){landOnWater(f);dynFall.setMatrixAt(f.i,ZERO_M);dynFall.userData.free.push(f.i);falls.splice(k,1)}
        else{f.mode=1;f.y=th+.03;f.rt=0;f.qy=f.yaw}}
    }else{f.rt+=dt;const th=terrainH(f.x,f.z);_qa.setFromAxisAngle(UPV,f.qy).multiply(Q0);leafPose(dynFall,f.i,f.x,th+.03,f.z,_qa,f.size*f.big*(1-sstep(5,7,f.rt)));
      if(f.rt>7){dynFall.setMatrixAt(f.i,ZERO_M);dynFall.userData.free.push(f.i);falls.splice(k,1)}}}
  dynFall.instanceMatrix.needsUpdate=true;
  for(let k=floats.length-1;k>=0;k--){const g=floats[k];g.age+=dt;const sm=simSample(g.x,g.z),d=bedDepth(g.x,g.z);
    const fx=.05*Math.sin(g.z*.17+t*.07)+.03*Math.sin(g.x*.3+t*.11),fz=.1+.04*Math.sin(g.x*.2+t*.05);
    g.vx+=(fx+sm.tx*1.8-g.vx)*Math.min(1,dt*1.2);g.vz+=(fz+sm.tz*1.8-g.vz)*Math.min(1,dt*1.2);
    let beach=0;if(d<.16){beach=1-d/.16;g.vx*=1-beach*.9*dt*4;g.vz*=1-beach*.9*dt*4}
    g.x+=g.vx*dt;g.z+=g.vz*dt;g.vyaw+=(sm.tx*.9-sm.tz*.6)*dt;g.vyaw*=1-dt*.7;g.yaw+=(g.vyaw+.05*Math.sin(t*.2+g.i))*dt;
    g.tx=sm.tx;g.tz=sm.tz;_ax.set(sm.tx*1.3,1,sm.tz*1.3).normalize();_qb.setFromUnitVectors(UPV,_ax);_qa.setFromAxisAngle(UPV,g.yaw).multiply(Q0);_qb.multiply(_qa);
    const fade=sstep(0,.8,g.age)*(1-sstep(g.life-4,g.life,g.age))*(1-sstep(.3,1,beach*(g.age>3?1:0)*Math.min(1,(g.age-3)/6)));
    leafPose(dynFloat,g.i,g.x,.028+sm.h*.9,g.z,_qb,g.size*fade);
    if(g.sp>=0){const s=glowSp[g.sp];s.position.set(g.x,.3,g.z);s.material.opacity=.55*fade*(.8+.2*Math.sin(t*2+g.i));s.scale.setScalar(2.4*fade+.01)}
    if(g.age>=g.life||(beach>.9&&g.age>9)){dynFloat.setMatrixAt(g.i,ZERO_M);dynFloat.userData.free.push(g.i);if(g.sp>=0){glowSp[g.sp].userData.used=false;glowSp[g.sp].material.opacity=0}floats.splice(k,1)}}
  dynFloat.instanceMatrix.needsUpdate=true;
  /* lá rơi tự nhiên + hàng đợi (mưa lá) */
  spawnT-=dt;if(leavesOn&&spawnT<=0&&falls.length<46){spawnFall();spawnT=rnd(.5,1.5)}
  for(let k=queued.length-1;k>=0;k--){queued[k].t-=dt;if(queued[k].t<=0){const q=queued.splice(k,1)[0];spawnFall(q.o)}}}

/* ---------- đá phủ rêu ---------- */
function rockGeo(seedv){
  const g=new T.IcosahedronGeometry(1,4),p=g.attributes.position,C=[];
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),l=Math.hypot(x,y,z),nx=x/l,ny=y/l,nz=z/l;
    const d=1+.3*(fbm(nx*1.6+seedv,ny*1.6,nz*1.6+seedv,3)-.5)+.16*(Math.abs(fbm(nx*5+seedv,ny*5,nz*5,3)-.5)-.12);
    const sx=1.15,sy=ny<0?.3:.72,sz=.95;p.setXYZ(i,nx*d*sx,ny*d*sy,nz*d*sz);
    const n=fbm(nx*3+seedv,ny*3,nz*3,3),top=sstep(.4,.8,ny+(n-.5)*.6)*sstep(.3,.58,fbm(nx*3.2+seedv*2,ny*3.2,nz*3.2,3)),mo=fbm(nx*7+seedv,ny*7,nz*7,2);
    const st=.34+.24*n,mr=lerp(.27,.37,mo),mg=lerp(.34,.44,mo),mb=lerp(.17,.22,mo),wet=1-sstep(-.4,.15,ny);
    C.push(lerp(st*.98,mr,top)*(1-.3*wet),lerp(st*.95,mg,top)*(1-.28*wet),lerp(st*.88,mb,top)*(1-.25*wet))}
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));return smoothN(g)}
function buildRocks(){
  const geos=[rockGeo(1.3),rockGeo(5.1),rockGeo(9.7),rockGeo(14.2)],mat=new T.MeshLambertMaterial({vertexColors:true}),n=26;let tries=0;
  while(rocks.length<n&&tries++<900){const x=rnd(-17,17),z=rnd(-30,26),s=lakeS(x,z);if(s<-1.4||s>2.1||z>12)continue;
    if(TREE_DEFS.some(d=>Math.hypot(d.x-x,d.z-z)<1.6))continue;
    const big=rr()<.2,sz=big?rnd(.9,1.5):rnd(.28,.8),m=new T.Mesh(pick(geos),mat);m.scale.set(sz*rnd(.9,1.3),sz*rnd(.7,1),sz*rnd(.9,1.2));m.rotation.y=rnd(0,6.28);
    m.position.set(x,terrainH(x,z)+sz*.08,z);m.castShadow=true;m.receiveShadow=true;noRay(m);scene.add(m);rocks.push(m)}}

/* ---------- cỏ, lau sậy, lá phủ đất ---------- */
const grassMat=new T.ShaderMaterial({fog:true,side:T.DoubleSide,
  uniforms:Object.assign(T.UniformsUtils.merge([T.UniformsLib.fog,{uSunDir:{value:SUN.clone()},uSunCol:{value:new T.Vector3(SUNCOL.r*1.4,SUNCOL.g*1.4,SUNCOL.b*1.4)},uSky:{value:new T.Vector3(SKYC.r,SKYC.g,SKYC.b)},uGnd:{value:new T.Vector3(GNDC.r,GNDC.g,GNDC.b)}}]),{uT:U.uT,uWind:U.uWind}),
  vertexShader:`attribute vec3 aOff,aTint;attribute vec4 aPar;uniform float uT,uWind;varying vec3 vC;varying float vT;
  #include <fog_pars_vertex>
  void main(){float t=position.y,h=aPar.x;float x=position.x*aPar.y*(1.-.85*t*t);float cy=cos(aPar.z),sy=sin(aPar.z);
    float sw=(sin(uT*1.4+aPar.w+aOff.x*.4+aOff.z*.3)*.12+sin(uT*.6+aOff.x*.2)*.1)*uWind;float b=t*t*h*(.3+sw);
    vec3 wp=aOff+vec3(cy*x+sy*b,t*h*(1.-.08*t*t),-sy*x+cy*b);vC=mix(aTint*.5,aTint*1.1,t);vT=t;
    vec4 mvPosition=viewMatrix*vec4(wp,1.);gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
  }`,
  fragmentShader:`uniform vec3 uSunDir,uSunCol,uSky,uGnd;varying vec3 vC;varying float vT;
  #include <fog_pars_fragment>
  void main(){vec3 c=vC*(mix(uGnd,uSky,.7)*.75+uSunCol*.42)+vC*uSunCol*.25*vT;gl_FragColor=vec4(c,1.);
  #include <fog_fragment>
  }`});
function bladeGeo(){const g=new T.PlaneGeometry(1,1,1,3);g.translate(0,.5,0);return g}
function buildGrass(n,reedN){
  const mk=(N,pickFn,hmin,hmax,wid,tints)=>{
    const geo=bladeGeo(),aO=new Float32Array(N*3),aP=new Float32Array(N*4),aT=new Float32Array(N*3);let c=0,tr=0;
    while(c<N&&tr++<N*40){const r=pickFn();if(!r)continue;const [x,z]=r,y=terrainH(x,z);aO[c*3]=x;aO[c*3+1]=y-.03;aO[c*3+2]=z;
      aP[c*4]=rnd(hmin,hmax);aP[c*4+1]=wid*rnd(.8,1.3);aP[c*4+2]=rnd(0,6.28);aP[c*4+3]=rnd(0,6.28);
      const t=pick(tints);aT[c*3]=t[0]*rnd(.85,1.1);aT[c*3+1]=t[1]*rnd(.85,1.1);aT[c*3+2]=t[2]*rnd(.85,1.1);c++}
    geo.setAttribute('aOff',new T.InstancedBufferAttribute(aO,3));geo.setAttribute('aPar',new T.InstancedBufferAttribute(aP,4));geo.setAttribute('aTint',new T.InstancedBufferAttribute(aT,3));
    const m=new T.InstancedMesh(geo,grassMat,c);m.frustumCulled=false;noRay(m);m.userData.full=c;scene.add(m);return m};
  grassMesh=mk(n,()=>{const x=rnd(-26,26),z=rnd(-34,34),s=lakeS(x,z);if(s>-.15||s<-9||rr()>1-sstep(0,8,-s))return null;if(TREE_DEFS.some(d=>Math.hypot(d.x-x,d.z-z)<1.1))return null;return[x,z]},.28,.62,.1,
    [[.42,.5,.2],[.5,.48,.2],[.36,.46,.22],[.58,.42,.17],[.45,.44,.18]]);
  const cl=[];for(let i=0;i<16;i++){let x,z,s;do{x=rnd(-15,15);z=rnd(-30,26);s=lakeS(x,z)}while(s<-.3||s>.7);cl.push([x,z])}
  reedMesh=mk(reedN,()=>{const c=pick(cl),a=rnd(0,6.28),r=Math.sqrt(rr())*1.3,x=c[0]+Math.cos(a)*r,z=c[1]+Math.sin(a)*r;if(bedDepth(x,z)>.55)return null;return[x,z]},1.1,2.3,.09,
    [[.55,.5,.25],[.6,.52,.24],[.46,.44,.22]])}
function buildLitter(n){
  const geo=LEAF_G.clone(),aC=new Float32Array(n*3),aA=new Float32Array(n*4),aP=new Float32Array(n),aO=new Float32Array(n).fill(.9);let c=0,tr=0;const m=new T.InstancedMesh(geo,leafMat({wind:false,bright:.95}),n),col=new T.Color();
  while(c<n&&tr++<n*30){const x=rnd(-26,26),z=rnd(-34,34),s=lakeS(x,z);if(s>-.3)continue;const l=-s;if(rr()>Math.exp(-l*.07))continue;
    const y=terrainH(x,z)+.035,sz=rnd(.4,.75);_qa.setFromAxisAngle(UPV,rnd(0,6.28));_qb.setFromEuler(new T.Euler(rnd(-.15,.15),0,rnd(-.15,.15)));_qa.multiply(_qb).multiply(Q0);
    _P.set(x,y,z);_Sc.set(sz,sz,sz);_M.compose(_P,_qa,_Sc);m.setMatrixAt(c,_M);leafColor(LEAF_PALS[pick(['red','orange','gold','gold'])],col);aC[c*3]=col.r;aC[c*3+1]=col.g;aC[c*3+2]=col.b;aP[c]=rr();c++}
  geo.setAttribute('aCol',new T.InstancedBufferAttribute(aC,3));geo.setAttribute('aAnc',new T.InstancedBufferAttribute(aA,4));geo.setAttribute('aPh',new T.InstancedBufferAttribute(aP,1));geo.setAttribute('aAO',new T.InstancedBufferAttribute(aO,1));
  m.count=c;m.frustumCulled=false;noRay(m);m.userData.full=c;scene.add(m);litterMesh=m}

/* ---------- cá koi ---------- */
const KOI_PAT=[{base:[.95,.9,.8],pa:[.80,.40,.20],pb:[.60,.25,.19],th:.47},{base:[.93,.88,.78],pa:[.82,.44,.2],pb:[.55,.22,.16],th:.45},{base:[.86,.68,.38],pa:[.92,.78,.46],pb:[.78,.42,.2],th:.5}];
const KOI_VS=`attribute float aU,aAl;attribute vec3 color;uniform float uPh,uAmp;varying vec3 vC,vN;varying float vA;
  #include <fog_pars_vertex>
  void main(){vec3 p=position;float u=aU;float w=sin(uPh-u*5.2);p.x+=w*uAmp*(.06+.94*u*u)*.16;p.x-=sin(uPh-.2)*uAmp*.02*(1.-u);
    float dw=cos(uPh-u*5.2);vec3 n=normal;n.x-=dw*uAmp*.5*u;vN=normalize(mat3(modelMatrix)*n);vC=color;vA=aAl;
    vec4 wp=modelMatrix*vec4(p,1.);vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
  }`;
const koiMat=(alpha,ph)=>new T.ShaderMaterial({fog:true,transparent:alpha,side:alpha?T.DoubleSide:T.FrontSide,depthWrite:!alpha,
  uniforms:Object.assign(T.UniformsUtils.merge([T.UniformsLib.fog,{uPh:{value:ph},uAmp:{value:1},uOp:{value:alpha?.78:1}}])),
  vertexShader:KOI_VS,
  fragmentShader:`varying vec3 vC,vN;varying float vA;uniform float uOp;
  #include <fog_pars_fragment>
  void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;float d=max(dot(N,normalize(vec3(.3,1.,.2))),0.);vec3 c=vC*(.55+.5*d);gl_FragColor=vec4(c,uOp>.9?0.:vA*uOp);
  #include <fog_fragment>
  }`});
function koiGeo(pat,sd){
  const NS=24,NR=14,P=[],Cc=[],Ua=[],Al=[],I=[],L=1;
  const prof=s=>.12+.88*Math.pow(Math.sin(Math.PI*Math.pow(s,.62)),.7)*(1-.38*s);
  for(let i=0;i<=NS;i++){const s=i/NS,pr=prof(s),rx=.115*pr,ry=.135*pr,z=(.5-s)*L;
    for(let j=0;j<=NR;j++){const th=j/NR*6.2832,cx=Math.cos(th),sn=Math.sin(th);P.push(cx*rx,sn*ry*(sn<0?.82:1)-.0,z);
      const n=fbm(s*5.5+sd,cx*1.3+sd,sn*1.3,3),n2=fbm(s*3+sd*2,cx+3,sn+5,2);let c=pat.base;
      if(n>pat.th+.04)c=pat.pa;if(n2>.56&&s<.6&&n>pat.th-.1)c=pat.pb;if(s<.22&&sn>-.2&&n2>.4)c=pat.pb;if(sn<-.55)c=pat.base;
      Cc.push(c[0],c[1],c[2]);Ua.push(s);Al.push(1)}}
  for(let i=0;i<NS;i++)for(let j=0;j<NR;j++){const a=i*(NR+1)+j,b=a+NR+1;I.push(a,a+1,b,b,a+1,b+1)}
  const nb=P.length/3;P.push(0,0,.5+.01);Cc.push(pat.base[0],pat.base[1],pat.base[2]);Ua.push(0);Al.push(1);for(let j=0;j<NR;j++)I.push(nb,j+1,j);
  /* mắt */
  [-1,1].forEach(sx=>{const e=new T.SphereGeometry(.02,6,5);e.translate(sx*.095,.05,.5-.1*L);const ep=e.attributes.position,o=P.length/3;for(let i=0;i<ep.count;i++){P.push(ep.getX(i),ep.getY(i),ep.getZ(i));Cc.push(.05,.04,.04);Ua.push(.1);Al.push(1)}e.index.array.forEach(k=>I.push(k+o))});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(Cc,3));g.setAttribute('aU',new T.Float32BufferAttribute(Ua,1));g.setAttribute('aAl',new T.Float32BufferAttribute(Al,1));g.setIndex(I);g.computeVertexNormals();
  /* vây */
  const FP=[],FC=[],FU=[],FA=[],FI=[],fin=(pts,uu,al,col)=>{const o=FP.length/3;pts.forEach((p,k)=>{FP.push(p[0],p[1],p[2]);FC.push(col[0],col[1],col[2]);FU.push(uu[k]);FA.push(al[k])});return o};
  const grid=(fn,nu,nv,col)=>{const o=FP.length/3;for(let a=0;a<=nu;a++)for(let b=0;b<=nv;b++){const r=fn(a/nu,b/nv);FP.push(r[0],r[1],r[2]);FC.push(col[0]*(1-.1*a/nu),col[1]*(1-.08*a/nu),col[2]*(1-.05*a/nu));FU.push(r[3]);FA.push(r[4])}
    for(let a=0;a<nu;a++)for(let b=0;b<nv;b++){const i0=o+a*(nv+1)+b,i1=i0+nv+1;FI.push(i0,i1,i0+1,i0+1,i1,i1+1)}};
  const fc=[.97,.86,.74];
  grid((u,v)=>{const vv=v*2-1,hh=.03+.2*Math.pow(u,.8)*(1-.2*u),z=-.46-.46*u*(1-.4*Math.pow(1-Math.abs(vv),2)*u);return[.02*Math.sin(vv*2)*u,vv*hh,z,1+u*.5,.95*(1-.55*u*u)]},7,8,fc);
  grid((u,v)=>{const s=.3+.34*u,hh=.15*Math.pow(Math.sin(Math.PI*Math.pow(u,.75)),.9),pr=prof(s);return[0,.135*pr+v*hh,(.5-s)*L,s,.9*(1-.4*v)]},7,2,[.9,.62,.4]);
  [-1,1].forEach(sx=>{grid((u,v)=>{const z0=.5-.24*L;return[sx*(.08+.15*u*(1-.3*v)),-.06-.04*u,z0-.14*u*v-.04*u,.24+.05*u,.85*(1-.8*u*u)]},4,3,[.98,.82,.7]);
    grid((u,v)=>[sx*(.07+.14*u),-.1-.03*u,.5-.5*L-.1*u*v-.0,.5,.85*(1-.5*u)],3,2,[.95,.78,.6])});
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(FP,3));fg.setAttribute('color',new T.Float32BufferAttribute(FC,3));fg.setAttribute('aU',new T.Float32BufferAttribute(FU,1));fg.setAttribute('aAl',new T.Float32BufferAttribute(FA,1));fg.setIndex(FI);fg.computeVertexNormals();
  return[g,fg]}
const koiGroup=new T.Group();
function buildKoi(){
  scene.add(koiGroup);const defs=[[-2.5,10,.8,1.9,0],[3.2,-2,3.6,2.15,1],[-.5,-12,2.2,1.65,2]];
  defs.forEach(([x,z,h,sc,pi],k)=>{const [bg,fg]=koiGeo(KOI_PAT[pi],k*3.7+1),ph=rnd(0,6.28),bm=koiMat(false,ph),fm=koiMat(true,ph);
    const grp=new T.Group(),b=new T.Mesh(bg,bm),f=new T.Mesh(fg,fm);f.renderOrder=3;grp.add(b,f);grp.scale.setScalar(sc);koiGroup.add(grp);noRay(b);noRay(f);b.frustumCulled=f.frustumCulled=false;
    koi.push({grp,bm,fm,x,z,h,sp:.8,sc,ph,flee:0,fx:0,fz:0,id:k,y:-.45,roll:0,wk:0})})}
function koiScare(x,z){koi.forEach(f=>{const d=Math.hypot(f.x-x,f.z-z);if(d<8){f.flee=1.5+(1-d/8);f.fx=x;f.fz=z}})}
const angD=(a,b)=>{let d=b-a;while(d>Math.PI)d-=6.2832;while(d<-Math.PI)d+=6.2832;return d};
function updateKoi(t,dt){
  koiGroup.visible=koiOn;if(!koiOn)return;
  koi.forEach(f=>{
    const cxl=-2.6*sstep(-6,-28,f.z)+LAKE.cx;let turn=(vn(f.id*7.3+t*.22,1.2,3.1)-.5)*1.5;
    const pd=bedDepth(f.x+Math.sin(f.h)*2.6,f.z+Math.cos(f.h)*2.6),pd2=bedDepth(f.x,f.z);
    if(pd<.8||pd2<.7){const ta=Math.atan2(cxl-f.x,LAKE.cz-f.z+6*Math.sin(t*.1+f.id));turn=angD(f.h,ta)*2.6}
    koi.forEach(o=>{if(o!==f){const dx=f.x-o.x,dz=f.z-o.z,d=Math.hypot(dx,dz);if(d<2.4)turn+=angD(f.h,Math.atan2(dx,dz))*(1-d/2.4)*1.6}});
    let tv=.65+.25*Math.sin(t*.3+f.id*2);
    if(f.flee>0){f.flee-=dt;const ta=Math.atan2(f.x-f.fx,f.z-f.fz);turn=angD(f.h,ta)*4;tv=3.2*Math.min(1,f.flee)+.8}
    if(goalT>=0&&goalT<5){const ta=Math.atan2(f.z*-.0+ (Math.sin(t*.9+f.id*2.1)*3-f.x),(Math.cos(t*.9+f.id*2.1)*5+2)-f.z);turn=angD(f.h,ta)*2.2;tv=1.7}
    turn=clamp(turn,-2.4,2.4);f.h+=turn*dt;f.sp+=(tv-f.sp)*Math.min(1,dt*2);
    f.x+=Math.sin(f.h)*f.sp*dt;f.z+=Math.cos(f.h)*f.sp*dt;const dep=bedDepth(f.x,f.z);f.y+=(-clamp(dep*.5,.36,.8)-f.y)*Math.min(1,dt*1.5);
    f.roll+=(-turn*.18-f.roll)*Math.min(1,dt*3);f.ph+=dt*(3.6+f.sp*3.4);f.bm.uniforms.uPh.value=f.fm.uniforms.uPh.value=f.ph;f.bm.uniforms.uAmp.value=f.fm.uniforms.uAmp.value=.7+.14*f.sp;
    f.grp.position.set(f.x,f.y,f.z);f.grp.rotation.set(0,f.h,f.roll);f.wk-=dt;if(f.sp>2.2&&f.wk<=0){waterDroplet(f.x,f.z,.025,.34);f.wk=.14}})}

/* ---------- tia nắng, hạt phấn, tia sáng ánh vàng ---------- */
function buildRays(){
  const tex=cvTex(64,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,230,170,0)');g.addColorStop(.25,'rgba(255,230,170,1)');g.addColorStop(.8,'rgba(255,230,170,.6)');g.addColorStop(1,'rgba(255,230,170,0)');x.fillStyle=g;x.fillRect(0,0,w,h);
    const g2=x.createLinearGradient(0,0,w,0);g2.addColorStop(0,'rgba(0,0,0,1)');g2.addColorStop(.5,'rgba(0,0,0,0)');g2.addColorStop(1,'rgba(0,0,0,1)');x.globalCompositeOperation='destination-out';x.fillStyle=g2;x.fillRect(0,0,w,h)});
  const dir=SUN.clone().negate(),pos=[[-3,12,-6],[2.5,13,-10],[7,12,-2],[-7.5,11,-14],[0,12,4]];
  pos.forEach((p,i)=>{const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex,color:0xFFD58A,transparent:true,opacity:.0,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
    const a=dir.clone(),b=a.clone().cross(V(0,0,1)).normalize(),n=b.clone().cross(a).normalize();m.matrix.makeBasis(b,a,n);m.matrix.scale(V(2.6+i*.4,26,1));m.matrix.setPosition(p[0],p[1],p[2]);m.matrixAutoUpdate=false;m.renderOrder=8;noRay(m);scene.add(m);rays.push({m,op:.085+.02*(i%2),ph:i*1.7});refrHide.push(m);reflHide.push(m)})}
function buildMotes(n){
  const P=new Float32Array(n*3);for(let i=0;i<n;i++){P.set([rnd(-14,14),rnd(.5,9),rnd(-24,14)],i*3);moteD.push({ph:rnd(0,6.28),v:rnd(.05,.2)})}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));
  motes=new T.Points(g,new T.PointsMaterial({map:softTex,color:0xFFD9A0,size:.28,transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false,sizeAttenuation:true,fog:false}));motes.frustumCulled=false;noRay(motes);scene.add(motes);refrHide.push(motes);reflHide.push(motes)}
function buildSparks(n){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3).fill(-999),3));for(let i=0;i<n;i++)sparkD.push({life:0,vx:0,vy:0,vz:0,t:0});
  sparkP=new T.Points(g,new T.PointsMaterial({map:softTex,color:0xFFD27A,size:.75,transparent:true,opacity:1,blending:T.AdditiveBlending,depthWrite:false,fog:false}));sparkP.frustumCulled=false;noRay(sparkP);scene.add(sparkP);refrHide.push(sparkP);reflHide.push(sparkP)}
function sparkBurst(x,z,n,sp=1.2){let c=0;for(let i=0;i<sparkD.length&&c<n;i++){const s=sparkD[i];if(s.life<=0){const a=rnd(0,6.28),r=rnd(0,2.5);s.life=s.t=rnd(1.2,2.4);s.x=x+Math.cos(a)*r;s.z=z+Math.sin(a)*r*.8;s.y=.15;s.vx=Math.cos(a)*.3*sp;s.vz=Math.sin(a)*.3*sp;s.vy=rnd(.5,1.6)*sp;c++}}}
function updateSparks(dt){const p=sparkP.geometry.attributes.position;let any=false;sparkD.forEach((s,i)=>{if(s.life>0){s.life-=dt;s.x+=s.vx*dt;s.z+=s.vz*dt;s.y+=s.vy*dt;s.vy*=1-dt*.6;p.setXYZ(i,s.x,s.y,s.z);any=true}else p.setXYZ(i,-999,-999,-999)});p.needsUpdate=true}

/* ---------- lắp ráp ---------- */
function buildLife(){
  TREE_DEFS.forEach(d=>{const tr=buildMaple(d);refrHide.push(tr.group);tr.anchors.forEach(a=>{if(lakeS(a.x,a.z)>.6&&a.y>4)canopy.push(a)})});
  FAR_TREES.forEach(d=>{const tr=buildMaple(Object.assign({hit:false},d));refrHide.push(tr.group)});
  buildRocks();buildGrass(5200,820);buildLitter(1100);buildKoi();buildRays();buildMotes(170);buildSparks(160);
  [grassMesh,reedMesh,litterMesh].forEach(m=>{refrHide.push(m)});
  dynFall=makeDyn(80);dynFloat=makeDyn(100);refrHide.push(dynFall,dynFloat);reflHide.push(dynFloat);reflHide.push(koiGroup);
  for(let i=0;i<7;i++){const s=new T.Sprite(new T.SpriteMaterial({map:softTex,color:0xFFD27A,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:0,fog:false}));s.userData.used=false;noRay(s);scene.add(s);glowSp.push(s);refrHide.push(s);reflHide.push(s)}
  /* lá nổi sẵn trên hồ + vài lá đang rơi */
  let c=0,tr=0;while(c<30&&tr++<400){const x=rnd(-9,9),z=rnd(-24,16);if(bedDepth(x,z)<.5)continue;landOnWater({x,z,yaw:rnd(0,6.28),size:rnd(.5,.85),life:rnd(80,140),glow:false,hex:palHex(),big:1});c++}
  for(let i=0;i<12;i++){const f=spawnFall();if(f){f.y-=rnd(0,7);f.t=rnd(0,5)}}
  SIM.h.fill(0);SIM.hp.fill(0)}
function lifeQuality(q){
  const k=[.5,.8,1][q];trees.forEach(t=>{t.leaves.count=Math.round(t.leaves.userData.full*k)});
  if(grassMesh){grassMesh.count=Math.round(grassMesh.userData.full*[.4,.75,1][q]);reedMesh.count=Math.round(reedMesh.userData.full*[.5,.8,1][q]);litterMesh.count=Math.round(litterMesh.userData.full*[.5,.8,1][q])}
  if(motes)motes.visible=q>0;rays.forEach(r=>r.m.visible=q>0)}
function lifeUpdate(t,dt){
  trees.forEach(tr=>{tr.gust.value*=Math.exp(-dt*1.3)});
  updateLeaves(t,dt);updateKoi(t,dt);updateSparks(dt);
  rays.forEach(r=>{r.m.material.opacity=r.op*(.7+.3*Math.sin(t*.35+r.ph))*(1+(goalT>=0?.6:0))});
  if(motes){const p=motes.geometry.attributes.position;for(let i=0;i<moteD.length;i++){const d=moteD[i];let y=p.getY(i)+d.v*dt*.5,x=p.getX(i)+Math.sin(t*.3+d.ph)*dt*.15+.08*dt,z=p.getZ(i)+Math.cos(t*.25+d.ph)*dt*.12;if(y>10)y=.4;if(x>15)x=-15;p.setXYZ(i,x,y,z)}p.needsUpdate=true}
  if(goalT>=0){goalT+=dt;waterMat.uniforms.uGold.value=Math.sin(Math.min(1,goalT/6)*Math.PI);if(goalT>6){goalT=-1;waterMat.uniforms.uGold.value=0}}}

/* ---------- hành động cấp ứng dụng ---------- */
HW.mood=hex=>{spawnFall({hex,nearX:rnd(-2,2),size:.95,big:1.15,life:110})};
HW.memory=()=>{memCount++;const f=spawnFall({hex:PAL.gold,glow:true,nearX:rnd(-3,3),size:1.0,big:1.2,life:170});return memCount};
HW.goal=()=>{goalT=0;waterTouch(0,-4,1.5);SIM.q.push({t:.6,x:0,z:-4,a:-.4,r:1.6},{t:1.2,x:0,z:-4,a:-.3,r:2.0},{t:1.9,x:0,z:-4,a:-.2,r:2.4});
  for(let i=0;i<5;i++)SIM.q.push({t:.4+i*.35,x:rnd(-5,5),z:rnd(-10,10),a:-.12,r:.8});
  for(let i=0;i<26;i++)queued.push({t:rnd(0,3.2),o:{size:rnd(.6,.9)}});sparkBurst(0,-4,90,1.1);sparkBurst(rnd(-3,3),-10,60,1);sparkBurst(rnd(-3,3),4,40,1)};
HW.rain=n=>{for(let i=0;i<n;i++)queued.push({t:rnd(0,2.6),o:{}})};
HW.setLeaves=b=>{leavesOn=b};HW.setKoi=b=>{koiOn=b};
function treeTap(tr){tr.gust.value=1;U.uWind.value=1;for(let i=0;i<14;i++)queued.push({t:rnd(0,1.4),o:{at:tr.anchors[Math.floor(rr()*tr.anchors.length)]}})}
</script>
