<script>
/* =====================================================================
   CÂY CỔ THỤ MA QUÁI: thân uốn lượn có gờ + bướu, rễ chân đế, 5 cấp cành,
   tua rêu rủ, lá khô, đèn lồng treo
   ===================================================================== */
const BARK=cvTex(512,512,(x,w,h)=>{x.fillStyle='#5a4a5c';x.fillRect(0,0,w,h);
  for(let i=0;i<340;i++){const px=rr()*w,wd=1+rr()*5;x.strokeStyle=`rgba(${16+rr()*22|0},${10+rr()*14|0},${24+rr()*22|0},${.25+rr()*.5})`;x.lineWidth=wd;x.beginPath();let xx=px;x.moveTo(xx,0);for(let y=0;y<=h;y+=32){xx+=(rr()-.5)*9;x.lineTo(xx,y)}x.stroke()}
  for(let i=0;i<260;i++){x.fillStyle=`rgba(${150+rr()*60|0},${135+rr()*50|0},${160+rr()*50|0},${.05+rr()*.12})`;x.fillRect(rr()*w,rr()*h,1+rr()*3,6+rr()*30)}
  for(let i=0;i<46;i++){x.fillStyle=`rgba(${100+rr()*40|0},${130+rr()*40|0},${95+rr()*30|0},${.1+rr()*.16})`;x.beginPath();x.ellipse(rr()*w,rr()*h,5+rr()*16,3+rr()*10,rr()*3,0,6.28);x.fill()}},[1,1]);
