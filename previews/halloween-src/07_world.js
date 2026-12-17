<script>
/* =====================================================================
   ĐÀN DƠI: cánh màng có mép lượn + xương, vỗ cánh bằng vertex shader (instanced)
   ===================================================================== */
function batGeometry(){
  const sh=new T.Shape();sh.moveTo(.05,.04);sh.quadraticCurveTo(.22,.36,.58,.3);sh.quadraticCurveTo(.82,.44,1.14,.2);
  sh.quadraticCurveTo(1.0,.02,.88,-.08);sh.quadraticCurveTo(.82,.1,.7,-.14);sh.quadraticCurveTo(.6,.04,.46,-.22);sh.quadraticCurveTo(.34,-.02,.2,-.22);sh.quadraticCurveTo(.12,-.1,.05,-.14);sh.lineTo(.05,.04);
  const mk=sd=>{const g=new T.ShapeGeometry(sh,6),p=g.attributes.position,aw=[];for(let i=0;i<p.count;i++){const x=p.getX(i);p.setX(i,x*sd);p.setZ(i,-x*.12);aw.push(x)}
    if(sd<0){const ix=g.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=t}}
    g.setAttribute('aWing',new T.Float32BufferAttribute(aw,1));g.deleteAttribute('uv');g.deleteAttribute('normal');return g};
  const body=new T.SphereGeometry(1,10,8);const bp=body.attributes.position;for(let i=0;i<bp.count;i++)bp.setXYZ(i,bp.getX(i)*.1,bp.getY(i)*.085,bp.getZ(i)*.2);
  body.setAttribute('aWing',new T.Float32BufferAttribute(new Array(bp.count).fill(0),1));body.deleteAttribute('uv');body.deleteAttribute('normal');
  const head=new T.SphereGeometry(1,8,6);head.scale(.07,.065,.07);head.translate(0,.02,.21);head.setAttribute('aWing',new T.Float32BufferAttribute(new Array(head.attributes.position.count).fill(0),1));head.deleteAttribute('uv');head.deleteAttribute('normal');
  const ears=[-1,1].map(s=>{const e=new T.ConeGeometry(.025,.1,4);e.translate(s*.035,.1,.2);e.setAttribute('aWing',new T.Float32BufferAttribute(new Array(e.attributes.position.count).fill(0),1));e.deleteAttribute('uv');e.deleteAttribute('normal');return e});
  const gs=[mk(1),mk(-1),body,head,...ears];const P=[],A=[],I=[];let o=0;
  gs.forEach(g=>{const p=g.attributes.position,a=g.attributes.aWing;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));A.push(a.getX(i))}
    if(g.index)for(let i=0;i<g.index.count;i++)I.push(g.index.getX(i)+o);else for(let i=0;i<p.count;i++)I.push(i+o);o+=p.count});
  const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(P,3));m.setAttribute('aWing',new T.Float32BufferAttribute(A,1));m.setIndex(I);return m}
