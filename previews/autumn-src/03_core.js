<script>
/* =====================================================================
   AUTUMN SERENITY — 3D ENGINE (three.js r128)
   Cây phong: thân/cành/nhánh là ống tuỳ biến, lá là hình học lá phong thật (instanced).
   Mặt hồ: shader nước + mô phỏng sóng height-field (CPU) + reflection/refraction RT.
   ===================================================================== */
const T=THREE, cv=$('#cv');
let seed=20261105;const rr=()=>(seed=seed*16807%2147483647)/2147483647;
const rnd=(a,b)=>a+rr()*(b-a), V=(x,y,z)=>new T.Vector3(x,y,z), UPV=V(0,1,0);
const sstep=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t, pick=a=>a[Math.floor(rr()*a.length)];
function h3(x,y,z){let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(z|0,1274126177);h=Math.imul(h^(h>>>13),1103515245);return((h^(h>>>16))>>>0)/4294967295}
function vn(x,y,z){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),w=zf*zf*(3-2*zf);
 return lerp(lerp(lerp(h3(xi,yi,zi),h3(xi+1,yi,zi),u),lerp(h3(xi,yi+1,zi),h3(xi+1,yi+1,zi),u),v),lerp(lerp(h3(xi,yi,zi+1),h3(xi+1,yi,zi+1),u),lerp(h3(xi,yi+1,zi+1),h3(xi+1,yi+1,zi+1),u),v),w)}
const fbm=(x,y,z,o=4)=>{let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*vn(x*f,y*f,z*f);a*=.5;f*=2.03}return s};

/* ---- bảng màu ---- */
const PAL={forest:0x1D2925,lake:0x344E48,orange:0xC66A37,gold:0xDDB36C,red:0x963F30,ivory:0xF3E6D0};
const SUN=V(.55,.42,-.72).normalize();
const SUNCOL=new T.Color(1,.80,.55), SKYC=new T.Color(.56,.69,.72), GNDC=new T.Color(.30,.27,.17), FOGC=new T.Color(.80,.77,.66);
const U={uT:{value:0},uWind:{value:1}};

/* ---- renderer / scene / camera ---- */
const R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;R.setClearColor(FOGC,1);
const scene=new T.Scene(), cam=new T.PerspectiveCamera(44,.8,.5,500);
scene.fog=new T.FogExp2(FOGC.getHex(),.0125);

/* ---- ánh sáng chiều thu ---- */
const hemi=new T.HemisphereLight(SKYC.getHex(),GNDC.getHex(),.85);scene.add(hemi);
const sun=new T.DirectionalLight(SUNCOL.getHex(),1.55);
sun.position.copy(SUN).multiplyScalar(70).add(V(0,0,-4));sun.target.position.set(0,0,-4);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-27,right:27,top:27,bottom:-27,near:1,far:160});sun.shadow.bias=-.0006;sun.shadow.normalBias=.045;sun.shadow.mapSize.set(2048,2048);
scene.add(sun,sun.target);
const fillL=new T.DirectionalLight(0xbfd0c4,.3);fillL.position.set(-3,6,14);scene.add(fillL);

/* ---- tiện ích hình học ---- */
function smoothN(g){g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,m=new Map(),k=i=>Math.round(p.getX(i)*500)+','+Math.round(p.getY(i)*500)+','+Math.round(p.getZ(i)*500);
  for(let i=0;i<p.count;i++){const a=k(i);let e=m.get(a);if(!e){e=[0,0,0];m.set(a,e)}e[0]+=n.getX(i);e[1]+=n.getY(i);e[2]+=n.getZ(i)}
  for(let i=0;i<p.count;i++){const e=m.get(k(i)),l=Math.hypot(e[0],e[1],e[2])||1;n.setXYZ(i,e[0]/l,e[1]/l,e[2]/l)}return g}
function mergeG(gs){const P=[],N=[],Uv=[],C=[],I=[];let o=0;
  gs.forEach(g=>{const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,c=g.attributes.color;
    for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));Uv.push(u?u.getX(i):0,u?u.getY(i):0);if(c)C.push(c.getX(i),c.getY(i),c.getZ(i));else C.push(1,1,1)}
    const ix=g.index;if(ix)for(let i=0;i<ix.count;i++)I.push(ix.getX(i)+o);else for(let i=0;i<p.count;i++)I.push(i+o);o+=p.count});
  const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(P,3));m.setAttribute('normal',new T.Float32BufferAttribute(N,3));m.setAttribute('uv',new T.Float32BufferAttribute(Uv,2));
  m.setAttribute('color',new T.Float32BufferAttribute(C,3));m.setIndex(I);return m}
