<script>
/* =====================================================================
   MẶT NƯỚC: height-field ripple (CPU, Float32) → texture RGBA8 (h, tilt x, tilt z)
   + planar reflection RT + refraction RT + shader Fresnel / normal map động.
   ===================================================================== */
const WR={x0:-15,x1:15,z0:-34,z1:27};WR.w=WR.x1-WR.x0;WR.d=WR.z1-WR.z0;
const SIM={nx:0,nz:0,cx:0,cz:0,h:null,hp:null,c2:null,dm:null,data:null,tex:null,acc:0,q:[],t:0};
const C2=.036,GAMMA=.0032,NU=.012,TS=1.2;
function simInit(nx){
  const nz=Math.round(nx*WR.d/WR.w);Object.assign(SIM,{nx,nz,cx:WR.w/nx,cz:WR.d/nz});const N=nx*nz;
  SIM.h=new Float32Array(N);SIM.hp=new Float32Array(N);SIM.c2=new Float32Array(N);SIM.dm=new Float32Array(N);SIM.data=new Uint8Array(N*4);SIM.q.length=0;
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=WR.x0+(i+.5)*SIM.cx,z=WR.z0+(j+.5)*SIM.cz,d=bedDepth(x,z),k=j*nx+i;
    SIM.c2[k]=(i<1||j<1||i>=nx-1||j>=nz-1)?0:C2*sstep(.05,1.2,d);SIM.dm[k]=1+3*(1-sstep(.05,.9,d))}
  for(let k=3;k<N*4;k+=4)SIM.data[k]=255;
  const t=new T.DataTexture(SIM.data,nx,nz,T.RGBAFormat,T.UnsignedByteType);t.minFilter=t.magFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;
  if(SIM.tex)SIM.tex.dispose();SIM.tex=t;if(typeof waterMat!=='undefined')waterMat.uniforms.tSim.value=t}
function simStep(){
  const {nx,nz,h,hp,c2,dm}=SIM;
  for(let j=1;j<nz-1;j++){const o=j*nx;for(let i=1;i<nx-1;i++){const k=o+i,c=c2[k];if(c===0){hp[k]=0;continue}
    const hc=h[k],lap=h[k-1]+h[k+1]+h[k-nx]+h[k+nx]-4*hc;
    let v=hc-hp[k];v*=1-GAMMA*dm[k];let n=hc+v+(c+NU*.25)*lap;if(n>.45)n=.45;else if(n<-.45)n=-.45;hp[k]=n}}
  SIM.h=hp;SIM.hp=h}
function simDrop(x,z,amp,rad){
  const {nx,nz,cx,cz}=SIM,fi=(x-WR.x0)/cx-.5,fj=(z-WR.z0)/cz-.5,ri=rad/cx,rj=rad/cz;
  const i0=Math.max(1,Math.floor(fi-ri)),i1=Math.min(nx-2,Math.ceil(fi+ri)),j0=Math.max(1,Math.floor(fj-rj)),j1=Math.min(nz-2,Math.ceil(fj+rj));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=(i-fi)*cx,dz=(j-fj)*cz,r=Math.sqrt(dx*dx+dz*dz);
    if(r<rad){const k=j*nx+i;if(SIM.c2[k]>0){const w=amp*(.5+.5*Math.cos(r/rad*Math.PI));SIM.h[k]+=w;SIM.hp[k]+=w}}}}