const BAT_N=18;let batMesh;const bats=[];
function buildBats(){
  const g=batGeometry(),ph=new Float32Array(BAT_N);for(let i=0;i<BAT_N;i++)ph[i]=rr();g.setAttribute('aPh',new T.InstancedBufferAttribute(ph,1));
  const m=new T.MeshBasicMaterial({color:0x0a0714,side:T.DoubleSide});m.customProgramCacheKey=()=>'bat';
  m.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.vertexShader='attribute float aWing;attribute float aPh;uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position;
    float f=sin(uT*(13.+aPh*4.)+aPh*6.28);float w=abs(aWing);float sg=aWing>=0.?1.:-1.;
    transformed.y+=f*w*w*.55+w*.1;transformed.x*=1.-.14*abs(f)*step(.001,w);transformed.z+=-f*w*.12;`)};
  batMesh=new T.InstancedMesh(g,m,BAT_N);batMesh.frustumCulled=false;batMesh.raycast=()=>{};world.add(batMesh);
  for(let i=0;i<BAT_N;i++){const grp=i<10?0:1;bats.push({c:grp?V(rnd(-3,5),rnd(11,16),rnd(-16,-8)):V(rnd(-4,3),rnd(8,12.5),rnd(-12,-3)),r:V(rnd(3.5,9),rnd(.8,2.2),rnd(2,5)),w:rnd(.16,.34)*(rr()<.5?1:-1),ph:rnd(0,6.3),s:rnd(.55,1.0),pan:0,pos:V(0,0,0),vel:V(0,0,1),roll:0})}
}
function batPos(b,t,out){const a=t*b.w+b.ph,k=1+b.pan*1.6;return out.set(b.c.x+Math.cos(a)*b.r.x*k,b.c.y+Math.sin(a*1.7+b.ph)*b.r.y+Math.sin(a*.5)*.6*b.pan,b.c.z+Math.sin(a)*b.r.z*k+Math.cos(a*2.3)*b.pan*1.5)}
function updateBats(t,dt,vis){
  const p2=V(0,0,0);for(let i=0;i<BAT_N;i++){const b=bats[i];b.pan=Math.max(0,b.pan-dt*.35);batPos(b,t,b.pos);batPos(b,t+.05,p2);const vel=p2.sub(b.pos);b.vel.lerp(vel,.2);
    _m.lookAt(vel.lengthSq()>1e-6?vel:V(0,0,1),V(0,0,0),UP);_q.setFromRotationMatrix(_m);const tr=clamp((b.w>0?-1:1)*.9+Math.sin(t*2+b.ph)*.25,-1,1);b.roll+=((tr*.5+b.pan*Math.sin(t*9+b.ph)*.5)-b.roll)*Math.min(1,dt*3);
    _q.multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),b.roll));_m.compose(b.pos,_q,_s.setScalar(vis?b.s*(1+b.pan*.2):.0001));batMesh.setMatrixAt(i,_m)}
  batMesh.instanceMatrix.needsUpdate=true}
function scatterBats(k=1){bats.forEach(b=>{b.pan=Math.min(1.5,b.pan+k*rnd(.7,1.1))})}

/* =====================================================================
   NGÔI NHÀ MA: tháp tròn + mái nón cong, sảnh chính mái dốc lệch, cánh phụ,
   ống khói, cửa sổ vòm phát sáng, hàng rào cọc xiêu — bóp méo cho cảm giác xiêu vẹo
   ===================================================================== */
function warp(g,amp,ph){const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setX(i,x+Math.sin(y*.45+ph)*amp*.6+y*y*amp*.012);p.setY(i,y+Math.sin(x*.5+ph*1.7)*amp*.25)}g.computeVertexNormals();return g}
const WOOD=cvTex(256,256,(x,w,h)=>{x.fillStyle='#3a2c52';x.fillRect(0,0,w,h);for(let i=0;i<22;i++){x.fillStyle=`rgba(${10+rr()*20|0},${6+rr()*10|0},${24+rr()*20|0},${.5+rr()*.4})`;x.fillRect(i*w/22,0,2+rr()*2,h)}for(let i=0;i<220;i++){x.fillStyle=`rgba(${60+rr()*60|0},${50+rr()*40|0},${90+rr()*50|0},${.05+rr()*.1})`;x.fillRect(rr()*w,rr()*h,1,4+rr()*22)}},[.28,.22]);
const SHINGLE=cvTex(128,128,(x,w,h)=>{x.fillStyle='#241a3a';x.fillRect(0,0,w,h);for(let r=0;r<10;r++)for(let c=0;c<8;c++){x.fillStyle=`rgba(${25+rr()*25|0},${18+rr()*14|0},${48+rr()*30|0},.9)`;x.fillRect(c*16+(r%2?8:0),r*12.8,14,11);x.fillStyle='rgba(8,4,18,.7)';x.fillRect(c*16+(r%2?8:0),r*12.8+11,14,2)}},[1.4,1.4]);
const houseWin=[];let house;
function archWin(w,h){const s=new T.Shape(),r=w/2;s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI,false);s.lineTo(-r,0);return s}
function buildHouse(){
  const G=new T.Group(),wall=new T.MeshStandardMaterial({map:WOOD,color:0xb09bd8,roughness:1}),roofM=new T.MeshStandardMaterial({map:SHINGLE,color:0xcbb8ee,roughness:.95,side:T.DoubleSide}),trim=new T.MeshStandardMaterial({color:0x120c22,roughness:1});
  const ext=(sh,d,mat,x,y,z,amp,ph)=>{const g=new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false,curveSegments:10});g.translate(0,0,-d/2);warp(g,amp,ph);const m=new T.Mesh(g,mat);m.position.set(x,y,z);G.add(m);return m};
  /* sảnh chính */
  const hall=new T.Shape();hall.moveTo(-3.3,0);hall.lineTo(3.3,0);hall.lineTo(3.4,4.6);hall.lineTo(.3,7.4);hall.lineTo(-3.4,4.7);hall.lineTo(-3.3,0);
  ext(hall,4.2,wall,0,0,0,.1,.3);
  /* mái hai lớp lệch + diềm mái */
  const slope=(x0,y0,x1,y1,len,th)=>{const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)+.9,g=new T.BoxGeometry(L,th,len,12,1,6);warp(g,.07,x0);const m=new T.Mesh(g,roofM);m.position.set((x0+x1)/2,(y0+y1)/2+th*.5,0);m.rotation.z=Math.atan2(dy,dx);m.castShadow=true;G.add(m);return m};
  slope(-3.7,4.6,.3,7.55,5.2,.3);slope(.3,7.55,3.8,4.55,5.2,.3);
  /* tháp tròn + mái nón cong */
  const tw=new T.Mesh(warp(new T.LatheGeometry([[1.3,0],[1.2,4],[1.12,8]].map(a=>new T.Vector2(a[0],a[1])),20),.12,2.2),wall);tw.position.set(-4.35,0,-.4);tw.scale.set(1,1,1);G.add(tw);
  const tr=new T.Mesh(warp(new T.LatheGeometry([[1.75,8],[1.35,8.35],[1.02,9.7],[.6,11.3],[.28,12.6],[.1,13.6],[0,14.2]].map(a=>new T.Vector2(a[0],a[1])),20),.1,1.1),roofM);tr.position.copy(tw.position);tr.rotation.z=.05;G.add(tr);
  /* cánh phụ + ống khói + lô gia */
  const wing=new T.Shape();wing.moveTo(0,0);wing.lineTo(3,0);wing.lineTo(3,3.1);wing.lineTo(.2,3.5);wing.lineTo(0,0);ext(wing,3.2,wall,3.3,0,.4,.08,1.9);
  const wr=new T.Mesh(warp(new T.BoxGeometry(3.9,.26,3.9,6,1,4),.06,3),roofM);wr.position.set(4.85,3.55,.4);wr.rotation.z=-.14;G.add(wr);
  const ch=new T.Mesh(warp(new T.BoxGeometry(.8,3.1,.8,2,6,2),.08,5.5),trim);ch.position.set(2.1,6.7,-.5);G.add(ch);
  const chc=new T.Mesh(new T.BoxGeometry(1.1,.22,1.1),trim);chc.position.set(2.1,8.35,-.5);chc.rotation.z=.05;G.add(chc);
  const dormer=new T.Shape();dormer.moveTo(-.8,0);dormer.lineTo(.8,0);dormer.lineTo(.8,1.1);dormer.lineTo(0,2.0);dormer.lineTo(-.8,1.1);dormer.lineTo(-.8,0);ext(dormer,1.2,wall,-1.6,5.2,1.3,.05,2.1);
  /* cửa sổ phát sáng */
  const addWin=(x,y,z,w,h,col,on,ry=0)=>{const g=new T.ShapeGeometry(archWin(w,h),10),mm=new T.MeshBasicMaterial({color:on?col:0x151024,side:T.DoubleSide,fog:true}),m=new T.Mesh(g,mm);m.position.set(x,y,z);m.rotation.y=ry;G.add(m);
    const bar=new T.Mesh(new T.BoxGeometry(.06,h*.9,.05),trim);bar.position.set(x,y+h*.45,z+.02);G.add(bar);const bar2=new T.Mesh(new T.BoxGeometry(w,.06,.05),trim);bar2.position.set(x,y+h*.45,z+.02);G.add(bar2);
    if(on){const sp=glow(col,w*4.2,.0);sp.position.set(x,y+h*.5,z+.4);G.add(sp);houseWin.push({m:mm,sp,base:col,ph:rnd(0,9),w:w})}return m};
  const OR=0xffa54a,VI=0xa78bfa;
  addWin(-1.9,1.2,2.12,.85,1.5,OR,true);addWin(1.9,1.2,2.12,.85,1.5,VI,false);addWin(-1.9,3.2,2.12,.85,1.45,VI,true);addWin(0,3.2,2.12,.85,1.45,OR,true);addWin(1.9,3.2,2.12,.85,1.45,OR,false);
  addWin(.3,5.5,2.12,.6,.9,OR,true);addWin(-1.6,5.4,1.92,.55,.8,VI,true);addWin(-4.35,5.3,.85,.6,1.7,OR,true,0);addWin(-4.35,2.2,.85,.6,1.5,VI,false);addWin(4.9,.9,2.04,.7,1.3,OR,true);
  const door=new T.Mesh(new T.ShapeGeometry(archWin(1.1,2.0),10),new T.MeshBasicMaterial({color:0x07040f}));door.position.set(0,0,2.14);G.add(door);
  const dl=glow(0xa78bfa,2.4,.28);dl.position.set(0,.9,2.5);G.add(dl);
  const porch=new T.Mesh(warp(new T.BoxGeometry(2.6,.18,1.6,6,1,3),.06,.9),roofM);porch.position.set(0,2.55,2.9);porch.rotation.x=.12;porch.rotation.z=.03;G.add(porch);
  [-1.15,1.15].forEach((x,i)=>{const p=new T.Mesh(warp(new T.BoxGeometry(.14,2.55,.14,1,5,1),.04,i),trim);p.position.set(x,1.27,3.5);p.rotation.z=i?.03:-.02;G.add(p)});
  /* hàng rào cọc xiêu */
  const pk=new T.InstancedMesh(new T.BoxGeometry(.2,1.5,.08),trim,34),shp=new T.Shape();
  for(let i=0;i<34;i++){const a=(i/33-.5)*2.5,x=Math.sin(a)*9,z=3.6+Math.cos(a)*5.5-5.5+Math.abs(Math.sin(a))*2;_m.compose(V(x,-.1,z+4),_q.setFromEuler(_e.set(rnd(-.12,.12),rnd(-.1,.1),rnd(-.2,.2))),_s.set(1,rnd(.7,1.15),1));pk.setMatrixAt(i,_m)}G.add(pk);
  G.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.castShadow=false;o.receiveShadow=false}});
  const hy=gh(HOUSE.x,HOUSE.z);G.position.set(HOUSE.x,hy-.2,HOUSE.z);G.rotation.y=-.2;G.scale.setScalar(.82);G.traverse(o=>{o.raycast=()=>{}});
  world.add(G);return G}
const stones=[];
function buildStones(){
  const sh=new T.Shape(),w=.5,h=.85;sh.moveTo(-w,0);sh.lineTo(w,0);sh.lineTo(w*.96,h);sh.absarc(0,h,w*.96,0,Math.PI,false);sh.lineTo(-w,0);
  const gG=new T.ExtrudeGeometry(sh,{depth:.2,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2,curveSegments:12});gG.translate(0,0,-.1);
  const cP=gG.attributes.position,cc=[];for(let i=0;i<cP.count;i++){const y=cP.getY(i);const mo=sstep(.45,.0,y)*.6;cc.push(.5*(1-mo*.3),.48+.1*mo,.62*(1-mo*.5))}gG.setAttribute('color',new T.Float32BufferAttribute(cc,3));
  const mt=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.95});
  [[7.4,-5.5],[9.6,-8.6],[5.6,-9.4],[10.8,-12.5],[7.6,-13.5],[-9.2,-9],[-11.4,-14],[12.2,-5]].forEach(([x,z],i)=>{const m=new T.Mesh(gG,mt);const k=rnd(.8,1.3);m.scale.set(k,k*rnd(.8,1.3),k);m.position.set(x,gh(x,z)-.05,z);m.rotation.set(rnd(-.08,.08),rnd(-.5,.2),rnd(-.16,.16));m.castShadow=m.receiveShadow=true;m.raycast=()=>{};world.add(m);stones.push(m);
    const a=aoDecal(1.7*k,1.2*k,x,z,.7);world.add(a)})}

/* =====================================================================
   CỎ, KHÓI SƯƠNG MẶT ĐẤT, TIA SÁNG, ĐOM ĐÓM, LÁ RƠI, SPARKLE
   ===================================================================== */
let grass;
function buildGrass(){
  const P=[],C=[],I=[];let o=0;const nb=6;
  for(let b=0;b<nb;b++){const a=b/nb*3.1416+rnd(-.3,.3),h=rnd(.7,1),w=rnd(.05,.085),cx=rnd(-.09,.09),cz=rnd(-.09,.09),lean=rnd(-.2,.22);
    for(let k=0;k<=3;k++){const t=k/3,hw=w*(1-t*.9),px=Math.cos(a),pz=Math.sin(a),lx=Math.cos(a+1.57)*lean*t*t*h,lz=Math.sin(a+1.57)*lean*t*t*h;
      [-1,1].forEach(sd=>{P.push(cx+px*hw*sd+lx,t*h,cz+pz*hw*sd+lz);const c=.35+.65*t;C.push(c,c,c)})}
    for(let k=0;k<3;k++){const a0=o+k*2;I.push(a0,a0+1,a0+2,a0+1,a0+3,a0+2)}o+=8}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
  const m=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.9,side:T.DoubleSide});m.customProgramCacheKey=()=>'grass';
  m.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.uniforms.uG=U.uG;s.vertexShader='uniform float uT;uniform float uG;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position;
    float wph=instanceMatrix[3].x*.6+instanceMatrix[3].z*.5;float sw=position.y*position.y;transformed.x+=sin(uT*1.6+wph)*.1*sw*(1.+uG*2.);transformed.z+=cos(uT*1.3+wph*1.2)*.07*sw;`)};
  const N=3400;grass=new T.InstancedMesh(g,m,N);const GC=[0x232c1e,0x2c3a22,0x22222e,0x3a3a24,0x28382a,0x33284a];
  let n=0;while(n<N){const x=rnd(-13,14),z=rnd(-17,10);if(Math.abs(x-pathX(z))<1.1&&rr()<.9)continue;const k=rnd(.2,.42)*(1+.5*fbm(x*.2,0,z*.2,2));
    _m.compose(V(x,gh(x,z)-.02,z),_q.setFromAxisAngle(UP,rnd(0,6.28)),_s.set(k*1.1,k,k*1.1));grass.setMatrixAt(n,_m);grass.setColorAt(n,new T.Color(pick(GC)).multiplyScalar(rnd(.8,1.3)));n++}
  grass.receiveShadow=true;grass.raycast=()=>{};world.add(grass)}
