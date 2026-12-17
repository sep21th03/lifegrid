const fs = require('node:fs');
const path = require('node:path');

const sourceDir = path.resolve(
  process.argv[2] || path.join(__dirname, '../../tet-preview/spring-src'),
);
const outputPath = path.resolve(
  __dirname,
  '../src/features/scene3d/buildSpringSceneHtml.ts',
);
const parts = ['03_core.js', '04_water.js', '05_trees.js', '06_life.js', '07_main.js'];
const stripScriptTags = source =>
  source.replace(/^\s*<script>\s*/, '').replace(/\s*<\/script>[\s\S]*$/, '');

const bootstrap = `const sceneConfig=/*__SPRING_SCENE_CONFIG__*/;
const sceneButton={setAttribute:()=>{},title:'',innerHTML:''},qualPanel={querySelectorAll:()=>[]},hint={textContent:''};
const $=s=>s==='#cv'?document.getElementById('cv'):s==='#scene-btn'?sceneButton:s==='#qual'?qualPanel:s==='#hint3d'?hint:null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sp_={has:key=>key==='night'&&sceneConfig.isDark};
const S={anim:sceneConfig.anim,leaves:sceneConfig.leaves,butterflies:true,dark:sceneConfig.isDark,q:sceneConfig.quality,autoQuality:sceneConfig.autoQuality,autoScale:1,fullScreen:sceneConfig.fullScreen,paused:false,wishes:sceneConfig.wishes};
const app=document.getElementById('cvw'),scrollEl={scrollTop:0,addEventListener:()=>{}};
const HW={ready:false};
const post=payload=>{try{window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify(payload))}catch(_){}};`;

let scene =
  bootstrap +
  parts
    .map(file => stripScriptTags(fs.readFileSync(path.join(sourceDir, file), 'utf8')))
    .join('\n\n');