/* chạm: nhiều lớp sóng tròn (vài giọt nối tiếp) */
function waterTouch(x,z,k=1){simDrop(x,z,-.42*k,.65);SIM.q.push({t:.14,x,z,a:-.26*k,r:.9},{t:.3,x,z,a:-.18*k,r:1.2},{t:.5,x,z,a:.12*k,r:1.5})}
function waterDrag(x,z,sp){simDrop(x,z,-.13*(.5+Math.min(1,sp)),.5)}
function waterDroplet(x,z,a=.07,r=.38){simDrop(x,z,-a*1.8,r)}
function simUpdate(dt){
  SIM.t+=dt;for(let i=SIM.q.length-1;i>=0;i--){const e=SIM.q[i];e.t-=dt;if(e.t<=0){simDrop(e.x,e.z,e.a,e.r);SIM.q.splice(i,1)}}
  SIM.acc+=dt;let n=0;while(SIM.acc>=1/60&&n<3){simStep();SIM.acc-=1/60;n++}if(n===3)SIM.acc=0;
  const {nx,nz,h,data,cx,cz}=SIM,ix=1/(2*cx),iz=1/(2*cz);
  for(let j=1;j<nz-1;j++){const o=j*nx;for(let i=1;i<nx-1;i++){const k=o+i,q=k*4;
    data[q]=clamp(128+h[k]*320,0,255);
    data[q+1]=clamp(128-(h[k+1]-h[k-1])*ix/TS*127,0,255);data[q+2]=clamp(128-(h[k+nx]-h[k-nx])*iz/TS*127,0,255)}}
  SIM.tex.needsUpdate=true}
/* đọc độ cao + độ nghiêng mặt nước (cho lá, cá) */
const _g={h:0,tx:0,tz:0};
function simSample(x,z){
  const {nx,nz,cx,cz,h}=SIM,fi=clamp((x-WR.x0)/cx-.5,1,nx-2.01),fj=clamp((z-WR.z0)/cz-.5,1,nz-2.01),i=Math.floor(fi),j=Math.floor(fj),u=fi-i,v=fj-j,k=j*nx+i;
  const a=h[k],b=h[k+1],c=h[k+nx],d=h[k+nx+1];
  _g.h=lerp(lerp(a,b,u),lerp(c,d,u),v);_g.tx=-(h[k+1]-h[k-1])*.5/cx;_g.tz=-(h[k+nx]-h[k-nx])*.5/cz;return _g}

/* ---- normal map tileable (tổng sóng sin nguyên tần số → lặp liền mạch) ---- */
function makeNormalTex(S=256){
  const W=[];for(let i=0;i<30;i++){const fx=Math.floor(rnd(-9,9)),fy=Math.floor(rnd(-9,9));if(!fx&&!fy){i--;continue}const f=Math.hypot(fx,fy);W.push({fx,fy,a:1/Math.pow(f,1.35),p:rnd(0,6.28)})}
  const d=new Uint8Array(S*S*4);let mx=0;const tx=new Float32Array(S*S),ty=new Float32Array(S*S);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){let gx=0,gy=0;const u=x/S,v=y/S;for(const w of W){const c=Math.cos(6.2832*(w.fx*u+w.fy*v)+w.p)*w.a*6.2832;gx+=c*w.fx;gy+=c*w.fy}
    tx[y*S+x]=gx;ty[y*S+x]=gy;mx+=gx*gx+gy*gy}
  const rms=Math.sqrt(mx/(S*S*2)),k=.35/rms;
  for(let i=0;i<S*S;i++){d[i*4]=clamp(128-tx[i]*k*127,0,255);d[i*4+1]=clamp(128-ty[i]*k*127,0,255);d[i*4+2]=255;d[i*4+3]=255}
  const t=new T.DataTexture(d,S,S,T.RGBAFormat,T.UnsignedByteType);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}

/* ---- bed texture: R = độ sâu/3.2, G = khoảng cách vào bờ/4 ---- */
function makeBedTex(){
  const nx=160,nz=Math.round(160*WR.d/WR.w),d=new Uint8Array(nx*nz*4);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=WR.x0+(i+.5)*WR.w/nx,z=WR.z0+(j+.5)*WR.d/nz,q=(j*nx+i)*4;
    d[q]=clamp(bedDepth(x,z)/3.2*255,0,255);d[q+1]=clamp(Math.max(0,lakeS(x,z))/4*255,0,255);d[q+2]=0;d[q+3]=255}
  const t=new T.DataTexture(d,nx,nz,T.RGBAFormat,T.UnsignedByteType);t.minFilter=t.magFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return t}

