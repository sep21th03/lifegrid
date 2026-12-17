import { THREE_MIN_JS } from './threeSource';

export interface TetSceneHtmlOptions {
  isDark: boolean;
  anim: boolean;
  petals: boolean;
  quality: 0 | 1 | 2;
  wishes: string[];
}

export function buildTetSceneHtml(opts: TetSceneHtmlOptions): string {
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
  const T=window.THREE;
  const post=(msg)=>{try{window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify(msg))}catch(e){}};
  if(!T){post({type:'webglError'});return;}

  const S={
    anim:${opts.anim ? 'true' : 'false'},
    petals:${opts.petals ? 'true' : 'false'},
    q:${opts.quality},
    dark:${opts.isDark ? 'true' : 'false'},
    paused:false,
    wishes:${safeWishes}
  };

  let seed=27;
  const rr=()=>(seed=seed*16807%2147483647)/2147483647;
  const rnd=(a,b)=>a+rr()*(b-a);
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  const cl=v=>Math.min(1,Math.max(0,v));
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const _m=new T.Matrix4(),_q=new T.Quaternion(),_s=new T.Vector3(),_e=new T.Euler(),UP=V(0,1,0);

  const cv=document.getElementById('cv');
  let R,scene,cam,world,hemi,sun,rim,bounce,tree,lion,groundMat;
  let ready=false,active=false,raf=0;

  const mat=(c,o={})=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.75},o));
  function mesh(g,m,x=0,y=0,z=0,cast=true){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;return o}
  function cvTex(w,h,fn,rep){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    fn(c.getContext('2d'),w,h);
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;
    if(rep)t.repeat.set(rep[0],rep[1]);
    t.anisotropy=2;return t;
  }
  function smoothN(g){
    g.computeVertexNormals();
    const p=g.attributes.position,n=g.attributes.normal,m=new Map();
    const k=i=>Math.round(p.getX(i)*1e3)+','+Math.round(p.getY(i)*1e3)+','+Math.round(p.getZ(i)*1e3);
    for(let i=0;i<p.count;i++){const a=k(i);let e=m.get(a);if(!e){e=[0,0,0];m.set(a,e)}e[0]+=n.getX(i);e[1]+=n.getY(i);e[2]+=n.getZ(i)}
    for(let i=0;i<p.count;i++){const e=m.get(k(i)),l=Math.hypot(e[0],e[1],e[2])||1;n.setXYZ(i,e[0]/l,e[1]/l,e[2]/l)}
    return g;
  }
  function mergeG(gs){
    const P=[],N=[],U=[],C=[],I=[];let o=0;
    gs.forEach(g=>{
      const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,c=g.attributes.color;
      for(let i=0;i<p.count;i++){
        P.push(p.getX(i),p.getY(i),p.getZ(i));
        N.push(n.getX(i),n.getY(i),n.getZ(i));
        U.push(u?u.getX(i):0,u?u.getY(i):0);
        if(c)C.push(c.getX(i),c.getY(i),c.getZ(i));
      }
      const ix=g.index;
      if(ix)for(let i=0;i<ix.count;i++)I.push(ix.getX(i)+o);
      else for(let i=0;i<p.count;i++)I.push(i+o);
      o+=p.count;
    });
    const m=new T.BufferGeometry();
    m.setAttribute('position',new T.Float32BufferAttribute(P,3));
    m.setAttribute('normal',new T.Float32BufferAttribute(N,3));
    m.setAttribute('uv',new T.Float32BufferAttribute(U,2));
    if(C.length)m.setAttribute('color',new T.Float32BufferAttribute(C,3));
    m.setIndex(I);return m;
  }
  function tube(pts,r0,r1,seg=12,rad=7,noise=.05){
    const c=new T.CatmullRomCurve3(pts),g=new T.TubeGeometry(c,seg,1,rad,false),p=g.attributes.position,col=[];
    for(let i=0;i<=seg;i++){
      const q=c.getPointAt(i/seg),t=i/seg,r=r0+(r1-r0)*t;
      for(let j=0;j<=rad;j++){
        const k=i*(rad+1)+j,n=1+noise*Math.sin(i*2.1+(j%rad)*1.7);
        p.setXYZ(k,q.x+(p.getX(k)-q.x)*r*n,q.y+(p.getY(k)-q.y)*r*n,q.z+(p.getZ(k)-q.z)*r*n);
        const s=.64+.36*t;col.push(s,s,s);
      }
    }
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    return smoothN(g);
  }

  const U={value:0},UG={value:0};
  function swayM(m,k=1,fl=0){
    m.customProgramCacheKey=()=>'sw'+k+'_'+fl;
    m.onBeforeCompile=s=>{
      s.uniforms.uT=U;s.uniforms.uG=UG;
      s.vertexShader='uniform float uT;uniform float uG;\\n'+s.vertexShader.replace('#include <project_vertex>',\`vec4 mvPosition=vec4(transformed,1.0);
#ifdef USE_INSTANCING
mvPosition=instanceMatrix*mvPosition;
#endif
float hh=max(mvPosition.y-1.1,0.0);hh*=hh;float gg=(1.0+uG*2.6)*\${k.toFixed(2)};
mvPosition.x+=(sin(uT*1.3+mvPosition.y*1.2+mvPosition.z*.7)*.011+\${fl.toFixed(2)}*sin(uT*3.1+mvPosition.x*5.0+mvPosition.y*3.0)*.007)*hh*gg;
mvPosition.z+=(cos(uT*1.05+mvPosition.y*1.1+mvPosition.x*.8)*.008)*hh*gg;
mvPosition=modelViewMatrix*mvPosition;
gl_Position=projectionMatrix*mvPosition;\`);
    };
    return m;
  }

  let AOT;
  function aoPlane(w,d,x,z,a=.55){
    AOT=AOT||cvTex(64,64,(c,W,H)=>{
      const g=c.createRadialGradient(32,32,2,32,32,32);
      g.addColorStop(0,'rgba(28,8,0,.72)');g.addColorStop(.6,'rgba(28,8,0,.24)');g.addColorStop(1,'rgba(28,8,0,0)');
      c.fillStyle=g;c.fillRect(0,0,W,H);
    });
    const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:AOT,transparent:true,depthWrite:false,opacity:a,toneMapped:false}));
    m.rotation.x=-Math.PI/2;m.position.set(x,.075,z);m.renderOrder=1;m.raycast=()=>{};return m;
  }

  let FLG=null,STG=null;
  function flGeo(){
    if(FLG)return FLG;
    const sh=new T.Shape();sh.absellipse(0,.165,.128,.168,0,6.2832,false);
    const gs=[];
    for(let k=0;k<5;k++){
      const g=new T.ShapeGeometry(sh,10),p=g.attributes.position,c=[];
      for(let i=0;i<p.count;i++){
        const y=p.getY(i),x=p.getX(i);
        p.setZ(i,y*y*1.6+x*x*0.8);
        const a=cl(y/.33);
        /* Bright Radiant Sunshine Mai Yellow */
        c.push(1.0, 0.88+0.12*a, 0.14+0.28*a);
      }
      g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.rotateZ(k*1.2566);gs.push(g);
    }
    FLG=smoothN(mergeG(gs));return FLG;
  }
  function stGeo(){
    if(STG)return STG;
    const gs=[new T.CircleGeometry(.055,8)];gs[0].translate(0,0,.028);
    for(let k=0;k<8;k++){const s=new T.SphereGeometry(.018,5,4);s.translate(Math.cos(k*.785)*.068,Math.sin(k*.785)*.068,.052);gs.push(s)}
    STG=mergeG(gs);return STG;
  }
  function leafGeo(){
    const sh=new T.Shape();sh.moveTo(0,0);sh.quadraticCurveTo(.085,.12,0,.3);sh.quadraticCurveTo(-.085,.12,0,0);
    const g=new T.ShapeGeometry(sh,7),p=g.attributes.position,c=[];
    for(let i=0;i<p.count;i++){const y=p.getY(i),x=p.getX(i);p.setZ(i,y*y*.9-Math.abs(x)*.5);const s=.5+y*1.6;c.push(s*.8,s,s*.7)}
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));return smoothN(g);
  }

  const mai={F:[],P:[],charms:[]};
  let goldMat,redLacquer,creamPlush,blkGloss;

  /* ===== LUSH FULL-BLOOM GOLDEN MAI TREE ===== */
  function buildMai(){
    const BARK=cvTex(256,256,(x,w,h)=>{
      x.fillStyle='#5c3d28';x.fillRect(0,0,w,h);
      for(let i=0;i<140;i++){x.strokeStyle='rgba('+(25+rr()*30|0)+','+(14+rr()*18|0)+',8,'+(.25+rr()*.4)+')';x.lineWidth=1+rr()*3.2;x.beginPath();let y=rr()*h;x.moveTo(0,y);for(let k=1;k<=8;k++){y+=(rr()-.5)*8;x.lineTo(k*w/8,y)}x.stroke()}
    },[2,1]);
    const POTT=cvTex(256,256,(x,w,h)=>{
      x.fillStyle='#f8f6f2';x.fillRect(0,0,w,h);x.strokeStyle='#224a94';x.fillStyle='rgba(34,74,148,.14)';x.lineWidth=5;
      [34,62,212,240].forEach(y=>{x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke()});x.lineWidth=3;
      for(let i=0;i<8;i++){const cx=i*32+16;x.beginPath();x.arc(cx,138,22,0,6.28);x.stroke();x.beginPath();x.arc(cx,138,9,0,6.28);x.fill();x.stroke()}
    },[2,1]);

    const g=new T.Group();g.position.set(-.72,0,-.15);
    const pf=[[0,0],[.52,0],[.62,.06],[.8,.42],[.88,.7],[.82,.94],[.88,1.0],[.9,1.07],[.82,1.07],[.76,1.01]].map(a=>new T.Vector2(a[0],a[1]));
    const pot=new T.Mesh(smoothN(new T.LatheGeometry(pf,40)),new T.MeshPhysicalMaterial({map:POTT,roughness:.24,clearcoat:.9,clearcoatRoughness:.12}));
    pot.castShadow=pot.receiveShadow=true;g.add(pot);
    g.add(mesh(new T.CylinderGeometry(.78,.78,.1,32),mat(0x3a2618,{roughness:1}),0,.98,0,false));
    g.add(aoPlane(3.6,3.6,0,0,.68));

    const bk=swayM(new T.MeshStandardMaterial({map:BARK,color:0xc9ae92,roughness:.92,vertexColors:true}),.5);
    const tp=[V(.04,.96,0),V(.32,1.5,.14),V(-.18,2.15,-.08),V(.2,2.78,.1),V(-.04,3.35,0)];
    const trunk=new T.CatmullRomCurve3(tp),geos=[tube(tp,.4,.11,24,10,.09)],att=[];
    const grow=(p,d,len,r,l)=>{
      const ax=V(-d.z,0,d.x).normalize(),side=ax.clone().multiplyScalar(rnd(-.38,.38)*len);
      const pts=[p.clone(),p.clone().addScaledVector(d,len*.34).add(side),p.clone().addScaledVector(d,len*.7).addScaledVector(side,-.65).add(V(0,len*.1,0)),p.clone().addScaledVector(d,len)];
      pts.forEach(q=>{q.y=Math.max(q.y,1.2)});
      geos.push(tube(pts,r,Math.max(.014,r*.55),l<3?10:6,l<3?6:5,.05));
      att.push({cv:new T.CatmullRomCurve3(pts),l});
      if(l>=4)return;
      const nC=l===1?3:l===2?3:2;
      for(let i=0;i<nC;i++){
        const nd=d.clone().applyAxisAngle(UP,rnd(-1.05,1.05)*(i%2?1:-1)).applyAxisAngle(ax,rnd(.38,.82)*(i%2?1:-1)).add(V(0,.26,0)).normalize();
        grow(p.clone().lerp(pts[3],l===1?.35+i*.22:rnd(.35,.85)),nd,len*rnd(.62,.78),r*.6,l+1);
      }
    };
    [[.24,0,.22,1.95],[.38,2.2,.34,1.88],[.52,4.3,.44,1.72],[.66,1.1,.56,1.58],[.8,3.2,.68,1.38],[.96,5.4,1.05,1.15]].forEach(t=>{
      const az=t[1],el=t[2];
      grow(trunk.getPointAt(t[0]),V(Math.cos(az)*Math.cos(el),Math.sin(el)+.16,Math.sin(az)*Math.cos(el)).normalize(),t[3],.12*(1.2-t[0]*.45),1);
    });
    const bm=new T.Mesh(mergeG(geos),bk);bm.castShadow=bm.receiveShadow=true;g.add(bm);

    /* DENSE LUSH GOLDEN BLOSSOMS (~640 vibrant 5-petal flowers across the full crown!) */
    const FP=[],BP=[],LP=[];
    att.forEach(o=>{
      const l=o.l;
      const nf=l>=4?8:l===3?6:l===2?5:2;
      const nb=l>=4?2:l===3?1:0;
      const nl=l>=4?1:l===3?1:1;
      for(let i=0;i<nf;i++){
        const t=Math.min(1, 0.18 + 0.82*(i+rr()*0.8)/nf);
        FP.push(o.cv.getPoint(t).add(V(rnd(-.18,.18),rnd(-.08,.18),rnd(-.18,.18))));
      }
      for(let i=0;i<nb;i++){const t=rnd(.35,1);BP.push({p:o.cv.getPoint(t).add(V(rnd(-.07,.07),rnd(0,.1),rnd(-.07,.07))),tg:o.cv.getTangent(t)})}
      for(let i=0;i<nl;i++){const t=rnd(.25,.9);LP.push({p:o.cv.getPoint(t),tg:o.cv.getTangent(t)})}
    });

    const flowerMat=swayM(new T.MeshStandardMaterial({
      color:0xffffff,
      emissive:0xffd426,
      emissiveIntensity:0.28,
      roughness:.38,
      side:T.DoubleSide,
      vertexColors:true
    }),1,.42);
    const fm=new T.InstancedMesh(flGeo(),flowerMat,FP.length);
    const sm=new T.InstancedMesh(stGeo(),swayM(new T.MeshStandardMaterial({color:0xd96408,emissive:0x7a2e00,emissiveIntensity:.22,roughness:.55}),1,.42),FP.length);
    const TINT=[0xffffff,0xfff8d6,0xfff0a8,0xfffce4,0xffe97d];
    mai.F=FP.map((p,i)=>{
      const out=V(p.x,0,p.z).normalize(),dir=out.multiplyScalar(.42).add(V(rnd(-.38,.38),rnd(.08,.55),.85)).normalize();
      const q=new T.Quaternion().setFromUnitVectors(V(0,0,1),dir).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),rnd(0,6.28)));
      fm.setColorAt(i,new T.Color(TINT[i%5]));
      return{p,q,s:rnd(1.15,1.65),d:rnd(0,1.2),fall:rnd(12,380)};
    });
    fm.castShadow=true;g.add(fm,sm);mai.fm=fm;mai.sm=sm;

    const bud=new T.InstancedMesh(new T.SphereGeometry(.058,7,5),swayM(mat(0xdcb428,{roughness:.65,emissive:0x553b00,emissiveIntensity:.15}),1),BP.length);
    BP.forEach((b,i)=>{_m.compose(b.p,_q.setFromUnitVectors(UP,b.tg),_s.set(1,1.45,1));bud.setMatrixAt(i,_m)});g.add(bud);

    const lf=new T.InstancedMesh(leafGeo(),swayM(new T.MeshStandardMaterial({color:0xffffff,roughness:.62,side:T.DoubleSide,vertexColors:true}),1,1),LP.length);
    const GC=[0x62b843,0x4da33b,0x82cf58,0x43913b];
    LP.forEach((b,i)=>{
      const dir=b.tg.clone().add(V(rnd(-.9,.9),rnd(-.4,.6),rnd(-.9,.9))).normalize();
      _m.compose(b.p,_q.setFromUnitVectors(UP,dir).multiply(new T.Quaternion().setFromAxisAngle(UP,rnd(0,6.28))),_s.setScalar(rnd(.95,1.55)));
      lf.setMatrixAt(i,_m);lf.setColorAt(i,new T.Color(GC[i%4]));
    });
    g.add(lf);

    /* Hanging Red-and-Gold Lì Xì Envelopes swaying gently on Mai branches */
    const lixiCoords=[[-1.15,2.55,.65],[.95,2.75,.55],[-.65,3.55,.45],[.55,3.3,-.4],[-1.35,1.95,.25]];
    mai.charms=[];
    lixiCoords.forEach(([cx,cy,cz],idx)=>{
      const pv=new T.Group();pv.position.set(cx,cy,cz);
      pv.add(
        mesh(new T.CylinderGeometry(.007,.007,.24,5),goldMat,0,-.12,0,false),
        mesh(new T.BoxGeometry(.22,.32,.045),redLacquer,0,-.34,0,true),
        mesh(new T.BoxGeometry(.225,.055,.05),goldMat,0,-.29,0,false),
        mesh(new T.SphereGeometry(.032,8,6),goldMat,0,-.34,.025,false),
        mesh(new T.CylinderGeometry(.012,.022,.14,6),goldMat,0,-.56,0,false)
      );
      g.add(pv);mai.charms.push({o:pv,ph:idx*1.4});
    });

    /* 75 Fluttering Falling Mai Petals */
    const ps=new T.Shape();ps.absellipse(0,.1,.09,.12,0,6.28,false);
    const pg=new T.ShapeGeometry(ps,8),pp=pg.attributes.position,pc=[];
    for(let i=0;i<pp.count;i++){pp.setZ(i,pp.getY(i)*pp.getY(i)*2.0);pc.push(1,.78,.12)}
    pg.setAttribute('color',new T.Float32BufferAttribute(pc,3));smoothN(pg);
    const PN=75,pm=new T.InstancedMesh(pg,new T.MeshStandardMaterial({color:0xffffff,emissive:0xffa800,emissiveIntensity:.2,roughness:.55,side:T.DoubleSide,vertexColors:true}),PN);
    pm.frustumCulled=false;
    mai.P=[];
    for(let i=0;i<PN;i++){
      mai.P.push({on:false,rest:0,p:V(0,-9,0),v:V(0,0,0),w:V(0,0,0),r:new T.Euler(),sc:1});
      pm.setMatrixAt(i,_m.compose(V(0,-9,0),_q.identity(),_s.setScalar(.001)));
    }
    mai.pm=pm;g.add(pm);

    const hb=new T.Mesh(new T.CylinderGeometry(2.5,1.2,4.6,8),new T.MeshBasicMaterial({visible:false}));
    hb.position.y=3.1;g.add(hb);g.userData.tag='tree';
    return g;
  }

  /* ===== SCULPTED DESIGNER-TOY 3D DANCING LION (LÂN TẾT CUTE CAO CẤP) ===== */
  const lan={};
  function buildCuteLion(){
    const L=new T.Group();
    L.position.set(2.15,0,1.45);
    L.rotation.y=-0.38;
    L.scale.setScalar(0.95);
    lion=L;

    const root=new T.Group();
    root.position.y=0.92;
    L.add(root);
    lan.root=root;

    const blushMat=mat(0xff7f8e,{roughness:.65});
    const tealAccent=mat(0x238a6b,{roughness:.45,metalness:.1});
    const innerMouth=mat(0x520810,{roughness:.85});

    /* Chubby Rounded Lion Body + Brocade Cape */
    const bodyG=new T.Group();
    root.add(bodyG);
    lan.body=bodyG;

    const torso=mesh(new T.SphereGeometry(0.68,32,24),redLacquer,0,-0.06,-0.25);
    torso.scale.set(0.96,0.92,1.15);
    bodyG.add(torso);

    /* Golden ceremonial sash & belly medallion */
    const sash=mesh(new T.TorusGeometry(0.64,0.06,12,36),goldMat,0,-0.02,-0.16,false);
    sash.rotation.x=Math.PI/2.3;
    bodyG.add(sash);
    const belly=mesh(new T.SphereGeometry(0.42,24,18),creamPlush,0,-0.14,0.22,false);
    belly.scale.set(1,0.95,0.55);
    bodyG.add(belly);
    const bell=mesh(new T.SphereGeometry(0.14,18,14),goldMat,0,0.12,0.54);
    bodyG.add(bell);

    /* Back decorative gold/emerald ridge cloud puffs */
    for(let i=0;i<4;i++){
      const puff=mesh(new T.SphereGeometry(0.16-i*0.015,16,12),i%2?goldMat:creamPlush,0,0.44-i*0.08,-0.22-i*0.24,false);
      bodyG.add(puff);
    }

    /* Chubby Animated Legs with Soft Cloud Cuffs & Gold Shoes */
    lan.legs=[];
    const makeLeg=(x,z,ph)=>{
      const legG=new T.Group();
      legG.position.set(x,-0.46,z);
      bodyG.add(legG);
      legG.add(mesh(new T.CylinderGeometry(0.16,0.17,0.34,18),redLacquer,0,-0.15,0));
      /* Fluffy cloud cuff around ankle */
      for(let k=0;k<6;k++){
        const a=k/6*6.2832;
        legG.add(mesh(new T.SphereGeometry(0.085,12,10),creamPlush,Math.cos(a)*0.15,-0.28,Math.sin(a)*0.15,false));
      }
      const shoe=mesh(new T.SphereGeometry(0.17,18,14),goldMat,0,-0.38,0.06);
      shoe.scale.set(1.0,0.62,1.32);
      legG.add(shoe);
      lan.legs.push({g:legG,ph});
    };
    makeLeg(-0.34,0.18,0);
    makeLeg(0.34,0.18,Math.PI);
    makeLeg(-0.32,-0.58,Math.PI);
    makeLeg(0.32,-0.58,0);

    /* Fluffy Cloud-Puff Wagging Tail */
    const tailG=new T.Group();
    tailG.position.set(0,0.02,-0.92);
    bodyG.add(tailG);
    lan.tail=tailG;
    tailG.add(
      mesh(new T.SphereGeometry(0.18,16,12),redLacquer,0,0.12,-0.14),
      mesh(new T.SphereGeometry(0.22,18,14),creamPlush,0,0.28,-0.26),
      mesh(new T.SphereGeometry(0.14,14,10),goldMat,0.12,0.36,-0.28,false),
      mesh(new T.SphereGeometry(0.13,14,10),goldMat,-0.12,0.34,-0.3,false)
    );

    /* ===== HERO CHARISMATIC LION HEAD ===== */
    const H=new T.Group();
    H.position.set(0,0.72,0.28);
    root.add(H);
    lan.H=H;

    /* Main Glossy Crimson Lacquered Head Dome */
    const cranium=mesh(new T.SphereGeometry(0.76,36,28),redLacquer,0,0.08,0);
    cranium.scale.set(1.06,0.92,0.98);
    H.add(cranium);

    /* Sculpted Snout / Cheek Bridge */
    const snout=mesh(new T.SphereGeometry(0.52,28,22),redLacquer,0,-0.14,0.44);
    snout.scale.set(1.25,0.68,0.82);
    H.add(snout);

    /* Golden Forehead Crown Ornament & Glowing Forehead Mirror */
    const crownArc=mesh(new T.TorusGeometry(0.58,0.045,10,32,Math.PI*0.76),goldMat,0,0.24,0.44,false);
    crownArc.rotation.z=Math.PI*0.12;
    crownArc.rotation.x=-0.22;
    H.add(crownArc);
    const mirrorRim=mesh(new T.TorusGeometry(0.13,0.032,10,24),goldMat,0,0.36,0.66,false);
    H.add(mirrorRim);
    const mirrorGem=mesh(new T.SphereGeometry(0.105,18,14),mat(0xfff4d0,{roughness:.15,metalness:.85,emissive:0xffcc44,emissiveIntensity:.35}),0,0.36,0.65,false);
    mirrorGem.scale.z=0.45;
    H.add(mirrorGem);

    /* Curved Golden Unicorn Horn (Sừng Lân) on Crown */
    const hornPts=[V(0,0.68,0.22),V(0,0.98,0.28),V(0,1.18,0.12),V(0,1.22,-0.04)];
    H.add(
      mesh(new T.CylinderGeometry(0.13,0.18,0.09,18),goldMat,0,0.68,0.22),
      mesh(tube(hornPts,0.11,0.025,14,10,0),goldMat,0,0,0)
    );
    /* Cute Pom-Pom Ball at the tip of the horn */
    H.add(mesh(new T.SphereGeometry(0.085,14,12),creamPlush,0,1.22,-0.04,false));

    /* Big Sparkling Expressive Eyes (Double Catchlights + Gold Eyelids) */
    lan.eyes=[];
    [-1,1].forEach(s=>{
      const eyeG=new T.Group();
      eyeG.position.set(s*0.32,0.14,0.64);
      eyeG.rotation.y=s*0.22;
      const whiteBall=mesh(new T.SphereGeometry(0.185,22,18),creamPlush,0,0,0,false);
      whiteBall.scale.set(1.06,1.08,0.72);
      const iris=mesh(new T.SphereGeometry(0.125,18,14),blkGloss,0,-0.01,0.085,false);
      iris.scale.z=0.6;
      const catch1=mesh(new T.SphereGeometry(0.044,10,8),new T.MeshBasicMaterial({color:0xffffff}),0.045,0.055,0.155,false);
      const catch2=mesh(new T.SphereGeometry(0.022,8,6),new T.MeshBasicMaterial({color:0xffffff}),-0.035,-0.035,0.155,false);
      const lidRim=mesh(new T.TorusGeometry(0.195,0.032,10,24,Math.PI*1.1),goldMat,0,0.01,0.03,false);
      lidRim.rotation.z=-0.16;
      eyeG.add(whiteBall,iris,catch1,catch2,lidRim);
      H.add(eyeG);
      lan.eyes.push(eyeG);

      /* Fluffy Cloud Eyebrow (Soft overlapping white spheres!) */
      for(let k=0;k<4;k++){
        const bx=s*(0.16+k*0.105), by=0.38+Math.sin(k*0.9)*0.05, bz=0.66-k*0.06;
        H.add(mesh(new T.SphereGeometry(0.095-k*0.008,14,12),creamPlush,bx,by,bz,false));
      }

      /* Rosy Cute Cheek Blush */
      const blush=mesh(new T.SphereGeometry(0.11,14,10),blushMat,s*0.48,-0.08,0.58,false);
      blush.scale.set(1.2,0.72,0.35);
      H.add(blush);
    });

    /* Cute Plump Golden Nose */
    const nose=mesh(new T.SphereGeometry(0.15,20,16),goldMat,0,-0.03,0.82);
    nose.scale.set(1.38,0.86,0.92);
    H.add(nose);
    [-1,1].forEach(s=>H.add(mesh(new T.SphereGeometry(0.028,8,6),blkGloss,s*0.075,-0.05,0.94,false)));

    /* Articulated Joyful Smiling Jaw + White Cloud Beard */
    const jawG=new T.Group();
    jawG.position.set(0,-0.25,0.35);
    H.add(jawG);
    lan.jaw=jawG;
    const jawBase=mesh(new T.SphereGeometry(0.46,24,18),redLacquer,0,-0.1,0.12);
    jawBase.scale.set(1.18,0.46,0.92);
    jawG.add(jawBase);
    const mouthCavity=mesh(new T.SphereGeometry(0.38,20,14),innerMouth,0,0.02,0.16,false);
    mouthCavity.scale.set(1.15,0.32,0.82);
    jawG.add(mouthCavity);
    const tongue=mesh(new T.SphereGeometry(0.18,16,12),blushMat,0,0.04,0.32,false);
    tongue.scale.set(1.2,0.42,1.1);
    jawG.add(tongue);
    /* Cute rounded white teeth */
    for(let i=-2;i<=2;i++){
      jawG.add(mesh(new T.SphereGeometry(0.046,10,8),creamPlush,i*0.1,0.04,0.46-Math.abs(i)*0.025,false));
    }
    /* Soft cloud beard puffs under chin */
    for(let i=-3;i<=3;i++){
      jawG.add(mesh(new T.SphereGeometry(0.115-Math.abs(i)*0.008,14,12),creamPlush,i*0.13,-0.22,0.38-Math.abs(i)*0.05,false));
    }

    /* Iconic Sculpted Fluffy Cloud Mane Ring (Zero Spiky Cones!) */
    const maneG=new T.Group();
    H.add(maneG);
    lan.mane=maneG;
    const maneCount=16;
    for(let i=0;i<maneCount;i++){
      const a=(i/maneCount)*6.2832;
      const mx=Math.cos(a)*0.82, my=Math.sin(a)*0.72+0.06, mz=-0.04+Math.cos(a*2)*0.06;
      const puffMat=(i%4===0)?goldMat:(i%4===2?tealAccent:creamPlush);
      const puff=mesh(new T.SphereGeometry(0.21+(i%2)*0.03,16,14),puffMat,mx,my,mz,true);
      maneG.add(puff);
    }

    /* Expressive Floppy Ears with Gold Trim & White Tufts */
    lan.ears=[];
    [-1,1].forEach(s=>{
      const earG=new T.Group();
      earG.position.set(s*0.66,0.52,0.08);
      earG.rotation.z=-s*0.42;
      const outer=mesh(new T.SphereGeometry(0.24,18,14),redLacquer,s*0.08,0.16,0);
      outer.scale.set(0.85,1.25,0.42);
      const inner=mesh(new T.SphereGeometry(0.15,14,12),goldMat,s*0.08,0.15,0.07,false);
      inner.scale.set(0.75,1.1,0.3);
      const tuft=mesh(new T.SphereGeometry(0.1,12,10),creamPlush,s*0.12,0.38,0,false);
      earG.add(outer,inner,tuft);
      H.add(earG);
      lan.ears.push(earG);
    });

    L.add(aoPlane(2.6,2.8,0,-0.2,.62));
    const hb=new T.Mesh(new T.BoxGeometry(2.4,2.8,2.6),new T.MeshBasicMaterial({visible:false}));
    hb.position.set(0,1.3,0);L.add(hb);L.userData.tag='lion';
    return L;
  }

  let bloomT=-2.5,blinkT=2.2,blk_=0,danceT=-1,shake=0,yaw=0,yawT=0,idleT=0,orbiting=false,orbitBase=0;
  function dropPetals(p,n,gustMode){
    if(!S.petals)return;
    let k=0;
    for(const f of mai.P){
      if(f.on||k>=n)continue;
      f.on=true;f.rest=0;f.sc=1;
      f.p.copy(p).add(V(rnd(-.12,.12),rnd(-.1,.06),rnd(-.12,.12)));
      f.v.set(rnd(-.08,.08),-rnd(.2,.36),rnd(-.08,.08));
      if(gustMode)f.v.set(rnd(-.95,.95),rnd(.05,.55),rnd(-.45,.95));
      f.w.set(rnd(-3,3),rnd(-3,3),rnd(-3,3));f.r.set(0,0,0);k++;
    }
  }
  function gust(k){
    shake=k;UG.value=1;
    if(mai.F.length){
      for(let i=0;i<14;i++)dropPetals(mai.F[Math.floor(rr()*mai.F.length)].p,3,true);
    }
  }
  function triggerDance(showWish){
    if(danceT<0)danceT=0;
    if(showWish&&S.wishes.length){
      const txt=S.wishes[Math.floor(Math.random()*S.wishes.length)];
      post({type:'wish',text:txt,duration:4600});
    }
  }

  let flowersDirty=true;
  function maiAnim(dt,tt){
    U.value=tt;UG.value*=Math.exp(-dt*1.6);
    const F=mai.F;
    let anyUpdating=false;
    for(let i=0;i<F.length;i++){
      const f=F[i];
      if(S.petals&&tt>f.fall&&tt>bloomT+4){
        dropPetals(f.p,3,false);f.d=tt-bloomT+rnd(3,8);f.fall=tt+f.d+rnd(110,360);f.settled=false;
      }
      if(!f.settled||flowersDirty){
        const o=cl((tt-bloomT-f.d)/0.95),e=1-Math.pow(1-o,3),m=Math.max(.0005,f.s);
        _s.set(Math.max(.0005,m*e),Math.max(.0005,m*e),Math.max(.0005,m*e*e));
        _m.compose(f.p,f.q,_s);mai.fm.setMatrixAt(i,_m);mai.sm.setMatrixAt(i,_m);
        anyUpdating=true;
        if(o>=1)f.settled=true;
      }
    }
    if(anyUpdating){
      mai.fm.instanceMatrix.needsUpdate=mai.sm.instanceMatrix.needsUpdate=true;
      flowersDirty=false;
    }
    for(let ci=0;ci<mai.charms.length;ci++){
      const c=mai.charms[ci];c.o.rotation.z=Math.sin(tt*1.6+c.ph)*(0.08+UG.value*0.22);
    }
    let anyPetal=false;
    for(let i=0;i<mai.P.length;i++){
      const f=mai.P[i];
      if(f.on&&S.petals){
        anyPetal=true;
        f.v.y=Math.max(f.v.y-dt*.2,-.55);f.v.x*=Math.exp(-dt*.6);f.v.z*=Math.exp(-dt*.6);
        if(f.rest>0){f.rest-=dt;f.sc=cl(f.rest/1.2)}
        else{
          f.p.x+=(f.v.x+Math.sin(tt*1.7+i)*.2)*dt;f.p.y+=f.v.y*dt;f.p.z+=(f.v.z+Math.cos(tt*1.3+i*2)*.12)*dt;
          f.r.x+=f.w.x*dt;f.r.y+=f.w.y*dt;f.r.z+=f.w.z*dt;
          if(f.p.y<.1){f.p.y=.1;f.rest=3.2;f.r.set(-1.45,0,f.r.z)}
        }
        if(f.sc<=0){f.on=false;f.p.set(0,-9,0)}
        _m.compose(f.p,_q.setFromEuler(f.r),_s.setScalar(Math.max(.001,f.sc*1.15)));
        mai.pm.setMatrixAt(i,_m);
      } else if(f.p.y>-5){
        anyPetal=true;
        f.p.set(0,-9,0);
        _m.compose(f.p,_q.identity(),_s.setScalar(.001));
        mai.pm.setMatrixAt(i,_m);
      }
    }
    if(anyPetal)mai.pm.instanceMatrix.needsUpdate=true;
  }

  function lanAnim(dt,tt){
    const a=lan;let amp=0,ph=0;
    if(danceT>=0){danceT+=dt;ph=danceT;amp=Math.sin(Math.PI*cl(danceT/3.2));if(danceT>3.2)danceT=-1}
    const hop=Math.abs(Math.sin(ph*5.8))*0.34*amp;
    const idleBounce=Math.sin(tt*2.1)*0.025;
    a.root.position.y=0.92+idleBounce+hop;
    a.root.rotation.z=Math.sin(ph*2.9)*0.11*amp;
    a.body.scale.y=1+Math.sin(tt*2.1)*0.02+hop*0.14;

    /* Expressive head bob, happy dance sway, jaw laugh & ear wiggle */
    a.H.rotation.y=Math.sin(tt*0.9)*0.16 + Math.sin(ph*3.0)*0.48*amp;
    a.H.rotation.z=Math.sin(tt*1.2)*0.05 + Math.sin(ph*5.8)*0.16*amp;
    a.H.rotation.x=Math.sin(tt*1.4)*0.03 - hop*0.42;
    a.jaw.rotation.x=0.04+Math.sin(tt*1.8)*0.03 + Math.abs(Math.sin(ph*6.5))*0.38*amp;
    a.ears.forEach((e,i)=>{e.rotation.z=(i===0?0.42:-0.42)+Math.sin(tt*2.2+i*2)*0.08+Math.sin(ph*11+i)*0.24*amp});

    /* Blink */
    blinkT-=dt;if(blinkT<0){blinkT=2.2+rr()*3;blk_=.18}blk_-=dt;
    const ba=blk_>0?Math.sin(blk_/.18*Math.PI):0;
    a.eyes.forEach(e=>{e.scale.y=1-ba*0.9});

    /* Chubby stepping paws & wagging cloud tail */
    a.legs.forEach(l=>{
      const step=Math.sin(ph*11.6+l.ph)*0.48*amp + Math.sin(tt*2.1+l.ph)*0.04;
      l.g.rotation.x=step;
    });
    a.tail.rotation.y=Math.sin(tt*3.2)*0.32 + Math.sin(ph*10)*0.65*amp;
  }

  function build(){
    R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'});
    R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.92;
    R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
    R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;
    scene=new T.Scene();scene.fog=new T.Fog(0xf6e6cf,24,52);
    cam=new T.PerspectiveCamera(34,1,.1,100);
    world=new T.Group();world.position.y=-0.92;scene.add(world);

    hemi=new T.HemisphereLight(0xfff4e0,0xd68a62,.62);scene.add(hemi);
    sun=new T.DirectionalLight(0xffe6bd,1.08);sun.position.set(5,9,7);sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:1,far:30});
    sun.shadow.bias=-.0004;scene.add(sun);
    rim=new T.DirectionalLight(0xffd0a8,.42);rim.position.set(-6,4,-6);scene.add(rim);
    bounce=new T.PointLight(0xff7738,.65,10);bounce.position.set(1.2,.8,2.8);scene.add(bounce);

    goldMat=new T.MeshStandardMaterial({color:0xf4c23e,roughness:.24,metalness:.62,emissive:0x664000,emissiveIntensity:.14});
    redLacquer=new T.MeshPhysicalMaterial({color:0xd41c2a,roughness:.28,clearcoat:.85,clearcoatRoughness:.16});
    creamPlush=mat(0xfff7ea,{roughness:.88});
    blkGloss=new T.MeshStandardMaterial({color:0x121016,roughness:.18,metalness:.25});

    groundMat=mat(0xe8d3aa,{roughness:.95});
    world.add(mesh(new T.CylinderGeometry(12,13,.7,56),groundMat,0,-.35,0,false));
    world.add(mesh(new T.CylinderGeometry(4.3,4.3,.06,56),mat(0xa8102a,{roughness:.88}),0,.03,.6,false));
    const rg=mesh(new T.TorusGeometry(4.3,.055,8,64),goldMat,0,.07,.6,false);rg.rotation.x=Math.PI/2;world.add(rg);

    tree=buildMai();world.add(tree);
    world.add(buildCuteLion());

    /* Soft glowing ceremonial floating background lanterns (replaces cartoonish pink balls) */
    const bgLanMat=new T.MeshStandardMaterial({color:0xd4222e,emissive:0xc83a14,emissiveIntensity:.55,roughness:.42});
    [[-4.2,3.6,-4.2,1.0],[3.8,4.1,-4.8,0.85],[-2.1,4.8,-5.5,0.72],[4.9,2.8,-3.9,0.78]].forEach(([lx,ly,lz,sc],idx)=>{
      const lg=new T.Group();lg.position.set(lx,ly,lz);lg.scale.setScalar(sc);
      const body=mesh(new T.SphereGeometry(.42,18,14),bgLanMat,0,0,0,false);body.scale.set(1.05,.86,1.05);
      lg.add(
        body,
        mesh(new T.CylinderGeometry(.22,.22,.1,14),goldMat,0,.36,0,false),
        mesh(new T.CylinderGeometry(.2,.2,.09,14),goldMat,0,-.35,0,false),
        mesh(new T.CylinderGeometry(.02,.05,.45,8),goldMat,0,-.6,0,false)
      );
      world.add(lg);
      mai.charms.push({o:lg,ph:idx*1.7+0.5});
    });

    applyTheme(S.dark);
    applyQ();
    resize();
    cam.position.set(0,3.15,bz);
    cam.lookAt(0,2.35,0);
    maiAnim(0.016,0);
    lanAnim(0.016,0);
    R.shadowMap.needsUpdate=true;
    R.render(scene,cam);
    ready=true;
    post({type:'ready'});
  }

  function applyTheme(d){
    S.dark=!!d;
    if(!hemi)return;
    hemi.color.set(d?0x8a7aa8:0xfff4e0);
    hemi.groundColor.set(d?0x5a2328:0xd68a62);
    hemi.intensity=d?.58:.65;
    sun.color.set(d?0xffcf99:0xffe6bd);
    sun.intensity=d?.88:1.08;
    rim.color.set(d?0xffc482:0xffd0a8);
    rim.intensity=d?.72:.42;
    bounce.intensity=d?1.15:.55;
    scene.fog.color.set(d?0x220c10:0xf6e6cf);
    if(groundMat)groundMat.color.set(d?0x3a1c1e:0xe8d3aa);
    R.toneMappingExposure=d?.98:.88;
  }

  function applyQ(){
    if(!R)return;
    const q=S.q;
    R.setPixelRatio(Math.min(window.devicePixelRatio||1,[0.95,1.3,1.65][q]));
    const s=[512,1024,1024][q];
    if(sun.shadow.mapSize.x!==s){
      sun.shadow.mapSize.set(s,s);
      if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}
    }
    R.shadowMap.needsUpdate=true;
  }

  const ray=new T.Raycaster(),ndc=new T.Vector2();
  function raycastNDC(nx,ny){
    if(!ready)return;
    ndc.set(nx*2-1,-(ny*2-1));
    ray.setFromCamera(ndc,cam);
    const hit=ray.intersectObjects([tree,lion],true)[0];
    if(!hit)return;
    let o=hit.object;while(o&&!o.userData.tag)o=o.parent;
    if(!o)return;
    if(o.userData.tag==='lion'){triggerDance(true);post({type:'interact',target:'man'})}
    else if(o.userData.tag==='tree'){gust(.9);post({type:'interact',target:'tree'})}
  }

  let bz=15.6;
  function resize(){
    if(!R)return;
    const w=window.innerWidth,h=window.innerHeight;
    if(!w||!h)return;
    R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
    bz=Math.max(15.2,15.6/cam.aspect*.98);
  }
  window.addEventListener('resize',resize);

  let tt=0,last=0,ent=1;
  function loop(n){
    if(!active)return;
    raf=requestAnimationFrame(loop);
    const dt=Math.min(.05,Math.max(0,(n-last)/1000));last=n;
    if(S.anim)tt+=dt;
    ent=Math.min(1,ent+dt/2.0);
    const e=1-Math.pow(1-ent,3);
    cam.position.set(0,3.15+(1-e)*2.0,bz*(1+(1-e)*.34));
    cam.lookAt(0,2.35,0);
    if(!orbiting){idleT+=dt;if(idleT>2.5)yawT*=Math.exp(-dt*1.5)}
    yaw+=(yawT-yaw)*Math.min(1,dt*6);
    world.rotation.y=yaw;
    shake*=Math.exp(-dt*3);
    tree.rotation.z=Math.sin(tt*30)*.03*shake;
    maiAnim(dt,tt);
    lanAnim(dt,tt);
    R.render(scene,cam);
  }

  function sync(){
    const shouldRun=ready&&!S.paused&&!document.hidden;
    if(shouldRun&&!active){active=true;last=performance.now();raf=requestAnimationFrame(loop)}
    else if(!shouldRun){active=false;if(raf)cancelAnimationFrame(raf)}
  }
  document.addEventListener('visibilitychange',sync);

  window.__LG3D={
    setTheme:(d)=>{applyTheme(d)},
    setAnim:(v)=>{S.anim=!!v},
    setSnow:(v)=>{S.petals=!!v},
    setQuality:(q)=>{S.q=q;applyQ()},
    setPaused:(p)=>{S.paused=!!p;sync()},
    setWishes:(w)=>{if(Array.isArray(w)&&w.length)S.wishes=w},
    setScrollY:()=>{},
    pickAt:(nx,ny)=>{raycastNDC(nx,ny)},
    orbitStart:()=>{orbiting=true;orbitBase=yawT;idleT=0},
    orbitMove:(dnx)=>{if(!orbiting)return;yawT=clamp(orbitBase+dnx*2.4,-.7,.7);idleT=0},
    orbitEnd:()=>{orbiting=false},
    replayEntrance:()=>{ent=0;bloomT=tt;flowersDirty=true;for(let i=0;i<mai.F.length;i++)mai.F[i].settled=false;},
    gust:()=>{gust(.85)},
    addBauble:()=>{gust(.7);triggerDance(false)},
    addGift:()=>{triggerDance(true)},
    tapStar:()=>{triggerDance(false);gust(.9)},
    celebrate:(msg)=>{
      triggerDance(false);gust(1.0);
      if(msg)post({type:'wish',text:msg,duration:4800});
    }
  };

  try{build();sync()}catch(err){post({type:'webglError',message:String(err)})}
})();
</script>
</body>
</html>`;
}
