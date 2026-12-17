<script>
/* =====================================================================
   ENCHANTED HALLOWEEN NIGHT — 3D ENGINE (three.js r128)
   Mọi mô hình đều là hình học tuỳ biến (tube parallel-transport, lathe,
   displaced sphere, extrude, shader cloth...) — không ghép primitive sơ sài.
   ===================================================================== */
const T=THREE, cv=$('#cv');
let seed=20261031;const rr=()=>(seed=seed*16807%2147483647)/2147483647;
const rnd=(a,b)=>a+rr()*(b-a), V=(x,y,z)=>new T.Vector3(x,y,z), UP=V(0,1,0);
const sstep=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t, pick=a=>a[Math.floor(rr()*a.length)];
const _m=new T.Matrix4(),_q=new T.Quaternion(),_s=new T.Vector3(),_e=new T.Euler(),_v=new T.Vector3();
/* value noise 3D (CPU) */
function h3(x,y,z){let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(z|0,1274126177);h=Math.imul(h^(h>>>13),1103515245);return((h^(h>>>16))>>>0)/4294967295}
function vn(x,y,z){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),w=zf*zf*(3-2*zf);
 return lerp(lerp(lerp(h3(xi,yi,zi),h3(xi+1,yi,zi),u),lerp(h3(xi,yi+1,zi),h3(xi+1,yi+1,zi),u),v),lerp(lerp(h3(xi,yi,zi+1),h3(xi+1,yi,zi+1),u),lerp(h3(xi,yi+1,zi+1),h3(xi+1,yi+1,zi+1),u),v),w)}
const fbm=(x,y,z,o=4)=>{let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*vn(x*f,y*f,z*f);a*=.5;f*=2.03}return s};

/* ===== renderer / scene / camera ===== */
const R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.08;
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
R.setClearColor(0x100D1D,1);
const scene=new T.Scene(), cam=new T.PerspectiveCamera(46,.8,.5,260), world=new T.Group();scene.add(world);
scene.fog=new T.FogExp2(0x1d1236,.0125);
const U={uT:{value:0},uG:{value:0}};   // thời gian + gió dùng chung

/* ===== địa hình ===== */
const HOUSE={x:6.8,z:-41};
function gh(x,z){
  const play=1-sstep(-8,-22,z);                       // vùng diễn gần như phẳng
  let h=(.07*Math.sin(x*.31+1.3)*Math.cos(z*.27)+.04*Math.sin(x*.9+z*.6))*play+.02*play;
  h+=fbm(x*.07,3.3,z*.07,3)*5.2*sstep(-14,-46,z);
  h+=7.2*Math.exp(-((x-HOUSE.x)**2+(z-HOUSE.z)**2)/105);
  h+=3.6*Math.exp(-((x+17)**2+(z+34)**2)/120);
  h+=2.4*Math.exp(-((x-27)**2+(z+28)**2)/150);
  h+=.0028*Math.pow(Math.max(0,-z-20),2);
  return h;
}
const pathX=z=>4.2+3.3*Math.sin(z*.085+.6)+Math.max(0,-z-4)*.06;

/* ===== tiện ích hình học ===== */
function smoothN(g){g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,m=new Map(),k=i=>Math.round(p.getX(i)*800)+','+Math.round(p.getY(i)*800)+','+Math.round(p.getZ(i)*800);
  for(let i=0;i<p.count;i++){const a=k(i);let e=m.get(a);if(!e){e=[0,0,0];m.set(a,e)}e[0]+=n.getX(i);e[1]+=n.getY(i);e[2]+=n.getZ(i)}
  for(let i=0;i<p.count;i++){const e=m.get(k(i)),l=Math.hypot(e[0],e[1],e[2])||1;n.setXYZ(i,e[0]/l,e[1]/l,e[2]/l)}return g}
function mergeG(gs){const P=[],N=[],Uv=[],C=[],Wt=[],I=[];let o=0,hasC=false,hasW=false;gs.forEach(g=>{if(g.attributes.color)hasC=true;if(g.attributes.aS)hasW=true});
  gs.forEach(g=>{const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,c=g.attributes.color,w=g.attributes.aS;
    for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));Uv.push(u?u.getX(i):0,u?u.getY(i):0);if(hasC){if(c)C.push(c.getX(i),c.getY(i),c.getZ(i));else C.push(1,1,1)}if(hasW)Wt.push(w?w.getX(i):0)}
    const ix=g.index;if(ix)for(let i=0;i<ix.count;i++)I.push(ix.getX(i)+o);else for(let i=0;i<p.count;i++)I.push(i+o);o+=p.count});
  const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(P,3));m.setAttribute('normal',new T.Float32BufferAttribute(N,3));m.setAttribute('uv',new T.Float32BufferAttribute(Uv,2));
  if(hasC)m.setAttribute('color',new T.Float32BufferAttribute(C,3));if(hasW)m.setAttribute('aS',new T.Float32BufferAttribute(Wt,1));m.setIndex(I);return m}