/* sương mù mặt đất: nhiều lớp fbm trôi, nhuốm cam khi gần bí ngô */
const fogPlanes=[],fogL=[0,1,2,3].map(()=>V(0,-9,0)),fogI=[0,0,0,0];
function buildFog(){
  [[.12,.5,.012,.0,.34,[.06,.02]],[.45,.38,.016,-.01,.3,[-.05,.03]],[.85,.32,.02,.01,.26,[.04,-.02]],[1.35,.26,.015,.015,.2,[-.03,-.04]],[2.1,.2,.012,-.01,.14,[.02,.03]],[3.4,.15,.01,.008,.1,[.03,-.01]]].forEach(([y,sc,sx,dx,den,dir],i)=>{
    const m=new T.Mesh(new T.PlaneGeometry(120,110),new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,
      uniforms:{uT:U.uT,uSc:{value:sc},uDen:{value:den},uDir:{value:new T.Vector2(dir[0],dir[1])},uOff:{value:rnd(0,30)},uCol:{value:new T.Color(i<3?0x6f5ca8:0x5a4a92)},uL:{value:fogL},uLI:{value:fogI}},
      vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:`varying vec3 vW;uniform float uT,uSc,uDen,uOff;uniform vec2 uDir;uniform vec3 uCol;uniform vec3 uL[4];uniform float uLI[4];${GLSL_NOISE}
      void main(){vec2 p=vW.xz*uSc*.22+uDir*uT+uOff;float n=fbm2(p)*.65+fbm2(p*2.3+7.)*.35;float a=smoothstep(.36,.8,n)*uDen;
        float dc=length(vW.xz-cameraPosition.xz);a*=smoothstep(3.,11.,dc)*(1.-smoothstep(38.,70.,dc));a*=smoothstep(8.,-14.,vW.z-6.)*.5+.5;
        vec3 col=uCol;float gl=0.;for(int i=0;i<4;i++){vec2 d=vW.xz-uL[i].xz;float f=exp(-dot(d,d)*.16)*uLI[i];col+=vec3(1.,.5,.14)*f*.9;gl+=f;}
        a*=1.+gl*1.2;gl_FragColor=vec4(col,a);}`}));
    m.rotation.x=-Math.PI/2;m.position.set(0,y,-8);m.renderOrder=3+i;m.raycast=()=>{};world.add(m);fogPlanes.push(m)})}
