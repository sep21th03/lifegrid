<script>
/* =====================================================================
   BÓNG MA: thân vải mềm tạo bằng profile spline + nếp + gấu lượn sóng + 2 đuôi,
   tay áo, vertex shader mô phỏng vải trong gió, rim ánh trăng, mắt/miệng mềm
   ===================================================================== */
const GH_KEYS=[[0,0],[.05,.3],[.12,.46],[.2,.54],[.28,.52],[.36,.5],[.44,.58],[.54,.7],[.68,.9],[.84,1.15],[1,1.5]];
function ghostGeometry(){
  const K=72,M=88,P=[],Uv=[],AS=[],I=[],spl=new T.SplineCurve(GH_KEYS.map(k=>new T.Vector2(k[0],k[1]))),tab=spl.getPoints(300);
  const rOf=s=>{for(let i=1;i<tab.length;i++)if(tab[i].x>=s){const a=tab[i-1],b=tab[i],f=(s-a.x)/Math.max(1e-6,b.x-a.x);return a.y+(b.y-a.y)*f}return tab[tab.length-1].y};
  for(let j=0;j<=M;j++){const s=j/M;for(let i=0;i<=K;i++){const th=i/K*6.2832;let r=rOf(s),y=1.3-s*2.6;
    r*=1+(.025+.075*s)*Math.sin(th*6+s*4+.5*Math.sin(th*3));
    if(s>.86){const f=(s-.86)/.14,lobe=Math.pow(Math.max(0,Math.cos(7*th+.4)),1.3),d=Math.atan2(Math.sin(th+1.5708),Math.cos(th+1.5708)),tail=Math.exp(-d*d/.22)+.6*Math.exp(-Math.pow(Math.atan2(Math.sin(th+.5),Math.cos(th+.5)),2)/.12);
      y-=f*f*(.08+.4*lobe+.95*tail);r*=1+f*.05}
    P.push(Math.cos(th)*r,y,Math.sin(th)*r);Uv.push(i/K,s);AS.push(Math.pow(sstep(.16,1,s),1.4))}}
  for(let j=0;j<M;j++)for(let i=0;i<K;i++){const a=j*(K+1)+i,b=a+K+1;I.push(a,a+1,b,b,a+1,b+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uv,2));g.setAttribute('aS',new T.Float32BufferAttribute(AS,1));g.setIndex(I);smoothN(g);
  const arms=[1,-1].map(sd=>{const c=new T.CatmullRomCurve3([V(sd*.48,.22,.05),V(sd*.86,.3,.22),V(sd*1.1,.62,.42),V(sd*1.12,.98,.5)],false,'centripetal');
    return tubeG(c,26,16,t=>(.2-.07*t+.09*sstep(.55,.9,t))*(1-.86*sstep(.9,1,t))+.012,{sw:t=>.25+.6*t,uvr:[1,1]})});
  return mergeG([g,...arms])}
const ghostU={uT:U.uT,uWind:{value:new T.Vector3(.4,0,-.3)},uArm:{value:0},uEye:{value:1},uMouth:{value:.25},uRim:{value:new T.Color(0x9a86ff)}};
function ghostMaterial(){
  const m=new T.MeshStandardMaterial({color:0xf3e9dc,roughness:.88,metalness:0,transparent:true,opacity:.95,side:T.FrontSide,emissive:0x2a1f55,emissiveIntensity:1});
  m.customProgramCacheKey=()=>'ghost';
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,ghostU);
    s.vertexShader='attribute float aS;uniform float uT,uArm;uniform vec3 uWind;varying vec3 vLP;varying float vS;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      vec3 p=position;vLP=position;vS=aS;
      float side=p.x>=0.?1.:-1.;float aw=smoothstep(.55,.8,abs(p.x))*smoothstep(-.1,.15,p.y);
      vec3 sh=vec3(side*.5,.22,0.);vec3 rel=p-sh;float ang=side*uArm*aw*1.1;float ca=cos(ang),sa=sin(ang);rel.xy=vec2(rel.x*ca-rel.y*sa,rel.x*sa+rel.y*ca);p=sh+rel;
      float w=aS*aS;float at=atan(p.z,p.x);
      p.x+=(uWind.x*.55+sin(uT*1.7+p.y*2.6+p.z*3.)*.07)*w;p.z+=(uWind.z*.55+cos(uT*1.35+p.y*2.2+p.x*3.)*.07)*w;
      p.y+=sin(uT*2.1+at*5.)*.035*w;float fl=sin(uT*3.1+p.y*5.+at*3.)*.04*aw*aS;p.x+=fl*side;p.y+=fl;
      vec3 transformed=p;`);
    s.fragmentShader='varying vec3 vLP;varying float vS;uniform float uEye,uMouth;uniform vec3 uRim;\nfloat sdE(vec2 p,vec2 c,vec2 r){vec2 q=(p-c)/r;return(length(q)-1.)*min(r.x,r.y);}\n'+s.fragmentShader
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
       {vec3 Nn=normalize(vNormal);vec3 Vv=normalize(vViewPosition);float fr=pow(1.-clamp(abs(dot(Nn,Vv)),0.,1.),2.3);
        totalEmissiveRadiance+=uRim*fr*1.3+vec3(.16,.13,.3);
        float fm=smoothstep(.16,.46,vLP.z);vec2 q=vec2(abs(vLP.x),vLP.y);
        float de=sdE(q,vec2(.19,.8),vec2(.068,.115*uEye+.002)),dm=sdE(vLP.xy,vec2(0.,.47),vec2(.065*uMouth+.028,.085*uMouth+.03)),d=min(de,dm);
        float dark=smoothstep(.02,-.02,d)*fm;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.025,.012,.07),dark);totalEmissiveRadiance*=1.-dark*.96;
        totalEmissiveRadiance+=vec3(.55,.45,1.)*smoothstep(.09,.0,abs(d-.02))*.32*fm*(1.-dark);
        diffuseColor.a*=(1.-.66*smoothstep(.78,1.,vS));}`)};
  return m}
let ghost;
function buildGhost(){
  const root=new T.Group(),inner=new T.Group();root.add(inner);
  const mesh=new T.Mesh(ghostGeometry(),ghostMaterial());mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=false;inner.add(mesh);
  const halo=glow(0x9a7bff,5.2,.5);halo.position.set(0,.2,-.4);inner.add(halo);
  const hit=new T.Mesh(new T.SphereGeometry(1.15,10,8),new T.MeshBasicMaterial({visible:false}));hit.position.y=.15;inner.add(hit);
  const blob=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:AOT,transparent:true,depthWrite:false,opacity:.5,color:0x000000}));blob.rotation.x=-Math.PI/2;blob.renderOrder=1;noRay(blob);world.add(blob);
  root.scale.setScalar(1.42);world.add(root);
  ghost={root,inner,mesh,halo,hit,blob,boo:-1,pos:V(3,4.4,1.6),vel:V(0,0,0),blink:2,bl:0,wind:V(.4,0,-.3),curious:0,yaw:0};hit.userData.ghost=true;return ghost}
const GH_HOME=V(2.7,4.1,2.6);
function ghostPath(t){return V(GH_HOME.x+Math.sin(t*.37)*1.45+Math.sin(t*.93+1)*.35,GH_HOME.y+Math.sin(t*.53)*.5+Math.sin(t*1.3)*.1,GH_HOME.z+Math.cos(t*.29)*1.3)}
</script>
