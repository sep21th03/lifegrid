<script>
/* =====================================================================
   ĐÈN LỒNG GIẤY (lathe có gờ + họa tiết dơi/trăng, tua, xích) — thắp theo "Lưu kỷ niệm"
   ===================================================================== */
const PAPER=cvTex(256,256,(x,w,h)=>{
  const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#ffd9a0');g.addColorStop(.5,'#fff3d6');g.addColorStop(1,'#ffcf94');x.fillStyle=g;x.fillRect(0,0,w,h);
  x.fillStyle='rgba(70,24,12,.75)';for(let i=0;i<12;i++)x.fillRect(i*w/12-1.5,0,3,h);
  x.fillRect(0,h*.06,w,3);x.fillRect(0,h*.94,w,3);
  const bat=(cx,cy,s)=>{x.beginPath();x.moveTo(cx,cy-s*.3);x.quadraticCurveTo(cx+s*.4,cy-s*.9,cx+s,cy-s*.35);x.quadraticCurveTo(cx+s*.75,cy-s*.2,cx+s*.7,cy+s*.2);x.quadraticCurveTo(cx+s*.4,cy,cx+s*.2,cy+s*.35);x.lineTo(cx,cy+s*.1);x.lineTo(cx-s*.2,cy+s*.35);x.quadraticCurveTo(cx-s*.4,cy,cx-s*.7,cy+s*.2);x.quadraticCurveTo(cx-s*.75,cy-s*.2,cx-s,cy-s*.35);x.quadraticCurveTo(cx-s*.4,cy-s*.9,cx,cy-s*.3);x.fill()};
  x.fillStyle='rgba(60,18,10,.82)';
  for(let i=0;i<12;i+=2){const cx=(i+.5)*w/12;bat(cx,h*.5,w/12*.34)}
  for(let i=1;i<12;i+=2){const cx=(i+.5)*w/12;x.beginPath();x.arc(cx,h*.5,w/12*.2,.5,5.8);x.arc(cx+w/12*.07,h*.5-w/12*.01,w/12*.17,5.6,.7,true);x.fill();[[-.2,-.28],[.2,.25],[.18,-.3]].forEach(([a,b])=>{x.beginPath();x.arc(cx+a*w/12,h*.5+b*h*.3,1.8,0,6.3);x.fill()})}});
const LANT_COLORS=[0xffa24a,0xa78bfa,0xff8a32,0xffa24a,0xa78bfa,0xff9a40,0xff8a32,0xa78bfa];
const lanterns=[];
function buildLantern(col,idx){
  const pts=[];const prof=new T.SplineCurve([[0,-.3],[.06,-.3],[.14,-.27],[.22,-.2],[.27,-.1],[.29,0],[.27,.1],[.22,.2],[.14,.27],[.06,.3],[0,.3]].map(a=>new T.Vector2(a[0],a[1])));
  prof.getPoints(26).forEach(p=>pts.push(new T.Vector2(Math.max(.001,p.x),p.y)));
  const bg=new T.LatheGeometry(pts,48),pp=bg.attributes.position;
  for(let i=0;i<pp.count;i++){const x=pp.getX(i),z=pp.getZ(i),th=Math.atan2(x,z),k=1-.075*Math.pow(1-Math.abs(Math.sin(th*6)),2);pp.setX(i,x*k);pp.setZ(i,z*k)}smoothN(bg);
  const em=new T.Color(col),pm=new T.MeshStandardMaterial({color:0x2a1d44,emissive:em,emissiveMap:PAPER,emissiveIntensity:.0,roughness:.75,side:T.DoubleSide,map:PAPER});
  const grp=new T.Group(),sw=new T.Group();grp.add(sw);
  const chainL=rnd(.55,1.0),body=new T.Group();body.position.y=-chainL-.42;sw.add(body);
  body.add(new T.Mesh(bg,pm));
  const metal=new T.MeshStandardMaterial({color:0x2f2236,metalness:.7,roughness:.4});
  body.add(new T.Mesh(new T.LatheGeometry([[0,.3],[.17,.3],[.2,.325],[.15,.37],[.07,.385],[0,.385]].map(a=>new T.Vector2(a[0],a[1])),24),metal),new T.Mesh(new T.LatheGeometry([[0,-.3],[.15,-.3],[.19,-.325],[.12,-.35],[0,-.35]].map(a=>new T.Vector2(a[0],a[1])),24),metal));
  const ring=new T.Mesh(new T.TorusGeometry(.065,.01,6,16),metal);ring.position.y=.42;ring.rotation.y=.8;body.add(ring);
  for(let k=0;k<6;k++){const a=k/6*6.28,tl=rnd(.25,.4),c=new T.CatmullRomCurve3([V(Math.cos(a)*.07,-.34,Math.sin(a)*.07),V(Math.cos(a)*.1,-.34-tl*.5,Math.sin(a)*.1),V(Math.cos(a)*.08,-.34-tl,Math.sin(a)*.08)]);
    body.add(new T.Mesh(new T.TubeGeometry(c,6,.007,4),new T.MeshStandardMaterial({color:col,roughness:.8})))}
  body.add(new T.Mesh(new T.SphereGeometry(.03,8,6),metal)).position.set(0,-.4,0);
  const chain=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(0,0,0),V(.006,-chainL*.5,0),V(0,-chainL-.38+.0,0)]),8,.0075,4),metal);sw.add(chain);
  const gl=glow(col,2.6,0);gl.position.y=0;body.add(gl);const gl2=glow(0xffffff,1.0,0);body.add(gl2);
  body.traverse(o=>{if(o.isMesh)o.castShadow=false});
  const L={grp,sw,body,mat:pm,gl,gl2,lit:0,target:0,a:0,v:0,az:rnd(0,6),idx,col,chainL,flick:rnd(0,9),t0:0,cast:null};
  L.cast=body.children[0];return L}