const rays=[];
function buildRays(){
  const tex=cvTex(64,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.5,'rgba(255,255,255,.3)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h);
    const m=x.createLinearGradient(0,0,w,0);m.addColorStop(0,'rgba(0,0,0,1)');m.addColorStop(.5,'rgba(0,0,0,0)');m.addColorStop(1,'rgba(0,0,0,1)');x.globalCompositeOperation='destination-out';x.fillStyle=m;x.fillRect(0,0,w,h)});
  [[-.16,7,.07],[.06,10,.06],[.24,6,.05],[-.36,5,.04]].forEach(([rz,w,op],i)=>{const pv=new T.Group();pv.position.set(MOON_POS.x+rnd(-3,3),MOON_POS.y-2,-40);pv.rotation.z=rz;
    const m=new T.Mesh(new T.PlaneGeometry(w,48),new T.MeshBasicMaterial({map:tex,color:0xb7a6ff,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false,fog:false}));m.position.y=-24;m.raycast=()=>{};pv.add(m);m.renderOrder=-70;scene.add(pv);rays.push({pv,m,op,ph:rnd(0,9)})})}
let flies;const FLY_N=90,flyData=[];
function buildFlies(){
  const g=new T.BufferGeometry(),pos=new Float32Array(FLY_N*3),col=new Float32Array(FLY_N*3);g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3));
  const CC=[0xa8c96c,0xa78bfa,0xff9a40,0xa8c96c];for(let i=0;i<FLY_N;i++)flyData.push({c:V(rnd(-9,9),rnd(.6,3.8),rnd(-10,8)),r:rnd(.4,1.6),w:rnd(.2,.6),ph:rnd(0,9),col:new T.Color(pick(CC))});
  flies=new T.Points(g,new T.PointsMaterial({size:.32,map:softTex,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,sizeAttenuation:true}));flies.frustumCulled=false;flies.raycast=()=>{};world.add(flies)}
