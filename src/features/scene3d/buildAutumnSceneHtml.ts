import { THREE_MIN_JS } from './threeSource';

export interface AutumnSceneOptions {
  isDark: boolean;
  anim: boolean;
  leaves: boolean;
  koi?: boolean;
  quality: 0 | 1 | 2;
  fullScreen?: boolean;
  wishes: string[];
}

export function buildAutumnSceneHtml(opts: AutumnSceneOptions): string {
  const wishesJson = JSON.stringify(opts.wishes);
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
<style>
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;user-select:none;}
html,body{width:100%;height:100%;overflow:hidden;background:transparent;touch-action:none;}
#cvw{position:fixed;inset:0;width:100%;height:100%;}
#cv{position:absolute;inset:0;width:100%;height:100%;display:block;}
</style>
</head>
<body>
<div id="cvw"><canvas id="cv"></canvas></div>
<script>${THREE_MIN_JS}</script>
<script>
(function(){
  'use strict';
  const T = window.THREE;
  const cv = document.getElementById('cv');
  const post = obj => {
    try {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify(obj));
      }
    } catch (_) {}
  };
  if (!T || !cv) {
    post({ type: 'webglError', reason: 'no-three-or-canvas' });
    return;
  }

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const S = {
    dark: ${opts.isDark ? 'true' : 'false'},
    anim: ${opts.anim ? 'true' : 'false'},
    leaves: ${opts.leaves ? 'true' : 'false'},
    koi: ${opts.koi !== false ? 'true' : 'false'},
    q: ${opts.quality},
    fullScreen: ${opts.fullScreen ? 'true' : 'false'},
    paused: false,
    wishes: ${wishesJson}
  };
  const HW = { ready: false };

  /* ---------- Maple 5-lobe outline (shared by instanced foliage) ---------- */
  const MAPLE_HALF = [[-168,.16],[-122,.40],[-100,.25],[-62,.58],[-40,.27],[-18,.45]];
  const MAPLE_TIP = [0,.68], MAPLE_CY = .34;
  function mapleOutline(){
    const p = [[-.022,.05]];
    const f = ([a,r]) => [Math.sin(a*Math.PI/180)*r, MAPLE_CY + Math.cos(a*Math.PI/180)*r];
    MAPLE_HALF.forEach(q => p.push(f(q)));
    p.push(f(MAPLE_TIP));
    for(let i = MAPLE_HALF.length - 1; i >= 0; i--){
      const [a,r] = MAPLE_HALF[i];
      p.push(f([-a,r]));
    }
    p.push([.022,.05]);
    return p;
  }

  /* ---------- Seeded RNG & procedural noise ---------- */
  let seed = 20261105;
  const rr = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const rnd = (a,b) => a + rr() * (b - a);
  const V = (x,y,z) => new T.Vector3(x,y,z);
  const UPV = V(0,1,0);
  const sstep = (a,b,v) => { const t = clamp((v - a)/(b - a), 0, 1); return t * t * (3 - 2 * t); };
  const lerp = (a,b,t) => a + (b - a) * t;
  const pick = a => a[Math.floor(rr() * a.length)];
  function h3(x,y,z){
    let h = Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(z|0,1274126177);
    h = Math.imul(h^(h>>>13),1103515245);
    return ((h^(h>>>16))>>>0)/4294967295;
  }
  function vn(x,y,z){
    const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi;
    const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),w=zf*zf*(3-2*zf);
    return lerp(
      lerp(lerp(h3(xi,yi,zi),h3(xi+1,yi,zi),u),lerp(h3(xi,yi+1,zi),h3(xi+1,yi+1,zi),u),v),
      lerp(lerp(h3(xi,yi,zi+1),h3(xi+1,yi,zi+1),u),lerp(h3(xi,yi+1,zi+1),h3(xi+1,yi+1,zi+1),u),v),
      w
    );
  }
  const fbm = (x,y,z,o=4) => {
    let s=0,a=.5,f=1;
    for(let i=0;i<o;i++){ s+=a*vn(x*f,y*f,z*f); a*=.5; f*=2.03; }
    return s;
  };

  /* ---------- Palette & Lighting ---------- */
  const PAL = { forest:0x1D2925, lake:0x344E48, orange:0xC66A37, gold:0xDDB36C, red:0x963F30, ivory:0xF3E6D0 };
  const SUN = V(.55,.42,-.72).normalize();
  const SUNCOL = new T.Color(1,.80,.55);
  const SKYC = new T.Color(.56,.69,.72);
  const GNDC = new T.Color(.30,.27,.17);
  const FOGC = new T.Color(.80,.77,.66);
  const U = { uT:{value:0}, uWind:{value:1} };

  let R;
  try {
    R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (err) {
    post({ type: 'webglError', reason: String(err) });
    return;
  }
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  R.shadowMap.autoUpdate = false;
  R.setClearColor(FOGC, 1);

  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(44, .8, .5, 500);
  scene.fog = new T.FogExp2(FOGC.getHex(), .0125);

  const hemi = new T.HemisphereLight(SKYC.getHex(), GNDC.getHex(), .85);
  scene.add(hemi);
  const sun = new T.DirectionalLight(SUNCOL.getHex(), 1.55);
  sun.position.copy(SUN).multiplyScalar(70).add(V(0,0,-4));
  sun.target.position.set(0,0,-4);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left:-27, right:27, top:27, bottom:-27, near:1, far:160 });
  sun.shadow.bias = -.0006;
  sun.shadow.normalBias = .045;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun, sun.target);
  const fillL = new T.DirectionalLight(0xbfd0c4, .3);
  fillL.position.set(-3,6,14);
  scene.add(fillL);

  /* ---------- Geometry helpers ---------- */
  function smoothN(g){
    g.computeVertexNormals();
    const p=g.attributes.position,n=g.attributes.normal,m=new Map();
    const k=i=>Math.round(p.getX(i)*500)+','+Math.round(p.getY(i)*500)+','+Math.round(p.getZ(i)*500);
    for(let i=0;i<p.count;i++){
      const a=k(i);let e=m.get(a);
      if(!e){e=[0,0,0];m.set(a,e);}
      e[0]+=n.getX(i);e[1]+=n.getY(i);e[2]+=n.getZ(i);
    }
    for(let i=0;i<p.count;i++){
      const e=m.get(k(i)),l=Math.hypot(e[0],e[1],e[2])||1;
      n.setXYZ(i,e[0]/l,e[1]/l,e[2]/l);
    }
    return g;
  }
  function mergeG(gs){
    const P=[],N=[],Uv=[],C=[],I=[];let o=0;
    gs.forEach(g=>{
      const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,c=g.attributes.color;
      for(let i=0;i<p.count;i++){
        P.push(p.getX(i),p.getY(i),p.getZ(i));
        N.push(n.getX(i),n.getY(i),n.getZ(i));
        Uv.push(u?u.getX(i):0,u?u.getY(i):0);
        if(c)C.push(c.getX(i),c.getY(i),c.getZ(i));else C.push(1,1,1);
      }
      const ix=g.index;
      if(ix)for(let i=0;i<ix.count;i++)I.push(ix.getX(i)+o);
      else for(let i=0;i<p.count;i++)I.push(i+o);
      o+=p.count;
    });
    const m=new T.BufferGeometry();
    m.setAttribute('position',new T.Float32BufferAttribute(P,3));
    m.setAttribute('normal',new T.Float32BufferAttribute(N,3));
    m.setAttribute('uv',new T.Float32BufferAttribute(Uv,2));
    m.setAttribute('color',new T.Float32BufferAttribute(C,3));
    m.setIndex(I);
    return m;
  }
  function tubeG(curve,seg,rad,rf,o={}){
    const P=[],Uv=[],C=[],I=[],len=curve.getLength(),pts=[],tans=[],uvr=o.uvr||[2,.4];
    for(let i=0;i<=seg;i++){pts.push(curve.getPointAt(i/seg));tans.push(curve.getTangentAt(i/seg));}
    let nr=Math.abs(tans[0].y)<.9?V(0,1,0):V(1,0,0);
    nr.sub(tans[0].clone().multiplyScalar(nr.dot(tans[0]))).normalize();
    for(let i=0;i<=seg;i++){
      if(i>0){
        const a=tans[i-1],b=tans[i],ax=a.clone().cross(b);
        if(ax.lengthSq()>1e-12){ax.normalize();nr.applyAxisAngle(ax,Math.acos(clamp(a.dot(b),-1,1)));}
        nr.sub(b.clone().multiplyScalar(nr.dot(b))).normalize();
      }
      const bn=tans[i].clone().cross(nr).normalize(),t=i/seg;
      for(let j=0;j<=rad;j++){
        const th=j/rad*6.2832,c=Math.cos(th),s=Math.sin(th),r=rf(t,th,i);
        P.push(pts[i].x+(nr.x*c+bn.x*s)*r,pts[i].y+(nr.y*c+bn.y*s)*r,pts[i].z+(nr.z*c+bn.z*s)*r);
        Uv.push(j/rad*uvr[0],t*len*uvr[1]);
        const k=o.col?o.col(t,th,pts[i]):[1,1,1];
        C.push(k[0],k[1],k[2]);
      }
    }
    for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const a=i*(rad+1)+j,b=a+rad+1;I.push(a,b,a+1,b,b+1,a+1);}
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(Uv,2));
    g.setAttribute('color',new T.Float32BufferAttribute(C,3));
    g.setIndex(I);
    return smoothN(g);
  }
  function cvTex(w,h,fn,rep){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    fn(c.getContext('2d'),w,h);
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;
    if(rep)t.repeat.set(rep[0],rep[1]);
    t.anisotropy=2;
    return t;
  }
  const softTex = cvTex(64,64,(x,w,h)=>{
    const g=x.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'rgba(255,255,255,1)');
    g.addColorStop(.2,'rgba(255,255,255,.5)');
    g.addColorStop(.55,'rgba(255,255,255,.12)');
    g.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=g;x.fillRect(0,0,w,h);
  });
  const noRay = o => { o.raycast = () => {}; return o; };

  const GLSL_NOISE = \`
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm3(vec3 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*n3(p);p*=2.03;a*=.5;}return s;}
float fbm2(vec2 p){return fbm3(vec3(p,1.7));}\`;
  const GLSL_SWAY = \`
uniform float uT,uWind;
vec3 swayOff(vec3 a,float flex,float gust){
  float t=uT;
  float g=sin(t*.62+a.x*.21+a.z*.17)*.55+sin(t*1.07+a.y*.31+a.x*.13)*.3+.2;
  vec3 d=vec3(.82,.0,.57)*(g*(.30+.3*gust));
  d+=vec3(sin(t*1.9+a.y*.8+a.z),sin(t*2.3+a.x)*.4,cos(t*1.7+a.x*1.1+a.y))*.05*(1.+gust*3.);
  return d*flex*uWind*(1.+gust*2.);}\`;

  /* ---------- Lake & Terrain analytic functions ---------- */
  const LAKE = { cx:0, cz:-2, ax:11, az:24 };
  function lakeS(x,z){
    const cx=-2.6*sstep(-6,-28,z), k=1-.34*sstep(-8,-30,z);
    const u=(x-cx)/(LAKE.ax*k), v=(z-LAKE.cz)/LAKE.az, e=Math.sqrt(u*u+v*v);
    const wob=(fbm(x*.12+4.1,1.7,z*.12,3)-.5)*.55+.07*Math.sin(z*.33+1.2);
    return (1-e+wob*.4)*7.6;
  }
  function bedDepth(x,z){
    const s=lakeS(x,z);if(s<=0)return 0;
    const d=2.6*(1-Math.exp(-s*.32)), n=(fbm(x*.25+7,3.1,z*.25,3)-.5)*.5*sstep(.3,2.5,s);
    return Math.max(0,d+n);
  }
  function terrainH(x,z){
    const s=lakeS(x,z);
    if(s>0)return -bedDepth(x,z);
    const l=-s,w=sstep(.4,5,l);
    let h=.07*l+.018*l*l;
    h=Math.min(h,3.2)+(fbm(x*.13,2.2,z*.13,3)-.5)*1.7*w;
    const far=sstep(-30,-95,z), side=sstep(15,46,Math.abs(x));
    h+=far*(5+7*fbm(x*.035,5.5,z*.035,3))*sstep(0,3,l)+side*(5+6*fbm(x*.05,9,z*.05,3))*sstep(0,3,l);
    h+=Math.pow(Math.max(0,z-16),2)*.01*sstep(0,3,l);
    return h;
  }

  /* ---------- Sky dome (supports Light afternoon & Dark golden dusk) ---------- */
  const skyUniforms = {
    uSun: { value: SUN.clone() },
    uT: U.uT,
    uTop: { value: new T.Color(.34,.52,.62) },
    uMid: { value: new T.Color(.64,.74,.73) },
    uHor: { value: new T.Color(.80,.77,.66) }
  };
  const sky = new T.Mesh(
    new T.SphereGeometry(300,32,20),
    new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: skyUniforms,
      vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: \`varying vec3 vD;uniform vec3 uSun,uTop,uMid,uHor;uniform float uT;\${GLSL_NOISE}
      void main(){float h=vD.y;
        vec3 c=mix(uHor,uMid,smoothstep(0.,.2,h));c=mix(c,uTop,smoothstep(.14,.75,h));c=mix(c,uHor,smoothstep(0.,-.1,h));
        float sd=max(dot(vD,uSun),0.);c+=vec3(1.,.72,.38)*pow(sd,5.)*.30+vec3(1.,.86,.6)*pow(sd,40.)*.5+vec3(1.,.95,.82)*pow(sd,800.)*2.5;
        vec2 uv=vD.xz/(max(h,.05)+.32)*1.1+vec2(uT*.004,0.);float cl=fbm2(uv*1.4)*smoothstep(.03,.4,h);
        c=mix(c,vec3(1.,.94,.84),smoothstep(.5,.8,cl)*.4*(1.-sd*.5));
        gl_FragColor=vec4(c,1.);}\`
    })
  );
  sky.renderOrder = -100;
  scene.add(sky);

  /* ---------- Ground terrain ---------- */
  function axisCoords(a0,a1,d0,d1,dd,grow){
    const xs=[];for(let v=d0;v<=d1+1e-6;v+=dd)xs.push(v);
    let v=d1,d=dd;while(v<a1){d*=grow;v+=d;xs.push(Math.min(v,a1));}
    v=d0;d=dd;const pre=[];while(v>a0){d*=grow;v-=d;pre.push(Math.max(v,a0));}
    return pre.reverse().concat(xs);
  }
  const GROUND_TEX = cvTex(256,256,(x,w,h)=>{
    x.fillStyle='#d8d2c4';x.fillRect(0,0,w,h);
    for(let i=0;i<1800;i++){
      const a=rr();
      x.fillStyle=a<.5?\`rgba(\${70+rr()*50|0},\${70+rr()*40|0},\${50+rr()*30|0},\${.05+rr()*.14})\`:\`rgba(\${230+rr()*25|0},\${220+rr()*30|0},\${190+rr()*30|0},\${.05+rr()*.12})\`;
      const s=.7+rr()*2.0;x.beginPath();x.ellipse(rr()*w,rr()*h,s*1.5,s,rr()*3,0,6.28);x.fill();
    }
    for(let i=0;i<180;i++){
      const c=pick(['198,106,55','221,179,108','150,63,48','190,130,60']);
      x.fillStyle=\`rgba(\${c},\${.35+rr()*.4})\`;
      x.beginPath();x.ellipse(rr()*w,rr()*h,2+rr()*3,1.2+rr()*1.8,rr()*3,0,6.28);x.fill();
    }
    x.strokeStyle='rgba(60,80,40,.35)';
    for(let i=0;i<240;i++){const px=rr()*w,py=rr()*h;x.beginPath();x.moveTo(px,py);x.lineTo(px+rnd(-2,2),py-rnd(3,7));x.stroke();}
  },[1,1]);
  const MOSAIC = [[.70,.38,.17],[.78,.62,.30],[.52,.23,.17],[.34,.40,.19],[.62,.45,.20]];
  function gColor(x,z,h,s,o){
    const n=fbm(x*.21,0,z*.21,3);
    if(s>0){
      const a=sstep(0,2.2,-h),alg=sstep(.5,.8,fbm(x*.4+3,1,z*.4,2));
      o[0]=lerp(.42,.13,a)+n*.06-alg*.07*(1-a);o[1]=lerp(.37,.19,a)+n*.05+alg*.04*(1-a);o[2]=lerp(.28,.17,a)+n*.04-alg*.03;
      return;
    }
    const l=-s,wet=1-sstep(0,1.3,l),grass=sstep(.35,.62,fbm(x*.11+9,2,z*.11,3));
    let r=lerp(.40,.33,grass),g=lerp(.37,.42,grass),b=lerp(.19,.19,grass);
    r=lerp(r,.20,wet*.8);g=lerp(g,.16,wet*.8);b=lerp(b,.11,wet*.8);
    const lit=sstep(.46,.68,fbm(x*.17+1,4,z*.17+8,3))*sstep(.4,3,l),m=MOSAIC[Math.floor(fbm(x*.3,6,z*.3,2)*MOSAIC.length*1.3)%3];
    r=lerp(r,m[0],lit*.8);g=lerp(g,m[1],lit*.8);b=lerp(b,m[2],lit*.8);
    const far=sstep(-22,-50,z)+sstep(14,40,Math.abs(x)),q=Math.floor(fbm(x*.045+2,3,z*.045,3)*5)%5,mm=MOSAIC[q];
    const f2=clamp(far,0,1)*.9;r=lerp(r,mm[0]*.85,f2);g=lerp(g,mm[1]*.85,f2);b=lerp(b,mm[2]*.85,f2);
    const dk=1-.42*sstep(14,27,z);o[0]=r*(.92+n*.16)*dk;o[1]=g*(.92+n*.16)*dk;o[2]=b*(.92+n*.16)*dk;
  }
  const CAUSTIC = \`float caustic(vec2 uv,float t){vec2 p=mod(uv*6.28318530718,6.28318530718)-250.;vec2 i=p;float c=1.;const float inten=.0075;
  for(int n=0;n<3;n++){float tt=t*(1.-(3.5/float(n+1)));i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));c+=1./length(vec2(p.x/(sin(i.x+tt)/inten),p.y/(cos(i.y+tt)/inten)));}
  c/=3.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}\`;
  let ground;
  function buildGround(){
    const xs=axisCoords(-150,150,-24,24,.68,1.15),zs=axisCoords(-180,50,-37,30,.68,1.15),nx=xs.length,nz=zs.length;
    const P=new Float32Array(nx*nz*3),Cc=new Float32Array(nx*nz*3),Uv=new Float32Array(nx*nz*2),o=[0,0,0];
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const k=j*nx+i,x=xs[i],z=zs[j],h=terrainH(x,z),s=lakeS(x,z);
      P[k*3]=x;P[k*3+1]=h;P[k*3+2]=z;gColor(x,z,h,s,o);Cc[k*3]=o[0];Cc[k*3+1]=o[1];Cc[k*3+2]=o[2];Uv[k*2]=x/9;Uv[k*2+1]=z/9;
    }
    const I=new Uint32Array((nx-1)*(nz-1)*6);let q=0;
    for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,c=a+nx,d=c+1;I[q++]=a;I[q++]=c;I[q++]=b;I[q++]=b;I[q++]=c;I[q++]=d;}
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(P,3));
    g.setAttribute('color',new T.BufferAttribute(Cc,3));
    g.setAttribute('uv',new T.BufferAttribute(Uv,2));
    g.setIndex(new T.BufferAttribute(I,1));
    g.computeVertexNormals();
    const mat=new T.MeshLambertMaterial({map:GROUND_TEX,vertexColors:true});
    mat.onBeforeCompile=sh=>{
      sh.uniforms.uT=U.uT;
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\\nvarying vec3 vWp;').replace('#include <begin_vertex>','#include <begin_vertex>\\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\\nvarying vec3 vWp;uniform float uT;\\n'+CAUSTIC)
        .replace('#include <dithering_fragment>','if(vWp.y<0.){float k=caustic(vWp.xz*.17,uT*.45);gl_FragColor.rgb*=1.+k*1.5*smoothstep(-2.2,-.05,vWp.y);}\\n#include <dithering_fragment>');
    };
    const m=new T.Mesh(g,mat);m.receiveShadow=true;m.frustumCulled=false;noRay(m);scene.add(m);return m;
  }

  /* ---------- Height-field water simulation + planar reflection/refraction ---------- */
  const WR = { x0:-15, x1:15, z0:-34, z1:27 }; WR.w = WR.x1 - WR.x0; WR.d = WR.z1 - WR.z0;
  const SIM = { nx:0, nz:0, cx:0, cz:0, h:null, hp:null, c2:null, dm:null, data:null, tex:null, acc:0, q:[], t:0 };
  const C2=.036, GAMMA=.0032, NU=.012, TS=1.2;
  let refrHide=[], reflHide=[];
  function simInit(nx){
    const nz=Math.round(nx*WR.d/WR.w);Object.assign(SIM,{nx,nz,cx:WR.w/nx,cz:WR.d/nz});const N=nx*nz;
    SIM.h=new Float32Array(N);SIM.hp=new Float32Array(N);SIM.c2=new Float32Array(N);SIM.dm=new Float32Array(N);SIM.data=new Uint8Array(N*4);SIM.q.length=0;
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const x=WR.x0+(i+.5)*SIM.cx,z=WR.z0+(j+.5)*SIM.cz,d=bedDepth(x,z),k=j*nx+i;
      SIM.c2[k]=(i<1||j<1||i>=nx-1||j>=nz-1)?0:C2*sstep(.05,1.2,d);SIM.dm[k]=1+3*(1-sstep(.05,.9,d));
    }
    for(let k=3;k<N*4;k+=4)SIM.data[k]=255;
    const t=new T.DataTexture(SIM.data,nx,nz,T.RGBAFormat,T.UnsignedByteType);
    t.minFilter=t.magFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;
    if(SIM.tex)SIM.tex.dispose();SIM.tex=t;
    if(waterMat)waterMat.uniforms.tSim.value=t;
  }
  function simStep(){
    const {nx,nz,h,hp,c2,dm}=SIM;
    for(let j=1;j<nz-1;j++){
      const o=j*nx;
      for(let i=1;i<nx-1;i++){
        const k=o+i,c=c2[k];if(c===0){hp[k]=0;continue;}
        const hc=h[k],lap=h[k-1]+h[k+1]+h[k-nx]+h[k+nx]-4*hc;
        let v=hc-hp[k];v*=1-GAMMA*dm[k];let n=hc+v+(c+NU*.25)*lap;
        if(n>.45)n=.45;else if(n<-.45)n=-.45;hp[k]=n;
      }
    }
    SIM.h=hp;SIM.hp=h;
  }
  function simDrop(x,z,amp,rad){
    const {nx,nz,cx,cz}=SIM,fi=(x-WR.x0)/cx-.5,fj=(z-WR.z0)/cz-.5,ri=rad/cx,rj=rad/cz;
    const i0=Math.max(1,Math.floor(fi-ri)),i1=Math.min(nx-2,Math.ceil(fi+ri)),j0=Math.max(1,Math.floor(fj-rj)),j1=Math.min(nz-2,Math.ceil(fj+rj));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const dx=(i-fi)*cx,dz=(j-fj)*cz,r=Math.sqrt(dx*dx+dz*dz);
      if(r<rad){const k=j*nx+i;if(SIM.c2[k]>0){const w=amp*(.5+.5*Math.cos(r/rad*Math.PI));SIM.h[k]+=w;SIM.hp[k]+=w;}}
    }
  }
  function waterTouch(x,z,k=1){simDrop(x,z,-.42*k,.65);SIM.q.push({t:.14,x,z,a:-.26*k,r:.9},{t:.3,x,z,a:-.18*k,r:1.2},{t:.5,x,z,a:.12*k,r:1.5});}
  function waterDrag(x,z,sp){simDrop(x,z,-.13*(.5+Math.min(1,sp)),.5);}
  function waterDroplet(x,z,a=.07,r=.38){simDrop(x,z,-a*1.8,r);}
  function simUpdate(dt){
    SIM.t+=dt;
    for(let i=SIM.q.length-1;i>=0;i--){const e=SIM.q[i];e.t-=dt;if(e.t<=0){simDrop(e.x,e.z,e.a,e.r);SIM.q.splice(i,1);}}
    SIM.acc+=dt;let n=0;while(SIM.acc>=1/60&&n<3){simStep();SIM.acc-=1/60;n++;}if(n===3)SIM.acc=0;
    const {nx,nz,h,data,cx,cz}=SIM,ix=1/(2*cx),iz=1/(2*cz);
    for(let j=1;j<nz-1;j++){
      const o=j*nx;
      for(let i=1;i<nx-1;i++){
        const k=o+i,q=k*4;
        data[q]=clamp(128+h[k]*320,0,255);
        data[q+1]=clamp(128-(h[k+1]-h[k-1])*ix/TS*127,0,255);
        data[q+2]=clamp(128-(h[k+nx]-h[k-nx])*iz/TS*127,0,255);
      }
    }
    SIM.tex.needsUpdate=true;
  }
  const _g={h:0,tx:0,tz:0};
  function simSample(x,z){
    const {nx,nz,cx,cz,h}=SIM,fi=clamp((x-WR.x0)/cx-.5,1,nx-2.01),fj=clamp((z-WR.z0)/cz-.5,1,nz-2.01);
    const i=Math.floor(fi),j=Math.floor(fj),u=fi-i,v=fj-j,k=j*nx+i;
    const a=h[k],b=h[k+1],c=h[k+nx],d=h[k+nx+1];
    _g.h=lerp(lerp(a,b,u),lerp(c,d,u),v);_g.tx=-(h[k+1]-h[k-1])*.5/cx;_g.tz=-(h[k+nx]-h[k-nx])*.5/cz;return _g;
  }
  function makeNormalTex(Sz=128){
    const W=[];for(let i=0;i<24;i++){const fx=Math.floor(rnd(-8,8)),fy=Math.floor(rnd(-8,8));if(!fx&&!fy){i--;continue;}const f=Math.hypot(fx,fy);W.push({fx,fy,a:1/Math.pow(f,1.35),p:rnd(0,6.28)});}
    const d=new Uint8Array(Sz*Sz*4);let mx=0;const tx=new Float32Array(Sz*Sz),ty=new Float32Array(Sz*Sz);
    for(let y=0;y<Sz;y++)for(let x=0;x<Sz;x++){
      let gx=0,gy=0;const u=x/Sz,v=y/Sz;
      for(let wi=0;wi<W.length;wi++){const w=W[wi];const c=Math.cos(6.2832*(w.fx*u+w.fy*v)+w.p)*w.a*6.2832;gx+=c*w.fx;gy+=c*w.fy;}
      tx[y*Sz+x]=gx;ty[y*Sz+x]=gy;mx+=gx*gx+gy*gy;
    }
    const rms=Math.sqrt(mx/(Sz*Sz*2)),k=.35/rms;
    for(let i=0;i<Sz*Sz;i++){d[i*4]=clamp(128-tx[i]*k*127,0,255);d[i*4+1]=clamp(128-ty[i]*k*127,0,255);d[i*4+2]=255;d[i*4+3]=255;}
    const t=new T.DataTexture(d,Sz,Sz,T.RGBAFormat,T.UnsignedByteType);
    t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;
    return t;
  }
  function makeBedTex(){
    const nx=112,nz=Math.round(112*WR.d/WR.w),d=new Uint8Array(nx*nz*4);
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const x=WR.x0+(i+.5)*WR.w/nx,z=WR.z0+(j+.5)*WR.d/nz,q=(j*nx+i)*4;
      d[q]=clamp(bedDepth(x,z)/3.2*255,0,255);d[q+1]=clamp(Math.max(0,lakeS(x,z))/4*255,0,255);d[q+2]=0;d[q+3]=255;
    }
    const t=new T.DataTexture(d,nx,nz,T.RGBAFormat,T.UnsignedByteType);
    t.minFilter=t.magFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;
    return t;
  }

  const RT = { refl:null, refr:null, on:false, rs:.32, fs:.32 };
  const mirrorCam = new T.PerspectiveCamera(), texMat = new T.Matrix4(), _v1=V(0,0,0), _v2=V(0,0,0), _v3=V(0,0,0), _szV=new T.Vector2();
  const waterMat = new T.ShaderMaterial({
    transparent:true, depthWrite:false, fog:true,
    uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, {
      tRefl:{value:null}, tRefr:{value:null}, tNormal:{value:null}, tSim:{value:null}, tBed:{value:null},
      uTex:{value:texMat}, uT:U.uT, uRect:{value:new T.Vector4(WR.x0,WR.z0,WR.w,WR.d)}, uRes:{value:new T.Vector2(390,844)},
      uSun:{value:SUN.clone()}, uSunCol:{value:new T.Vector3(1,.82,.58)}, uScat:{value:new T.Vector3(.20,.31,.28)},
      uRefr:{value:0}, uRip:{value:3.4}, uGold:{value:0}
    }]),
    vertexShader: \`uniform mat4 uTex;varying vec3 vW;varying vec4 vProj;
    #include <fog_pars_vertex>
    void main(){vW=position;vProj=uTex*vec4(position,1.);vec4 mvPosition=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
    }\`,
    fragmentShader: \`uniform sampler2D tRefl,tRefr,tNormal,tSim,tBed;uniform float uT,uRefr,uRip,uGold;uniform vec4 uRect;uniform vec2 uRes;uniform vec3 uSun,uSunCol,uScat;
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
    }\`
  });
  waterMat.uniforms.uT = U.uT;
  waterMat.uniforms.uTex.value = texMat;

  function rtResize(){
    R.getDrawingBufferSize(_szV);
    const mk = f => new T.WebGLRenderTarget(Math.max(64,Math.round(_szV.x*f)),Math.max(64,Math.round(_szV.y*f)),{minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat,depthBuffer:true,generateMipmaps:false});
    if(RT.refl)RT.refl.dispose();if(RT.refr)RT.refr.dispose();
    RT.refl=mk(RT.rs);RT.refr=mk(RT.fs);
    waterMat.uniforms.tRefl.value=RT.refl.texture;waterMat.uniforms.tRefr.value=RT.refr.texture;waterMat.uniforms.uRes.value.set(_szV.x,_szV.y);
  }
  function updateMirror(){
    cam.getWorldPosition(_v1);mirrorCam.position.set(_v1.x,-_v1.y,_v1.z);
    cam.getWorldDirection(_v2);_v2.y*=-1;_v3.copy(mirrorCam.position).add(_v2);
    mirrorCam.up.set(0,1,0).applyQuaternion(cam.quaternion);mirrorCam.up.y*=-1;mirrorCam.lookAt(_v3);
    mirrorCam.updateMatrixWorld();mirrorCam.projectionMatrix.copy(cam.projectionMatrix);mirrorCam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    texMat.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
  }
  let waterMesh;
  function buildWater(){
    waterMat.uniforms.tNormal.value=makeNormalTex(128);waterMat.uniforms.tBed.value=makeBedTex();simInit(64);
    const g=new T.PlaneGeometry(WR.w,WR.d,1,1);g.rotateX(-Math.PI/2);g.translate((WR.x0+WR.x1)/2,0,(WR.z0+WR.z1)/2);
    waterMesh=new T.Mesh(g,waterMat);waterMesh.renderOrder=5;waterMesh.frustumCulled=false;noRay(waterMesh);
    scene.add(waterMesh);reflHide.push(waterMesh);refrHide.push(waterMesh);rtResize();
  }

  const planeUp=new T.Plane(V(0,1,0),.02), planeDn=new T.Plane(V(0,-1,0),0), dimCol=new T.Color(.12,.20,.19);
  function renderWorld(shadowFlag, frameId){
    if(shadowFlag && sun.castShadow)R.shadowMap.needsUpdate=true;
    const reflectionInterval=S.q===1?3:2;
    const refractionInterval=S.q===1?4:3;
    const updateReflection=frameId==null||frameId===1||frameId%reflectionInterval===0;
    const updateRefraction=RT.on&&(frameId==null||frameId===1||frameId%refractionInterval===0);
    if(updateReflection){
      updateMirror();
      for(let i=0;i<reflHide.length;i++)reflHide[i].visible=false;
      sky.position.copy(mirrorCam.position);
      R.clippingPlanes=[planeUp];R.setRenderTarget(RT.refl);R.setClearColor(FOGC,1);R.clear();R.render(scene,mirrorCam);
      for(let i=0;i<reflHide.length;i++)reflHide[i].visible=true;
      sky.position.copy(cam.position);
    }
    if(updateRefraction){
      const prev=[];for(let i=0;i<refrHide.length;i++){prev.push(refrHide[i].visible);refrHide[i].visible=false;}
      sky.visible=false;
      R.clippingPlanes=[planeDn];R.setRenderTarget(RT.refr);R.setClearColor(dimCol,1);R.clear();R.render(scene,cam);
      for(let i=0;i<refrHide.length;i++)refrHide[i].visible=prev[i];
      sky.visible=true;
    }
    R.clippingPlanes=[];R.setRenderTarget(null);R.setClearColor(FOGC,1);
    R.render(scene,cam);
  }

  /* ---------- Maple Trees ---------- */
  function leafGeo(){
    const out=mapleOutline(),cy=MAPLE_CY,P=[],Sh=[],I=[];
    P.push(0,cy,.05);Sh.push(.7);
    out.forEach(q=>{const r=Math.hypot(q[0],q[1]-cy);P.push(q[0],q[1],.12*Math.abs(q[0])-.07*r*r);Sh.push(.78+.5*clamp((r-.15)/.5,0,1));});
    const n=out.length;for(let i=1;i<n;i++)I.push(0,i+1,i);I.push(0,1,n);
    P.push(-.012,0,0,.012,0,0);Sh.push(.55,.55);const a=n+1,b=n+2;I.push(a,b,n,a,n,1);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aShade',new T.Float32BufferAttribute(Sh,1));g.setIndex(I);g.computeVertexNormals();return g;
  }
  const LEAF_G = leafGeo();
  const leafMaterials = [];
  function leafMat(o={}){
    const u=T.UniformsUtils.merge([T.UniformsLib.fog,{
      uGust:{value:0},uWindOn:{value:o.wind?1:0},uSunDir:{value:SUN.clone()},
      uSunCol:{value:new T.Vector3(SUNCOL.r*1.5,SUNCOL.g*1.5,SUNCOL.b*1.5)},
      uSky:{value:new T.Vector3(SKYC.r,SKYC.g,SKYC.b)},
      uGnd:{value:new T.Vector3(GNDC.r*1.5,GNDC.g*1.5,GNDC.b*1.5)},
      uTr:{value:o.tr!=null?o.tr:1},uBright:{value:o.bright||1}
    }]);
    u.uT=U.uT;u.uWind=U.uWind;if(o.gust)u.uGust=o.gust;
    const mat = new T.ShaderMaterial({
      uniforms:u, fog:true, side:T.DoubleSide,
      vertexShader:\`attribute vec3 aCol;attribute vec4 aAnc;attribute float aPh,aAO,aShade;uniform float uGust,uWindOn;varying vec3 vCol,vN,vWp;varying float vAO;
      #include <fog_pars_vertex>
      \${GLSL_SWAY}
      void main(){vec3 lp=position;
        float fl=sin(uT*(2.1+aPh*1.7)+aPh*40.)*(.05+.12*uGust)*uWindOn;lp.z+=fl*abs(lp.x)*2.2+fl*lp.y*.4;
        vec4 lw=instanceMatrix*vec4(lp,1.);vec3 nl=mat3(instanceMatrix)*normal;
        lw.xyz+=swayOff(aAnc.xyz,aAnc.w,uGust)*uWindOn;
        vec4 wp=modelMatrix*lw;vWp=wp.xyz;vN=normalize(mat3(modelMatrix)*nl);vCol=aCol*(.8+.32*aShade);vAO=aAO;
        vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
    }\`,
      fragmentShader:\`uniform vec3 uSunDir,uSunCol,uSky,uGnd;uniform float uTr,uBright;varying vec3 vCol,vN,vWp;varying float vAO;
      #include <fog_pars_fragment>
      void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;
        float nl=dot(N,uSunDir),dif=max(nl,0.),back=max(-nl,0.);vec3 V=normalize(cameraPosition-vWp);
        float sv=pow(max(dot(-V,uSunDir),0.),3.);vec3 amb=mix(uGnd,uSky,N.y*.5+.5);
        vec3 c=vCol*(amb*.8+uSunCol*dif*.85)*vAO;c+=vCol*vCol*uSunCol*back*(.45+.9*sv)*uTr*vAO*1.1;c*=uBright;
        gl_FragColor=vec4(c,1.);
        #include <fog_fragment>
    }\`
    });
    leafMaterials.push(mat);
    return mat;
  }
  const LEAF_PALS = {
    red:[[0x963F30,.45],[0xB24A31,.2],[0xC66A37,.2],[0x7E2F26,.15]],
    orange:[[0xC66A37,.45],[0xD9822F,.2],[0xDDB36C,.15],[0x963F30,.2]],
    gold:[[0xDDB36C,.4],[0xE6C25A,.2],[0xC66A37,.25],[0x9FAA4E,.15]]
  };
  const _lc = new T.Color();
  function leafColor(pal,out){
    let r=rr(),c=pal[pal.length-1][0];
    for(const[p,w]of pal){if(r<w){c=p;break;}r-=w;}
    _lc.setHex(c);const k=rnd(.88,1.12);
    out.setRGB(_lc.r*k,_lc.g*k*rnd(.95,1.05),_lc.b*k);
  }
  const BARK_TEX = cvTex(128,256,(x,w,h)=>{
    x.fillStyle='#8a7766';x.fillRect(0,0,w,h);
    for(let i=0;i<420;i++){const g=60+rr()*110|0;x.fillStyle=\`rgba(\${g},\${g*.88|0},\${g*.76|0},\${.1+rr()*.3})\`;x.fillRect(rr()*w,rr()*h,1+rr()*2.5,5+rr()*24);}
    for(let i=0;i<36;i++){x.fillStyle=\`rgba(\${120+rr()*40|0},\${130+rr()*30|0},\${90+rr()*30|0},\${.12+rr()*.18})\`;x.beginPath();x.ellipse(rr()*w,rr()*h,2+rr()*6,1.5+rr()*4,rr()*3,0,6.28);x.fill();}
  },[1,1]);
  const treeHits=[], trees=[];
  function barkMat(gust){
    const m=new T.MeshStandardMaterial({map:BARK_TEX,vertexColors:true,roughness:.95,metalness:0});
    m.onBeforeCompile=sh=>{
      sh.uniforms.uT=U.uT;sh.uniforms.uWind=U.uWind;sh.uniforms.uGust=gust;
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\\nattribute float aS;uniform float uGust;'+GLSL_SWAY).replace('#include <begin_vertex>','#include <begin_vertex>\\ntransformed+=swayOff(position,aS,uGust);');
    };
    return m;
  }
  const rotTo = (tan,ang,az) => {
    const ref=Math.abs(tan.y)<.9?UPV:V(1,0,0),b1=ref.clone().cross(tan).normalize(),b2=tan.clone().cross(b1);
    return tan.clone().multiplyScalar(Math.cos(ang)).add(b1.multiplyScalar(Math.cos(az)*Math.sin(ang))).add(b2.multiplyScalar(Math.sin(az)*Math.sin(ang))).normalize();
  };
  function buildMaple(o){
    const H=o.H,size=o.leaf||.62,gust={value:0},g=new T.Group(),lean=V(o.lean[0],0,o.lean[1]).normalize();
    const gy=terrainH(o.x,o.z);g.position.set(o.x,gy,o.z);
    const barks=[],twigs=[],crownC=V(lean.x*H*.24,H*.74,lean.z*H*.24),crownR=H*.56,R0=H*.052;
    const flexAt=p=>{const hh=clamp(p.y/H,0,1),rad=Math.hypot(p.x-crownC.x,p.z-crownC.z)/crownR;return clamp(Math.pow(hh,1.4)*(.18+.82*clamp(rad,0,1)),0,1);};
    const barkCol=lv=>(t,th,p)=>{
      const n=vn(p.x*2.2,p.y*2.2,p.z*2.2),k=lv===0?.42:.56,low=1-sstep(.02*H,.16*H,p.y),moss=low*sstep(.35,.7,vn(th*1.3+p.x,p.y*1.5,p.z))*(lv===0?1:0);
      return[lerp(k*(.8+.4*n),.36,moss),lerp(k*.84*(.8+.4*n),.47,moss),lerp(k*.72*(.8+.4*n),.23,moss)];
    };
    const NS=[8,5,4,3,3],NR=[9,6,5,4,3],CH=[6,4,3,3,0],LR=[0,.52,.62,.62,.66];
    function grow(p0,dir,len,r0,lv){
      const n=NS[lv],pts=[p0.clone()],d=dir.clone(),p=p0.clone(),j=.10+.045*lv;
      for(let i=1;i<=n;i++){
        d.x+=rnd(-j,j);d.z+=rnd(-j,j);d.y+=rnd(-j,j)*.5;
        if(lv===0)d.addScaledVector(lean,.04);else if(lv===1)d.y+=.035;else d.y-=.03*lv*(i/n);
        d.normalize();p.addScaledVector(d,len/n);pts.push(p.clone());
      }
      const curve=new T.CatmullRomCurve3(pts);curve.arcLengthDivisions=20;const r1=r0*(lv===0?.62:lv===1?.4:.32);
      barks.push(tubeG(curve,n+1,NR[lv],(t,th)=>lerp(r0,r1,Math.pow(t,.9))*(1+(lv===0?.05*Math.sin(th*5+t*9):0)),{col:barkCol(lv),uvr:[2,.5]}));
      if(lv>=3)twigs.push({curve,len});
      const cnt=CH[lv];let az=rnd(0,6.28);
      for(let k=0;k<cnt;k++){
        const t=lv===0?lerp(.58,1,(k+rnd(0,.7))/cnt):lerp(.28,.94,(k+rnd(0,.8))/cnt);
        const pp=curve.getPointAt(t),tan=curve.getTangentAt(t);az+=2.4+rnd(-.5,.5);
        const ang=lv===0?rnd(.66,1.08):rnd(.56,1.0);let cd=rotTo(tan,ang,az);
        if(lv===0){cd.addScaledVector(lean,.5);}cd.y+=lv===0?.12:.14;cd.normalize();
        const cl=lv===0?H*.5*rnd(.86,1.12)*(1-.12*(1-t)):len*(LR[lv+1]+rnd(-.06,.06))*(1-.25*t);
        grow(pp,cd,cl,r0*(lv===0?.5:.55)*(1-.25*t),lv+1);
      }
      if(lv===0){const t0=curve.getPointAt(1);grow(t0,V(lean.x*.25,1,lean.z*.25).normalize(),H*.36,r1*.7,1);}
    }
    grow(V(0,-.4,0),V(lean.x*.12,1,lean.z*.12).normalize(),H*.5,R0,0);
    for(let i=0;i<5;i++){
      const a=i*1.26+rnd(-.3,.3),dx=Math.cos(a),dz=Math.sin(a),L=H*rnd(.11,.18);
      const c=new T.CatmullRomCurve3([V(dx*R0*.3,.55,dz*R0*.3),V(dx*R0*1.2,.18,dz*R0*1.2),V(dx*(R0+L*.6),-.05,dz*(R0+L*.6)),V(dx*(R0+L),-.35,dz*(R0+L))]);
      c.arcLengthDivisions=14;
      barks.push(tubeG(c,5,5,t=>lerp(R0*.42,R0*.07,t),{col:barkCol(0),uvr:[1,.5]}));
    }
    const bg=mergeG(barks);const flex=new Float32Array(bg.attributes.position.count),bp=bg.attributes.position;
    for(let i=0;i<flex.length;i++)flex[i]=flexAt(V(bp.getX(i),bp.getY(i),bp.getZ(i)));
    bg.setAttribute('aS',new T.BufferAttribute(flex,1));
    const bm=new T.Mesh(bg,barkMat(gust));bm.castShadow=true;bm.receiveShadow=true;bm.frustumCulled=false;noRay(bm);g.add(bm);

    let L=0;twigs.forEach(t=>L+=t.len);
    const N=o.leafN,mats=[],cols=[],anc=[],ph=[],ao=[],ancW=[],tmpM=new T.Matrix4(),col=new T.Color(),pal=LEAF_PALS[o.pal];
    const px=V(0,0,0),dd=V(0,0,0),nn=V(0,0,0),xx=V(0,0,0);
    twigs.forEach(t=>{
      const cnt=Math.max(2,Math.round(N*t.len/L));
      for(let k=0;k<cnt;k++){
        const u=lerp(.2,1,Math.pow(rr(),.75));t.curve.getPointAt(u,px);const tan=t.curve.getTangentAt(u);
        const out=V(px.x-crownC.x,px.y-crownC.y,px.z-crownC.z);const od=out.length();out.normalize();
        dd.copy(tan).multiplyScalar(.5).addScaledVector(out,.42).add(V(rnd(-.5,.5),rnd(-.4,.4),rnd(-.5,.5))).y-=.1;dd.normalize();
        nn.set(rnd(-.45,.45),.85,rnd(-.45,.45));nn.addScaledVector(dd,-nn.dot(dd));if(nn.lengthSq()<.01)nn.set(0,1,0);nn.normalize();
        xx.copy(dd).cross(nn).normalize();const s=size*rnd(.8,1.28);
        tmpM.makeBasis(xx,dd,nn);tmpM.scale(V(s,s,s));tmpM.setPosition(px);mats.push(tmpM.clone());
        leafColor(pal,col);cols.push(col.r,col.g,col.b);const a=px.clone();anc.push(a);ancW.push(a.x,a.y,a.z,flexAt(a));ph.push(rr());
        ao.push(clamp(.5+.5*Math.pow(clamp(od/crownR,0,1.2),.8)+(px.y/H-.55)*.28+rnd(-.05,.05),.45,1.08));
      }
    });
    const NL=mats.length,idx=[...Array(NL).keys()].sort(()=>rr()-.5),geo=LEAF_G.clone();
    const aC=new Float32Array(NL*3),aA=new Float32Array(NL*4),aP=new Float32Array(NL),aO=new Float32Array(NL);
    const lm=new T.InstancedMesh(geo,leafMat({wind:true,gust}),NL);
    idx.forEach((s,i)=>{lm.setMatrixAt(i,mats[s]);aC.set(cols.slice(s*3,s*3+3),i*3);aA.set(ancW.slice(s*4,s*4+4),i*4);aP[i]=ph[s];aO[i]=ao[s];});
    geo.setAttribute('aCol',new T.InstancedBufferAttribute(aC,3));geo.setAttribute('aAnc',new T.InstancedBufferAttribute(aA,4));
    geo.setAttribute('aPh',new T.InstancedBufferAttribute(aP,1));geo.setAttribute('aAO',new T.InstancedBufferAttribute(aO,1));
    lm.castShadow=!!o.shadow;lm.frustumCulled=false;lm.userData.full=NL;noRay(lm);g.add(lm);
    scene.add(g);g.updateMatrixWorld(true);
    const worldAnch=idx.map(s=>anc[s].clone().applyMatrix4(g.matrixWorld));
    const tr={group:g,leaves:lm,gust,anchors:worldAnch,crownC:crownC.clone().add(g.position),crownR,H,shake:0,x:o.x,z:o.z};
    if(o.hit!==false){
      const h=new T.Mesh(new T.SphereGeometry(crownR*.82,8,6),new T.MeshBasicMaterial({visible:false}));
      h.position.copy(tr.crownC);h.userData.tree=tr;scene.add(h);treeHits.push(h);
      const h2=new T.Mesh(new T.CylinderGeometry(R0*1.6,R0*2.2,H*.6,6),new T.MeshBasicMaterial({visible:false}));
      h2.position.set(o.x,gy+H*.3,o.z);h2.userData.tree=tr;scene.add(h2);treeHits.push(h2);
    }
    trees.push(tr);return tr;
  }

  /* ---------- Life: trees, falling/floating leaves, rocks, grass, koi, sunbeams ---------- */
  const TREE_DEFS=[
    {x:-11.8,z:8,H:11,lean:[1,-.1],pal:'red',leafN:1350,leaf:.66,shadow:true},
    {x:11.6,z:4,H:10.5,lean:[-1,-.1],pal:'orange',leafN:1350,leaf:.66,shadow:true},
    {x:-12.8,z:-8,H:11.5,lean:[1,.1],pal:'gold',leafN:1250,leaf:.66,shadow:true},
    {x:11.8,z:-13,H:11,lean:[-1,.1],pal:'red',leafN:1250,leaf:.66,shadow:true}
  ];
  const FAR_TREES=[
    {x:-9.5,z:-22,H:8.5,lean:[1,0],pal:'orange',leafN:360,leaf:.8},{x:8,z:-24,H:9,lean:[-1,0],pal:'gold',leafN:360,leaf:.8},
    {x:-15,z:-19,H:9.5,lean:[1,0],pal:'red',leafN:360,leaf:.8},{x:15,z:-20,H:9.5,lean:[-1,0],pal:'orange',leafN:360,leaf:.8},
    {x:-3,z:-32,H:8,lean:[0,1],pal:'gold',leafN:320,leaf:.8},{x:5,z:-34,H:8.5,lean:[0,1],pal:'red',leafN:320,leaf:.8}
  ];
  const canopy=[];
  let dynFall,dynFloat,glowSp=[],sparkP,sparkD=[],rays=[],motes,moteD=[],koi=[],rocks=[],grassMesh,reedMesh,litterMesh;
  const falls=[],floats=[],queued=[];
  let spawnT=0,leavesOn=S.leaves,koiOn=S.koi,memCount=0,goalT=-1;
  const Q0=new T.Quaternion().setFromAxisAngle(V(1,0,0),-Math.PI/2);
  const _qa=new T.Quaternion(),_qb=new T.Quaternion(),_qc=new T.Quaternion(),_M=new T.Matrix4(),_P=V(0,0,0),_Sc=V(1,1,1),_ax=V(0,0,0);
  const ZERO_M=new T.Matrix4().makeScale(0,0,0);

  function makeDyn(n){
    const geo=LEAF_G.clone(),aC=new Float32Array(n*3).fill(1),aA=new Float32Array(n*4),aP=new Float32Array(n),aO=new Float32Array(n).fill(1);
    for(let i=0;i<n;i++)aP[i]=rr();
    geo.setAttribute('aCol',new T.InstancedBufferAttribute(aC,3));geo.setAttribute('aAnc',new T.InstancedBufferAttribute(aA,4));
    geo.setAttribute('aPh',new T.InstancedBufferAttribute(aP,1));geo.setAttribute('aAO',new T.InstancedBufferAttribute(aO,1));
    const m=new T.InstancedMesh(geo,leafMat({wind:false,bright:1.08}),n);
    m.frustumCulled=false;noRay(m);m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for(let i=0;i<n;i++)m.setMatrixAt(i,ZERO_M);
    scene.add(m);m.userData.col=geo.attributes.aCol;m.userData.free=[...Array(n).keys()];return m;
  }
  function setCol(m,i,hex){_lc.setHex(hex);const a=m.userData.col;a.setXYZ(i,_lc.r,_lc.g,_lc.b);a.needsUpdate=true;}
  function canopyPick(nearX){
    let best=null;
    for(let k=0;k<14;k++){
      const a=canopy[Math.floor(rr()*canopy.length)];if(!a)continue;
      if(nearX!=null){if(!best||Math.abs(a.x-nearX)<Math.abs(best.x-nearX))best=a;}
      else if(lakeS(a.x,a.z)>1.2)return a;
    }
    return best||canopy[0]||V(0,8,0);
  }
  function palHex(tree){const pal=LEAF_PALS[tree||pick(['red','orange','gold'])];let r=rr();for(const[p,w]of pal){if(r<w)return p;r-=w;}return pal[0][0];}
  function spawnFall(o={}){
    const m=dynFall;if(!m||!m.userData.free.length)return null;const i=m.userData.free.pop(),a=o.at||canopyPick(o.nearX);
    const f={i,x:a.x+rnd(-.5,.5),y:a.y+rnd(-.3,.3),z:a.z+rnd(-.5,.5),vt:rnd(.8,1.3),ph:rnd(0,6.28),om:rnd(1.5,2.4),A:rnd(.35,.9),ax:rnd(0,6.28),yaw:rnd(0,6.28),spin:rnd(-1.1,1.1),size:(o.size||rnd(.55,.82)),t:0,mode:0,glow:!!o.glow,life:o.life||rnd(70,120),hex:o.hex||palHex(),big:o.big||1};
    setCol(m,i,f.hex);falls.push(f);return f;
  }
  function landOnWater(f){
    const j=dynFloat.userData.free.pop();if(j==null)return;
    const g={i:j,x:f.x,z:f.z,yaw:f.yaw,vyaw:rnd(-.4,.4),vx:0,vz:0,size:f.size,age:0,life:f.life,glow:f.glow,sp:-1,hex:f.hex,tx:0,tz:0};
    setCol(dynFloat,j,f.hex);floats.push(g);
    if(f.glow){const k=glowSp.findIndex(s=>!s.userData.used);if(k>=0){g.sp=k;glowSp[k].userData.used=true;}}
    (f.glow||f.big>1)?waterTouch(f.x,f.z,.55):waterDroplet(f.x,f.z,.075+.04*rr(),.42);
  }
  function leafPose(m,i,x,y,z,qd,s){_P.set(x,y,z);_Sc.set(s,s,s);_M.compose(_P,qd,_Sc);m.setMatrixAt(i,_M);}
  function updateLeaves(t,dt){
    const wx=.38*(1+.4*Math.sin(t*.27)),wz=-.12;
    for(let k=falls.length-1;k>=0;k--){
      const f=falls[k];f.t+=dt;
      if(f.mode===0){
        const s=Math.sin(f.om*f.t+f.ph),c=Math.cos(f.om*f.t+f.ph);
        f.x+=(wx+Math.cos(f.ax)*f.A*c)*dt;f.z+=(wz+Math.sin(f.ax)*f.A*c)*dt;f.y-=f.vt*(.72+.38*Math.abs(s))*dt;f.yaw+=f.spin*dt;
        _qa.setFromAxisAngle(UPV,f.yaw);_ax.set(Math.cos(f.ax+1.5708),0,Math.sin(f.ax+1.5708));_qb.setFromAxisAngle(_ax,.8*s);
        _ax.set(Math.cos(f.ax),0,Math.sin(f.ax));_qc.setFromAxisAngle(_ax,.4*Math.sin(f.om*f.t*1.7+f.ph));
        _qa.multiply(_qb).multiply(_qc).multiply(Q0);leafPose(dynFall,f.i,f.x,f.y,f.z,_qa,f.size*f.big);
        const th=terrainH(f.x,f.z);
        if(f.y<=Math.max(th,0)+.03){
          if(th<-.1){landOnWater(f);dynFall.setMatrixAt(f.i,ZERO_M);dynFall.userData.free.push(f.i);falls.splice(k,1);}
          else{f.mode=1;f.y=th+.03;f.rt=0;f.qy=f.yaw;}
        }
      }else{
        f.rt+=dt;const th=terrainH(f.x,f.z);_qa.setFromAxisAngle(UPV,f.qy).multiply(Q0);
        leafPose(dynFall,f.i,f.x,th+.03,f.z,_qa,f.size*f.big*(1-sstep(5,7,f.rt)));
        if(f.rt>7){dynFall.setMatrixAt(f.i,ZERO_M);dynFall.userData.free.push(f.i);falls.splice(k,1);}
      }
    }
    dynFall.instanceMatrix.needsUpdate=true;
    for(let k=floats.length-1;k>=0;k--){
      const g=floats[k];g.age+=dt;const sm=simSample(g.x,g.z),d=bedDepth(g.x,g.z);
      const fx=.05*Math.sin(g.z*.17+t*.07)+.03*Math.sin(g.x*.3+t*.11),fz=.1+.04*Math.sin(g.x*.2+t*.05);
      g.vx+=(fx+sm.tx*1.8-g.vx)*Math.min(1,dt*1.2);g.vz+=(fz+sm.tz*1.8-g.vz)*Math.min(1,dt*1.2);
      let beach=0;if(d<.16){beach=1-d/.16;g.vx*=1-beach*.9*dt*4;g.vz*=1-beach*.9*dt*4;}
      g.x+=g.vx*dt;g.z+=g.vz*dt;g.vyaw+=(sm.tx*.9-sm.tz*.6)*dt;g.vyaw*=1-dt*.7;g.yaw+=(g.vyaw+.05*Math.sin(t*.2+g.i))*dt;
      g.tx=sm.tx;g.tz=sm.tz;_ax.set(sm.tx*1.3,1,sm.tz*1.3).normalize();_qb.setFromUnitVectors(UPV,_ax);_qa.setFromAxisAngle(UPV,g.yaw).multiply(Q0);_qb.multiply(_qa);
      const fade=sstep(0,.8,g.age)*(1-sstep(g.life-4,g.life,g.age))*(1-sstep(.3,1,beach*(g.age>3?1:0)*Math.min(1,(g.age-3)/6)));
      leafPose(dynFloat,g.i,g.x,.028+sm.h*.9,g.z,_qb,g.size*fade);
      if(g.sp>=0){const s=glowSp[g.sp];s.position.set(g.x,.3,g.z);s.material.opacity=.55*fade*(.8+.2*Math.sin(t*2+g.i));s.scale.setScalar(2.4*fade+.01);}
      if(g.age>=g.life||(beach>.9&&g.age>9)){dynFloat.setMatrixAt(g.i,ZERO_M);dynFloat.userData.free.push(g.i);if(g.sp>=0){glowSp[g.sp].userData.used=false;glowSp[g.sp].material.opacity=0;}floats.splice(k,1);}
    }
    dynFloat.instanceMatrix.needsUpdate=true;
    spawnT-=dt;if(leavesOn&&spawnT<=0&&falls.length<40){spawnFall();spawnT=rnd(.55,1.5);}
    for(let k=queued.length-1;k>=0;k--){queued[k].t-=dt;if(queued[k].t<=0){const q=queued.splice(k,1)[0];spawnFall(q.o);}}
  }

  function rockGeo(seedv){
    const g=new T.IcosahedronGeometry(1,3),p=g.attributes.position,C=[];
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),l=Math.hypot(x,y,z),nx=x/l,ny=y/l,nz=z/l;
      const d=1+.3*(fbm(nx*1.6+seedv,ny*1.6,nz*1.6+seedv,3)-.5)+.16*(Math.abs(fbm(nx*5+seedv,ny*5,nz*5,3)-.5)-.12);
      const sx=1.15,sy=ny<0?.3:.72,sz=.95;p.setXYZ(i,nx*d*sx,ny*d*sy,nz*d*sz);
      const n=fbm(nx*3+seedv,ny*3,nz*3,3),top=sstep(.4,.8,ny+(n-.5)*.6)*sstep(.3,.58,fbm(nx*3.2+seedv*2,ny*3.2,nz*3.2,3)),mo=fbm(nx*7+seedv,ny*7,nz*7,2);
      const st=.34+.24*n,mr=lerp(.27,.37,mo),mg=lerp(.34,.44,mo),mb=lerp(.17,.22,mo),wet=1-sstep(-.4,.15,ny);
      C.push(lerp(st*.98,mr,top)*(1-.3*wet),lerp(st*.95,mg,top)*(1-.28*wet),lerp(st*.88,mb,top)*(1-.25*wet));
    }
    g.setAttribute('color',new T.Float32BufferAttribute(C,3));return smoothN(g);
  }
  function buildRocks(){
    const geos=[rockGeo(1.3),rockGeo(5.1),rockGeo(9.7),rockGeo(14.2)],mat=new T.MeshLambertMaterial({vertexColors:true}),n=24;let tries=0;
    while(rocks.length<n&&tries++<800){
      const x=rnd(-17,17),z=rnd(-30,26),s=lakeS(x,z);if(s<-1.4||s>2.1||z>12)continue;
      if(TREE_DEFS.some(d=>Math.hypot(d.x-x,d.z-z)<1.6))continue;
      const big=rr()<.2,sz=big?rnd(.9,1.5):rnd(.28,.8),m=new T.Mesh(pick(geos),mat);
      m.scale.set(sz*rnd(.9,1.3),sz*rnd(.7,1),sz*rnd(.9,1.2));m.rotation.y=rnd(0,6.28);
      m.position.set(x,terrainH(x,z)+sz*.08,z);m.castShadow=true;m.receiveShadow=true;noRay(m);scene.add(m);rocks.push(m);
    }
  }

  const grassMat = new T.ShaderMaterial({
    fog:true, side:T.DoubleSide,
    uniforms: Object.assign(T.UniformsUtils.merge([T.UniformsLib.fog,{
      uSunDir:{value:SUN.clone()},uSunCol:{value:new T.Vector3(SUNCOL.r*1.4,SUNCOL.g*1.4,SUNCOL.b*1.4)},
      uSky:{value:new T.Vector3(SKYC.r,SKYC.g,SKYC.b)},uGnd:{value:new T.Vector3(GNDC.r,GNDC.g,GNDC.b)}
    }]),{uT:U.uT,uWind:U.uWind}),
    vertexShader:\`attribute vec3 aOff,aTint;attribute vec4 aPar;uniform float uT,uWind;varying vec3 vC;varying float vT;
    #include <fog_pars_vertex>
    void main(){float t=position.y,h=aPar.x;float x=position.x*aPar.y*(1.-.85*t*t);float cy=cos(aPar.z),sy=sin(aPar.z);
      float sw=(sin(uT*1.4+aPar.w+aOff.x*.4+aOff.z*.3)*.12+sin(uT*.6+aOff.x*.2)*.1)*uWind;float b=t*t*h*(.3+sw);
      vec3 wp=aOff+vec3(cy*x+sy*b,t*h*(1.-.08*t*t),-sy*x+cy*b);vC=mix(aTint*.5,aTint*1.1,t);vT=t;
      vec4 mvPosition=viewMatrix*vec4(wp,1.);gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }\`,
    fragmentShader:\`uniform vec3 uSunDir,uSunCol,uSky,uGnd;varying vec3 vC;varying float vT;
    #include <fog_pars_fragment>
    void main(){vec3 c=vC*(mix(uGnd,uSky,.7)*.75+uSunCol*.42)+vC*uSunCol*.25*vT;gl_FragColor=vec4(c,1.);
    #include <fog_fragment>
    }\`
  });
  function bladeGeo(){const g=new T.PlaneGeometry(1,1,1,3);g.translate(0,.5,0);return g;}
  function buildGrass(n,reedN){
    const mk=(N,pickFn,hmin,hmax,wid,tints)=>{
      const geo=bladeGeo(),aO=new Float32Array(N*3),aP=new Float32Array(N*4),aT=new Float32Array(N*3);let c=0,tr=0;
      while(c<N&&tr++<N*30){
        const r=pickFn();if(!r)continue;const [x,z]=r,y=terrainH(x,z);
        aO[c*3]=x;aO[c*3+1]=y-.03;aO[c*3+2]=z;
        aP[c*4]=rnd(hmin,hmax);aP[c*4+1]=wid*rnd(.8,1.3);aP[c*4+2]=rnd(0,6.28);aP[c*4+3]=rnd(0,6.28);
        const t=pick(tints);aT[c*3]=t[0]*rnd(.85,1.1);aT[c*3+1]=t[1]*rnd(.85,1.1);aT[c*3+2]=t[2]*rnd(.85,1.1);c++;
      }
      geo.setAttribute('aOff',new T.InstancedBufferAttribute(aO,3));geo.setAttribute('aPar',new T.InstancedBufferAttribute(aP,4));geo.setAttribute('aTint',new T.InstancedBufferAttribute(aT,3));
      const m=new T.InstancedMesh(geo,grassMat,c);m.frustumCulled=false;noRay(m);m.userData.full=c;scene.add(m);return m;
    };
    grassMesh=mk(n,()=>{const x=rnd(-26,26),z=rnd(-34,34),s=lakeS(x,z);if(s>-.15||s<-9||rr()>1-sstep(0,8,-s))return null;if(TREE_DEFS.some(d=>Math.hypot(d.x-x,d.z-z)<1.1))return null;return[x,z];},.28,.62,.1,
      [[.42,.5,.2],[.5,.48,.2],[.36,.46,.22],[.58,.42,.17],[.45,.44,.18]]);
    const cl=[];for(let i=0;i<14;i++){let x,z,s;do{x=rnd(-15,15);z=rnd(-30,26);s=lakeS(x,z);}while(s<-.3||s>.7);cl.push([x,z]);}
    reedMesh=mk(reedN,()=>{const c=pick(cl),a=rnd(0,6.28),r=Math.sqrt(rr())*1.3,x=c[0]+Math.cos(a)*r,z=c[1]+Math.sin(a)*r;if(bedDepth(x,z)>.55)return null;return[x,z];},1.1,2.3,.09,
      [[.55,.5,.25],[.6,.52,.24],[.46,.44,.22]]);
  }
  function buildLitter(n){
    const geo=LEAF_G.clone(),aC=new Float32Array(n*3),aA=new Float32Array(n*4),aP=new Float32Array(n),aO=new Float32Array(n).fill(.9);
    let c=0,tr=0;const m=new T.InstancedMesh(geo,leafMat({wind:false,bright:.95}),n),col=new T.Color();
    while(c<n&&tr++<n*25){
      const x=rnd(-26,26),z=rnd(-34,34),s=lakeS(x,z);if(s>-.3)continue;const l=-s;if(rr()>Math.exp(-l*.07))continue;
      const y=terrainH(x,z)+.035,sz=rnd(.4,.75);_qa.setFromAxisAngle(UPV,rnd(0,6.28));_qb.setFromEuler(new T.Euler(rnd(-.15,.15),0,rnd(-.15,.15)));_qa.multiply(_qb).multiply(Q0);
      _P.set(x,y,z);_Sc.set(sz,sz,sz);_M.compose(_P,_qa,_Sc);m.setMatrixAt(c,_M);
      leafColor(LEAF_PALS[pick(['red','orange','gold','gold'])],col);aC[c*3]=col.r;aC[c*3+1]=col.g;aC[c*3+2]=col.b;aP[c]=rr();c++;
    }
    geo.setAttribute('aCol',new T.InstancedBufferAttribute(aC,3));geo.setAttribute('aAnc',new T.InstancedBufferAttribute(aA,4));
    geo.setAttribute('aPh',new T.InstancedBufferAttribute(aP,1));geo.setAttribute('aAO',new T.InstancedBufferAttribute(aO,1));
    m.count=c;m.frustumCulled=false;noRay(m);m.userData.full=c;scene.add(m);litterMesh=m;
  }

  /* ---------- Koi Fish ---------- */
  const KOI_PAT=[{base:[.95,.9,.8],pa:[.80,.40,.20],pb:[.60,.25,.19],th:.47},{base:[.93,.88,.78],pa:[.82,.44,.2],pb:[.55,.22,.16],th:.45},{base:[.86,.68,.38],pa:[.92,.78,.46],pb:[.78,.42,.2],th:.5}];
  const KOI_VS=\`attribute float aU,aAl;attribute vec3 color;uniform float uPh,uAmp;varying vec3 vC,vN;varying float vA;
  #include <fog_pars_vertex>
  void main(){vec3 p=position;float u=aU;float w=sin(uPh-u*5.2);p.x+=w*uAmp*(.06+.94*u*u)*.16;p.x-=sin(uPh-.2)*uAmp*.02*(1.-u);
    float dw=cos(uPh-u*5.2);vec3 n=normal;n.x-=dw*uAmp*.5*u;vN=normalize(mat3(modelMatrix)*n);vC=color;vA=aAl;
    vec4 wp=modelMatrix*vec4(p,1.);vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
    }\`;
  const koiMat=(alpha,ph)=>new T.ShaderMaterial({
    fog:true,transparent:alpha,side:alpha?T.DoubleSide:T.FrontSide,depthWrite:!alpha,
    uniforms:Object.assign(T.UniformsUtils.merge([T.UniformsLib.fog,{uPh:{value:ph},uAmp:{value:1},uOp:{value:alpha?.78:1}}])),
    vertexShader:KOI_VS,
    fragmentShader:\`varying vec3 vC,vN;varying float vA;uniform float uOp;
    #include <fog_pars_fragment>
    void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;float d=max(dot(N,normalize(vec3(.3,1.,.2))),0.);vec3 c=vC*(.55+.5*d);gl_FragColor=vec4(c,uOp>.9?0.:vA*uOp);
    #include <fog_fragment>
    }\`
  });
  function koiGeo(pat,sd){
    const NS=20,NR=12,P=[],Cc=[],Ua=[],Al=[],I=[],L=1;
    const prof=s=>.12+.88*Math.pow(Math.sin(Math.PI*Math.pow(s,.62)),.7)*(1-.38*s);
    for(let i=0;i<=NS;i++){
      const s=i/NS,pr=prof(s),rx=.115*pr,ry=.135*pr,z=(.5-s)*L;
      for(let j=0;j<=NR;j++){
        const th=j/NR*6.2832,cx=Math.cos(th),sn=Math.sin(th);P.push(cx*rx,sn*ry*(sn<0?.82:1),z);
        const n=fbm(s*5.5+sd,cx*1.3+sd,sn*1.3,3),n2=fbm(s*3+sd*2,cx+3,sn+5,2);let c=pat.base;
        if(n>pat.th+.04)c=pat.pa;if(n2>.56&&s<.6&&n>pat.th-.1)c=pat.pb;if(s<.22&&sn>-.2&&n2>.4)c=pat.pb;if(sn<-.55)c=pat.base;
        Cc.push(c[0],c[1],c[2]);Ua.push(s);Al.push(1);
      }
    }
    for(let i=0;i<NS;i++)for(let j=0;j<NR;j++){const a=i*(NR+1)+j,b=a+NR+1;I.push(a,a+1,b,b,a+1,b+1);}
    const nb=P.length/3;P.push(0,0,.51);Cc.push(pat.base[0],pat.base[1],pat.base[2]);Ua.push(0);Al.push(1);for(let j=0;j<NR;j++)I.push(nb,j+1,j);
    [-1,1].forEach(sx=>{const e=new T.SphereGeometry(.02,6,5);e.translate(sx*.095,.05,.5-.1*L);const ep=e.attributes.position,o=P.length/3;for(let i=0;i<ep.count;i++){P.push(ep.getX(i),ep.getY(i),ep.getZ(i));Cc.push(.05,.04,.04);Ua.push(.1);Al.push(1);}e.index.array.forEach(k=>I.push(k+o));});
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(Cc,3));g.setAttribute('aU',new T.Float32BufferAttribute(Ua,1));g.setAttribute('aAl',new T.Float32BufferAttribute(Al,1));g.setIndex(I);g.computeVertexNormals();
    const FP=[],FC=[],FU=[],FA=[],FI=[];
    const grid=(fn,nu,nv,col)=>{
      const o=FP.length/3;
      for(let a=0;a<=nu;a++)for(let b=0;b<=nv;b++){const r=fn(a/nu,b/nv);FP.push(r[0],r[1],r[2]);FC.push(col[0]*(1-.1*a/nu),col[1]*(1-.08*a/nu),col[2]*(1-.05*a/nu));FU.push(r[3]);FA.push(r[4]);}
      for(let a=0;a<nu;a++)for(let b=0;b<nv;b++){const i0=o+a*(nv+1)+b,i1=i0+nv+1;FI.push(i0,i1,i0+1,i0+1,i1,i1+1);}
    };
    const fc=[.97,.86,.74];
    grid((u,v)=>{const vv=v*2-1,hh=.03+.2*Math.pow(u,.8)*(1-.2*u),z=-.46-.46*u*(1-.4*Math.pow(1-Math.abs(vv),2)*u);return[.02*Math.sin(vv*2)*u,vv*hh,z,1+u*.5,.95*(1-.55*u*u)];},6,6,fc);
    grid((u,v)=>{const s=.3+.34*u,hh=.15*Math.pow(Math.sin(Math.PI*Math.pow(u,.75)),.9),pr=prof(s);return[0,.135*pr+v*hh,(.5-s)*L,s,.9*(1-.4*v)];},6,2,[.9,.62,.4]);
    [-1,1].forEach(sx=>{
      grid((u,v)=>{const z0=.5-.24*L;return[sx*(.08+.15*u*(1-.3*v)),-.06-.04*u,z0-.14*u*v-.04*u,.24+.05*u,.85*(1-.8*u*u)];},4,3,[.98,.82,.7]);
      grid((u,v)=>[sx*(.07+.14*u),-.1-.03*u,.5-.5*L-.1*u*v,.5,.85*(1-.5*u)],3,2,[.95,.78,.6]);
    });
    const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(FP,3));fg.setAttribute('color',new T.Float32BufferAttribute(FC,3));fg.setAttribute('aU',new T.Float32BufferAttribute(FU,1));fg.setAttribute('aAl',new T.Float32BufferAttribute(FA,1));fg.setIndex(FI);fg.computeVertexNormals();
    return[g,fg];
  }
  const koiGroup = new T.Group();
  function buildKoi(){
    scene.add(koiGroup);
    const defs=[[-2.5,10,.8,1.9,0],[3.2,-2,3.6,2.15,1],[-.5,-12,2.2,1.65,2]];
    defs.forEach(([x,z,h,sc,pi],k)=>{
      const [bg,fg]=koiGeo(KOI_PAT[pi],k*3.7+1),ph=rnd(0,6.28),bm=koiMat(false,ph),fm=koiMat(true,ph);
      const grp=new T.Group(),b=new T.Mesh(bg,bm),f=new T.Mesh(fg,fm);f.renderOrder=3;grp.add(b,f);grp.scale.setScalar(sc);koiGroup.add(grp);
      noRay(b);noRay(f);b.frustumCulled=f.frustumCulled=false;
      koi.push({grp,bm,fm,x,z,h,sp:.8,sc,ph,flee:0,fx:0,fz:0,id:k,y:-.45,roll:0,wk:0});
    });
  }
  function koiScare(x,z){koi.forEach(f=>{const d=Math.hypot(f.x-x,f.z-z);if(d<8){f.flee=1.5+(1-d/8);f.fx=x;f.fz=z;}});}
  const angD=(a,b)=>{let d=b-a;while(d>Math.PI)d-=6.2832;while(d<-Math.PI)d+=6.2832;return d;};
  function updateKoi(t,dt){
    koiGroup.visible=koiOn;if(!koiOn)return;
    for(let ki=0;ki<koi.length;ki++){
      const f=koi[ki];
      const cxl=-2.6*sstep(-6,-28,f.z)+LAKE.cx;let turn=(vn(f.id*7.3+t*.22,1.2,3.1)-.5)*1.5;
      const pd=bedDepth(f.x+Math.sin(f.h)*2.6,f.z+Math.cos(f.h)*2.6),pd2=bedDepth(f.x,f.z);
      if(pd<.8||pd2<.7){const ta=Math.atan2(cxl-f.x,LAKE.cz-f.z+6*Math.sin(t*.1+f.id));turn=angD(f.h,ta)*2.6;}
      for(let oi=0;oi<koi.length;oi++){const o=koi[oi];if(o!==f){const dx=f.x-o.x,dz=f.z-o.z,d=Math.hypot(dx,dz);if(d<2.4)turn+=angD(f.h,Math.atan2(dx,dz))*(1-d/2.4)*1.6;}}
      let tv=.65+.25*Math.sin(t*.3+f.id*2);
      if(f.flee>0){f.flee-=dt;const ta=Math.atan2(f.x-f.fx,f.z-f.fz);turn=angD(f.h,ta)*4;tv=3.2*Math.min(1,f.flee)+.8;}
      if(goalT>=0&&goalT<5){const ta=Math.atan2((Math.sin(t*.9+f.id*2.1)*3-f.x),(Math.cos(t*.9+f.id*2.1)*5+2)-f.z);turn=angD(f.h,ta)*2.2;tv=1.7;}
      turn=clamp(turn,-2.4,2.4);f.h+=turn*dt;f.sp+=(tv-f.sp)*Math.min(1,dt*2);
      f.x+=Math.sin(f.h)*f.sp*dt;f.z+=Math.cos(f.h)*f.sp*dt;const dep=bedDepth(f.x,f.z);f.y+=(-clamp(dep*.5,.36,.8)-f.y)*Math.min(1,dt*1.5);
      f.roll+=(-turn*.18-f.roll)*Math.min(1,dt*3);f.ph+=dt*(3.6+f.sp*3.4);f.bm.uniforms.uPh.value=f.fm.uniforms.uPh.value=f.ph;
      f.bm.uniforms.uAmp.value=f.fm.uniforms.uAmp.value=.7+.14*f.sp;
      f.grp.position.set(f.x,f.y,f.z);f.grp.rotation.set(0,f.h,f.roll);f.wk-=dt;
      if(f.sp>2.2&&f.wk<=0){waterDroplet(f.x,f.z,.025,.34);f.wk=.14;}
    }
  }

  /* ---------- Sunbeams, Motes, Sparks ---------- */
  function buildRays(){
    const tex=cvTex(64,256,(x,w,h)=>{
      const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,230,170,0)');g.addColorStop(.25,'rgba(255,230,170,1)');g.addColorStop(.8,'rgba(255,230,170,.6)');g.addColorStop(1,'rgba(255,230,170,0)');
      x.fillStyle=g;x.fillRect(0,0,w,h);
      const g2=x.createLinearGradient(0,0,w,0);g2.addColorStop(0,'rgba(0,0,0,1)');g2.addColorStop(.5,'rgba(0,0,0,0)');g2.addColorStop(1,'rgba(0,0,0,1)');
      x.globalCompositeOperation='destination-out';x.fillStyle=g2;x.fillRect(0,0,w,h);
    });
    const dir=SUN.clone().negate(),pos=[[-3,12,-6],[2.5,13,-10],[7,12,-2],[-7.5,11,-14],[0,12,4]];
    pos.forEach((p,i)=>{
      const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex,color:0xFFD58A,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
      const a=dir.clone(),b=a.clone().cross(V(0,0,1)).normalize(),n=b.clone().cross(a).normalize();
      m.matrix.makeBasis(b,a,n);m.matrix.scale(V(2.6+i*.4,26,1));m.matrix.setPosition(p[0],p[1],p[2]);
      m.matrixAutoUpdate=false;m.renderOrder=8;noRay(m);scene.add(m);rays.push({m,op:.085+.02*(i%2),ph:i*1.7});refrHide.push(m);reflHide.push(m);
    });
  }
  function buildMotes(n){
    const P=new Float32Array(n*3);for(let i=0;i<n;i++){P.set([rnd(-14,14),rnd(.5,9),rnd(-24,14)],i*3);moteD.push({ph:rnd(0,6.28),v:rnd(.05,.2)});}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));
    motes=new T.Points(g,new T.PointsMaterial({map:softTex,color:0xFFD9A0,size:.28,transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false,sizeAttenuation:true,fog:false}));
    motes.frustumCulled=false;noRay(motes);scene.add(motes);refrHide.push(motes);reflHide.push(motes);
  }
  function buildSparks(n){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3).fill(-999),3));
    for(let i=0;i<n;i++)sparkD.push({life:0,vx:0,vy:0,vz:0,t:0});
    sparkP=new T.Points(g,new T.PointsMaterial({map:softTex,color:0xFFD27A,size:.75,transparent:true,opacity:1,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
    sparkP.frustumCulled=false;noRay(sparkP);scene.add(sparkP);refrHide.push(sparkP);reflHide.push(sparkP);
  }
  function sparkBurst(x,z,n,sp=1.2){
    let c=0;
    for(let i=0;i<sparkD.length&&c<n;i++){
      const s=sparkD[i];if(s.life<=0){
        const a=rnd(0,6.28),r=rnd(0,2.5);s.life=s.t=rnd(1.2,2.4);s.x=x+Math.cos(a)*r;s.z=z+Math.sin(a)*r*.8;s.y=.15;
        s.vx=Math.cos(a)*.3*sp;s.vz=Math.sin(a)*.3*sp;s.vy=rnd(.5,1.6)*sp;c++;
      }
    }
  }
  function updateSparks(dt){
    const p=sparkP.geometry.attributes.position;
    for(let i=0;i<sparkD.length;i++){
      const s=sparkD[i];
      if(s.life>0){s.life-=dt;s.x+=s.vx*dt;s.z+=s.vz*dt;s.y+=s.vy*dt;s.vy*=1-dt*.6;p.setXYZ(i,s.x,s.y,s.z);}
      else p.setXYZ(i,-999,-999,-999);
    }
    p.needsUpdate=true;
  }

  function buildLife(){
    TREE_DEFS.forEach(d=>{const tr=buildMaple(d);refrHide.push(tr.group);tr.anchors.forEach(a=>{if(lakeS(a.x,a.z)>.6&&a.y>4)canopy.push(a);});});
    FAR_TREES.forEach(d=>{const tr=buildMaple(Object.assign({hit:false},d));refrHide.push(tr.group);});
    buildRocks();buildGrass(2600,480);buildLitter(680);buildKoi();buildRays();buildMotes(120);buildSparks(140);
    [grassMesh,reedMesh,litterMesh].forEach(m=>{refrHide.push(m);});
    dynFall=makeDyn(72);dynFloat=makeDyn(90);refrHide.push(dynFall,dynFloat);reflHide.push(dynFloat);reflHide.push(koiGroup);
    for(let i=0;i<7;i++){
      const s=new T.Sprite(new T.SpriteMaterial({map:softTex,color:0xFFD27A,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:0,fog:false}));
      s.userData.used=false;noRay(s);scene.add(s);glowSp.push(s);refrHide.push(s);reflHide.push(s);
    }
    let c=0,tr=0;while(c<26&&tr++<320){const x=rnd(-9,9),z=rnd(-24,16);if(bedDepth(x,z)<.5)continue;landOnWater({x,z,yaw:rnd(0,6.28),size:rnd(.5,.85),life:rnd(80,140),glow:false,hex:palHex(),big:1});c++;}
    for(let i=0;i<10;i++){const f=spawnFall();if(f){f.y-=rnd(0,7);f.t=rnd(0,5);}}
    SIM.h.fill(0);SIM.hp.fill(0);
  }
  function lifeQuality(q){
    const k=[.5,.8,1][q];trees.forEach(t=>{t.leaves.count=Math.round(t.leaves.userData.full*k);});
    if(grassMesh){grassMesh.count=Math.round(grassMesh.userData.full*[.4,.75,1][q]);reedMesh.count=Math.round(reedMesh.userData.full*[.5,.8,1][q]);litterMesh.count=Math.round(litterMesh.userData.full*[.5,.8,1][q]);}
    if(motes)motes.visible=q>0;
    rays.forEach(r=>r.m.visible=q>0);
  }
  function lifeUpdate(t,dt){
    for(let i=0;i<trees.length;i++)trees[i].gust.value*=Math.exp(-dt*1.3);
    updateLeaves(t,dt);updateKoi(t,dt);updateSparks(dt);
    for(let i=0;i<rays.length;i++){const r=rays[i];r.m.material.opacity=r.op*(.7+.3*Math.sin(t*.35+r.ph))*(1+(goalT>=0?.6:0));}
    if(motes && motes.visible){
      const p=motes.geometry.attributes.position;
      for(let i=0;i<moteD.length;i++){
        const d=moteD[i];let y=p.getY(i)+d.v*dt*.5,x=p.getX(i)+Math.sin(t*.3+d.ph)*dt*.15+.08*dt,z=p.getZ(i)+Math.cos(t*.25+d.ph)*dt*.12;
        if(y>10)y=.4;if(x>15)x=-15;p.setXYZ(i,x,y,z);
      }
      p.needsUpdate=true;
    }
    if(goalT>=0){goalT+=dt;waterMat.uniforms.uGold.value=Math.sin(Math.min(1,goalT/6)*Math.PI);if(goalT>6){goalT=-1;waterMat.uniforms.uGold.value=0;}}
  }

  /* ---------- Theme (Dark Golden Dusk vs Light Crisp Afternoon) ---------- */
  function applyTheme(dark){
    S.dark = !!dark;
    if (S.dark) {
      FOGC.setRGB(.42,.44,.40);
      SKYC.setRGB(.26,.38,.44);
      GNDC.setRGB(.17,.16,.12);
      SUNCOL.setRGB(1.0,.72,.44);
      skyUniforms.uTop.value.setRGB(.12,.22,.28);
      skyUniforms.uMid.value.setRGB(.30,.38,.39);
      skyUniforms.uHor.value.setRGB(.56,.46,.36);
      hemi.intensity = .72;
      sun.intensity = 1.38;
      fillL.intensity = .24;
      waterMat.uniforms.uScat.value.set(.14,.24,.22);
    } else {
      FOGC.setRGB(.80,.77,.66);
      SKYC.setRGB(.56,.69,.72);
      GNDC.setRGB(.30,.27,.17);
      SUNCOL.setRGB(1.0,.80,.55);
      skyUniforms.uTop.value.setRGB(.34,.52,.62);
      skyUniforms.uMid.value.setRGB(.64,.74,.73);
      skyUniforms.uHor.value.setRGB(.80,.77,.66);
      hemi.intensity = .85;
      sun.intensity = 1.55;
      fillL.intensity = .30;
      waterMat.uniforms.uScat.value.set(.20,.31,.28);
    }
    scene.fog.color.copy(FOGC);
    hemi.color.copy(SKYC);
    hemi.groundColor.copy(GNDC);
    sun.color.copy(SUNCOL);
    waterMat.uniforms.uSunCol.value.set(SUNCOL.r,SUNCOL.g,SUNCOL.b);
    for(let i=0;i<leafMaterials.length;i++){
      const u=leafMaterials[i].uniforms;
      u.uSunCol.value.set(SUNCOL.r*1.5,SUNCOL.g*1.5,SUNCOL.b*1.5);
      u.uSky.value.set(SKYC.r,SKYC.g,SKYC.b);
      u.uGnd.value.set(GNDC.r*1.5,GNDC.g*1.5,GNDC.b*1.5);
    }
    grassMat.uniforms.uSunCol.value.set(SUNCOL.r*1.4,SUNCOL.g*1.4,SUNCOL.b*1.4);
    grassMat.uniforms.uSky.value.set(SKYC.r,SKYC.g,SKYC.b);
    grassMat.uniforms.uGnd.value.set(GNDC.r,GNDC.g,GNDC.b);
  }

  /* ---------- HW Actions ---------- */
  HW.mood = hex => { spawnFall({ hex, nearX: rnd(-2,2), size: .95, big: 1.15, life: 110 }); };
  HW.memory = () => { memCount++; spawnFall({ hex: PAL.gold, glow: true, nearX: rnd(-3,3), size: 1.0, big: 1.2, life: 170 }); return memCount; };
  HW.goal = () => {
    goalT = 0;
    waterTouch(0,-4,1.5);
    SIM.q.push({t:.6,x:0,z:-4,a:-.4,r:1.6},{t:1.2,x:0,z:-4,a:-.3,r:2.0},{t:1.9,x:0,z:-4,a:-.2,r:2.4});
    for(let i=0;i<5;i++)SIM.q.push({t:.4+i*.35,x:rnd(-5,5),z:rnd(-10,10),a:-.12,r:.8});
    for(let i=0;i<26;i++)queued.push({t:rnd(0,3.2),o:{size:rnd(.6,.9)}});
    sparkBurst(0,-4,90,1.1);sparkBurst(rnd(-3,3),-10,60,1);sparkBurst(rnd(-3,3),4,40,1);
  };
  HW.rain = n => { for(let i=0;i<(n||18);i++)queued.push({t:rnd(0,2.4),o:{}}); };
  HW.setLeaves = b => { leavesOn = !!b; S.leaves = !!b; };
  HW.setKoi = b => { koiOn = !!b; S.koi = !!b; };
  function treeTap(tr){ tr.gust.value=1; U.uWind.value=1; for(let i=0;i<14;i++)queued.push({t:rnd(0,1.4),o:{at:tr.anchors[Math.floor(rr()*tr.anchors.length)]}}); }

  /* ---------- Camera, Orbit, Picking & Loop ---------- */
  let tt=0, rt=0, ent=1, last=0, sy=0, syS=0, frameN=0, active=false, raf=0;
  let yaw=0, yawT=0, idleT=0, orbiting=false, orbitBase=0, wishIdx=0;
  const ray=new T.Raycaster(), ndc=new T.Vector2(), WPLANE=new T.Plane(V(0,1,0),0), _hit=V(0,0,0);
  const CAM_POS=V(0,12.5,29), CAM_LOOK=V(0,0,-7);
  const FRAME = .58;
  let VW = window.innerWidth || 390, VH = window.innerHeight || 480;

  function applyView(){
    if (S.fullScreen) {
      const hv = Math.max(120, Math.round(VH * FRAME));
      cam.aspect = VW / hv;
      cam.setViewOffset(VW, hv, 0, syS * .34, VW, VH);
    } else {
      cam.clearViewOffset();
      cam.aspect = VW / Math.max(1, VH);
    }
    cam.updateProjectionMatrix();
  }
  function resize(){
    const w = window.innerWidth || 390, h = window.innerHeight || 480;
    if (!w || !h) return;
    VW = w; VH = h;
    R.setSize(w, h, false);
    applyView();
    if (waterMesh) rtResize();
  }
  window.addEventListener('resize', resize);

  HW.setQuality = q => {
    S.q = clamp(q|0, 0, 2);
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, [0.95, 1.35, 1.75][S.q]));
    RT.rs = [.30, .48, .68][S.q];
    RT.fs = [.30, .55, .75][S.q];
    RT.on = S.q > 0;
    waterMat.uniforms.uRefr.value = S.q > 0 ? 1 : 0;
    const sz = [512, 1024, 1536][S.q];
    sun.castShadow = S.q > 0;
    if (sun.shadow.mapSize.x !== sz) {
      sun.shadow.mapSize.set(sz, sz);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
    simInit([64, 88, 112][S.q]);
    lifeQuality(S.q);
    resize();
  };
  HW.replay = () => { ent = 0; };

  function pickAt(nx, ny){
    ndc.set(nx * 2 - 1, -ny * 2 + 1);
    ray.setFromCamera(ndc, cam);
    const th = ray.intersectObjects(treeHits, false)[0];
    if (th && th.object.userData.tree) {
      treeTap(th.object.userData.tree);
      post({ type: 'interact', target: 'tree' });
      return;
    }
    if (ray.ray.intersectPlane(WPLANE, _hit) && bedDepth(_hit.x, _hit.z) >= .12) {
      waterTouch(_hit.x, _hit.z, 1);
      koiScare(_hit.x, _hit.z);
      post({ type: 'interact', target: 'gift' });
      if (S.wishes && S.wishes.length) {
        post({ type: 'wish', text: S.wishes[wishIdx++ % S.wishes.length], duration: 3200 });
      }
    }
  }

  function frame(dt){
    rt += dt;
    if (S.anim) tt += dt;
    U.uT.value = tt;
    U.uWind.value += ((S.anim ? 1 : 0) - U.uWind.value) * Math.min(1, dt * 2);
    ent = Math.min(1, ent + dt / 1.8);
    const e = 1 - Math.pow(1 - ent, 3);
    if (!orbiting) { idleT += dt; if (idleT > 2.6) yawT *= Math.exp(-dt * 1.4); }
    yaw += (yawT - yaw) * Math.min(1, dt * 6);
    const bx = Math.sin(tt * .11) * .5 + Math.sin(yaw) * 7.5;
    const bz = (Math.cos(yaw) - 1) * 4.5;
    const by = Math.sin(tt * .083) * .12;
    cam.position.set(CAM_POS.x + bx, CAM_POS.y + by + (1 - e) * 2.2, CAM_POS.z + bz + (1 - e) * 4);
    cam.lookAt(CAM_LOOK.x + bx * .22, CAM_LOOK.y, CAM_LOOK.z);
    if (S.fullScreen) {
      syS += (sy - syS) * Math.min(1, dt * 10);
      if (Math.abs(sy - syS) > .05 || frameN < 2) applyView();
    }
    sky.position.copy(cam.position);
    simUpdate(dt);
    lifeUpdate(tt, dt);
  }

  function loop(n){
    if (!active) return;
    raf = requestAnimationFrame(loop);
    if (document.hidden) return;
    const dt = Math.min(.05, Math.max(0, (n - last) / 1000));
    last = n;
    frame(dt);
    frameN++;
    renderWorld(frameN === 1, frameN);
  }

  function sync(){
    const ok = !S.paused && !document.hidden;
    if (ok && !active) {
      active = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    } else if (!ok && active) {
      active = false;
      cancelAnimationFrame(raf);
    }
  }
  document.addEventListener('visibilitychange', sync);

  /* ---------- Build & paint first frame synchronously before ready ---------- */
  ground = buildGround();
  buildWater();
  buildLife();
  scene.updateMatrixWorld(true);
  applyTheme(S.dark);
  HW.setQuality(S.q);
  HW.ready = true;
  frame(0.016);
  renderWorld(true);

  window.HW = HW;
  window.__LG3D = {
    addBauble: hex => HW.mood(hex),
    addGift: () => HW.memory(),
    tapStar: () => HW.rain(18),
    gust: () => HW.rain(14),
    celebrate: msg => {
      HW.goal();
      if (msg) post({ type: 'wish', text: msg, duration: 3600 });
    },
    replayEntrance: () => HW.replay(),
    setTheme: dark => { applyTheme(dark); if (!active) renderWorld(false); },
    setAnim: on => { S.anim = !!on; },
    setSnow: on => HW.setLeaves(on),
    setKoi: on => HW.setKoi(on),
    setQuality: q => { HW.setQuality(q); if (!active) renderWorld(true); },
    setPaused: p => { S.paused = !!p; sync(); },
    setWishes: arr => { if (Array.isArray(arr) && arr.length) S.wishes = arr; },
    setScrollY: y => { sy = Math.max(0, y || 0); },
    setFullScreen: full => {
      S.fullScreen = !!full;
      if (!S.fullScreen) { sy = 0; syS = 0; }
      applyView();
      if (!active) renderWorld(false);
    },
    pickAt: (nx, ny) => pickAt(nx, ny),
    orbitStart: () => { orbiting = true; idleT = 0; orbitBase = yawT; },
    orbitMove: dnx => {
      yawT = clamp(orbitBase + dnx * 1.15, -0.52, 0.52);
      idleT = 0;
    },
    orbitEnd: () => { orbiting = false; }
  };

  post({ type: 'ready' });
  sync();
})();
</script>
</body>
</html>`;
}