function placeLanterns(treeObj,count){
  const cands=[];treeObj.tw.filter(t=>t.l===2||t.l===3).forEach(t=>{for(let k=0;k<4;k++){const tt=rnd(.45,.92),p=t.cv.getPoint(tt),w=p.clone().add(treeObj.group.position);
    if(w.y>2.6&&w.y<7.6&&p.z>-.6&&p.z<4&&Math.abs(w.x)<5.4)cands.push(p)}});
  const used=[];cands.sort(()=>rr()-.5);cands.forEach(p=>{if(used.length<count&&used.every(q=>q.distanceTo(p)>1.35))used.push(p)});
  used.forEach((p,i)=>{const L=buildLantern(LANT_COLORS[i%8],i);L.grp.position.copy(p);treeObj.group.add(L.grp);lanterns.push(L)});
}

/* =====================================================================
   BÍ NGÔ: lưới displaced có gờ + lõm cuống, khoét mặt thật bằng SDF (discard),
   lớp thịt bên trong phát sáng, nến + lửa nhấp nháy bên trong, cuống/dây leo/lá
   ===================================================================== */
const SKIN=cvTex(512,512,(x,w,h)=>{x.fillStyle='#808080';x.fillRect(0,0,w,h);x.filter='blur(2.2px)';for(let i=0;i<46;i++){x.strokeStyle=rr()<.5?`rgba(30,30,30,${.1+rr()*.18})`:`rgba(230,230,230,${.08+rr()*.14})`;x.lineWidth=2+rr()*5;x.beginPath();let xx=rr()*w;x.moveTo(xx,0);for(let y=0;y<=h;y+=32){xx+=(rr()-.5)*5;x.lineTo(xx,y)}x.stroke()}x.filter='none'},[3,1.2]);
const PK_VARIANTS=[{rib:11,h:.84,s:1.3},{rib:12,h:.78,s:4.1},{rib:10,h:.88,s:7.7}];
const pkGeoCache=[];
function pumpkinGeo(vi){if(pkGeoCache[vi])return pkGeoCache[vi];const v=PK_VARIANTS[vi],NR=96,NP=72,N=v.rib,P=[],Cc=[],Uv=[],I=[];
  for(let j=0;j<=NP;j++){const ph=j/NP*Math.PI,sp=Math.sin(ph),cp=Math.cos(ph);
    for(let i=0;i<=NR;i++){const th=i/NR*6.2832,cr=Math.pow(Math.abs(Math.cos(N*th*.5)),.5),rib=1-.125*(1-cr),rf=1+(rib-1)*Math.pow(sp,.6),
        dimple=Math.exp(-Math.pow(ph/.34,2))+Math.exp(-Math.pow((Math.PI-ph)/.4,2)),nz=1+(fbm(Math.cos(th)*1.3+v.s,cp*1.3,Math.sin(th)*1.3,3)-.5)*.08;
      const r=rf*nz;P.push(sp*Math.cos(th)*r,cp*v.h*(1+.03*Math.sin(th*2+v.s))-Math.sign(cp)*dimple*.2,sp*Math.sin(th)*r);
      const a=(.58+.42*cr)*(.78+.22*sp),pole=Math.min(1,dimple*.8),bot=ph>1.9?(.65+.35*sstep(3.1,1.9,ph)):1;
      Cc.push(.8*lerp(1,.5,pole)*a*bot,.8*lerp(.43+.13*cr,.36,pole)*a*bot,.8*lerp(.06+.04*cr,.1,pole)*a*bot);Uv.push(i/NR,j/NP)}}
  for(let j=0;j<NP;j++)for(let i=0;i<NR;i++){const a=j*(NR+1)+i,b=a+NR+1;I.push(a,a+1,b,b,a+1,b+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(Cc,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uv,2));g.setIndex(I);smoothN(g);
  g.computeBoundingBox();g.userData.minY=g.boundingBox.min.y;g.userData.h=v.h;return pkGeoCache[vi]=g}
const GLSL_FACE=`
varying vec3 vLP;uniform float uFlick;
float sdTri(vec2 p,vec2 a,vec2 b,vec2 c){vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c;
 vec2 pq0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.),pq1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.),pq2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.);
 float s=sign(e0.x*e2.y-e0.y*e2.x);
 vec2 d=min(min(vec2(dot(pq0,pq0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(pq1,pq1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(pq2,pq2),s*(v2.x*e2.y-v2.y*e2.x)));
 return -sqrt(d.x)*sign(d.y);}
float sdE(vec2 p,vec2 c,vec2 r){vec2 q=(p-c)/r;return(length(q)-1.)*min(r.x,r.y);}
float carveD(vec2 p){
  vec2 q=vec2(abs(p.x),p.y);float d=1e3;
  #if EXPR==0
    d=min(d,sdTri(q,vec2(.20,.08),vec2(.50,.08),vec2(.37,.38))-.012);
    float nA=length(p-vec2(0.,-.05))-.55,nB=length(p-vec2(0.,.2))-.5;
    float th=.11*(1.-abs(2.*fract(p.x*4.4+.5)-1.))*step(abs(p.x),.4);
    d=min(d,max(nA,th-nB));
    d=min(d,sdTri(p,vec2(-.07,.0),vec2(.07,.0),vec2(0.,.11)));
  #elif EXPR==1
    d=min(d,sdE(q,vec2(.34,.2),vec2(.1,.145)));
    float sA=length(p-vec2(0.,-.1))-.5,sB=length(p-vec2(0.,.02))-.44;
    d=min(d,max(sA,-sB));
    d=min(d,sdTri(p,vec2(-.06,-.02),vec2(.06,-.02),vec2(0.,.08)));
  #elif EXPR==2
    vec2 ec=vec2(.34,.22);float e=abs(length(q-ec-vec2(0.,.05))-.135)-.03;e=max(e,q.y-(ec.y+.05));d=min(d,e);
    float m=abs(length(p-vec2(0.,.1))-.32)-.03;m=max(m,p.y-(-.12));m=max(m,abs(p.x)-.2);d=min(d,m);
  #elif EXPR==3
    vec2 ec=vec2(.34,.2);d=min(d,max(length(q-ec)-.13,q.y-ec.y));
    d=min(d,sdE(p,vec2(0.,-.3),vec2(.11,.16)));
  #else
    d=min(d,sdTri(q,vec2(.2,.06),vec2(.5,.1),vec2(.24,.34))-.01);
    float oO=length(p-vec2(0.,-.66))-.46,oI=length(p-vec2(0.,-.84))-.46;
    d=min(d,max(oO,-oI));
  #endif
  return d;}`;
function pumpkinMats(expr){
  const flick={value:1},bright={value:1};
  const outer=new T.MeshStandardMaterial({vertexColors:true,roughness:.52,metalness:0,bumpMap:SKIN,bumpScale:.45,color:0xffffff});
  outer.customProgramCacheKey=()=>'pk'+expr;
  outer.onBeforeCompile=s=>{s.uniforms.uFlick=flick;
    s.vertexShader='varying vec3 vLP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLP=position;');
    s.fragmentShader='#define EXPR '+expr+'\n'+GLSL_FACE+'\n'+s.fragmentShader
      .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nfloat cd=1e3;bool fr=vLP.z>.22;if(fr){cd=carveD(vLP.xy);if(cd<0.)discard;}')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
       if(fr){float rim=smoothstep(.055,.0,cd);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.98,.66,.22),rim*.9);totalEmissiveRadiance+=vec3(1.,.5,.12)*rim*uFlick*1.5+vec3(1.,.38,.07)*smoothstep(.4,.0,cd)*.22*uFlick;}
       totalEmissiveRadiance+=vec3(.09,.026,.0)*uFlick;`)};
  const inner=new T.MeshBasicMaterial({color:0xffffff,side:T.BackSide});
  inner.customProgramCacheKey=()=>'pkin';
  inner.onBeforeCompile=s=>{s.uniforms.uB=bright;
    s.vertexShader='varying vec3 vLP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLP=position;');
    s.fragmentShader='varying vec3 vLP;uniform float uB;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float dd=length(vLP-vec3(0.,-.3,0.));float gl=1./(1.+dd*dd*2.4);vec3 cc=mix(vec3(.62,.13,.01),vec3(1.,.8,.32),gl);cc*=.8+.35*sin(vLP.x*17.+vLP.y*11.)*sin(vLP.z*13.);diffuseColor.rgb=cc*uB;`)};
  return{outer,inner,flick,bright}}