function updateFlies(t){const p=flies.geometry.attributes.position.array,c=flies.geometry.attributes.color.array;
  flyData.forEach((f,i)=>{p[i*3]=f.c.x+Math.sin(t*f.w+f.ph)*f.r+Math.sin(t*f.w*2.3)*.3;p[i*3+1]=f.c.y+Math.sin(t*f.w*1.4+f.ph*2)*.45;p[i*3+2]=f.c.z+Math.cos(t*f.w*.9+f.ph)*f.r;
    const tw=Math.pow(.5+.5*Math.sin(t*(1.2+f.w*3)+f.ph*3),2)*.9+.05;c[i*3]=f.col.r*tw;c[i*3+1]=f.col.g*tw;c[i*3+2]=f.col.b*tw});
  flies.geometry.attributes.position.needsUpdate=flies.geometry.attributes.color.needsUpdate=true}
/* lá rơi theo gió */
let leavesFall;const LF_N=64,lfData=[];
function buildLeavesFall(){
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.8,side:T.DoubleSide});leavesFall=new T.InstancedMesh(leafG,m,LF_N);leavesFall.frustumCulled=false;leavesFall.raycast=()=>{};
  const LC=[0xc8641c,0x8f3a14,0xe98a2d,0x5a3a6a,0xb85a1a];for(let i=0;i<LF_N;i++){lfData.push({p:V(rnd(-8,8),rnd(.3,9),rnd(-4,7)),v:V(0,-rnd(.25,.6),0),r:V(rnd(0,6),rnd(0,6),rnd(0,6)),w:V(rnd(-2,2),rnd(-2,2),rnd(-2,2)),s:rnd(.8,1.5),ph:rnd(0,9),life:rnd(0,1)});leavesFall.setColorAt(i,new T.Color(pick(LC)))}world.add(leavesFall)}