/* Ống tuỳ biến: khung parallel-transport (không xoắn), bán kính phụ thuộc (t,theta), AO đỉnh, trọng số đung đưa */
function tubeG(curve,seg,rad,rf,o={}){
  const P=[],Uv=[],C=[],W=[],I=[],len=curve.getLength(),pts=[],tans=[],uvr=o.uvr||[3,.5];
  for(let i=0;i<=seg;i++){pts.push(curve.getPointAt(i/seg));tans.push(curve.getTangentAt(i/seg))}
  let nr=Math.abs(tans[0].y)<.9?V(0,1,0):V(1,0,0);nr.sub(tans[0].clone().multiplyScalar(nr.dot(tans[0]))).normalize();
  for(let i=0;i<=seg;i++){
    if(i>0){const a=tans[i-1],b=tans[i],ax=a.clone().cross(b);if(ax.lengthSq()>1e-12){ax.normalize();nr.applyAxisAngle(ax,Math.acos(clamp(a.dot(b),-1,1)))}nr.sub(b.clone().multiplyScalar(nr.dot(b))).normalize()}
    const bn=tans[i].clone().cross(nr).normalize(),t=i/seg;
    for(let j=0;j<=rad;j++){const th=j/rad*6.2832,c=Math.cos(th),s=Math.sin(th),r=rf(t,th,i);
      P.push(pts[i].x+(nr.x*c+bn.x*s)*r,pts[i].y+(nr.y*c+bn.y*s)*r,pts[i].z+(nr.z*c+bn.z*s)*r);
      Uv.push(j/rad*uvr[0],t*len*uvr[1]);const k=o.col?o.col(t,th):1;if(Array.isArray(k))C.push(k[0],k[1],k[2]);else C.push(k,k,k);W.push(o.sw?o.sw(t):0)}
  }
  for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const a=i*(rad+1)+j,b=a+rad+1;I.push(a,b,a+1,b,b+1,a+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('aS',new T.Float32BufferAttribute(W,1));g.setIndex(I);return smoothN(g)}
function cvTex(w,h,fn,rep){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;if(rep)t.repeat.set(rep[0],rep[1]);t.anisotropy=4;return t}
const softTex=cvTex(128,128,(x,w,h)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.55)');g.addColorStop(.5,'rgba(255,255,255,.13)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h)});
const starTex=cvTex(64,64,(x,w,h)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
  x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=1.6;x.beginPath();x.moveTo(32,3);x.lineTo(32,61);x.moveTo(3,32);x.lineTo(61,32);x.stroke()});
const noRay=o=>{o.raycast=()=>{};return o};
function glow(color,size,op=1){const s=new T.Sprite(new T.SpriteMaterial({map:softTex,color,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:op,fog:false}));s.scale.setScalar(size);return noRay(s)}
const GLSL_NOISE=`
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm3(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n3(p);p*=2.03;a*=.5;}return s;}
float fbm2(vec2 p){return fbm3(vec3(p,1.7));}`;

/* ===== ánh sáng điện ảnh: trăng lạnh phía sau + tím môi trường + cam bí ngô ===== */
const MOON_POS=V(2.6,22,-52);
const hemi=new T.HemisphereLight(0x7a63c8,0x1e1236,.78);scene.add(hemi);
const moonL=new T.DirectionalLight(0xc6d2ff,1.15);moonL.position.copy(MOON_POS).multiplyScalar(.9).add(V(7,0,12));moonL.target.position.set(0,0,0);moonL.castShadow=true;
Object.assign(moonL.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:5,far:90});moonL.shadow.bias=-.0004;moonL.shadow.normalBias=.035;moonL.shadow.mapSize.set(2048,2048);scene.add(moonL,moonL.target);
const fillL=new T.DirectionalLight(0xa070ff,.62);fillL.position.set(-3,6,16);scene.add(fillL);
const warmL=new T.DirectionalLight(0xff8a32,.26);warmL.position.set(9,2.5,11);scene.add(warmL);
/* đèn điểm: pool dùng chung cho bí ngô, đèn lồng, bóng ma (không đổ bóng để nhẹ) */
const PL=[];for(let i=0;i<4;i++){const l=new T.PointLight(0xff8a32,0,9,1.6);l.position.set(0,-9,0);world.add(l);PL.push(l)}
const LL=[];for(let i=0;i<2;i++){const l=new T.PointLight(0xffa85a,0,7,1.7);l.position.set(0,-9,0);world.add(l);LL.push(l)}
const gLight=new T.PointLight(0xa78bfa,1.5,10,1.6);world.add(gLight);