scene = scene
  .replace('new ResizeObserver(resize).observe(app);', "addEventListener('resize',resize);")
  .replace(
    'let VW=390,VH=693;',
    'let VW=window.innerWidth||390,VH=window.innerHeight||693,orbitOffset=0,orbitOrigin=0;',
  )
  .replace(
    'cam.position.set(CAM_POS.x+bx,CAM_POS.y+by+(1-e)*2.2,CAM_POS.z+(1-e)*4);cam.lookAt(CAM_LOOK.x+bx*.4,CAM_LOOK.y,CAM_LOOK.z);',
    'cam.position.set(CAM_POS.x+bx+orbitOffset*12,CAM_POS.y+by+(1-e)*2.2,CAM_POS.z+(1-e)*4);cam.lookAt(CAM_LOOK.x+bx*.4+orbitOffset*3,CAM_LOOK.y,CAM_LOOK.z);',
  )
  .replace(
    'function loop(n){raf=requestAnimationFrame(loop);if(document.hidden)return;',
    'function loop(n){if(S.paused||document.hidden){raf=0;return}raf=requestAnimationFrame(loop);',
  )
  .replace(
    'raf=requestAnimationFrame(loop);const dt=Math.min(.05,(n-last)/1000);last=n;',
    'raf=requestAnimationFrame(loop);const targetMs=[1000/30,1000/40,1000/60][S.q];if(n-last<targetMs)return;const dt=Math.min(.05,(n-last)/1000);last=n;',
  )
  .replace(
    'fpsAcc+=dt;fpsN++;if(fpsAcc>=1){const f=$(\'#fps\');if(f)f.textContent=Math.round(fpsN/fpsAcc);fpsAcc=0;fpsN=0}',
    'fpsAcc+=dt;fpsN++;if(fpsAcc>=1){const measuredFps=fpsN/fpsAcc;const f=$(\'#fps\');if(f)f.textContent=Math.round(measuredFps);if(S.autoQuality)updateAutoQuality(measuredFps);fpsAcc=0;fpsN=0}',
  )
  .replace(
    'R.setPixelRatio(Math.min(devicePixelRatio||1,[1,1.25,1.5][q]))',
    'R.setPixelRatio(Math.min(devicePixelRatio||1,[.78,.96,1.25][q]*S.autoScale))',
  )
  .replace('RT.rs=[.25,.4,.55][q];RT.fs=[.25,.4,.55][q];', 'RT.rs=[.18,.3,.45][q];RT.fs=[0,.22,.38][q];')
  .replace('const sz=[512,768,1024][q];sun.castShadow=q>0;', 'const sz=[384,512,768][q];R.shadowMap.enabled=q>0;sun.castShadow=q>0;')
  .replace('simInit([56,72,96][q])', 'simInit([40,56,80][q])')
  .replace('const k=[.5,.8,1][q];', 'const k=[.42,.72,1][q];')
  .replace('grassMesh.count=Math.round(grassMesh.userData.full*[.4,.75,1][q]);reedMesh.count=Math.round(reedMesh.userData.full*[.5,.8,1][q]);litterMesh.count=Math.round(litterMesh.userData.full*[.5,.8,1][q])', 'grassMesh.count=Math.round(grassMesh.userData.full*[.28,.6,1][q]);reedMesh.count=Math.round(reedMesh.userData.full*[.35,.65,1][q]);litterMesh.count=Math.round(litterMesh.userData.full*[.35,.65,1][q])')
  .replace('function updateSparks(dt){const p=sparkP.geometry.attributes.position;let any=false;sparkD.forEach((s,i)=>{if(s.life>0){s.life-=dt;s.x+=s.vx*dt;s.z+=s.vz*dt;s.y+=s.vy*dt;s.vy*=1-dt*.6;p.setXYZ(i,s.x,s.y,s.z);any=true}else p.setXYZ(i,-999,-999,-999)});p.needsUpdate=true}', 'function updateSparks(dt){const p=sparkP.geometry.attributes.position;let any=false;sparkD.forEach((s,i)=>{if(s.life>0){s.life-=dt;s.x+=s.vx*dt;s.z+=s.vz*dt;s.y+=s.vy*dt;s.vy*=1-dt*.6;if(s.life<=0)p.setXYZ(i,-999,-999,-999);else p.setXYZ(i,s.x,s.y,s.z);any=true}});if(any)p.needsUpdate=true}')
  .replace('userData.free=[...Array(n).keys()]', 'userData.free=[...Array(n).keys()]')
  .replace('let spawnT=0,leavesOn=true,butterfliesOn=true,memCount=0,goalT=-1,goalHold=0;', 'let spawnT=0,leavesOn=true,butterfliesOn=true,memCount=0,goalT=-1,goalHold=0,fallLimit=58,floatLimit=128;')
  .replace('const j=dynFloat.userData.free.pop();if(j==null)return;', 'const freeIndex=dynFloat.userData.free.findIndex(i=>i<floatLimit);if(freeIndex<0||floats.length>=floatLimit)return;const j=dynFloat.userData.free.splice(freeIndex,1)[0];')
  .replace('const m=dynFall;if(!m.userData.free.length)return null;const i=m.userData.free.pop(),a=o.at||canopyPick(o.nearX);', 'const m=dynFall,freeIndex=m.userData.free.findIndex(i=>i<fallLimit);if(freeIndex<0||falls.length>=fallLimit)return null;const i=m.userData.free.splice(freeIndex,1)[0],a=o.at||canopyPick(o.nearX);')
  .replace('while(c<38&&tr++<500)', 'while(c<24&&tr++<500)')
  .replace('function lifeQuality(q){\n  const k=[.42,.72,1][q];trees.forEach(t=>{t.leaves.count=Math.round(t.leaves.userData.full*k)});', 'function lifeQuality(q){\n  const k=[.42,.72,1][q];fallLimit=[28,42,58][q];floatLimit=[48,80,128][q];\n  const trim=(mesh,items,limit)=>{for(let i=items.length-1;i>=0;i--){if(items[i].i>=limit){mesh.setMatrixAt(items[i].i,ZERO_M);mesh.userData.free.push(items[i].i);items.splice(i,1)}}mesh.count=limit};\n  trim(dynFall,falls,fallLimit);trim(dynFloat,floats,floatLimit);trees.forEach(t=>{t.leaves.count=Math.round(t.leaves.userData.full*k)});')
  .replace(
    'if(shadowFlag)R.shadowMap.needsUpdate=true;',
    'if(shadowFlag&&S.q>0&&(frameId==null||frameId%(S.q===1?4:3)===0))R.shadowMap.needsUpdate=true;',
  )
  .replace(
    'const updateReflection=frameId==null||frameId%2===1;\n  const updateRefraction=RT.on&&(frameId==null||frameId%2===0);',
    'const updateReflection=frameId==null||(S.q===0?frameId%2===1:S.q===1?frameId%3===0:frameId%2===1);\n  const updateRefraction=RT.on&&(frameId==null||(S.q===1?frameId%4===2:frameId%2===0));',
  );