function updateLeaves(t,dt){lfData.forEach((l,i)=>{l.p.x+=(Math.sin(t*.5+l.ph)*.4+.45+U.uG.value*2.2)*dt;l.p.y+=l.v.y*dt;l.p.z+=Math.cos(t*.4+l.ph)*.18*dt;l.r.x+=l.w.x*dt;l.r.y+=l.w.y*dt;l.r.z+=l.w.z*dt;
    if(l.p.y<gh(l.p.x,l.p.z)+.06){l.p.set(rnd(-9,6),rnd(7,10),rnd(-5,5))}if(l.p.x>11)l.p.x=-10;
    _m.compose(l.p,_q.setFromEuler(_e.set(l.r.x,l.r.y,l.r.z)),_s.setScalar(l.s));leavesFall.setMatrixAt(i,_m)});leavesFall.instanceMatrix.needsUpdate=true}
function leafBurst(n=22){for(let k=0;k<n;k++){const l=lfData[Math.floor(rr()*LF_N)];l.p.set(treeObj.group.position.x+rnd(-3.5,3.5),treeObj.group.position.y+rnd(4,8),rnd(-1.5,2.5));l.v.y=-rnd(.5,1.1);l.w.set(rnd(-4,4),rnd(-4,4),rnd(-4,4))}}
/* hệ sparkle chung (additive, mỗi hạt có kích thước + màu + sinh khối) */
const SP_N=520,sp={pos:new Float32Array(SP_N*3),col:new Float32Array(SP_N*4),siz:new Float32Array(SP_N),vel:new Float32Array(SP_N*3),life:new Float32Array(SP_N),max:new Float32Array(SP_N),grav:new Float32Array(SP_N),base:new Float32Array(SP_N*3)};let spMesh,spIx=0;
function buildSparkles(){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(sp.pos,3));g.setAttribute('aCol',new T.BufferAttribute(sp.col,4));g.setAttribute('aSize',new T.BufferAttribute(sp.siz,1));
  spMesh=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,uniforms:{uMap:{value:starTex},uScale:{value:420}},
    vertexShader:'attribute vec4 aCol;attribute float aSize;varying vec4 vC;uniform float uScale;void main(){vC=aCol;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=aSize*uScale/max(.1,-mv.z);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'varying vec4 vC;uniform sampler2D uMap;void main(){vec4 t=texture2D(uMap,gl_PointCoord);gl_FragColor=vec4(vC.rgb,1.)*t*vC.a;}'}));
  spMesh.frustumCulled=false;spMesh.renderOrder=20;spMesh.raycast=()=>{};world.add(spMesh);for(let i=0;i<SP_N;i++)sp.life[i]=0}