/* ===== BẦU TRỜI ===== */
const sky=new T.Mesh(new T.SphereGeometry(200,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
  uniforms:{uT:U.uT,uMoon:{value:MOON_POS.clone().normalize()}},
  vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vD;uniform float uT;uniform vec3 uMoon;${GLSL_NOISE}
  float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  void main(){float h=vD.y;
    vec3 zen=vec3(.02,.015,.07),mid=vec3(.085,.045,.19),hor=vec3(.30,.14,.34);
    vec3 c=mix(hor,mid,smoothstep(-.02,.30,h));c=mix(c,zen,smoothstep(.22,.9,h));
    c+=vec3(.55,.2,.05)*pow(max(0.,1.-abs(h-.01)*5.),3.)*.14;
    c=mix(c,vec3(.075,.04,.13),smoothstep(.0,-.2,h));
    float md=max(dot(vD,uMoon),0.);c+=vec3(.5,.46,.85)*pow(md,60.)*.5+vec3(.3,.26,.62)*pow(md,7.)*.34+vec3(.18,.12,.35)*pow(md,2.)*.18;
    vec2 uv=vec2(atan(vD.x,vD.z),asin(clamp(vD.y,-1.,1.)));vec2 g=uv*vec2(70.,70.);vec2 id=floor(g),f=fract(g);float r=hh(id);
    float st=step(.955,r)*smoothstep(.2,.0,length(f-vec2(hh(id+3.1),hh(id+7.3))))*(.55+.45*sin(uT*1.6+r*80.))*smoothstep(.06,.4,h);
    c+=vec3(.9,.88,1.)*st*.9;
    float neb=fbm3(vec3(uv*2.2,3.))*smoothstep(.15,.6,h);c+=vec3(.12,.05,.2)*neb*.4;
    gl_FragColor=vec4(c,1.);}`}));
sky.renderOrder=-100;scene.add(sky);

/* ===== MẶT TRĂNG (shader: biển tối + miệng hố + limb darkening) ===== */
const moon=new T.Mesh(new T.SphereGeometry(7,64,48),new T.ShaderMaterial({fog:false,uniforms:{uT:U.uT},
  vertexShader:'varying vec3 vN;varying vec3 vP;void main(){vN=normalize(normalMatrix*normal);vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vN;varying vec3 vP;${GLSL_NOISE}
  float worley(vec3 p){vec3 i=floor(p),f=fract(p);float d=1.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(float(x),float(y),float(z));vec3 o=vec3(h31(i+g),h31(i+g+17.3),h31(i+g+41.7));d=min(d,length(g+o-f));}return d;}
  void main(){vec3 p=vP*2.2+vec3(1.3,.2,.5);float mare=smoothstep(.5,.64,fbm3(p*.8+3.));
    float w1=worley(p*2.6),w2=worley(p*6.2+5.);float bowl=smoothstep(.34,.0,w1)*.22+smoothstep(.3,.0,w2)*.12;float rim=smoothstep(.07,.0,abs(w1-.36))*.12+smoothstep(.05,.0,abs(w2-.31))*.07;
    float det=fbm3(p*8.);vec3 base=vec3(.95,.92,.86);vec3 dark=vec3(.64,.6,.72);vec3 c=mix(base,dark,mare*.7);c*=1.-bowl;c+=rim;c*=.94+.12*det;
    float limb=pow(clamp(dot(normalize(vN),vec3(0,0,1)),0.,1.),.42);c*=.55+.45*limb;c=mix(c,vec3(.86,.8,1.),(1.-limb)*.25);
    gl_FragColor=vec4(c*1.12,1.);}`}));
moon.position.copy(MOON_POS);moon.renderOrder=-90;scene.add(moon);
const moonHalo=[glow(0xa496ff,72,.42),glow(0xd7d0ff,36,.45),glow(0xffffff,21,.32)];moonHalo.forEach(h=>{h.position.copy(MOON_POS).add(V(0,0,2));h.renderOrder=-85;scene.add(h)});

