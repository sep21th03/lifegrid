<script>
/* =====================================================================
   CÂY PHONG: thân → cành lớn → cành → nhánh → cành con (ống tuỳ biến, không khối cầu)
   Mỗi chiếc lá là hình học lá phong 5 thuỳ (instanced), lắc theo gió, mờ xuyên sáng khi ngược nắng.
   ===================================================================== */
function leafGeo(){
  const out=mapleOutline(),cy=MAPLE_CY,P=[],Sh=[],I=[];
  P.push(0,cy,.05);Sh.push(.7);
  out.forEach(q=>{const r=Math.hypot(q[0],q[1]-cy);P.push(q[0],q[1],.12*Math.abs(q[0])-.07*r*r);Sh.push(.78+.5*clamp((r-.15)/.5,0,1))});
  const n=out.length;for(let i=1;i<n;i++)I.push(0,i+1,i);I.push(0,1,n);
  P.push(-.012,0,0,.012,0,0);Sh.push(.55,.55);const a=n+1,b=n+2;I.push(a,b,n,a,n,1);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aShade',new T.Float32BufferAttribute(Sh,1));g.setIndex(I);g.computeVertexNormals();return g}
const LEAF_G=leafGeo();
function leafMat(o={}){
  const u=T.UniformsUtils.merge([T.UniformsLib.fog,{uGust:{value:0},uWindOn:{value:o.wind?1:0},uSunDir:{value:SUN.clone()},uSunCol:{value:new T.Vector3(SUNCOL.r*1.5,SUNCOL.g*1.5,SUNCOL.b*1.5)},
    uSky:{value:new T.Vector3(SKYC.r,SKYC.g,SKYC.b)},uGnd:{value:new T.Vector3(GNDC.r*1.5,GNDC.g*1.5,GNDC.b*1.5)},uTr:{value:o.tr!=null?o.tr:1},uBright:{value:o.bright||1}}]);
  u.uT=U.uT;u.uWind=U.uWind;if(o.gust)u.uGust=o.gust;
  return new T.ShaderMaterial({uniforms:u,fog:true,side:T.DoubleSide,
    vertexShader:`attribute vec3 aCol;attribute vec4 aAnc;attribute float aPh,aAO,aShade;uniform float uGust,uWindOn;varying vec3 vCol,vN,vWp;varying float vAO;
    #include <fog_pars_vertex>
    ${GLSL_SWAY}
    void main(){vec3 lp=position;
      float fl=sin(uT*(2.1+aPh*1.7)+aPh*40.)*(.05+.12*uGust)*uWindOn;lp.z+=fl*abs(lp.x)*2.2+fl*lp.y*.4;
      vec4 lw=instanceMatrix*vec4(lp,1.);vec3 nl=mat3(instanceMatrix)*normal;
      lw.xyz+=swayOff(aAnc.xyz,aAnc.w,uGust)*uWindOn;
      vec4 wp=modelMatrix*lw;vWp=wp.xyz;vN=normalize(mat3(modelMatrix)*nl);vCol=aCol*(.8+.32*aShade);vAO=aAO;
      vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
    fragmentShader:`uniform vec3 uSunDir,uSunCol,uSky,uGnd;uniform float uTr,uBright;varying vec3 vCol,vN,vWp;varying float vAO;
    #include <fog_pars_fragment>
    void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;
      float nl=dot(N,uSunDir),dif=max(nl,0.),back=max(-nl,0.);vec3 V=normalize(cameraPosition-vWp);
      float sv=pow(max(dot(-V,uSunDir),0.),3.);vec3 amb=mix(uGnd,uSky,N.y*.5+.5);
      vec3 c=vCol*(amb*.8+uSunCol*dif*.85)*vAO;c+=vCol*vCol*uSunCol*back*(.45+.9*sv)*uTr*vAO*1.1;c*=uBright;
      gl_FragColor=vec4(c,1.);
      #include <fog_fragment>
    }`})}
const LEAF_PALS={
  red:[[0x963F30,.45],[0xB24A31,.2],[0xC66A37,.2],[0x7E2F26,.15]],
  orange:[[0xC66A37,.45],[0xD9822F,.2],[0xDDB36C,.15],[0x963F30,.2]],
  gold:[[0xDDB36C,.4],[0xE6C25A,.2],[0xC66A37,.25],[0x9FAA4E,.15]]};
const _lc=new T.Color();
function leafColor(pal,out){let r=rr(),c=pal[pal.length-1][0];for(const[p,w]of pal){if(r<w){c=p;break}r-=w}
  _lc.setHex(c);const k=rnd(.88,1.12);out.setRGB(_lc.r*k,_lc.g*k*rnd(.95,1.05),_lc.b*k)}

const BARK_TEX=cvTex(256,512,(x,w,h)=>{x.fillStyle='#8a7766';x.fillRect(0,0,w,h);
  for(let i=0;i<900;i++){const g=60+rr()*110|0;x.fillStyle=`rgba(${g},${g*.88|0},${g*.76|0},${.1+rr()*.3})`;x.fillRect(rr()*w,rr()*h,1+rr()*3,6+rr()*40)}
  for(let i=0;i<60;i++){x.fillStyle=`rgba(${120+rr()*40|0},${130+rr()*30|0},${90+rr()*30|0},${.12+rr()*.18})`;x.beginPath();x.ellipse(rr()*w,rr()*h,3+rr()*9,2+rr()*6,rr()*3,0,6.28);x.fill()}},[1,1]);
const treeHits=[],trees=[];
function barkMat(gust){
  const m=new T.MeshStandardMaterial({map:BARK_TEX,vertexColors:true,roughness:.95,metalness:0});
  m.onBeforeCompile=sh=>{sh.uniforms.uT=U.uT;sh.uniforms.uWind=U.uWind;sh.uniforms.uGust=gust;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aS;uniform float uGust;'+GLSL_SWAY).replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=swayOff(position,aS,uGust);')};
  return m}
const rotTo=(tan,ang,az)=>{const ref=Math.abs(tan.y)<.9?UPV:V(1,0,0),b1=ref.clone().cross(tan).normalize(),b2=tan.clone().cross(b1);
  return tan.clone().multiplyScalar(Math.cos(ang)).add(b1.multiplyScalar(Math.cos(az)*Math.sin(ang))).add(b2.multiplyScalar(Math.sin(az)*Math.sin(ang))).normalize()};

function buildMaple(o){
  const H=o.H,size=o.leaf||.62,gust={value:0},g=new T.Group(),lean=V(o.lean[0],0,o.lean[1]).normalize();
  const gy=terrainH(o.x,o.z);g.position.set(o.x,gy,o.z);
  const barks=[],twigs=[],crownC=V(lean.x*H*.24,H*.74,lean.z*H*.24),crownR=H*.56,R0=H*.052;
  const flexAt=p=>{const hh=clamp(p.y/H,0,1),rad=Math.hypot(p.x-crownC.x,p.z-crownC.z)/crownR;return clamp(Math.pow(hh,1.4)*(.18+.82*clamp(rad,0,1)),0,1)};
  const barkCol=lv=>(t,th,p)=>{const n=vn(p.x*2.2,p.y*2.2,p.z*2.2),k=lv===0?.42:.56,low=1-sstep(.02*H,.16*H,p.y),moss=low*sstep(.35,.7,vn(th*1.3+p.x,p.y*1.5,p.z))*(lv===0?1:0);
    return[lerp(k*(.8+.4*n),.36,moss),lerp(k*.84*(.8+.4*n),.47,moss),lerp(k*.72*(.8+.4*n),.23,moss)]};
  const NS=[9,6,5,4,3],NR=[10,7,5,4,3],CH=[6,4,3,3,0],LR=[0,.52,.62,.62,.66];
  function grow(p0,dir,len,r0,lv){
    const n=NS[lv],pts=[p0.clone()],d=dir.clone(),p=p0.clone(),j=.10+.045*lv;
    for(let i=1;i<=n;i++){d.x+=rnd(-j,j);d.z+=rnd(-j,j);d.y+=rnd(-j,j)*.5;
      if(lv===0)d.addScaledVector(lean,.04);else if(lv===1)d.y+=.035;else d.y-=.03*lv*(i/n);
      d.normalize();p.addScaledVector(d,len/n);pts.push(p.clone())}
    const curve=new T.CatmullRomCurve3(pts);curve.arcLengthDivisions=30;const r1=r0*(lv===0?.62:lv===1?.4:.32);
    barks.push(tubeG(curve,n+1,NR[lv],(t,th)=>lerp(r0,r1,Math.pow(t,.9))*(1+(lv===0?.05*Math.sin(th*5+t*9):0)),{col:barkCol(lv),uvr:[2,.5]}));
    if(lv>=3)twigs.push({curve,len});
    const cnt=CH[lv];let az=rnd(0,6.28);
    for(let k=0;k<cnt;k++){
      const t=lv===0?lerp(.58,1,(k+rnd(0,.7))/cnt):lerp(.28,.94,(k+rnd(0,.8))/cnt);
      const pp=curve.getPointAt(t),tan=curve.getTangentAt(t);az+=2.4+rnd(-.5,.5);
      const ang=lv===0?rnd(.66,1.08):rnd(.56,1.0);let cd=rotTo(tan,ang,az);
      if(lv===0){cd.addScaledVector(lean,.5)}cd.y+=lv===0?.12:.14;cd.normalize();
      const cl=lv===0?H*.5*rnd(.86,1.12)*(1-.12*(1-t)):len*(LR[lv+1]+rnd(-.06,.06))*(1-.25*t);
      grow(pp,cd,cl,r0*(lv===0?.5:.55)*(1-.25*t),lv+1)}
    if(lv===0){const t0=curve.getPointAt(1);grow(t0,V(lean.x*.25,1,lean.z*.25).normalize(),H*.36,r1*.7,1)}
  }
  grow(V(0,-.4,0),V(lean.x*.12,1,lean.z*.12).normalize(),H*.5,R0,0);
  /* rễ nổi */
  for(let i=0;i<5;i++){const a=i*1.26+rnd(-.3,.3),dx=Math.cos(a),dz=Math.sin(a),L=H*rnd(.11,.18);
    const c=new T.CatmullRomCurve3([V(dx*R0*.3,.55,dz*R0*.3),V(dx*R0*1.2,.18,dz*R0*1.2),V(dx*(R0+L*.6),-.05,dz*(R0+L*.6)),V(dx*(R0+L),-.35,dz*(R0+L))]);c.arcLengthDivisions=20;
    barks.push(tubeG(c,6,5,t=>lerp(R0*.42,R0*.07,t),{col:barkCol(0),uvr:[1,.5]}))}
  const bg=mergeG(barks);const flex=new Float32Array(bg.attributes.position.count),bp=bg.attributes.position;
  for(let i=0;i<flex.length;i++)flex[i]=flexAt(V(bp.getX(i),bp.getY(i),bp.getZ(i)));bg.setAttribute('aS',new T.BufferAttribute(flex,1));
  const bm=new T.Mesh(bg,barkMat(gust));bm.castShadow=true;bm.receiveShadow=true;bm.frustumCulled=false;noRay(bm);g.add(bm);
  /* lá */
  let L=0;twigs.forEach(t=>L+=t.len);const N=o.leafN,mats=[],cols=[],anc=[],ph=[],ao=[],ancW=[],tmpM=new T.Matrix4(),col=new T.Color(),pal=LEAF_PALS[o.pal];
  const px=V(0,0,0),dd=V(0,0,0),nn=V(0,0,0),xx=V(0,0,0);
  twigs.forEach(t=>{const cnt=Math.max(2,Math.round(N*t.len/L));
    for(let k=0;k<cnt;k++){const u=lerp(.2,1,Math.pow(rr(),.75));t.curve.getPointAt(u,px);const tan=t.curve.getTangentAt(u);
      const out=V(px.x-crownC.x,px.y-crownC.y,px.z-crownC.z);const od=out.length();out.normalize();
      dd.copy(tan).multiplyScalar(.5).addScaledVector(out,.42).add(V(rnd(-.5,.5),rnd(-.4,.4),rnd(-.5,.5))).y-=.1;dd.normalize();
      nn.set(rnd(-.45,.45),.85,rnd(-.45,.45));nn.addScaledVector(dd,-nn.dot(dd));if(nn.lengthSq()<.01)nn.set(0,1,0);nn.normalize();
      xx.copy(dd).cross(nn).normalize();const s=size*rnd(.8,1.28);
      tmpM.makeBasis(xx,dd,nn);tmpM.scale(V(s,s,s));tmpM.setPosition(px);mats.push(tmpM.clone());
      leafColor(pal,col);cols.push(col.r,col.g,col.b);const a=px.clone();anc.push(a);ancW.push(a.x,a.y,a.z,flexAt(a));ph.push(rr());
      ao.push(clamp(.5+.5*Math.pow(clamp(od/crownR,0,1.2),.8)+(px.y/H-.55)*.28+rnd(-.05,.05),.45,1.08))}});
  const NL=mats.length,idx=[...Array(NL).keys()].sort(()=>rr()-.5),geo=LEAF_G.clone();
  const aC=new Float32Array(NL*3),aA=new Float32Array(NL*4),aP=new Float32Array(NL),aO=new Float32Array(NL);
  const lm=new T.InstancedMesh(geo,leafMat({wind:true,gust}),NL);
  idx.forEach((s,i)=>{lm.setMatrixAt(i,mats[s]);aC.set(cols.slice(s*3,s*3+3),i*3);aA.set(ancW.slice(s*4,s*4+4),i*4);aP[i]=ph[s];aO[i]=ao[s]});
  geo.setAttribute('aCol',new T.InstancedBufferAttribute(aC,3));geo.setAttribute('aAnc',new T.InstancedBufferAttribute(aA,4));geo.setAttribute('aPh',new T.InstancedBufferAttribute(aP,1));geo.setAttribute('aAO',new T.InstancedBufferAttribute(aO,1));
  lm.castShadow=!!o.shadow;lm.frustumCulled=false;lm.userData.full=NL;noRay(lm);g.add(lm);
  scene.add(g);g.updateMatrixWorld(true);
  const worldAnch=idx.map(s=>anc[s].clone().applyMatrix4(g.matrixWorld));
  const tr={group:g,leaves:lm,gust,anchors:worldAnch,crownC:crownC.clone().add(g.position),crownR,H,shake:0,x:o.x,z:o.z};
  if(o.hit!==false){const h=new T.Mesh(new T.SphereGeometry(crownR*.82,10,8),new T.MeshBasicMaterial({visible:false}));h.position.copy(tr.crownC);h.userData.tree=tr;scene.add(h);treeHits.push(h);
    const h2=new T.Mesh(new T.CylinderGeometry(R0*1.6,R0*2.2,H*.6,8),new T.MeshBasicMaterial({visible:false}));h2.position.set(o.x,gy+H*.3,o.z);h2.userData.tree=tr;scene.add(h2);treeHits.push(h2)}
  trees.push(tr);return tr}
</script>