function spark(p,n,cols,speed=2,life=1.2,size=.22,grav=-1.2,spread=1,up=.4){
  for(let k=0;k<n;k++){const i=spIx=(spIx+1)%SP_N,c=new T.Color(pick(cols)),a=rnd(0,6.28),e=rnd(-.3,1),sp_=rnd(.3,1)*speed;
    sp.pos.set([p.x+rnd(-.1,.1),p.y+rnd(-.1,.1),p.z+rnd(-.1,.1)],i*3);sp.vel.set([Math.cos(a)*Math.sqrt(1-e*e)*sp_*spread,e*sp_*.8+up*speed*rnd(.2,1),Math.sin(a)*Math.sqrt(1-e*e)*sp_*spread],i*3);
    sp.col.set([c.r,c.g,c.b,1],i*4);sp.siz[i]=size*rnd(.5,1.3);sp.life[i]=sp.max[i]=life*rnd(.6,1.2);sp.grav[i]=grav}}
function updateSparkles(dt){let any=false;for(let i=0;i<SP_N;i++){if(sp.life[i]<=0){sp.col[i*4+3]=0;continue}any=true;sp.life[i]-=dt;const f=Math.max(0,sp.life[i]/sp.max[i]);
    sp.vel[i*3+1]+=sp.grav[i]*dt;sp.vel[i*3]*=Math.exp(-dt*.8);sp.vel[i*3+2]*=Math.exp(-dt*.8);sp.pos[i*3]+=sp.vel[i*3]*dt;sp.pos[i*3+1]+=sp.vel[i*3+1]*dt;sp.pos[i*3+2]+=sp.vel[i*3+2]*dt;sp.col[i*4+3]=Math.min(1,f*2.5)*(.7+.3*Math.sin(i*7+f*30))}
  const g=spMesh.geometry.attributes;g.position.needsUpdate=g.aCol.needsUpdate=g.aSize.needsUpdate=true}