function swayMat(m,key,k=1){m.customProgramCacheKey=()=>key;m.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.uniforms.uG=U.uG;
  s.vertexShader='attribute float aS;uniform float uT;uniform float uG;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=vec3(position);
  #ifdef USE_INSTANCING
   float ph=instanceMatrix[3].x*.9+instanceMatrix[3].y*.7;
   transformed.x+=sin(uT*(2.2+uG*5.)+ph)*.06*${k.toFixed(2)};transformed.z+=cos(uT*1.9+ph*1.3)*.05*${k.toFixed(2)};
  #else
   float sw=aS*(1.+uG*2.6)*${k.toFixed(2)};
   transformed.x+=sin(uT*.9+position.y*.7+position.z*.5)*.075*sw+sin(uT*2.3+position.x*1.7)*.02*sw*uG*3.;
   transformed.z+=cos(uT*.75+position.y*.6+position.x*.4)*.055*sw;transformed.y+=sin(uT*1.1+position.x)*.012*sw;
  #endif`)};return m}
const barkMat=swayMat(new T.MeshStandardMaterial({map:BARK,bumpMap:BARK,bumpScale:1.0,color:0xffffff,roughness:.93,vertexColors:true}),'bark');
const leafG=(()=>{const sh=new T.Shape();sh.moveTo(0,0);sh.bezierCurveTo(.09,.04,.14,.16,.03,.3);sh.lineTo(.0,.34);sh.lineTo(-.03,.3);sh.bezierCurveTo(-.14,.16,-.09,.04,0,0);const g=new T.ShapeGeometry(sh,6),p=g.attributes.position;for(let i=0;i<p.count;i++){p.setZ(i,Math.abs(p.getX(i))*-.7+p.getY(i)*p.getY(i)*.5)}g.computeVertexNormals();return g})();

function buildTree(o={}){
  const H=o.H||6.2, lvMax=o.levels||5, budget=o.budget||440, dead=o.dead!==false;
  const geos=[],tw=[],g=new T.Group();let count=0;
  /* --- thân --- */
  const tp=[V(0,-.8,0),V(.22,1.3,.14),V(-.34,2.9,-.1),V(.32,4.4,.12),V(-.14,5.6,0),V(0,H,0)];
  const trunk=new T.CatmullRomCurve3(tp,false,'centripetal');
  const trunkFn=(t,th)=>{
    const flare=.36+.62*Math.pow(1-t,2.3)+.4*Math.exp(-t*13),
      fl=(.17*Math.exp(-t*3.2)+.045)*(Math.cos(5*th+t*2.6)*.7+Math.cos(8*th-t*4.2)*.3),
      gn=(fbm(Math.cos(th)*1.4+t*2.2,Math.sin(th)*1.4,t*4.6,3)-.5)*.22,
      burl=.2*Math.exp(-Math.pow((t-.46)/.08,2))*Math.max(0,Math.cos(th-1.1))+.14*Math.exp(-Math.pow((t-.7)/.06,2))*Math.max(0,Math.cos(th+2.2));
    return flare*(1+fl+gn+burl)};
  const trunkCol=(t,th)=>{const fl=(.17*Math.exp(-t*3.2)+.045)*(Math.cos(5*th+t*2.6)*.7+Math.cos(8*th-t*4.2)*.3),
      ao=(.46+.54*sstep(-.1,.16,fl))*(.5+.5*sstep(0,.2,t)),moss=sstep(.52,.8,fbm(th*1.1,t*4,2,3))*(1-sstep(.2,.5,t));
    return[ao*(1-moss*.4),ao*(1-moss*.02),ao*(1-moss*.45)]};
  geos.push(tubeG(trunk,120,44,trunkFn,{col:trunkCol,sw:t=>0,uvr:[3.5,.4]}));
  /* --- rễ chân đế bám đất, nhánh rễ phụ --- */
  const tX=o.x||0,tZ=o.z||0,tY=gh(tX,tZ);
  const roots=o.roots!==false?10:0;
  const rootCurve=(a,y0,len,lift)=>{const pts=[],ca=Math.cos(a),sa=Math.sin(a),w=rnd(-.5,.5);
    const hs=[y0,lift*.55+.2,lift*.28+.07,lift*.1,-.14];
    for(let i=0;i<5;i++){const d=[.45,1.0,1.9,2.9,3.9][i]*len/3.4,s=Math.sin(i*1.7+a*3)*.22+w*i*.12,wx=tX+ca*d-sa*s,wz=tZ+sa*d+ca*s,gy=gh(wx,wz)-tY;
      pts.push(V(ca*d-sa*s,i===0?y0:Math.max(gy+hs[i],gy-.1),sa*d+ca*s))}
    return new T.CatmullRomCurve3(pts,false,'centripetal')};
  for(let k=0;k<roots;k++){const a=k/roots*6.2832+rnd(-.2,.2),len=rnd(2.6,4.2),r0=rnd(.34,.5),cv_=rootCurve(a,rnd(.9,1.7),len,rnd(.9,1.5));
    const rf=(t,th)=>(.05+(r0-.05)*Math.pow(1-t,1.5))*(1+.12*Math.cos(3*th+t*5)+(fbm(th,t*5,k,2)-.5)*.2);
    geos.push(tubeG(cv_,26,12,rf,{col:t=>{const ao=.5+.5*sstep(0,.45,t);return[ao*.92,ao,ao*.9]},sw:()=>0,uvr:[2,.5]}));
    for(let c=0;c<2;c++){const tt=.38+c*.26,p0=cv_.getPoint(tt),tg=cv_.getTangent(tt),sd=c?1:-1,d2=tg.clone().applyAxisAngle(UP,sd*rnd(.55,.9));d2.y=-.08;d2.normalize();
      const pts=[p0.clone()];let pp=p0.clone();for(let i=1;i<=4;i++){d2.applyAxisAngle(UP,rnd(-.3,.3));pp=pp.clone().addScaledVector(d2,len*.14);const gy=gh(tX+pp.x,tZ+pp.z)-tY;pp.y=i<4?Math.max(gy+.08*(4-i),gy-.05):gy-.16;pts.push(pp)}
      const c2=new T.CatmullRomCurve3(pts,false,'centripetal'),rr0=r0*.34;geos.push(tubeG(c2,14,8,t=>.03+(rr0-.03)*Math.pow(1-t,1.3),{col:t=>.5+.4*t,sw:()=>0,uvr:[2,.6]}))}}
  /* --- cành: random-walk có xoắn + rủ ở đầu, 5 cấp --- */
  const mk=(p0,d0,len,l)=>{const st=[0,10,9,8,6,5][l],wg=[0,.2,.3,.4,.5,.6][l],pts=[p0.clone()],ph=rnd(0,6),dr=[0,.04,.1,.16,.2,.22][l];let d=d0.clone().normalize(),p=p0.clone();
    for(let i=1;i<=st;i++){const f=i/st;d.applyAxisAngle(UP,Math.sin(i*1.15+ph)*wg*.75+rnd(-1,1)*wg*.45);const ax=V(-d.z,0,d.x).normalize();d.applyAxisAngle(ax,rnd(-1,1)*wg*.45+.05-dr*Math.max(0,f-.35)*1.6);d.normalize();
      p=p.clone().addScaledVector(d,len/st);p.y=Math.max(p.y,gh(tX+p.x,tZ+p.z)-tY+.4);pts.push(p)}
    return new T.CatmullRomCurve3(pts,false,'centripetal')};
  const grow=(cv_,r0,l,sd)=>{if(count>budget)return;count++;const len=cv_.getLength(),r1=Math.max(.012,r0*.2),seg=Math.max(10,Math.ceil(len*[0,8,9,9,8,7][l])),rad=[0,12,10,8,6,5][l],base=[0,.25,.45,.7,.95,1.2][l];
    const knotT=rnd(.3,.7),kn=l<=3?rnd(.06,.16):0;
    geos.push(tubeG(cv_,seg,rad,(t,th)=>(r1+(r0-r1)*Math.pow(1-t,1.18))*(1+.1*Math.cos(3*th+t*4+sd)+kn*Math.exp(-Math.pow((t-knotT)/.06,2))+(fbm(th*.8,t*5,sd,2)-.5)*.14),
      {col:t=>{const ao=(.52+.48*sstep(0,.16,t))*(1-.1*l*.3);return[ao,ao*.98,ao]},sw:t=>base*(.35+.65*t)+(l>=4?.35:0),uvr:[2.2,.55]}));
    tw.push({cv:cv_,l,r0});if(l>=lvMax)return;
    const nC=[0,3,3,2,2,0][l]+(l===1&&rr()<.6?1:0);
    for(let i=0;i<nC;i++){const t=.26+i*(.62/nC)+rnd(0,.1),p=cv_.getPoint(t),tg=cv_.getTangent(t),sg=(i+(rr()<.3?1:0))%2?1:-1,ax=V(-tg.z,0,tg.x).normalize(),
        nd=tg.clone().applyAxisAngle(UP,sg*rnd(.55,1.25)).applyAxisAngle(ax,rnd(-.15,.5)).add(V(0,l>=3?-.05:.14,0)).normalize();
      grow(mk(p,nd,len*[0,.6,.62,.6,.58][l]*rnd(.85,1.15),l+1),r0*[0,.6,.6,.58,.55][l],l+1,sd+i*3.1)}};
  const limbs=o.limbs||[[.1,.34,.62,4.9],[.9,.2,.5,4.3],[-.95,.32,.56,4.1],[3.1,.26,.66,4.7],[2.25,.14,.42,3.9],[-2.35,.42,.8,3.9],[.5,.72,.93,3.3],[2.75,.78,.97,3.1],[-.3,1.08,1,2.5],[-.45,-.02,.3,3.4],[1.9,.5,.88,3.0]];
  limbs.forEach((a,ix)=>{const az=a[0],el=a[1],tp_=trunk.getPointAt(Math.min(.999,a[2])),d=V(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)),rt=.14*(1.25-a[2]*.55)*(a[3]/4.4);
    grow(mk(tp_.clone().addScaledVector(d,.12),d,a[3],1),rt,1,ix*1.7)});
  const bm=new T.Mesh(mergeG(geos),barkMat);bm.castShadow=bm.receiveShadow=true;g.add(bm);
  /* --- rêu rủ + lá khô --- */
  const hang=[];tw.filter(t=>t.l>=2&&t.l<=3).forEach(t=>{if(rr()<.5&&hang.length<(o.moss||16)){const tt=rnd(.35,.9),p=t.cv.getPoint(tt),L=rnd(.7,1.9),s=rnd(-.2,.2),pts=[p,p.clone().add(V(s,-L*.35,s*.5)),p.clone().add(V(-s*.6,-L*.7,s)),p.clone().add(V(s*.5,-L,-s*.4))];
    hang.push(tubeG(new T.CatmullRomCurve3(pts),10,4,t2=>.006+.011*Math.sin(t2*3.1)*(1-t2*.4),{col:t2=>[.32+.2*t2,.4+.2*t2,.32],sw:t2=>.9+t2*1.2,uvr:[1,1]}))}});
  if(hang.length){const mm=new T.Mesh(mergeG(hang),swayMat(new T.MeshStandardMaterial({color:0x8d9a86,vertexColors:true,roughness:1}),'moss'));mm.castShadow=true;g.add(mm)}
  if(dead){const lp=[];tw.filter(t=>t.l>=3).forEach(t=>{for(let i=0;i<3&&lp.length<(o.leaves||150);i++){if(rr()<.55)lp.push({p:t.cv.getPoint(rnd(.3,1)),tg:t.cv.getTangent(rnd(.3,1))})}});
    const lm=swayMat(new T.MeshStandardMaterial({color:0xffffff,roughness:.8,side:T.DoubleSide}),'leaf',1.6),LC=[0xc8641c,0x8f3a14,0xe98a2d,0x5a3a6a,0x6a4c3a];
    const im=new T.InstancedMesh(leafG,lm,lp.length);lp.forEach((b,i)=>{const dir=b.tg.clone().add(V(rnd(-.9,.9),rnd(-.9,.2),rnd(-.9,.9))).normalize();_m.compose(b.p,_q.setFromUnitVectors(UP,dir).multiply(new T.Quaternion().setFromAxisAngle(UP,rnd(0,6.28))),_s.setScalar(rnd(.7,1.4)));im.setMatrixAt(i,_m);im.setColorAt(i,new T.Color(pick(LC)))});im.castShadow=true;g.add(im)}
  g.position.set(tX,tY,tZ);if(o.scale)g.scale.setScalar(o.scale);
  return{group:g,trunk,tw,H}}
</script>