/* ---- render targets + camera gương ---- */
const RT={refl:null,refr:null,on:true,rs:.5,fs:.5};
const mirrorCam=new T.PerspectiveCamera(),texMat=new T.Matrix4(),_v1=V(0,0,0),_v2=V(0,0,0),_v3=V(0,0,0);
function rtResize(){
  const s=R.getDrawingBufferSize(new T.Vector2());
  const mk=(f)=>new T.WebGLRenderTarget(Math.max(64,Math.round(s.x*f)),Math.max(64,Math.round(s.y*f)),{minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat,depthBuffer:true,generateMipmaps:false});
  if(RT.refl)RT.refl.dispose();if(RT.refr)RT.refr.dispose();
  RT.refl=mk(RT.rs);RT.refr=mk(RT.fs);
  waterMat.uniforms.tRefl.value=RT.refl.texture;waterMat.uniforms.tRefr.value=RT.refr.texture;waterMat.uniforms.uRes.value.set(s.x,s.y)}
function updateMirror(){
  cam.getWorldPosition(_v1);mirrorCam.position.set(_v1.x,-_v1.y,_v1.z);
  cam.getWorldDirection(_v2);_v2.y*=-1;_v3.copy(mirrorCam.position).add(_v2);
  mirrorCam.up.set(0,1,0).applyQuaternion(cam.quaternion);mirrorCam.up.y*=-1;mirrorCam.lookAt(_v3);
  mirrorCam.updateMatrixWorld();mirrorCam.projectionMatrix.copy(cam.projectionMatrix);mirrorCam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
  texMat.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse)}

/* ---- shader nước ---- */
const waterMat=new T.ShaderMaterial({transparent:true,depthWrite:false,fog:true,
  uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{tRefl:{value:null},tRefr:{value:null},tNormal:{value:null},tSim:{value:null},tBed:{value:null},uTex:{value:texMat},uT:U.uT,
    uRect:{value:new T.Vector4(WR.x0,WR.z0,WR.w,WR.d)},uRes:{value:new T.Vector2(390,844)},uSun:{value:SUN.clone()},uSunCol:{value:new T.Vector3(1,.82,.58)},
    uScat:{value:new T.Vector3(.20,.31,.28)},uRefr:{value:1},uRip:{value:3.4},uGold:{value:0}}]),
  vertexShader:`uniform mat4 uTex;varying vec3 vW;varying vec4 vProj;
  #include <fog_pars_vertex>
  void main(){vW=position;vProj=uTex*vec4(position,1.);vec4 mvPosition=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
  }`,
  fragmentShader:`uniform sampler2D tRefl,tRefr,tNormal,tSim,tBed;uniform float uT,uRefr,uRip,uGold;uniform vec4 uRect;uniform vec2 uRes;uniform vec3 uSun,uSunCol,uScat;
  varying vec3 vW;varying vec4 vProj;
  #include <fog_pars_fragment>
  void main(){
    vec2 suv=(vW.xz-uRect.xy)/uRect.zw;vec4 bd=texture2D(tBed,suv);float depth=bd.r*3.2,sh=bd.g*4.;
    vec2 p=vW.xz;
    vec2 t1=texture2D(tNormal,p*.062+vec2(uT*.0075,uT*.0042)).xy*2.-1.;
    vec2 t2=texture2D(tNormal,p*.15+vec2(-uT*.0105,uT*.0135)).xy*2.-1.;
    vec2 t3=texture2D(tNormal,p*.41+vec2(uT*.024,-uT*.017)).xy*2.-1.;
    vec4 sm=texture2D(tSim,suv);vec2 rip=(sm.gb*2.-1.)*1.2*uRip;
    float dist=length(cameraPosition-vW);float ff=1.-.55*smoothstep(30.,110.,dist);
    vec2 tilt=(t1*.5+t2*.3+t3*.17)*ff*.55+rip;
    vec3 N=normalize(vec3(tilt.x,1.,tilt.y));vec3 Vv=normalize(cameraPosition-vW);
    float cosT=clamp(dot(N,Vv),0.,1.);float F=clamp(.10+.90*pow(1.-cosT,2.6),0.,.95);
    vec2 ruv=clamp(vProj.xy/vProj.w+tilt*.06,.002,.998);vec3 refl=texture2D(tRefl,ruv).rgb;
    vec3 ab=exp(-depth*vec3(.62,.30,.36));
    vec3 body;float alpha;
    if(uRefr>.5){vec2 fuv=clamp(gl_FragCoord.xy/uRes+tilt*.035*clamp(depth*.8,.1,1.),.002,.998);vec4 rs=texture2D(tRefr,fuv);vec3 refr=rs.rgb;
      vec3 abo=exp(-depth*mix(.28,1.,rs.a)*vec3(.62,.30,.36));body=refr*abo*mix(1.15,1.,rs.a)+uScat*(1.-ab)*.9;alpha=smoothstep(0.,.16,depth);}
    else{body=uScat*.85;alpha=clamp((1.-ab.g)*1.25,0.,.96)*smoothstep(0.,.08,depth);}
    vec3 H=normalize(Vv+uSun);float nh=max(dot(N,H),0.);float sp=pow(nh,320.)*2.6+pow(nh,40.)*.12;
    vec3 col=mix(body,refl*vec3(.97,1.,.98),F)+uSunCol*sp*(.35+F);
    float n2=t2.x*.5+.5;float foam=smoothstep(.16,.01,depth+(n2-.5)*.08)*smoothstep(.42,.62,n2*.65+(sin(uT*.7+sh*10.)*.5+.5)*.35);
    col=mix(col,vec3(.95,.90,.80),foam*.22);
    col+=vec3(1.,.8,.4)*uGold*(.4+.6*smoothstep(.02,.2,abs(sm.r-.5)))*.34;
    gl_FragColor=vec4(col,alpha);
    #include <fog_fragment>
  }`});