/* vòng ma thuật dưới đất (rune circle) + vòng sóng xung kích */
const RUNE=cvTex(512,512,(x,w,h)=>{x.translate(w/2,h/2);x.lineCap='round';
  const ring=(r,lw,a)=>{x.strokeStyle=`rgba(168,201,108,${a})`;x.lineWidth=lw;x.beginPath();x.arc(0,0,r,0,6.2832);x.stroke()};ring(240,4,.95);ring(226,1.5,.8);ring(168,3,.9);ring(150,1.5,.7);ring(70,2.5,.8);
  x.strokeStyle='rgba(167,139,250,.95)';x.lineWidth=2.5;x.beginPath();for(let k=0;k<=5;k++){const a=k*2*6.2832/5-1.5708;const px=Math.cos(a)*166,py=Math.sin(a)*166;k?x.lineTo(px,py):x.moveTo(px,py)}x.stroke();
  x.beginPath();for(let k=0;k<=6;k++){const a=k*6.2832/6;const px=Math.cos(a)*226,py=Math.sin(a)*226;k?x.lineTo(px,py):x.moveTo(px,py)}x.stroke();
  x.strokeStyle='rgba(243,233,220,.9)';x.lineWidth=2;for(let k=0;k<36;k++){const a=k/36*6.2832;x.save();x.rotate(a);x.beginPath();x.moveTo(0,-198);x.lineTo(0,k%3?-186:-176);x.stroke();
    if(k%3===0){x.fillStyle='rgba(168,201,108,.95)';x.beginPath();x.moveTo(0,-208);x.lineTo(5,-218);x.lineTo(-5,-218);x.fill()}x.restore()}
  x.strokeStyle='rgba(168,201,108,.85)';x.lineWidth=2.5;for(let k=0;k<12;k++){x.save();x.rotate(k/12*6.2832);x.translate(0,-205);x.beginPath();const t=k%4;if(t===0){x.moveTo(-8,-8);x.lineTo(8,8);x.moveTo(8,-8);x.lineTo(-8,8)}else if(t===1){x.arc(0,0,7,0,6.3)}else if(t===2){x.moveTo(0,-9);x.lineTo(0,9);x.moveTo(-6,-3);x.lineTo(6,3)}else{x.moveTo(-8,8);x.lineTo(0,-9);x.lineTo(8,8);x.closePath()}x.stroke();x.restore()}
  const g=x.createRadialGradient(0,0,0,0,0,70);g.addColorStop(0,'rgba(167,139,250,.5)');g.addColorStop(1,'rgba(167,139,250,0)');x.fillStyle=g;x.fillRect(-80,-80,160,160)});
let runeM,ringM;
function buildMagicProps(){
  runeM=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:RUNE,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:0,fog:false,polygonOffset:true,polygonOffsetFactor:-3}));runeM.rotation.x=-Math.PI/2;runeM.position.set(0,.1,3.4);runeM.renderOrder=6;runeM.raycast=()=>{};world.add(runeM);
  ringM=new T.Mesh(new T.RingGeometry(.8,1,64),new T.MeshBasicMaterial({color:0xffb86a,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:0,side:T.DoubleSide,fog:false}));ringM.rotation.x=-Math.PI/2;ringM.renderOrder=6;ringM.raycast=()=>{};world.add(ringM)}
const rings=[];
function shockRing(x,z,color,size=4,dur=1.1){const m=ringM.clone();m.material=ringM.material.clone();m.material.color.set(color);m.position.set(x,gh(x,z)+.09,z);m.userData={t:0,size,dur};world.add(m);rings.push(m)}
</script>