/* Ống tuỳ biến (parallel-transport, không xoắn): bán kính theo (t,theta), màu đỉnh */
function tubeG(curve,seg,rad,rf,o={}){
  const P=[],Uv=[],C=[],I=[],len=curve.getLength(),pts=[],tans=[],uvr=o.uvr||[2,.4];
  for(let i=0;i<=seg;i++){pts.push(curve.getPointAt(i/seg));tans.push(curve.getTangentAt(i/seg))}
  let nr=Math.abs(tans[0].y)<.9?V(0,1,0):V(1,0,0);nr.sub(tans[0].clone().multiplyScalar(nr.dot(tans[0]))).normalize();
  for(let i=0;i<=seg;i++){
    if(i>0){const a=tans[i-1],b=tans[i],ax=a.clone().cross(b);if(ax.lengthSq()>1e-12){ax.normalize();nr.applyAxisAngle(ax,Math.acos(clamp(a.dot(b),-1,1)))}nr.sub(b.clone().multiplyScalar(nr.dot(b))).normalize()}
    const bn=tans[i].clone().cross(nr).normalize(),t=i/seg;
    for(let j=0;j<=rad;j++){const th=j/rad*6.2832,c=Math.cos(th),s=Math.sin(th),r=rf(t,th,i);
      P.push(pts[i].x+(nr.x*c+bn.x*s)*r,pts[i].y+(nr.y*c+bn.y*s)*r,pts[i].z+(nr.z*c+bn.z*s)*r);
      Uv.push(j/rad*uvr[0],t*len*uvr[1]);const k=o.col?o.col(t,th,pts[i]):[1,1,1];C.push(k[0],k[1],k[2])}
  }
  for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const a=i*(rad+1)+j,b=a+rad+1;I.push(a,b,a+1,b,b+1,a+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return smoothN(g)}
function cvTex(w,h,fn,rep){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;if(rep)t.repeat.set(rep[0],rep[1]);t.anisotropy=4;return t}
const softTex=cvTex(128,128,(x,w,h)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.2,'rgba(255,255,255,.5)');g.addColorStop(.55,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h)});
const noRay=o=>{o.raycast=()=>{};return o};
const GLSL_NOISE=`
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm3(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n3(p);p*=2.03;a*=.5;}return s;}
float fbm2(vec2 p){return fbm3(vec3(p,1.7));}`;
/* gió dùng chung cho cành, lá, cỏ: dịch chuyển theo điểm neo (toạ độ cục bộ) và độ mềm flex 0..1 */
const GLSL_SWAY=`
uniform float uT,uWind;
vec3 swayOff(vec3 a,float flex,float gust){
  float t=uT;
  float g=sin(t*.62+a.x*.21+a.z*.17)*.55+sin(t*1.07+a.y*.31+a.x*.13)*.3+.2;
  vec3 d=vec3(.82,.0,.57)*(g*(.30+.3*gust));
  d+=vec3(sin(t*1.9+a.y*.8+a.z),sin(t*2.3+a.x)*.4,cos(t*1.7+a.x*1.1+a.y))*.05*(1.+gust*3.);
  return d*flex*uWind*(1.+gust*2.);}`;

/* =====================================================================
   HỒ + ĐỊA HÌNH (hàm giải tích, dùng chung cho mesh, bed texture, sim, cá, lá)
   ===================================================================== */
const LAKE={cx:0,cz:-2,ax:11,az:24};
function lakeS(x,z){
  const cx=-2.6*sstep(-6,-28,z), k=1-.34*sstep(-8,-30,z);
  const u=(x-cx)/(LAKE.ax*k), v=(z-LAKE.cz)/LAKE.az, e=Math.sqrt(u*u+v*v);
  const wob=(fbm(x*.12+4.1,1.7,z*.12,3)-.5)*.55+.07*Math.sin(z*.33+1.2);
  return (1-e+wob*.4)*7.6}