function leafShape(){const s=new T.Shape();s.moveTo(0,0);s.bezierCurveTo(.1,.05,.3,.08,.34,.24);s.lineTo(.5,.34);s.lineTo(.4,.5);s.bezierCurveTo(.44,.64,.3,.8,.12,.78);s.lineTo(0,.98);s.lineTo(-.12,.78);s.bezierCurveTo(-.3,.8,-.44,.64,-.4,.5);s.lineTo(-.5,.34);s.lineTo(-.34,.24);s.bezierCurveTo(-.3,.08,-.1,.05,0,0);return s}
const PLEAF=(()=>{const g=new T.ShapeGeometry(leafShape(),8),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,-Math.abs(x)*.35+y*y*.22)}g.computeVertexNormals();return g})();
const pumpkins=[],PK_HIT=[];
const PK_SLOTS=[[-1.55,5.4,1.0,.35],[1.75,4.5,.82,-.3],[-3.5,3.1,.88,.5],[3.3,2.3,.7,-.5],[.35,7.4,.6,.1],[-4.1,6.4,.56,.5],[3.7,6.6,.58,-.4],[1.5,1.9,.5,-.2],[-.5,3.5,.55,.2]];
function makePumpkin(slotIdx,expr,withVine){
  const sl=PK_SLOTS[slotIdx],vi=slotIdx%3,geo=pumpkinGeo(vi),M=pumpkinMats(expr),s=sl[2];
  const root=new T.Group(),body=new T.Group();root.add(body);
  const outer=new T.Mesh(geo,M.outer);outer.castShadow=true;outer.receiveShadow=true;body.add(outer);
  const inner=new T.Mesh(geo,M.inner);inner.scale.setScalar(.935);body.add(inner);
  const h=geo.userData.h;
  /* cuống: ống có gờ, cong, gãy ngọn */
  const sc=new T.CatmullRomCurve3([V(0,h-.3,0),V(.03,h-.08,.0),V(.1,h+.12,.02),V(.19,h+.3,.05)],false,'centripetal');
  const stem=new T.Mesh(tubeG(sc,14,10,(t,th)=>(.15-.075*t)*(1+.18*Math.cos(5*th))*(1+.5*Math.pow(1-t,6))+(t>.92?-.02:0),{col:t=>[.3+.16*t,.27+.1*(1-t),.1+.05*t],uvr:[1,1]}),new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.85}));stem.castShadow=true;body.add(stem);
  const cal=new T.Mesh(new T.LatheGeometry([[0,.02],[.09,.02],[.24,-.03],[.3,-.1],[.26,-.12],[.1,-.05],[0,-.04]].map(a=>new T.Vector2(a[0],a[1])),10),new T.MeshStandardMaterial({color:0x6b6a2e,roughness:.9,flatShading:true}));cal.position.set(0,h-.2,0);body.add(cal);
  if(withVine){const pts=[];for(let k=0;k<=24;k++){const t=k/24,a=t*9;pts.push(V(Math.cos(a)*(.04+.06*t)+.02,h-.1+t*.22+Math.sin(a)*.0,Math.sin(a)*(.04+.06*t)+.4*t))}
    const vc=new T.CatmullRomCurve3(pts);body.add(new T.Mesh(new T.TubeGeometry(vc,40,.012,5),new T.MeshStandardMaterial({color:0x5c6a36,roughness:.9})));
    const lf=new T.Mesh(PLEAF,new T.MeshStandardMaterial({color:0x3e5a2c,roughness:.8,side:T.DoubleSide}));lf.scale.setScalar(.55);lf.position.set(.06,h-.12,.04);lf.rotation.set(-1.2,.9,.2);lf.castShadow=true;body.add(lf)}
  /* nến + lửa (nhìn thấy qua mắt/miệng) */
  const candle=new T.Mesh(new T.CylinderGeometry(.09,.1,.26,12),new T.MeshBasicMaterial({color:0xdacba0}));candle.position.set(0,-h+.2,0);body.add(candle);
  const flame=new T.Group();flame.position.set(0,-h+.46,0);body.add(flame);
  const fo=new T.Mesh(new T.LatheGeometry([[0,0],[.07,.03],[.085,.12],[.05,.26],[0,.4]].map(a=>new T.Vector2(a[0],a[1])),12),new T.MeshBasicMaterial({color:0xffa23a,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false}));
  const fi=new T.Mesh(new T.LatheGeometry([[0,0],[.035,.03],[.04,.1],[.02,.2],[0,.27]].map(a=>new T.Vector2(a[0],a[1])),10),new T.MeshBasicMaterial({color:0xfff2c0}));
  const fg=glow(0xff8a2a,1.5,.9);fg.position.y=.2;flame.add(fo,fi,fg);
  /* hào quang quanh bí ngô + vệt sáng hắt xuống đất phía trước mặt */
  const halo=glow(0xff7a1e,3.6*s,.0);halo.position.set(0,.2*s,.6*s);root.add(halo);
  const spill=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:softTex,color:0xff7a22,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.0,fog:true}));
  spill.rotation.x=-Math.PI/2;spill.scale.set(3.4*s,4.4*s,1);spill.position.set(0,.045,1.9*s);spill.renderOrder=2;root.add(noRay(spill));
  const ao=aoDecal(3.3*s,3.3*s,0,0,.9);ao.position.set(0,.04,.0);root.add(ao);
  const x=sl[0],z=sl[1];root.position.set(x,gh(x,z),z);root.rotation.y=sl[3];
  const off=-geo.userData.minY;body.position.y=off*s;body.scale.set(s*rnd(.95,1.08),s*rnd(.92,1.04),s*rnd(.95,1.08));
  const hit=new T.Mesh(new T.SphereGeometry(1.1*s,10,8),new T.MeshBasicMaterial({visible:false}));hit.position.y=.85*s;root.add(hit);
  const P={root,body,M,flame,fg,halo,spill,s,slot:slotIdx,expr,off,born:rt,spawn:0,hop:-1,flare:0,ph:rnd(0,9),act:-99,hit,base:body.scale.clone(),h,vine:withVine};
  hit.userData.ref=P;PK_HIT.push(hit);pumpkins.push(P);world.add(root);return P}
function removePumpkin(P){world.remove(P.root);const i=pumpkins.indexOf(P);if(i>=0)pumpkins.splice(i,1);const j=PK_HIT.indexOf(P.hit);if(j>=0)PK_HIT.splice(j,1);
  P.root.traverse(o=>{if(o.isMesh&&o.material&&o.material!==P.M.outer&&o.material!==P.M.inner&&o.material.dispose)o.material.dispose()});P.M.outer.dispose();P.M.inner.dispose()}
</script>