const adaptiveQuality = `
function deviceQualityCeiling(){
  const cores=Number(navigator.hardwareConcurrency)||4,memory=Number(navigator.deviceMemory)||0;
  let gpu='';
  try{const gl=R.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');gpu=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)||''):''}catch(_){}
  if(/swiftshader|llvmpipe|software renderer/i.test(gpu)||cores<=4||(memory>0&&memory<=4))return 0;
  if(cores<=6||(memory>0&&memory<=6))return 1;
  return 2;
}
let autoQualityCeiling=2,autoSlowSince=0,autoStableSince=0;
function updateAutoQuality(fps){
  if(!S.autoQuality)return;
  const now=performance.now(),target=[30,40,60][S.q];
  if(fps<target*.78){
    autoStableSince=0;if(!autoSlowSince)autoSlowSince=now;
    if(now-autoSlowSince>2200){
      if(S.q>0)HW.setQuality(S.q-1);
      else if(S.autoScale>.72){S.autoScale=Math.max(.72,S.autoScale-.08);HW.setQuality(0)}
      autoSlowSince=now;
    }
    return;
  }
  autoSlowSince=0;
  if(fps<target*.92){autoStableSince=0;return}
  if(!autoStableSince)autoStableSince=now;
  if(now-autoStableSince>15000){
    if(S.q===0&&S.autoScale<1){S.autoScale=Math.min(1,S.autoScale+.08);HW.setQuality(0)}
    else if(S.q<autoQualityCeiling)HW.setQuality(S.q+1);
    autoStableSince=now;
  }
}
`;

scene = scene.replace("try{\n  if(sp_.has('q'))", `${adaptiveQuality}\ntry{\n  if(sp_.has('q'))`);
scene = scene.replace(
  'assemble();HW.setQuality(S.q);HW.setTheme(sp_.has(\'night\'));',
  'assemble();if(S.autoQuality){autoQualityCeiling=deviceQualityCeiling();HW.setQuality(Math.min(1,autoQualityCeiling))}else HW.setQuality(S.q);HW.setTheme(sp_.has(\'night\'));',
);

if (!scene.includes('const sceneConfig=/*__SPRING_SCENE_CONFIG__*/;')) {
  throw new Error('Could not adapt Spring scene bootstrap; preview source may have changed.');
}
if (!scene.includes('S.paused||document.hidden')) {
  throw new Error('Could not add app lifecycle pause support to the Spring render loop.');
}
if (scene.includes('new ResizeObserver') || !scene.includes('orbitOffset*12')) {
  throw new Error('Spring scene layout or interaction adaptation did not apply.');
}
if (!scene.includes('function updateAutoQuality(fps)') || !scene.includes('targetMs=[1000/30,1000/40,1000/60][S.q]')) {
  throw new Error('Spring automatic quality or render pacing adaptation did not apply.');
}