/* ===== MÂY TRÔI (fbm shader, viền sáng bạc phía mặt trăng) ===== */
const clouds=[];
function addCloud(y,z,w,h,spd,dens,op){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,
    uniforms:{uT:U.uT,uSp:{value:spd},uOff:{value:rnd(0,50)},uDens:{value:dens},uOp:{value:op},uMoon:{value:new T.Vector2(MOON_POS.x,MOON_POS.y)}},
    vertexShader:'varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vUv;varying vec3 vW;uniform float uT,uSp,uOff,uDens,uOp;uniform vec2 uMoon;${GLSL_NOISE}
    void main(){vec2 p=vec2(vUv.x*3.2+uT*uSp+uOff,vUv.y*1.4);float d=fbm2(p*1.6)*.75+fbm2(p*3.7+9.)*.25;
      float edge=smoothstep(0.,.3,vUv.y)*smoothstep(1.,.62,vUv.y)*smoothstep(0.,.12,vUv.x)*smoothstep(1.,.88,vUv.x);
      float a=smoothstep(uDens,uDens+.22,d)*edge;
      vec2 tm=normalize(uMoon-vW.xy+.001);float d2=fbm2((p+tm*.05)*1.6)*.75+fbm2((p+tm*.05)*3.7+9.)*.25;float lit=clamp((d-d2)*9.+.12,0.,1.);
      float mdist=length(vW.xy-uMoon);float near=exp(-mdist*mdist/520.);
      vec3 base=vec3(.075,.05,.15);vec3 col=base+vec3(.5,.46,.78)*lit*(.25+near*1.2)+vec3(.2,.14,.36)*near*.5;
      gl_FragColor=vec4(col,a*uOp);}`}));
  m.position.set(0,y,z);m.renderOrder=-80+Math.round(-z);scene.add(m);clouds.push(m);return m}
addCloud(21,-60,190,30,.012,.5,.92);addCloud(14,-50,170,18,-.02,.6,.7);addCloud(27.5,-47,150,16,.018,.52,.55);addCloud(9.5,-72,220,16,.008,.5,.75);

/* ===== MẶT ĐẤT: displaced terrain + đường mòn + rêu ===== */
const GROUND_TEX=cvTex(512,512,(x,w,h)=>{x.fillStyle='#2a2036';x.fillRect(0,0,w,h);
  for(let i=0;i<5200;i++){const a=rr();x.fillStyle=a<.5?`rgba(${20+rr()*30|0},${15+rr()*20|0},${35+rr()*30|0},${.15+rr()*.4})`:`rgba(${70+rr()*60|0},${55+rr()*40|0},${70+rr()*40|0},${.04+rr()*.12})`;const s=1+rr()*4;x.fillRect(rr()*w,rr()*h,s*2,s)}
  for(let i=0;i<150;i++){x.fillStyle=`rgba(${150+rr()*80|0},${70+rr()*40|0},${20+rr()*20|0},${.25+rr()*.35})`;x.beginPath();x.ellipse(rr()*w,rr()*h,2+rr()*4,1+rr()*2,rr()*3,0,6.28);x.fill()}},[26,26]);
function buildGround(){
  const SZ=170,SG=170,g=new T.PlaneGeometry(SZ,SZ,SG,SG);g.rotateX(-Math.PI/2);g.translate(0,0,-34);
  const p=g.attributes.position,col=[];
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=gh(x,z);p.setY(i,y);
    const n=fbm(x*.18,0,z*.18,3),moss=sstep(.5,.72,fbm(x*.11+9,2,z*.11,3)),dp=Math.abs(x-pathX(z)),path=1-sstep(.7,1.9,dp+(fbm(x*.9,1,z*.9,2)-.5)*1.2),far=sstep(-8,-60,z);
    let r=.17+.07*n,gg=.12+.06*n,b=.26+.08*n;
    r=lerp(r,.12,moss*.7);gg=lerp(gg,.24,moss*.7);b=lerp(b,.13,moss*.7);
    r=lerp(r,.34,path*.7);gg=lerp(gg,.27,path*.7);b=lerp(b,.38,path*.7);
    const k=1-far*.38;col.push(r*k,gg*k,b*k)}
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({map:GROUND_TEX,vertexColors:true,roughness:.97,metalness:0}));m.receiveShadow=true;m.raycast=()=>{};world.add(m);return m}
const ground=buildGround();
/* AO tiếp xúc */
const AOT=cvTex(128,128,(x,w,h)=>{const g=x.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'rgba(6,2,14,.85)');g.addColorStop(.55,'rgba(6,2,14,.38)');g.addColorStop(1,'rgba(6,2,14,0)');x.fillStyle=g;x.fillRect(0,0,w,h)});
function aoDecal(w,d,x,z,op=.8){const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:AOT,transparent:true,depthWrite:false,opacity:op,fog:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  m.rotation.x=-Math.PI/2;m.position.set(x,gh(x,z)+.035,z);m.renderOrder=1;return noRay(m)}
</script>
