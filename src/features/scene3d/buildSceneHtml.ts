import { THREE_MIN_JS } from './threeSource';

export interface SceneHtmlOptions {
  isDark: boolean;
  anim: boolean;
  snow: boolean;
  quality: 0 | 1 | 2;
  wishes: string[];
}

export function buildChristmasSceneHtml(opts: SceneHtmlOptions): string {
  const safeWishes = JSON.stringify(opts.wishes);

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;user-select:none}
html,body{width:100%;height:100%;overflow:hidden;background:transparent}
#cvw{
  position:fixed;inset:0;
  -webkit-mask-image:linear-gradient(#000 76%, transparent 100%);
  mask-image:linear-gradient(#000 76%, transparent 100%);
}
#cv{position:absolute;inset:0;width:100%;height:100%;display:block}
</style>
</head>
<body>
<div id="cvw"><canvas id="cv"></canvas></div>
<script>${THREE_MIN_JS}</script>
<script>
(function(){
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const post=(msg)=>{try{window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify(msg))}catch(e){}};
  const S={
    anim:${opts.anim ? 'true' : 'false'},
    snow:${opts.snow ? 'true' : 'false'},
    q:${opts.quality},
    dark:${opts.isDark ? 'true' : 'false'},
    paused:false,
    wishes:${safeWishes}
  };
  const cv=document.getElementById('cv'),T=window.THREE;
  if(!T){post({type:'webglError'});return;}
  let R,scene,cam,world,tree,man,gift,starG,active=false,raf=0,ready=false;
  const ray=new T.Raycaster(),ndc=new T.Vector2();
  function dotTex(soft){
    const c=document.createElement('canvas');c.width=c.height=64;
    const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'#fff');
    g.addColorStop(soft?.22:.55,soft?'rgba(255,255,255,.38)':'#fff');
    g.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=g;x.fillRect(0,0,64,64);
    return new T.CanvasTexture(c);
  }
  const noRay=o=>{o.raycast=()=>{};return o};
  const pops=[],bursts=[],sway=[],twinkle=[];
  let sm2,hemi,dir,rim,pl1,pl2,starL,glow,halo,snowFar,snowNear,mO,mSmile,eyeL,eyeR,head,hat,armR,armL,bodyMid,lid,beam,beamMat,gl,glCore,gift_in,fog,groundMat,pineMat,treeAura;
  const lid_s={x:0,v:0,t:0};
  const L={
    hi:.78,di:.72,pi:1.85,ri:.58,
    hc:new T.Color(0x5B8694),hg:new T.Color(0x0B2429),
    dc:new T.Color(0xDCEBFF),fc:new T.Color(0x081C22),
    gc:new T.Color(0x16343A),pc:new T.Color(0x0F3B34)
  };
  const dot=dotTex(false),soft=dotTex(true);
  function mat(c,o={}){return new T.MeshStandardMaterial(Object.assign({color:c,roughness:.82},o))}
  function mesh(g,m,x=0,y=0,z=0,cast=true){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;return o}

  function addBauble(c,pop=true){
    const i=Math.floor(Math.random()*4),r=2.05-i*.39,yb=.6+i*.88,f=.14+Math.random()*.52,y=yb+f*1.76,rr=r*(1-f)*1.04,a=(Math.random()*2-1)*1.5;
    const pv=new T.Group();pv.position.set(Math.sin(a)*rr,y,Math.cos(a)*rr);
    const m=new T.MeshPhongMaterial({color:c,shininess:150,specular:0xFFF5DE});
    const b=new T.Mesh(new T.SphereGeometry(.165,20,16),m);b.position.y=-.28;b.castShadow=true;
    pv.add(b,mesh(new T.CylinderGeometry(.006,.006,.2,4),mat(0xDDBB77),0,-.09,0,false),mesh(new T.CylinderGeometry(.048,.048,.055,10),mat(0xDDBB77,{metalness:.65}),0,-.13,0,false));
    tree.add(pv);sway.push({o:pv,ph:Math.random()*6});
    if(pop){pops.push({o:pv,s:{x:0,v:0,t:1}});pv.scale.setScalar(.001)}
    return pv;
  }

  function addGift(){
    const g=new T.Group(),c=[0xB83D4B,0x195A4A,0xDDBB77,0x2A5968][Math.floor(Math.random()*4)],s=.34+Math.random()*.18;
    g.add(mesh(new T.BoxGeometry(1,.8,1),mat(c,{roughness:.45}),0,.4,0),mesh(new T.BoxGeometry(1.02,.82,.16),mat(0xF5EBD8),0,.4,0),mesh(new T.BoxGeometry(.16,.82,1.02),mat(0xF5EBD8),0,.4,0));
    g.position.set(-1.7+Math.random()*3.2,0,2.2+Math.random()*1.1);g.rotation.y=Math.random()*3;g.scale.setScalar(.001);
    world.add(g);pops.push({o:g,s:{x:0,v:0,t:s}});
  }

  function burst(pos,n,cols,sp,g,life,size,spread=0){
    const geo=new T.BufferGeometry(),p=new Float32Array(n*3),c=new Float32Array(n*3),v=[];
    for(let i=0;i<n;i++){
      p.set([pos.x+(Math.random()-.5)*spread,pos.y+(Math.random()-.5)*spread*1.3,pos.z+(Math.random()-.5)*spread],i*3);
      const col=new T.Color(cols[i%cols.length]);c.set([col.r,col.g,col.b],i*3);
      v.push(new T.Vector3((Math.random()-.5)*sp,Math.random()*sp*.9,(Math.random()-.5)*sp));
    }
    geo.setAttribute('position',new T.BufferAttribute(p,3));
    geo.setAttribute('color',new T.BufferAttribute(c,3));
    const o=new T.Points(geo,new T.PointsMaterial({size,map:dot,vertexColors:true,transparent:true,depthWrite:false}));
    o.frustumCulled=false;world.add(o);bursts.push({o,v,g,life,age:0,n});
  }

  const spring=(s,dt,k=70,d=9)=>{s.v+=(s.t-s.x)*k*dt;s.v*=Math.exp(-d*dt);s.x+=s.v*dt;return s.x};

  function build(){
    R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'});
    R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
    R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;
    scene=new T.Scene();fog=scene.fog=new T.Fog(0x081C22,26,56);
    cam=new T.PerspectiveCamera(34,1,.1,100);
    world=new T.Group();
    world.position.y=-1.24;
    scene.add(world);

    hemi=new T.HemisphereLight(0x5B8694,0x0B2429,.78);scene.add(hemi);
    dir=new T.DirectionalLight(0xDCEBFF,.72);dir.position.set(5,10,8);dir.castShadow=true;
    Object.assign(dir.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:1,far:35});
    dir.shadow.bias=-.0006;scene.add(dir);
    rim=new T.DirectionalLight(0x88B4D4,.58);rim.position.set(-6,5,-5);scene.add(rim);
    pl1=new T.PointLight(0xFFCC73,1.85,15);pl1.position.set(-1.5,2.8,2.8);scene.add(pl1);
    pl2=new T.PointLight(0xD66A78,.85,12);pl2.position.set(1.4,1.8,2.6);scene.add(pl2);

    /* Snow hills melting smoothly into the alpha fade */
    groundMat=mat(0x16343A,{roughness:.95});
    const plane=mesh(new T.CylinderGeometry(14,15,.8,60),groundMat,0,-.4,0,false);
    world.add(plane);
    [[-4.8,0,-1.6,3.0,.48],[4.5,0,-2.4,3.6,.56],[0,0,-4.6,4.8,.85],[-2.3,0,3.4,1.8,.22],[3.6,0,3.6,2.0,.24]].forEach(([x,y,z,r,s])=>{
      const m=mesh(new T.SphereGeometry(r,26,14),groundMat,x,y-.1,z,false);m.scale.y=s;world.add(m);
    });

    /* background pines (smooth soft silhouettes) */
    pineMat=mat(0x0F3B34,{roughness:.92});
    for(let i=0;i<9;i++){
      const g=new T.Group(),k=.6+Math.random()*.55;
      for(let j=0;j<3;j++)g.add(mesh(new T.ConeGeometry(1.22-j*.3,1.65,16),pineMat,0,1+j*.9,0,false));
      g.position.set(-8+i*2+Math.random(),0,-5.5-Math.random()*2.5);g.scale.setScalar(k);world.add(g);
    }

    /* Sculpted smooth velvety evergreen Christmas tree (6 layered draped bough tiers) */
    tree=new T.Group();tree.userData.tag='tree';tree.position.x=-.45;world.add(tree);
    tree.add(mesh(new T.CylinderGeometry(.28,.40,.95,16),mat(0x4A2E1C,{roughness:.9}),0,.36,0));
    const lm=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.03});
    const sm=new T.MeshStandardMaterial({color:0xE9F3F6,roughness:.76,metalness:.02});
    function buildSmoothTier(radius,height,segR,segH,phase){
      const g=new T.ConeGeometry(radius,height,segR,segH,false);
      const p=g.attributes.position,cols=[];
      const cDeep=new T.Color(0x0B382C),cMid=new T.Color(0x165A45),cTip=new T.Color(0x23755A),tmpC=new T.Color();
      for(let k=0;k<p.count;k++){
        const x=p.getX(k),y=p.getY(k),z=p.getZ(k);
        const v=(height*.5-y)/height; // 0 at apex, 1 at skirt rim
        const a=Math.atan2(z,x);
        // Gentle rounded bough curve + soft organic scalloped skirt waves
        const bell=1+0.14*Math.sin(v*Math.PI);
        const scallop=1+(0.07*Math.sin(a*9+phase)+0.018*Math.cos(a*18-phase))*Math.pow(v,1.6);
        const droop=0.16*Math.pow(v,2.2)*(0.5+0.5*Math.sin(a*9+phase));
        p.setX(k,x*bell*scallop);
        p.setZ(k,z*bell*scallop);
        p.setY(k,y-droop);
        tmpC.copy(cDeep).lerp(cMid,Math.min(1,v*1.15)).lerp(cTip,Math.pow(v,2.2)*0.75);
        cols.push(tmpC.r,tmpC.g,tmpC.b);
      }
      g.setAttribute('color',new T.Float32BufferAttribute(cols,3));
      g.computeVertexNormals();
      return g;
    }
    function buildSnowMantle(radius,height,phase){
      const g=new T.ConeGeometry(radius,height,72,5,true);
      const p=g.attributes.position;
      for(let k=0;k<p.count;k++){
        const x=p.getX(k),y=p.getY(k),z=p.getZ(k);
        const v=(height*.5-y)/height;
        const a=Math.atan2(z,x);
        const softBell=1+0.12*Math.sin(v*Math.PI);
        const wave=1+(0.05*Math.sin(a*9+phase))*Math.pow(v,1.3);
        const rimDrop=0.08*Math.pow(v,2.0)*(0.5+0.5*Math.sin(a*9+phase));
        p.setX(k,x*softBell*wave);
        p.setZ(k,z*softBell*wave);
        p.setY(k,y-rimDrop);
      }
      g.computeVertexNormals();
      return g;
    }
    for(let i=0;i<6;i++){
      const r=2.14-i*.33,h=1.68-i*.08,yb=.58+i*.78;
      tree.add(mesh(buildSmoothTier(r,h,96,8,i*1.3),lm,0,yb+h*.5,0,true));
      tree.add(mesh(buildSnowMantle(r*.64,h*.52,i*1.3),sm,0,yb+h*.76,0,false));
    }
    /* Soft warm ambient aura behind tree */
    treeAura=noRay(new T.Sprite(new T.SpriteMaterial({map:soft,color:0xFFE1A0,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.26})));
    treeAura.position.set(0,3.1,-.8);treeAura.scale.set(6.8,7.6,1);tree.add(treeAura);

    /* warm golden garland */
    const pts=[],cols=[0xFFE194,0xDDBB77,0xE05565,0xFFD17A,0x85D0C3];
    for(let k=0;k<=44;k++){
      const t=k/44,y=.95+t*4.55,rr=Math.max(.14,2.1*(1-(y-.6)/5.3))+.08,a=t*Math.PI*2*5.2;
      pts.push(new T.Vector3(Math.sin(a)*rr,y,Math.cos(a)*rr));
    }
    tree.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),150,.016,5),mat(0x091F19)));
    const bulbGeo=new T.SphereGeometry(.065,8,6);
    pts.forEach((p,k)=>{
      const baseC=new T.Color(cols[k%5]);
      const m=new T.MeshBasicMaterial({color:baseC.clone()});
      const b=new T.Mesh(bulbGeo,m);b.position.set(p.x,p.y,p.z);
      tree.add(b);twinkle.push({m,baseC,ph:k*.9});
    });

    /* champagne gold star */
    starG=new T.Group();starG.userData.tag='star';starG.position.y=6.1;tree.add(starG);
    const sh=new T.Shape();
    for(let i=0;i<10;i++){
      const a=Math.PI/2+i*Math.PI/5,r=i%2?.26:.58;
      i?sh.lineTo(Math.cos(a)*r,Math.sin(a)*r):sh.moveTo(Math.cos(a)*r,Math.sin(a)*r);
    }
    sh.closePath();
    const sg=new T.ExtrudeGeometry(sh,{depth:.15,bevelEnabled:true,bevelSize:.04,bevelThickness:.05,bevelSegments:2});
    sg.translate(0,0,-.075);
    sm2=new T.MeshStandardMaterial({color:0xF2D48E,emissive:0xDDBB77,emissiveIntensity:1.15,metalness:.65,roughness:.28});
    starG.add(new T.Mesh(sg,sm2));
    starG.add(new T.Mesh(new T.SphereGeometry(.95,8,8),new T.MeshBasicMaterial({visible:false})));
    glow=noRay(new T.Sprite(new T.SpriteMaterial({map:soft,color:0xF2D28B,blending:T.AdditiveBlending,transparent:true,depthWrite:false})));
    glow.scale.setScalar(2.7);starG.add(glow);
    halo=noRay(new T.Sprite(new T.SpriteMaterial({map:soft,color:0xFFE6A0,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:0})));
    starG.add(halo);
    starL=new T.PointLight(0xFFD075,1.4,8);starL.position.set(0,0,.6);starG.add(starL);

    [0xB83D4B,0xDDBB77,0xF5EBD8,0xB83D4B,0xDDBB77,0x3E8A6E,0xB83D4B,0xDDBB77,0xF5EBD8,0xB83D4B].forEach(c=>addBauble(c,false));

    /* snowman */
    man=new T.Group();man.userData.tag='man';man.position.set(2.45,0,1.25);man.rotation.y=-.42;world.add(man);
    const wm=mat(0xEDF4F7,{roughness:.82}),bk=mat(0x13181C,{roughness:.45}),cr=mat(0xB83D4B,{roughness:.55});
    man.add(mesh(new T.SphereGeometry(.76,26,20),wm,0,.7,0));
    bodyMid=mesh(new T.SphereGeometry(.55,26,20),wm,0,1.82,0);man.add(bodyMid);
    [0,1,2].forEach(i=>man.add(mesh(new T.SphereGeometry(.065,10,8),bk,0,1.6+i*.22,.52-i*.04,false)));
    head=new T.Group();head.position.set(0,2.76,0);man.add(head);
    head.add(mesh(new T.SphereGeometry(.43,26,20),wm));
    eyeL=mesh(new T.SphereGeometry(.056,12,10),bk,-.15,.08,.38,false);
    eyeR=mesh(new T.SphereGeometry(.056,12,10),bk,.15,.08,.38,false);
    head.add(eyeL,eyeR);
    const cone=mesh(new T.ConeGeometry(.072,.38,12),mat(0xE8823A),0,-.02,.53);
    cone.rotation.x=Math.PI/2;head.add(cone);
    mSmile=new T.Mesh(new T.TorusGeometry(.13,.02,6,18,Math.PI),bk);
    mSmile.position.set(0,-.12,.39);mSmile.rotation.z=Math.PI;head.add(mSmile);
    mO=new T.Mesh(new T.TorusGeometry(.044,.02,6,14),bk);
    mO.position.set(0,-.19,.41);mO.visible=false;head.add(mO);
    [-1,1].forEach(s=>{
      const c=new T.Mesh(new T.SphereGeometry(.065,10,8),new T.MeshBasicMaterial({color:0xD97B86,transparent:true,opacity:.45}));
      c.scale.set(1.2,.7,.3);c.position.set(s*.26,-.04,.32);c.rotation.y=s*.7;head.add(c);
    });
    hat=new T.Group();hat.position.set(0,.35,0);head.add(hat);
    hat.add(
      mesh(new T.CylinderGeometry(.45,.45,.05,24),bk,0,0,0),
      mesh(new T.CylinderGeometry(.26,.28,.38,24),bk,0,.21,0),
      mesh(new T.CylinderGeometry(.29,.29,.08,24),cr,0,.09,0)
    );
    const sc=mesh(new T.TorusGeometry(.45,.085,10,28),cr,0,2.32,0);
    sc.rotation.x=Math.PI/2;man.add(sc);
    const tail=mesh(new T.BoxGeometry(.15,.48,.07),cr,.2,2.04,.46);
    tail.rotation.z=.12;man.add(tail);
    const arm=s=>{
      const g=new T.Group();g.position.set(s*.5,1.98,0);
      const c=new T.CylinderGeometry(.028,.042,.96,6);c.translate(0,.48,0);
      g.add(mesh(c,mat(0x523522)));man.add(g);return g;
    };
    armR=arm(1);armL=arm(-1);

    /* velvet cranberry + champagne gold gift box */
    gift=new T.Group();gift.userData.tag='gift';gift.position.set(-2.9,0,1.45);gift.rotation.y=.35;world.add(gift);
    const gr=mat(0xB83D4B,{roughness:.42}),gd=mat(0xDDBB77,{roughness:.28,metalness:.58});
    gift.add(
      mesh(new T.BoxGeometry(.98,.68,.98),gr,0,.34,0),
      mesh(new T.BoxGeometry(1,.69,.17),gd,0,.34,0),
      mesh(new T.BoxGeometry(.17,.69,1),gd,0,.34,0)
    );
    lid=new T.Group();lid.position.set(0,.68,-.53);gift.add(lid);
    lid.add(
      mesh(new T.BoxGeometry(1.08,.19,1.08),gr,0,.095,.53),
      mesh(new T.BoxGeometry(1.1,.2,.17),gd,0,.095,.53),
      mesh(new T.BoxGeometry(.17,.2,1.1),gd,0,.095,.53)
    );
    [-1,1].forEach(s=>{
      const b=mesh(new T.TorusGeometry(.16,.048,8,18),gd,s*.16,.31,.53);
      b.rotation.y=s*.9;lid.add(b);
    });
    /* Soft volumetric Fresnel gift-box glow (zero hard cylinder edges!) */
    beamMat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
      uniforms:{uOp:{value:0},uT:{value:0}},
      vertexShader:'varying vec2 vUv;varying vec3 vN;varying vec3 vV;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
      fragmentShader:'varying vec2 vUv;varying vec3 vN;varying vec3 vV;uniform float uOp,uT;void main(){float edge=pow(clamp(abs(dot(normalize(vN),normalize(vV))),0.0,1.0),1.85);float vert=smoothstep(0.0,0.22,vUv.y)*pow(1.0-vUv.y,1.65);float shimmer=0.88+0.12*sin(vUv.x*18.84+uT*2.2)*sin(vUv.y*6.0-uT*1.6);vec3 col=mix(vec3(1.0,0.95,0.78),vec3(0.96,0.74,0.36),vUv.y);float a=edge*vert*shimmer*uOp;gl_FragColor=vec4(col*a,a);}'
    });
    beam=noRay(new T.Mesh(new T.CylinderGeometry(.92,.36,2.85,32,1,true),beamMat));
    beam.position.y=1.95;gift.add(beam);
    gl=noRay(new T.Sprite(new T.SpriteMaterial({map:soft,color:0xE8B862,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:0})));
    gl.position.y=1.05;gl.scale.setScalar(3.6);gift.add(gl);
    glCore=noRay(new T.Sprite(new T.SpriteMaterial({map:soft,color:0xFFF6DC,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:0})));
    glCore.position.y=.85;glCore.scale.setScalar(1.85);gift.add(glCore);
    gift_in=new T.PointLight(0xFFD27D,0,7.5);gift_in.position.set(0,.92,0);gift.add(gift_in);

    /* Full-height falling snow across entire background */
    const mk=(n,zr,z0,sz,op)=>{
      const g=new T.BufferGeometry(),a=new Float32Array(n*3);
      for(let i=0;i<n;i++)a.set([(Math.random()-.5)*22,-6+Math.random()*20,z0+Math.random()*zr],i*3);
      g.setAttribute('position',new T.BufferAttribute(a,3));
      const p=new T.Points(g,new T.PointsMaterial({size:sz,map:dot,color:0xF5EBD8,transparent:true,opacity:op,depthWrite:false}));
      p.frustumCulled=false;world.add(p);return p;
    };
    snowFar=mk(260,12,-6,.09,.72);snowNear=mk(90,5,4,.17,.82);

    applyTheme(S.dark,true);
    applyQ();
    resize();
    setExp();
    cam.position.set(0,by,bz);
    cam.lookAt(0,2.35,0);
    R.shadowMap.needsUpdate=true;
    R.render(scene,cam);
    ready=true;
    post({type:'ready'});
  }

  let shake=0,starE=0,haloT=1,waveE=0,exp=0,open=false,blinkT=2,blink=0,idleN=5,act=null;
  function setExp(){
    mSmile.visible=exp!==1;mO.visible=exp===1;
    const s=exp===1?1.3:1;eyeL.scale.set(s,1,s);eyeR.scale.set(s,1,s);
  }
  const tapTree=()=>{
    shake=1;burst(new T.Vector3(-.45,3.5,.6),70,[0xF5EBD8,0xCFE2E6],.8,3.2,2.2,.09,3.1);
    post({type:'interact',target:'tree'});
  };
  const tapStar=()=>{
    starE=1.9;haloT=0;burst(new T.Vector3(-.45,6.1,.3),44,[0xDDBB77,0xF5EBD8,0xFFB84D],3,1.2,1.6,.12,.3);
    post({type:'interact',target:'star'});
  };
  const tapMan=()=>{
    waveE=2.4;exp=(exp+1)%3;setExp();
    post({type:'interact',target:'man'});
  };
  const tapGift=()=>{
    open=!open;lid_s.t=open?-1.95:0;
    R.shadowMap.needsUpdate=true;
    if(open){
      burst(new T.Vector3(-2.9,1.0,1.45),28,[0xFFF4D2,0xDDBB77,0xFFD075],1.5,-0.55,1.9,.095,.55);
      if(S.wishes.length){
        const txt=S.wishes[Math.floor(Math.random()*S.wishes.length)];
        post({type:'wish',text:txt,duration:0});
      }
    }else{
      post({type:'hideWish'});
    }
    post({type:'interact',target:'gift'});
  };

  function raycastNDC(nx,ny){
    if(!ready)return;
    ndc.set(nx*2-1,-(ny*2-1));
    ray.setFromCamera(ndc,cam);
    const hit=ray.intersectObjects([tree,man,gift],true)[0];
    if(!hit)return;
    let o=hit.object;while(o&&!o.userData.tag)o=o.parent;
    if(o&&({tree:tapTree,star:tapStar,man:tapMan,gift:tapGift})[o.userData.tag]){
      ({tree:tapTree,star:tapStar,man:tapMan,gift:tapGift})[o.userData.tag]();
    }
  }

  let yaw=0,yawT=0,idleT=0,orbiting=false,orbitBase=0;

  function applyQ(){
    if(!R)return;
    const q=S.q;
    R.setPixelRatio(Math.min(window.devicePixelRatio||1,[0.95,1.35,1.75][q]));
    const s=[512,1024,1024][q];
    if(dir.shadow.mapSize.x!==s){
      dir.shadow.mapSize.set(s,s);
      if(dir.shadow.map){dir.shadow.map.dispose();dir.shadow.map=null}
    }
    R.shadowMap.needsUpdate=true;
    snowFar.geometry.setDrawRange(0,[110,240,260][q]);
    snowNear.geometry.setDrawRange(0,[32,80,90][q]);
    snowFar.visible=snowNear.visible=S.snow;
  }

  function applyTheme(d,instant){
    S.dark=!!d;
    Object.assign(L,d
      ? {hi:.78,di:.72,pi:1.85,ri:.58}
      : {hi:1.08,di:1.12,pi:.45,ri:.36}
    );
    L.hc.set(d?0x5B8694:0xE4F2F6);
    L.hg.set(d?0x0B2429:0xC8DDE0);
    L.dc.set(d?0xDCEBFF:0xFFF5DE);
    L.fc.set(d?0x081C22:0xEAF1F2);
    L.gc.set(d?0xBFD6DC:0xEEF5F7);
    L.pc.set(d?0x0F3B34:0x1E6251);
    if(snowFar){
      snowFar.material.color.set(d?0xF5EBD8:0xFFFFFF);
      snowNear.material.color.set(d?0xF5EBD8:0xFFFFFF);
    }
    if(sm2){
      sm2.color.set(d?0xF2D48E:0xE3A422);
      sm2.emissive.set(d?0xDDBB77:0xC48414);
    }
    if(glow){
      glow.material.opacity=d?1.0:0.42;
    }
    if(treeAura){
      treeAura.material.opacity=d?0.26:0.08;
    }
    if(instant&&hemi){
      hemi.color.copy(L.hc);hemi.groundColor.copy(L.hg);hemi.intensity=L.hi;
      dir.color.copy(L.dc);dir.intensity=L.di;fog.color.copy(L.fc);rim.intensity=L.ri;
      if(groundMat)groundMat.color.copy(L.gc);
      if(pineMat)pineMat.color.copy(L.pc);
    }
  }

  let bz=16.0,by=3.45;
  function resize(){
    if(!R)return;
    const w=window.innerWidth,h=window.innerHeight;
    if(!w||!h)return;
    R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
    bz=Math.max(15.8,15.8*0.96/cam.aspect);
  }
  window.addEventListener('resize',resize);

  let tt=0,rt=0,ent=1,last=0,sy=0;
  function loop(n){
    if(!active)return;
    raf=requestAnimationFrame(loop);
    const dt=Math.min(.05,Math.max(0,(n-last)/1000));last=n;rt+=dt;if(S.anim)tt+=dt;
    ent=Math.min(1,ent+dt/2.2);
    const e=1-Math.pow(1-ent,3);

    cam.position.set(0,by+(1-e)*2.0,bz*(1+(1-e)*.34));
    cam.lookAt(0,2.35,0);

    if(!orbiting){idleT+=dt;if(idleT>2.5)yawT*=Math.exp(-dt*1.5)}
    yaw+=(yawT-yaw)*Math.min(1,dt*6);
    world.rotation.y=yaw;

    const k=Math.min(1,dt*3.2);
    hemi.color.lerp(L.hc,k);hemi.groundColor.lerp(L.hg,k);hemi.intensity+=(L.hi-hemi.intensity)*k;
    dir.color.lerp(L.dc,k);dir.intensity+=(L.di+Math.sin(tt*.25)*.05-dir.intensity)*k;
    fog.color.lerp(L.fc,k);rim.intensity+=(L.ri-rim.intensity)*k;
    if(groundMat)groundMat.color.lerp(L.gc,k);
    if(pineMat)pineMat.color.lerp(L.pc,k);

    pl1.intensity=L.pi*(.86+.14*Math.sin(tt*1.2));
    pl2.intensity=(S.dark?.85:.3)*(.84+.16*Math.sin(tt*1.5+2));

    for(let ti=0;ti<twinkle.length;ti++){
      const tw=twinkle[ti],br=.58+.62*(.5+.5*Math.sin(tt*2.1+tw.ph));
      tw.m.color.copy(tw.baseC).multiplyScalar(br);
    }
    for(let si=0;si<sway.length;si++)sway[si].o.rotation.z=Math.sin(tt*1.3+sway[si].ph)*.085;
    shake*=Math.exp(-dt*3);
    tree.rotation.z=Math.sin(rt*30)*.05*shake;
    tree.rotation.x=Math.sin(tt*.7)*.006;

    starE*=Math.exp(-dt*1.1);starG.rotation.y=Math.sin(tt*.8)*.45;
    sm2.emissiveIntensity=(S.dark?1.15:0.75)+starE*1.7;
    glow.scale.setScalar((S.dark?2.7:1.85)+starE*2.1+Math.sin(tt*2)*.14);
    starL.intensity=(S.dark?1.4:0.65)+starE*3.2;
    if(haloT<1){haloT+=dt*.8;halo.scale.setScalar(2+haloT*11);halo.material.opacity=(1-haloT)*.72}

    waveE=Math.max(0,waveE-dt);const w=Math.min(1,waveE*3);
    bodyMid.scale.y=1+Math.sin(tt*1.6)*.016;
    armR.rotation.z=-2.3+w*(1.7+Math.sin(rt*13)*.35);
    armL.rotation.z=2.3+Math.sin(tt*1.2)*.04;
    blinkT-=dt;if(blinkT<0){blinkT=2+Math.random()*3;blink=.16}blink-=dt;
    const ba=blink>0?Math.sin(blink/.16*Math.PI):0;
    eyeL.scale.y=(exp===2?.12:1-ba*.92)*(exp===1?1.3:1);
    eyeR.scale.y=(1-ba*.92)*(exp===1?1.3:1);
    idleN-=dt;
    if(S.anim&&idleN<0&&!act){idleN=6+Math.random()*5;act={k:Math.floor(Math.random()*3),t:0}}
    let hop=0,lk=0,ht=0;
    if(act){
      act.t+=dt;const a=act.t;
      if(act.k===0){hop=a<1?Math.abs(Math.sin(a*Math.PI*2))*.22:0;if(a>1)act=null}
      else if(act.k===1){lk=Math.sin(Math.min(a/1.8,1)*Math.PI)*.8;if(a>1.8)act=null}
      else{ht=Math.sin(Math.min(a/1.2,1)*Math.PI)*.45;if(a>1.2)act=null}
    }
    man.position.y=hop;head.rotation.y=lk;head.rotation.z=Math.sin(tt*.8)*.07;hat.rotation.z=ht;

    lid.rotation.x=spring(lid_s,dt);
    const g=open?1:0,gk=Math.min(1,dt*4.5);
    const breath=.88+.12*Math.sin(rt*2.6);
    beamMat.uniforms.uT.value=rt;
    beamMat.uniforms.uOp.value+=(g*.52*breath-beamMat.uniforms.uOp.value)*gk;
    gl.material.opacity+=(g*.76*breath-gl.material.opacity)*gk;
    gl.scale.setScalar(3.3+g*0.35*breath);
    glCore.material.opacity+=(g*.88*breath-glCore.material.opacity)*gk;
    gift_in.intensity+=(g*2.6*breath-gift_in.intensity)*gk;

    for(let i=0;i<pops.length;i++){
      const p=pops[i];p.o.scale.setScalar(Math.max(.001,spring(p.s,dt,90,8)));
    }

    if(S.anim&&S.snow){
      const aF=snowFar.geometry.attributes.position.array;
      for(let i=0;i<aF.length;i+=3){
        aF[i+1]-=dt*.5*(.6+(i%7)*.05);aF[i]+=Math.sin(tt*.8+i)*dt*.12;
        if(aF[i+1]<0){aF[i+1]=11;aF[i]=(Math.random()-.5)*18}
      }
      snowFar.geometry.attributes.position.needsUpdate=true;
      const aN=snowNear.geometry.attributes.position.array;
      for(let i=0;i<aN.length;i+=3){
        aN[i+1]-=dt*(.6+(i%7)*.05);aN[i]+=Math.sin(tt*.8+i)*dt*.12;
        if(aN[i+1]<0){aN[i+1]=11;aN[i]=(Math.random()-.5)*18}
      }
      snowNear.geometry.attributes.position.needsUpdate=true;
    }

    for(let i=bursts.length-1;i>=0;i--){
      const b=bursts[i];b.age+=dt;
      const a=b.o.geometry.attributes.position.array;
      for(let j=0;j<b.n;j++){
        const v=b.v[j];v.y-=b.g*dt;
        a[j*3]+=v.x*dt;a[j*3+1]+=v.y*dt;a[j*3+2]+=v.z*dt;
      }
      b.o.geometry.attributes.position.needsUpdate=true;
      b.o.material.opacity=Math.max(0,1-b.age/b.life);
      if(b.age>b.life){world.remove(b.o);b.o.geometry.dispose();b.o.material.dispose();bursts.splice(i,1)}
    }

    R.render(scene,cam);
  }

  function sync(){
    const shouldRun=ready&&!S.paused&&!document.hidden;
    if(shouldRun&&!active){active=true;last=performance.now();raf=requestAnimationFrame(loop)}
    else if(!shouldRun){active=false;if(raf)cancelAnimationFrame(raf)}
  }
  document.addEventListener('visibilitychange',sync);

  window.__LG3D={
    setTheme:(d)=>{applyTheme(d,false)},
    setAnim:(v)=>{S.anim=!!v},
    setSnow:(v)=>{S.snow=!!v;if(snowFar){snowFar.visible=snowNear.visible=S.snow}},
    setQuality:(q)=>{S.q=q;applyQ()},
    setPaused:(p)=>{S.paused=!!p;sync()},
    setWishes:(w)=>{if(Array.isArray(w)&&w.length)S.wishes=w},
    setScrollY:(y)=>{sy=y},
    pickAt:(nx,ny)=>{raycastNDC(nx,ny)},
    orbitStart:()=>{orbiting=true;orbitBase=yawT;idleT=0},
    orbitMove:(dnx)=>{if(!orbiting)return;yawT=clamp(orbitBase+dnx*2.4,-.7,.7);idleT=0},
    orbitEnd:()=>{orbiting=false},
    replayEntrance:()=>{ent=0},
    addBauble:(hex)=>{
      if(!ready)return;
      addBauble(hex,true);
      R.shadowMap.needsUpdate=true;
      burst(new T.Vector3(-.45,3.5,1.8),18,[hex,0xF5EBD8,0xDDBB77],1.7,2,1.1,.1,.45);
    },
    addGift:()=>{if(ready){addGift();R.shadowMap.needsUpdate=true}},
    tapStar:()=>{if(ready)tapStar()},
    celebrate:(msg)=>{
      if(!ready)return;
      if(msg)post({type:'wish',text:msg,duration:4800});
      starE=2.3;haloT=0;
      const c=[0xDDBB77,0xF5EBD8,0xB83D4B,0x65C7A3,0xFFE09A];
      [0,350,700].forEach(t=>setTimeout(()=>burst(new T.Vector3((Math.random()-.5)*5,5.3+Math.random()*2,1),90,c,6,3.5,2.6,.16,1.5),t));
    }
  };

  try{build();sync()}catch(err){post({type:'webglError',message:String(err)})}
})();
</script>
</body>
</html>`;
}