scene += `
let waterWakePoint=null,waterWakeTime=0;
function waterWakePointAt(nx,ny){
  if(nx<0||nx>1||ny<0||ny>1)return null;
  ndc.set(nx*2-1,-ny*2+1);ray.setFromCamera(ndc,cam);
  if(!ray.ray.intersectPlane(WPLANE,_hit)||bedDepth(_hit.x,_hit.z)<.12)return null;
  return _hit.clone();
}
const baseWaterDrag=waterDrag;
waterDrag=(x,z,speed,dx=0,dz=0)=>{
  baseWaterDrag(x,z,speed);
  const length=Math.hypot(dx,dz);
  if(length>.0001){
    const ux=dx/length,uz=dz/length,gain=.55+Math.min(1,speed);
    simDrop(x-ux*.28,z-uz*.28,.075*gain,.42);
    simDrop(x+ux*.12,z+uz*.12,-.045*gain,.3);
  }
};
function startWaterWake(nx,ny){
  waterWakePoint=waterWakePointAt(nx,ny);waterWakeTime=performance.now();
  if(waterWakePoint)waterTouch(waterWakePoint.x,waterWakePoint.z,.72);
}
function moveWaterWake(nx,ny){
  if(!waterWakePoint)return;
  const point=waterWakePointAt(nx,ny);
  if(!point){waterWakePoint=null;return}
  const dx=point.x-waterWakePoint.x,dz=point.z-waterWakePoint.z,distance=Math.hypot(dx,dz),now=performance.now();
  if(distance<.045){waterWakePoint.copy(point);waterWakeTime=now;return}
  const count=Math.max(1,Math.min(14,Math.ceil(distance/.18)));
  const speed=Math.min(1.5,distance/Math.max(.016,(now-waterWakeTime)/1000)/6);
  const sx=dx/count,sz=dz/count;
  for(let i=1;i<=count;i++)waterDrag(waterWakePoint.x+sx*i,waterWakePoint.z+sz*i,speed,sx,sz);
  waterWakePoint.copy(point);waterWakeTime=now;
}
function endWaterWake(){waterWakePoint=null}

window.__LG3D={
  setTheme:HW.setTheme,
  setAnim:value=>{S.anim=!!value},
  setSnow:value=>HW.setLeaves(!!value),
  setQuality:(q,auto)=>{S.autoQuality=!!auto;S.autoScale=1;if(S.autoQuality){autoQualityCeiling=deviceQualityCeiling();HW.setQuality(Math.min(1,autoQualityCeiling))}else HW.setQuality(q)},
  setPaused:value=>{S.paused=!!value;if(!S.paused&&!raf){last=performance.now();raf=requestAnimationFrame(loop)}},
  setWishes:value=>{S.wishes=Array.isArray(value)?value:[]},
  setScrollY:value=>{sy=Math.max(0,+value||0)},
  setFullScreen:value=>{S.fullScreen=!!value;syS=sy;applyView()},
  addBauble:hex=>HW.mood(hex),
  addGift:()=>HW.memory(),
  tapStar:()=>HW.goal(),
  gust:()=>HW.rain(18),
  celebrate:()=>HW.goal(),
  replayEntrance:()=>{ent=0},
  pickAt:(nx,ny)=>{
    ndc.set(nx*2-1,-ny*2+1);ray.setFromCamera(ndc,cam);
    const tree=ray.intersectObjects(treeHits,false)[0];
    if(tree&&tree.object.userData.tree){treeTap(tree.object.userData.tree);post({type:'interact',target:'tree'});return}
    if(ray.ray.intersectPlane(WPLANE,_hit)&&bedDepth(_hit.x,_hit.z)>=.12){waterTouch(_hit.x,_hit.z,1);post({type:'interact',target:'gift'});if(S.wishes.length)post({type:'wish',text:S.wishes[0],duration:2400})}
  },
  startWaterWake,
  moveWaterWake,
  endWaterWake,
  orbitStart:()=>{orbitOrigin=orbitOffset},
  orbitMove:value=>{orbitOffset=clamp(orbitOrigin+(+value||0),-.16,.16)},
  orbitEnd:()=>{}
};
post({type:'ready'});
`;

const scriptLiteral = scene
  .match(/[\s\S]{1,1200}/g)
  .map(part => `  ${JSON.stringify(part)}`)
  .join(',\n');
const source = `import { THREE_MIN_JS } from './threeSource';

export interface SpringSceneOptions {
  isDark: boolean;
  anim: boolean;
  leaves: boolean;
  quality: 0 | 1 | 2;
  autoQuality?: boolean;
  fullScreen?: boolean;
  wishes: string[];
}

const SPRING_SCENE_SCRIPT = [
${scriptLiteral}
].join('');

export function buildSpringSceneHtml(opts: SpringSceneOptions): string {
  const config = JSON.stringify({
    isDark: opts.isDark,
    anim: opts.anim,
    leaves: opts.leaves,
    quality: opts.quality,
    autoQuality: opts.autoQuality ?? false,
    fullScreen: !!opts.fullScreen,
    wishes: opts.wishes,
  });
  const script = SPRING_SCENE_SCRIPT.replace('/*__SPRING_SCENE_CONFIG__*/', config);
  return \`<!DOCTYPE html>
<html lang="vi">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
<style>*{box-sizing:border-box;margin:0;padding:0}html,body,#app{width:100%;height:100%;overflow:hidden;background:transparent}#cv{position:absolute;inset:0;width:100%;height:100%;display:block}#scroll,#hint3d,#scene-btn,#qual{display:none}</style>
</head>
<body><div id="app"><canvas id="cv"></canvas><div id="scroll"></div><div id="hint3d"></div><button id="scene-btn"></button><div id="qual"><button data-v="0"></button><button data-v="1"></button><button data-v="2"></button></div></div>
<script>\u0024{THREE_MIN_JS}</script><script>\u0024{script}</script>
</body></html>\`;
}
`;

fs.writeFileSync(outputPath, source);
console.log(`Generated ${path.relative(process.cwd(), outputPath)} from ${parts.length} Spring scene modules.`);