waterMat.uniforms.uT=U.uT;waterMat.uniforms.uTex.value=texMat;
let waterMesh;
function buildWater(){
  waterMat.uniforms.tNormal.value=makeNormalTex();waterMat.uniforms.tBed.value=makeBedTex();simInit(96);
  const g=new T.PlaneGeometry(WR.w,WR.d,1,1);g.rotateX(-Math.PI/2);g.translate((WR.x0+WR.x1)/2,0,(WR.z0+WR.z1)/2);
  waterMesh=new T.Mesh(g,waterMat);waterMesh.renderOrder=5;waterMesh.frustumCulled=false;noRay(waterMesh);scene.add(waterMesh);reflHide.push(waterMesh);refrHide.push(waterMesh);rtResize()}

/* ---- ba lượt render: phản chiếu → khúc xạ → chính ---- */
let refrHide=[],reflHide=[];
const planeUp=new T.Plane(V(0,1,0),.02),planeDn=new T.Plane(V(0,-1,0),0);
const dimCol=new T.Color(.12,.20,.19);
function renderWorld(shadowFlag){
  if(shadowFlag)R.shadowMap.needsUpdate=true;
  updateMirror();
  /* phản chiếu */
  reflHide.forEach(o=>o.visible=false);sky.position.copy(mirrorCam.position);
  R.clippingPlanes=[planeUp];R.setRenderTarget(RT.refl);R.setClearColor(FOGC,1);R.clear();R.render(scene,mirrorCam);
  reflHide.forEach(o=>o.visible=true);sky.position.copy(cam.position);
  /* khúc xạ: chỉ lòng hồ, đá, cá */
  if(RT.on){
    const prev=refrHide.map(o=>o.visible);refrHide.forEach(o=>o.visible=false);sky.visible=false;
    R.clippingPlanes=[planeDn];R.setRenderTarget(RT.refr);R.setClearColor(dimCol,1);R.clear();R.render(scene,cam);
    refrHide.forEach((o,i)=>o.visible=prev[i]);sky.visible=true}
  R.clippingPlanes=[];R.setRenderTarget(null);R.setClearColor(FOGC,1);
  R.render(scene,cam)}
</script>