function bedDepth(x,z){const s=lakeS(x,z);if(s<=0)return 0;
  const d=2.6*(1-Math.exp(-s*.32)),n=(fbm(x*.25+7,3.1,z*.25,3)-.5)*.5*sstep(.3,2.5,s);return Math.max(0,d+n)}
function terrainH(x,z){
  const s=lakeS(x,z);
  if(s>0)return -bedDepth(x,z);
  const l=-s,w=sstep(.4,5,l);
  let h=.07*l+.018*l*l;h=Math.min(h,3.2)+(fbm(x*.13,2.2,z*.13,3)-.5)*1.7*w;
  const far=sstep(-30,-95,z),side=sstep(15,46,Math.abs(x));
  h+=far*(5+7*fbm(x*.035,5.5,z*.035,3))*sstep(0,3,l)+side*(5+6*fbm(x*.05,9,z*.05,3))*sstep(0,3,l);
  h+=Math.pow(Math.max(0,z-16),2)*.01*sstep(0,3,l);
  return h}

/* ---- trời ---- */
const sky=new T.Mesh(new T.SphereGeometry(300,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
  uniforms:{uSun:{value:SUN.clone()},uT:U.uT},
  vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vD;uniform vec3 uSun;uniform float uT;${GLSL_NOISE}
  void main(){float h=vD.y;
    vec3 top=vec3(.34,.52,.62),mid=vec3(.64,.74,.73),hor=vec3(.80,.77,.66);
    vec3 c=mix(hor,mid,smoothstep(0.,.2,h));c=mix(c,top,smoothstep(.14,.75,h));c=mix(c,vec3(.80,.77,.66),smoothstep(0.,-.1,h));
    float sd=max(dot(vD,uSun),0.);c+=vec3(1.,.72,.38)*pow(sd,5.)*.30+vec3(1.,.86,.6)*pow(sd,40.)*.5+vec3(1.,.95,.82)*pow(sd,800.)*2.5;
    vec2 uv=vD.xz/(max(h,.05)+.32)*1.1+vec2(uT*.004,0.);float cl=fbm2(uv*1.4)*smoothstep(.03,.4,h);
    c=mix(c,vec3(1.,.94,.84),smoothstep(.5,.8,cl)*.4*(1.-sd*.5));
    gl_FragColor=vec4(c,1.);}`}));
sky.renderOrder=-100;scene.add(sky);

/* ---- địa hình: lưới chữ nhật, mịn quanh hồ và thưa dần ra xa ---- */
function axisCoords(a0,a1,d0,d1,dd,grow){const xs=[];for(let v=d0;v<=d1+1e-6;v+=dd)xs.push(v);
  let v=d1,d=dd;while(v<a1){d*=grow;v+=d;xs.push(Math.min(v,a1))}
  v=d0;d=dd;const pre=[];while(v>a0){d*=grow;v-=d;pre.push(Math.max(v,a0))}return pre.reverse().concat(xs)}
const GROUND_TEX=cvTex(512,512,(x,w,h)=>{x.fillStyle='#d8d2c4';x.fillRect(0,0,w,h);
  for(let i=0;i<5200;i++){const a=rr();x.fillStyle=a<.5?`rgba(${70+rr()*50|0},${70+rr()*40|0},${50+rr()*30|0},${.05+rr()*.14})`:`rgba(${230+rr()*25|0},${220+rr()*30|0},${190+rr()*30|0},${.05+rr()*.12})`;const s=.8+rr()*2.6;x.beginPath();x.ellipse(rr()*w,rr()*h,s*1.6,s,rr()*3,0,6.28);x.fill()}
  for(let i=0;i<340;i++){const c=pick(['198,106,55','221,179,108','150,63,48','190,130,60']);x.fillStyle=`rgba(${c},${.35+rr()*.4})`;x.beginPath();x.ellipse(rr()*w,rr()*h,2.5+rr()*4,1.4+rr()*2,rr()*3,0,6.28);x.fill()}
  x.strokeStyle='rgba(60,80,40,.35)';for(let i=0;i<520;i++){const px=rr()*w,py=rr()*h;x.beginPath();x.moveTo(px,py);x.lineTo(px+rnd(-2,2),py-rnd(3,9));x.stroke()}},[1,1]);
const MOSAIC=[[.70,.38,.17],[.78,.62,.30],[.52,.23,.17],[.34,.40,.19],[.62,.45,.20]];
function gColor(x,z,h,s,o){
  const n=fbm(x*.21,0,z*.21,3);
  if(s>0){const a=sstep(0,2.2,-h),alg=sstep(.5,.8,fbm(x*.4+3,1,z*.4,2));
    o[0]=lerp(.42,.13,a)+n*.06-alg*.07*(1-a);o[1]=lerp(.37,.19,a)+n*.05+alg*.04*(1-a);o[2]=lerp(.28,.17,a)+n*.04-alg*.03;return}
  const l=-s,wet=1-sstep(0,1.3,l),grass=sstep(.35,.62,fbm(x*.11+9,2,z*.11,3));
  let r=lerp(.40,.33,grass),g=lerp(.37,.42,grass),b=lerp(.19,.19,grass);
  r=lerp(r,.20,wet*.8);g=lerp(g,.16,wet*.8);b=lerp(b,.11,wet*.8);
  const lit=sstep(.46,.68,fbm(x*.17+1,4,z*.17+8,3))*sstep(.4,3,l),m=MOSAIC[Math.floor(fbm(x*.3,6,z*.3,2)*MOSAIC.length*1.3)%3];
  r=lerp(r,m[0],lit*.8);g=lerp(g,m[1],lit*.8);b=lerp(b,m[2],lit*.8);
  const far=sstep(-22,-50,z)+sstep(14,40,Math.abs(x)),q=Math.floor(fbm(x*.045+2,3,z*.045,3)*5)%5,mm=MOSAIC[q];
  const f2=clamp(far,0,1)*.9;r=lerp(r,mm[0]*.85,f2);g=lerp(g,mm[1]*.85,f2);b=lerp(b,mm[2]*.85,f2);
  const dk=1-.42*sstep(14,27,z);o[0]=r*(.92+n*.16)*dk;o[1]=g*(.92+n*.16)*dk;o[2]=b*(.92+n*.16)*dk}
const CAUSTIC=`float caustic(vec2 uv,float t){vec2 p=mod(uv*6.28318530718,6.28318530718)-250.;vec2 i=p;float c=1.;const float inten=.0075;
  for(int n=0;n<3;n++){float tt=t*(1.-(3.5/float(n+1)));i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));c+=1./length(vec2(p.x/(sin(i.x+tt)/inten),p.y/(cos(i.y+tt)/inten)));}
  c/=3.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}`;
let ground;
function buildGround(){
  const xs=axisCoords(-150,150,-24,24,.46,1.12),zs=axisCoords(-180,50,-37,30,.46,1.12),nx=xs.length,nz=zs.length;
  const P=new Float32Array(nx*nz*3),Cc=new Float32Array(nx*nz*3),Uv=new Float32Array(nx*nz*2),o=[0,0,0];
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i,x=xs[i],z=zs[j],h=terrainH(x,z),s=lakeS(x,z);
    P[k*3]=x;P[k*3+1]=h;P[k*3+2]=z;gColor(x,z,h,s,o);Cc[k*3]=o[0];Cc[k*3+1]=o[1];Cc[k*3+2]=o[2];Uv[k*2]=x/9;Uv[k*2+1]=z/9}
  const I=new Uint32Array((nx-1)*(nz-1)*6);let q=0;
  for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,c=a+nx,d=c+1;I[q++]=a;I[q++]=c;I[q++]=b;I[q++]=b;I[q++]=c;I[q++]=d}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('color',new T.BufferAttribute(Cc,3));g.setAttribute('uv',new T.BufferAttribute(Uv,2));g.setIndex(new T.BufferAttribute(I,1));g.computeVertexNormals();
  const mat=new T.MeshLambertMaterial({map:GROUND_TEX,vertexColors:true});
  mat.onBeforeCompile=sh=>{sh.uniforms.uT=U.uT;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;uniform float uT;\n'+CAUSTIC)
      .replace('#include <dithering_fragment>','if(vWp.y<0.){float k=caustic(vWp.xz*.17,uT*.45);gl_FragColor.rgb*=1.+k*1.5*smoothstep(-2.2,-.05,vWp.y);}\n#include <dithering_fragment>')};
  const m=new T.Mesh(g,mat);m.receiveShadow=true;m.frustumCulled=false;noRay(m);scene.add(m);return m}
</script>
