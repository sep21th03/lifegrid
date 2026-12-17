import { THREE_MIN_JS } from './threeSource';

export interface HalloweenSceneOptions {
  isDark: boolean;
  anim: boolean;
  fogAndBats: boolean;
  quality: 0 | 1 | 2;
  wishes: string[];
}

/**
 * Generates a 100% self-contained, offline HTML document rendering the
 * LifeGrid Enchanted Halloween Night 3D scene (procedural starry nebula sky,
 * cratered full moon & volumetric moon rays, drifting silver-lit clouds,
 * crooked haunted mansion on a misty hill, ancient gnarled tree with 8 hanging
 * paper lanterns, 3D SDF-carved glowing jack-o'-lantern pumpkins with internal
 * flickering candles, cloth-simulated floating ghost, 18 flapping bats,
 * rolling ground fog, fireflies, falling autumn leaves & magic rune circle)
 * powered by bundled Three.js r128.
 */
export function buildHalloweenSceneHtml(opts: HalloweenSceneOptions): string {
  const initialConfig = JSON.stringify({
    isDark: opts.isDark,
    anim: opts.anim,
    fogAndBats: opts.fogAndBats,
    quality: opts.quality,
    wishes: opts.wishes,
  });

  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
<style>
*{margin:0;padding:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent;}
html,body{width:100%;height:100%;overflow:hidden;background:transparent;touch-action:none;}
#cvw{
  position:fixed;inset:0;width:100%;height:100%;
  -webkit-mask-image:linear-gradient(to bottom,#000 0%,#000 76%,transparent 100%);
  mask-image:linear-gradient(to bottom,#000 0%,#000 76%,transparent 100%);
}
#cv{position:absolute;inset:0;width:100%;height:100%;display:block;}
</style>
</head>
<body>
<div id="cvw"><canvas id="cv"></canvas></div>
<script>${THREE_MIN_JS}</script>
<script>
(function(){
  'use strict';
  var CFG = ${initialConfig};
  var T = window.THREE;
  var post = function(obj){
    try{
      if(window.ReactNativeWebView && window.ReactNativeWebView.postMessage){
        window.ReactNativeWebView.postMessage(JSON.stringify(obj));
      }
    }catch(_){}
  };
  if(!T){ post({type:'webglError',reason:'three-missing'}); return; }

  var cv = document.getElementById('cv');
  var host = document.getElementById('cvw');
  var clamp = function(v, a, b){ return Math.max(a, Math.min(b, v)); };

  var seed = 20261031;
  var rr = function(){ seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  var rnd = function(a, b){ return a + rr() * (b - a); };
  var V = function(x, y, z){ return new T.Vector3(x || 0, y || 0, z || 0); };
  var UP = V(0, 1, 0);
  var sstep = function(a, b, v){ var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var lerp = function(a, b, t){ return a + (b - a) * t; };
  var pick = function(a){ return a[Math.floor(rr() * a.length)]; };
  var _m = new T.Matrix4(), _q = new T.Quaternion(), _s = new T.Vector3(), _e = new T.Euler();

  function h3(x, y, z){
    var h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }
  function vn(x, y, z){
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    var xf = x - xi, yf = y - yi, zf = z - zi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    return lerp(
      lerp(lerp(h3(xi,yi,zi), h3(xi+1,yi,zi), u), lerp(h3(xi,yi+1,zi), h3(xi+1,yi+1,zi), u), v),
      lerp(lerp(h3(xi,yi,zi+1), h3(xi+1,yi,zi+1), u), lerp(h3(xi,yi+1,zi+1), h3(xi+1,yi+1,zi+1), u), v),
      w
    );
  }
  function fbm(x, y, z, o){
    o = o || 4;
    var s = 0, a = 0.5, f = 1;
    for(var i = 0; i < o; i++){ s += a * vn(x * f, y * f, z * f); a *= 0.5; f *= 2.03; }
    return s;
  }

  // ---- RENDERER / SCENE / CAMERA ----
  var R;
  try{
    R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'high-performance' });
  }catch(e){
    post({type:'webglError',reason:String(e)});
    return;
  }
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.08;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  R.shadowMap.autoUpdate = false;
  R.shadowMap.needsUpdate = true;
  R.setClearColor(CFG.isDark ? 0x100D1D : 0xF6F0FA, 1);

  var scene = new T.Scene();
  var cam = new T.PerspectiveCamera(46, 0.85, 0.5, 260);
  var world = new T.Group();
  scene.add(world);
  scene.fog = new T.FogExp2(CFG.isDark ? 0x1d1236 : 0xcfb9e6, CFG.isDark ? 0.0125 : 0.0105);
  var U = { uT: { value: 0 }, uG: { value: 0 }, uLight: { value: CFG.isDark ? 0 : 1 } };

  // ---- TERRAIN ----
  var HOUSE = { x: 6.8, z: -41 };
  function gh(x, z){
    var play = 1 - sstep(-8, -22, z);
    var h = (0.07 * Math.sin(x * 0.31 + 1.3) * Math.cos(z * 0.27) + 0.04 * Math.sin(x * 0.9 + z * 0.6)) * play + 0.02 * play;
    h += fbm(x * 0.07, 3.3, z * 0.07, 3) * 5.2 * sstep(-14, -46, z);
    h += 7.2 * Math.exp(-((x - HOUSE.x) * (x - HOUSE.x) + (z - HOUSE.z) * (z - HOUSE.z)) / 105);
    h += 3.6 * Math.exp(-((x + 17) * (x + 17) + (z + 34) * (z + 34)) / 120);
    h += 2.4 * Math.exp(-((x - 27) * (x - 27) + (z + 28) * (z + 28)) / 150);
    h += 0.0028 * Math.pow(Math.max(0, -z - 20), 2);
    return h;
  }
  var pathX = function(z){ return 4.2 + 3.3 * Math.sin(z * 0.085 + 0.6) + Math.max(0, -z - 4) * 0.06; };

  // ---- GEOMETRY HELPERS ----
  function smoothN(g){
    g.computeVertexNormals();
    var p = g.attributes.position, n = g.attributes.normal, m = new Map();
    var key = function(i){ return Math.round(p.getX(i)*800)+','+Math.round(p.getY(i)*800)+','+Math.round(p.getZ(i)*800); };
    for(var i = 0; i < p.count; i++){
      var a = key(i), e = m.get(a);
      if(!e){ e = [0, 0, 0]; m.set(a, e); }
      e[0] += n.getX(i); e[1] += n.getY(i); e[2] += n.getZ(i);
    }
    for(var i2 = 0; i2 < p.count; i2++){
      var e2 = m.get(key(i2)), l = Math.hypot(e2[0], e2[1], e2[2]) || 1;
      n.setXYZ(i2, e2[0]/l, e2[1]/l, e2[2]/l);
    }
    return g;
  }
  function mergeG(gs){
    var P=[], N=[], Uv=[], C=[], Wt=[], I=[], o=0, hasC=false, hasW=false;
    for(var k = 0; k < gs.length; k++){
      if(gs[k].attributes.color) hasC = true;
      if(gs[k].attributes.aS) hasW = true;
    }
    for(var k2 = 0; k2 < gs.length; k2++){
      var g = gs[k2], p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color, w = g.attributes.aS;
      for(var i = 0; i < p.count; i++){
        P.push(p.getX(i), p.getY(i), p.getZ(i));
        N.push(n.getX(i), n.getY(i), n.getZ(i));
        Uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
        if(hasC){ if(c) C.push(c.getX(i), c.getY(i), c.getZ(i)); else C.push(1, 1, 1); }
        if(hasW) Wt.push(w ? w.getX(i) : 0);
      }
      var ix = g.index;
      if(ix){ for(var ii = 0; ii < ix.count; ii++) I.push(ix.getX(ii) + o); }
      else{ for(var ii2 = 0; ii2 < p.count; ii2++) I.push(ii2 + o); }
      o += p.count;
    }
    var m = new T.BufferGeometry();
    m.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    m.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    m.setAttribute('uv', new T.Float32BufferAttribute(Uv, 2));
    if(hasC) m.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    if(hasW) m.setAttribute('aS', new T.Float32BufferAttribute(Wt, 1));
    m.setIndex(I);
    return m;
  }
  function tubeG(curve, seg, rad, rf, o){
    o = o || {};
    var P=[], Uv=[], C=[], W=[], I=[], len = curve.getLength(), pts=[], tans=[], uvr = o.uvr || [3, 0.5];
    for(var i = 0; i <= seg; i++){ pts.push(curve.getPointAt(i / seg)); tans.push(curve.getTangentAt(i / seg)); }
    var nr = Math.abs(tans[0].y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
    nr.sub(tans[0].clone().multiplyScalar(nr.dot(tans[0]))).normalize();
    for(var i2 = 0; i2 <= seg; i2++){
      if(i2 > 0){
        var a = tans[i2 - 1], b = tans[i2], ax = a.clone().cross(b);
        if(ax.lengthSq() > 1e-12){ ax.normalize(); nr.applyAxisAngle(ax, Math.acos(clamp(a.dot(b), -1, 1))); }
        nr.sub(b.clone().multiplyScalar(nr.dot(b))).normalize();
      }
      var bn = tans[i2].clone().cross(nr).normalize(), t = i2 / seg;
      for(var j = 0; j <= rad; j++){
        var th = j / rad * 6.2832, c = Math.cos(th), s = Math.sin(th), r = rf(t, th, i2);
        P.push(pts[i2].x + (nr.x * c + bn.x * s) * r, pts[i2].y + (nr.y * c + bn.y * s) * r, pts[i2].z + (nr.z * c + bn.z * s) * r);
        Uv.push(j / rad * uvr[0], t * len * uvr[1]);
        var colV = o.col ? o.col(t, th) : 1;
        if(Array.isArray(colV)) C.push(colV[0], colV[1], colV[2]); else C.push(colV, colV, colV);
        W.push(o.sw ? o.sw(t) : 0);
      }
    }
    for(var ii = 0; ii < seg; ii++){
      for(var jj = 0; jj < rad; jj++){
        var a0 = ii * (rad + 1) + jj, b0 = a0 + rad + 1;
        I.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1);
      }
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(Uv, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    g.setAttribute('aS', new T.Float32BufferAttribute(W, 1));
    g.setIndex(I);
    return smoothN(g);
  }
  function cvTex(w, h, fn, rep){
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    fn(c.getContext('2d'), w, h);
    var t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    if(rep) t.repeat.set(rep[0], rep[1]);
    t.anisotropy = 4;
    return t;
  }
  var softTex = cvTex(128, 128, function(x, w, h){
    var g = x.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(0.18,'rgba(255,255,255,.55)');
    g.addColorStop(0.5,'rgba(255,255,255,.13)'); g.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
  var starTex = cvTex(64, 64, function(x){
    var g = x.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(0.25,'rgba(255,255,255,.6)'); g.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0,0,64,64);
    x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 1.6;
    x.beginPath(); x.moveTo(32,3); x.lineTo(32,61); x.moveTo(3,32); x.lineTo(61,32); x.stroke();
  });
  var noRay = function(o){ o.raycast = function(){}; return o; };
  function glow(color, size, op){
    var s = new T.Sprite(new T.SpriteMaterial({
      map: softTex, color: color, blending: T.AdditiveBlending, transparent: true,
      depthWrite: false, opacity: op !== undefined ? op : 1, fog: false
    }));
    s.scale.setScalar(size);
    return noRay(s);
  }
  // Seamless tileable 256x256 FBM noise lookup texture (replaces 100+ per-pixel 3D fbm loops!)
  var NOISE_TEX = (function(){
    var N = 128, data = new Uint8Array(N * N * 4);
    var pNoise = function(x, y, per){
      var xi = Math.floor(x), yi = Math.floor(y);
      var xf = x - xi, yf = y - yi;
      var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      var x0 = ((xi % per) + per) % per, x1 = (x0 + 1) % per;
      var y0 = ((yi % per) + per) % per, y1 = (y0 + 1) % per;
      return lerp(lerp(h3(x0,y0,per), h3(x1,y0,per), u), lerp(h3(x0,y1,per), h3(x1,y1,per), u), v);
    };
    for(var y = 0; y < N; y++){
      for(var x = 0; x < N; x++){
        var u = x / N, v = y / N;
        var f1 = pNoise(u*4, v*4, 4)*0.52 + pNoise(u*8, v*8, 8)*0.28 + pNoise(u*16, v*16, 16)*0.14 + pNoise(u*32, v*32, 32)*0.06;
        var f2 = pNoise(u*6+3, v*6+7, 6)*0.55 + pNoise(u*12+5, v*12+2, 12)*0.30 + pNoise(u*24, v*24, 24)*0.15;
        var idx = (y * N + x) * 4;
        data[idx] = Math.round(clamp(f1, 0, 1) * 255);
        data[idx+1] = Math.round(clamp(f2, 0, 1) * 255);
        data[idx+2] = data[idx];
        data[idx+3] = 255;
      }
    }
    var tex = new T.DataTexture(data, N, N, T.RGBAFormat);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  })();

  // Pre-baked high-detail cratered Full Moon texture (zero per-frame Worley loop overhead!)
  var MOON_TEX = cvTex(512, 256, function(ctx, w, h){
    ctx.fillStyle = '#eee6d6';
    ctx.fillRect(0, 0, w, h);
    var mr = 1337;
    var mrnd = function(a, b){ mr = (mr * 16807) % 2147483647; return a + (b - a) * (mr / 2147483647); };
    // Dark lunar maria patches
    for(var i = 0; i < 42; i++){
      var mx = mrnd(0, w), my = mrnd(h * 0.12, h * 0.88), rx = mrnd(18, 66), ry = rx * mrnd(0.55, 0.95);
      var gr = ctx.createRadialGradient(mx, my, rx * 0.1, mx, my, rx);
      gr.addColorStop(0, 'rgba(138,128,162,0.44)');
      gr.addColorStop(0.65, 'rgba(150,140,172,0.22)');
      gr.addColorStop(1, 'rgba(150,140,172,0)');
      ctx.save(); ctx.translate(mx, my); ctx.scale(1, ry / rx);
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
    // Crisp crater bowls + subtle sunlit rims
    for(var j = 0; j < 110; j++){
      var cx = mrnd(0, w), cy = mrnd(h * 0.08, h * 0.92), cr = mrnd(3, 18);
      var cg = ctx.createRadialGradient(cx - cr * 0.15, cy - cr * 0.15, cr * 0.1, cx, cy, cr);
      cg.addColorStop(0, 'rgba(116,108,136,0.34)');
      cg.addColorStop(0.75, 'rgba(132,124,150,0.20)');
      cg.addColorStop(0.92, 'rgba(255,250,242,0.24)');
      cg.addColorStop(1, 'rgba(255,250,242,0)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, cr, 0, 6.2832); ctx.fill();
    }
  });
  MOON_TEX.wrapS = T.RepeatWrapping; MOON_TEX.wrapT = T.ClampToEdgeWrapping;

  // ---- LIGHTING ----
  var MOON_POS = V(3.4, 20.5, -52);
  var hemi = new T.HemisphereLight(0x7a63c8, 0x1e1236, 0.78); scene.add(hemi);
  var moonL = new T.DirectionalLight(0xc6d2ff, 1.15);
  moonL.position.copy(MOON_POS).multiplyScalar(0.9).add(V(7, 0, 12));
  moonL.target.position.set(0, 0, 0); moonL.castShadow = true;
  moonL.shadow.camera.left = -14; moonL.shadow.camera.right = 14;
  moonL.shadow.camera.top = 14; moonL.shadow.camera.bottom = -14;
  moonL.shadow.camera.near = 5; moonL.shadow.camera.far = 90;
  moonL.shadow.bias = -0.0004; moonL.shadow.normalBias = 0.035;
  moonL.shadow.mapSize.set(1024, 1024);
  scene.add(moonL, moonL.target);
  var fillL = new T.DirectionalLight(0xa070ff, 0.62); fillL.position.set(-3, 6, 16); scene.add(fillL);
  var warmL = new T.DirectionalLight(0xff8a32, 0.28); warmL.position.set(9, 2.5, 11); scene.add(warmL);

  // Lean point light pool (2 brightest pumpkins + 1 brightest lantern + ghost) keeps PBR shader fast
  var PL = [], LL = [];
  for(var pi = 0; pi < 2; pi++){ var pl = new T.PointLight(0xff8a32, 0, 10, 1.5); pl.position.set(0, -9, 0); world.add(pl); PL.push(pl); }
  for(var li = 0; li < 1; li++){ var ll = new T.PointLight(0xffa85a, 0, 8, 1.6); ll.position.set(0, -9, 0); world.add(ll); LL.push(ll); }
  var gLight = new T.PointLight(0xa78bfa, 1.5, 10, 1.6); world.add(gLight);

  // ---- SKY SHADER (Fast texture-sampled nebula + crisp twinkling stars!) ----
  var sky = new T.Mesh(new T.SphereGeometry(200, 32, 18), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { uT: U.uT, uLight: U.uLight, uNoise: { value: NOISE_TEX }, uMoon: { value: MOON_POS.clone().normalize() } },
    vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec3 vD;uniform float uT,uLight;uniform sampler2D uNoise;uniform vec3 uMoon;\\n' +
      'float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\\n' +
      'void main(){float h=vD.y;\\n' +
      '  vec3 zenN=vec3(.02,.015,.07), midN=vec3(.085,.045,.19), horN=vec3(.30,.14,.34);\\n' +
      '  vec3 zenD=vec3(.30,.22,.46), midD=vec3(.58,.44,.68), horD=vec3(.92,.73,.62);\\n' +
      '  vec3 zen=mix(zenN,zenD,uLight), mid=mix(midN,midD,uLight), hor=mix(horN,horD,uLight);\\n' +
      '  vec3 c=mix(hor,mid,smoothstep(-.02,.30,h));c=mix(c,zen,smoothstep(.22,.9,h));\\n' +
      '  c+=vec3(.55,.2,.05)*pow(max(0.,1.-abs(h-.01)*5.),3.)*(.14+.10*uLight);\\n' +
      '  c=mix(c,mix(vec3(.075,.04,.13),vec3(.78,.68,.84),uLight),smoothstep(.0,-.2,h));\\n' +
      '  float md=max(dot(vD,uMoon),0.);c+=vec3(.5,.46,.85)*pow(md,60.)*.5+vec3(.3,.26,.62)*pow(md,7.)*.34+vec3(.18,.12,.35)*pow(md,2.)*.18;\\n' +
      '  vec2 uv=vec2(atan(vD.x,vD.z),asin(clamp(vD.y,-1.,1.)));vec2 g=uv*vec2(70.,70.);vec2 id=floor(g),f=fract(g);float r=hh(id);\\n' +
      '  float st=step(.955,r)*smoothstep(.2,.0,length(f-vec2(hh(id+3.1),hh(id+7.3))))*(.55+.45*sin(uT*1.6+r*80.))*smoothstep(.06,.4,h);\\n' +
      '  c+=vec3(.9,.88,1.)*st*.9*(1.-uLight*.72);\\n' +
      '  float neb=texture2D(uNoise,uv*.35).r*smoothstep(.15,.6,h);c+=vec3(.14,.06,.24)*neb*.45*(1.-uLight*.5);\\n' +
      '  gl_FragColor=vec4(c,1.);}'
  }));
  sky.renderOrder = -100; scene.add(sky);

  // ---- FULL MOON (Pre-baked crater texture + silky limb darkening shader) ----
  var moon = new T.Mesh(new T.SphereGeometry(7, 36, 28), new T.ShaderMaterial({
    fog: false, uniforms: { uMap: { value: MOON_TEX } },
    vertexShader: 'varying vec3 vN;varying vec2 vUv;void main(){vN=normalize(normalMatrix*normal);vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec3 vN;varying vec2 vUv;uniform sampler2D uMap;\\n' +
      'void main(){vec3 c=texture2D(uMap,vUv).rgb;\\n' +
      '  float limb=pow(clamp(dot(normalize(vN),vec3(0.,0.,1.)),0.,1.),.42);\\n' +
      '  c*=.58+.42*limb; c=mix(c,vec3(.88,.82,1.),(1.-limb)*.28);\\n' +
      '  gl_FragColor=vec4(c*1.12,1.);}'
  }));
  moon.position.copy(MOON_POS); moon.renderOrder = -90; scene.add(moon);
  var moonHalo = [glow(0xa496ff, 72, 0.42), glow(0xd7d0ff, 36, 0.45), glow(0xffffff, 21, 0.32)];
  moonHalo.forEach(function(h){ h.position.copy(MOON_POS).add(V(0, 0, 2)); h.renderOrder = -85; scene.add(h); });

  // ---- CLOUDS (Fast dual-tap noise LUT — 20x faster than 3D fbm!) ----
  function addCloud(y, z, w, h, spd, dens, op){
    var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false,
      uniforms: { uT: U.uT, uLight: U.uLight, uNoise: { value: NOISE_TEX }, uSp: { value: spd }, uOff: { value: rnd(0, 5) }, uDens: { value: dens }, uOp: { value: op }, uMoon: { value: new T.Vector2(MOON_POS.x, MOON_POS.y) } },
      vertexShader: 'varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 vUv;varying vec3 vW;uniform float uT,uLight,uSp,uOff,uDens,uOp;uniform sampler2D uNoise;uniform vec2 uMoon;\\n' +
        'void main(){vec2 p=vec2(vUv.x*1.15+uT*uSp*.35+uOff,vUv.y*.55);\\n' +
        '  vec2 s1=texture2D(uNoise,p).rg; float d=s1.r*.68+s1.g*.32;\\n' +
        '  float edge=smoothstep(0.,.3,vUv.y)*smoothstep(1.,.62,vUv.y)*smoothstep(0.,.12,vUv.x)*smoothstep(1.,.88,vUv.x);\\n' +
        '  float a=smoothstep(uDens,uDens+.24,d)*edge;\\n' +
        '  vec2 tm=normalize(uMoon-vW.xy+.001); float d2=texture2D(uNoise,p+tm*.025).r; float lit=clamp((d-d2)*7.5+.15,0.,1.);\\n' +
        '  float mdist=length(vW.xy-uMoon);float near=exp(-mdist*mdist/520.);\\n' +
        '  vec3 base=mix(vec3(.075,.05,.15),vec3(.48,.34,.56),uLight);\\n' +
        '  vec3 col=base+vec3(.5,.46,.78)*lit*(.25+near*1.2)+vec3(.2,.14,.36)*near*.5;\\n' +
        '  gl_FragColor=vec4(col,a*uOp);}'
    }));
    m.position.set(0, y, z); m.renderOrder = -80 + Math.round(-z); scene.add(m);
  }
  addCloud(20, -60, 190, 30, 0.012, 0.48, 0.90);
  addCloud(13.5, -50, 170, 18, -0.02, 0.56, 0.68);
  addCloud(26.5, -47, 150, 16, 0.018, 0.50, 0.54);

  // ---- GROUND & AO DECAL ----
  var GROUND_TEX = cvTex(256, 256, function(x, w, h){
    x.fillStyle = '#2a2036'; x.fillRect(0, 0, w, h);
    for(var i = 0; i < 2400; i++){
      var a = rr();
      x.fillStyle = a < 0.5 ? 'rgba('+(20+rr()*30|0)+','+(15+rr()*20|0)+','+(35+rr()*30|0)+','+(0.15+rr()*0.4)+')' : 'rgba('+(70+rr()*60|0)+','+(55+rr()*40|0)+','+(70+rr()*40|0)+','+(0.04+rr()*0.12)+')';
      var s = 1 + rr() * 4; x.fillRect(rr() * w, rr() * h, s * 2, s);
    }
    for(var j = 0; j < 100; j++){
      x.fillStyle = 'rgba('+(150+rr()*80|0)+','+(70+rr()*40|0)+','+(20+rr()*20|0)+','+(0.25+rr()*0.35)+')';
      x.beginPath(); x.ellipse(rr()*w, rr()*h, 2+rr()*4, 1+rr()*2, rr()*3, 0, 6.28); x.fill();
    }
  }, [24, 24]);

  function buildGround(){
    var SZ = 160, SG = 56, g = new T.PlaneGeometry(SZ, SZ, SG, SG);
    g.rotateX(-Math.PI / 2); g.translate(0, 0, -34);
    var p = g.attributes.position, col = [];
    for(var i = 0; i < p.count; i++){
      var x = p.getX(i), z = p.getZ(i), y = gh(x, z); p.setY(i, y);
      var n = fbm(x*0.18, 0, z*0.18, 3), moss = sstep(0.5, 0.72, fbm(x*0.11+9, 2, z*0.11, 3));
      var dp = Math.abs(x - pathX(z)), path = 1 - sstep(0.7, 1.9, dp + (fbm(x*0.9, 1, z*0.9, 2) - 0.5) * 1.2);
      var far = sstep(-8, -60, z);
      var r = 0.17 + 0.07*n, gg = 0.12 + 0.06*n, b = 0.26 + 0.08*n;
      r = lerp(r, 0.12, moss*0.7); gg = lerp(gg, 0.24, moss*0.7); b = lerp(b, 0.13, moss*0.7);
      r = lerp(r, 0.34, path*0.7); gg = lerp(gg, 0.27, path*0.7); b = lerp(b, 0.38, path*0.7);
      var k = 1 - far * 0.38; col.push(r*k, gg*k, b*k);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    var m = new T.Mesh(g, new T.MeshStandardMaterial({ map: GROUND_TEX, vertexColors: true, roughness: 0.97, metalness: 0 }));
    m.receiveShadow = true; m.raycast = function(){}; world.add(m);
  }
  buildGround();

  var AOT = cvTex(128, 128, function(x, w, h){
    var g = x.createRadialGradient(64,64,4,64,64,64);
    g.addColorStop(0,'rgba(6,2,14,.85)'); g.addColorStop(0.55,'rgba(6,2,14,.38)'); g.addColorStop(1,'rgba(6,2,14,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
  function aoDecal(w, d, x, z, op){
    var m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({
      map: AOT, transparent: true, depthWrite: false, opacity: op || 0.8, fog: true,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, gh(x, z) + 0.035, z); m.renderOrder = 1;
    return noRay(m);
  }

  // ---- ANCIENT GNARLED TREE ----
  var BARK = cvTex(256, 256, function(x, w, h){
    x.fillStyle = '#5a4a5c'; x.fillRect(0, 0, w, h);
    for(var i = 0; i < 200; i++){
      var px = rr()*w, wd = 1 + rr()*4;
      x.strokeStyle = 'rgba('+(16+rr()*22|0)+','+(10+rr()*14|0)+','+(24+rr()*22|0)+','+(0.25+rr()*0.5)+')';
      x.lineWidth = wd; x.beginPath(); var xx = px; x.moveTo(xx, 0);
      for(var y = 0; y <= h; y += 24){ xx += (rr()-0.5)*7; x.lineTo(xx, y); }
      x.stroke();
    }
    for(var j = 0; j < 150; j++){
      x.fillStyle = 'rgba('+(150+rr()*60|0)+','+(135+rr()*50|0)+','+(160+rr()*50|0)+','+(0.05+rr()*0.12)+')';
      x.fillRect(rr()*w, rr()*h, 1+rr()*2.5, 5+rr()*22);
    }
  }, [1, 1]);

  function swayMat(m, key, k){
    k = k || 1;
    m.customProgramCacheKey = function(){ return key; };
    m.onBeforeCompile = function(s){
      s.uniforms.uT = U.uT; s.uniforms.uG = U.uG;
      s.vertexShader = 'attribute float aS;uniform float uT;uniform float uG;\\n' + s.vertexShader.replace('#include <begin_vertex>',
        'vec3 transformed=vec3(position);\\n' +
        '#ifdef USE_INSTANCING\\n' +
        ' float ph=instanceMatrix[3].x*.9+instanceMatrix[3].y*.7;\\n' +
        ' transformed.x+=sin(uT*(2.2+uG*5.)+ph)*.06*'+k.toFixed(2)+';transformed.z+=cos(uT*1.9+ph*1.3)*.05*'+k.toFixed(2)+';\\n' +
        '#else\\n' +
        ' float sw=aS*(1.+uG*2.6)*'+k.toFixed(2)+';\\n' +
        ' transformed.x+=sin(uT*.9+position.y*.7+position.z*.5)*.075*sw+sin(uT*2.3+position.x*1.7)*.02*sw*uG*3.;\\n' +
        ' transformed.z+=cos(uT*.75+position.y*.6+position.x*.4)*.055*sw;transformed.y+=sin(uT*1.1+position.x)*.012*sw;\\n' +
        '#endif'
      );
    };
    return m;
  }
  var barkMat = swayMat(new T.MeshStandardMaterial({ map: BARK, bumpMap: BARK, bumpScale: 0.9, color: 0xffffff, roughness: 0.93, vertexColors: true }), 'bark', 1);
  var leafG = (function(){
    var sh = new T.Shape();
    sh.moveTo(0,0); sh.bezierCurveTo(0.09,0.04,0.14,0.16,0.03,0.3); sh.lineTo(0,0.34); sh.lineTo(-0.03,0.3); sh.bezierCurveTo(-0.14,0.16,-0.09,0.04,0,0);
    var g = new T.ShapeGeometry(sh, 5), p = g.attributes.position;
    for(var i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * -0.7 + p.getY(i) * p.getY(i) * 0.5);
    g.computeVertexNormals(); return g;
  })();

  function buildTree(o){
    o = o || {};
    var H = o.H || 6.2, lvMax = o.levels || 5, budget = o.budget || 260, dead = o.dead !== false;
    var geos = [], tw = [], g = new T.Group(), count = 0;
    var tp = [V(0,-0.8,0), V(0.22,1.3,0.14), V(-0.34,2.9,-0.1), V(0.32,4.4,0.12), V(-0.14,5.6,0), V(0,H,0)];
    var trunk = new T.CatmullRomCurve3(tp, false, 'centripetal');
    var trunkFn = function(t, th){
      var flare = 0.36 + 0.62*Math.pow(1-t, 2.3) + 0.4*Math.exp(-t*13);
      var fl = (0.17*Math.exp(-t*3.2) + 0.045)*(Math.cos(5*th+t*2.6)*0.7 + Math.cos(8*th-t*4.2)*0.3);
      var gn = (fbm(Math.cos(th)*1.4+t*2.2, Math.sin(th)*1.4, t*4.6, 3) - 0.5)*0.22;
      var burl = 0.2*Math.exp(-Math.pow((t-0.46)/0.08, 2))*Math.max(0, Math.cos(th-1.1)) + 0.14*Math.exp(-Math.pow((t-0.7)/0.06, 2))*Math.max(0, Math.cos(th+2.2));
      return flare * (1 + fl + gn + burl);
    };
    var trunkCol = function(t, th){
      var fl = (0.17*Math.exp(-t*3.2) + 0.045)*(Math.cos(5*th+t*2.6)*0.7 + Math.cos(8*th-t*4.2)*0.3);
      var ao = (0.46 + 0.54*sstep(-0.1, 0.16, fl))*(0.5 + 0.5*sstep(0, 0.2, t));
      var moss = sstep(0.52, 0.8, fbm(th*1.1, t*4, 2, 3))*(1 - sstep(0.2, 0.5, t));
      return [ao*(1-moss*0.4), ao*(1-moss*0.02), ao*(1-moss*0.45)];
    };
    geos.push(tubeG(trunk, 72, 26, trunkFn, { col: trunkCol, sw: function(){ return 0; }, uvr: [3.5, 0.4] }));

    var tX = o.x || 0, tZ = o.z || 0, tY = gh(tX, tZ);
    var roots = o.roots !== false ? 9 : 0;
    var rootCurve = function(a, y0, len, lift){
      var pts = [], ca = Math.cos(a), sa = Math.sin(a), w = rnd(-0.5, 0.5);
      var hs = [y0, lift*0.55+0.2, lift*0.28+0.07, lift*0.1, -0.14];
      var ds = [0.45, 1.0, 1.9, 2.9, 3.9];
      for(var i = 0; i < 5; i++){
        var d = ds[i]*len/3.4, s = Math.sin(i*1.7+a*3)*0.22 + w*i*0.12;
        var wx = tX+ca*d-sa*s, wz = tZ+sa*d+ca*s, gy = gh(wx, wz) - tY;
        pts.push(V(ca*d-sa*s, i === 0 ? y0 : Math.max(gy+hs[i], gy-0.1), sa*d+ca*s));
      }
      return new T.CatmullRomCurve3(pts, false, 'centripetal');
    };
    for(var rk = 0; rk < roots; rk++){
      var ra = rk/roots*6.2832 + rnd(-0.2, 0.2), rlen = rnd(2.6, 4.2), rr0 = rnd(0.34, 0.5);
      var rcv = rootCurve(ra, rnd(0.9, 1.7), rlen, rnd(0.9, 1.5));
      (function(r0_, k_){
        geos.push(tubeG(rcv, 18, 9, function(t, th){ return (0.05+(r0_-0.05)*Math.pow(1-t,1.5))*(1+0.12*Math.cos(3*th+t*5)+(fbm(th,t*5,k_,2)-0.5)*0.2); }, {
          col: function(t){ var ao = 0.5+0.5*sstep(0,0.45,t); return [ao*0.92, ao, ao*0.9]; }, sw: function(){ return 0; }, uvr: [2, 0.5]
        }));
      })(rr0, rk);
    }

    var mk = function(p0, d0, len, l){
      var st = [0,8,7,6,5,4][l], wg = [0,0.2,0.3,0.4,0.5,0.6][l], dr = [0,0.04,0.1,0.16,0.2,0.22][l];
      var pts = [p0.clone()], ph = rnd(0, 6), d = d0.clone().normalize(), p = p0.clone();
      for(var i = 1; i <= st; i++){
        var f = i/st;
        d.applyAxisAngle(UP, Math.sin(i*1.15+ph)*wg*0.75 + rnd(-1,1)*wg*0.45);
        var ax = V(-d.z, 0, d.x).normalize();
        d.applyAxisAngle(ax, rnd(-1,1)*wg*0.45 + 0.05 - dr*Math.max(0, f-0.35)*1.6);
        d.normalize();
        p = p.clone().addScaledVector(d, len/st);
        p.y = Math.max(p.y, gh(tX+p.x, tZ+p.z) - tY + 0.4);
        pts.push(p);
      }
      return new T.CatmullRomCurve3(pts, false, 'centripetal');
    };
    var grow = function(cv_, r0, l, sd){
      if(count > budget) return; count++;
      var len = cv_.getLength(), r1 = Math.max(0.012, r0*0.2);
      var seg = Math.max(7, Math.ceil(len*[0,6,7,6,6,5][l])), rad = [0,10,8,6,5,4][l], base = [0,0.25,0.45,0.7,0.95,1.2][l];
      var knotT = rnd(0.3, 0.7), kn = l <= 3 ? rnd(0.06, 0.16) : 0;
      geos.push(tubeG(cv_, seg, rad, function(t, th){
        return (r1+(r0-r1)*Math.pow(1-t,1.18))*(1+0.1*Math.cos(3*th+t*4+sd)+kn*Math.exp(-Math.pow((t-knotT)/0.06,2))+(fbm(th*0.8,t*5,sd,2)-0.5)*0.14);
      }, {
        col: function(t){ var ao = (0.52+0.48*sstep(0,0.16,t))*(1-0.1*l*0.3); return [ao, ao*0.98, ao]; },
        sw: function(t){ return base*(0.35+0.65*t)+(l>=4?0.35:0); }, uvr: [2.2, 0.55]
      }));
      tw.push({ cv: cv_, l: l, r0: r0 });
      if(l >= lvMax) return;
      var nC = [0,3,3,2,2,0][l] + (l===1 && rr()<0.5 ? 1 : 0);
      for(var i = 0; i < nC; i++){
        var tt = 0.26 + i*(0.62/nC) + rnd(0, 0.1), p = cv_.getPoint(tt), tg = cv_.getTangent(tt);
        var sg = (i + (rr()<0.3?1:0)) % 2 ? 1 : -1, ax = V(-tg.z, 0, tg.x).normalize();
        var nd = tg.clone().applyAxisAngle(UP, sg*rnd(0.55,1.25)).applyAxisAngle(ax, rnd(-0.15,0.5)).add(V(0, l>=3?-0.05:0.14, 0)).normalize();
        grow(mk(p, nd, len*[0,0.6,0.62,0.6,0.58][l]*rnd(0.85,1.15), l+1), r0*[0,0.6,0.6,0.58,0.55][l], l+1, sd+i*3.1);
      }
    };
    var limbs = o.limbs || [[0.1,0.34,0.62,4.9],[0.9,0.2,0.5,4.3],[-0.95,0.32,0.56,4.1],[3.1,0.26,0.66,4.7],[2.25,0.14,0.42,3.9],[-2.35,0.42,0.8,3.9],[0.5,0.72,0.93,3.3],[2.75,0.78,0.97,3.1],[-0.3,1.08,1,2.5],[-0.45,-0.02,0.3,3.4],[1.9,0.5,0.88,3.0]];
    for(var lb = 0; lb < limbs.length; lb++){
      var a = limbs[lb], az = a[0], el = a[1], tp_ = trunk.getPointAt(Math.min(0.999, a[2]));
      var d = V(Math.cos(az)*Math.cos(el), Math.sin(el), Math.sin(az)*Math.cos(el));
      grow(mk(tp_.clone().addScaledVector(d, 0.12), d, a[3], 1), 0.14*(1.25-a[2]*0.55)*(a[3]/4.4), 1, lb*1.7);
    }
    var bm = new T.Mesh(mergeG(geos), barkMat); bm.castShadow = bm.receiveShadow = true; g.add(bm);

    var hang = [];
    for(var ti = 0; ti < tw.length && hang.length < (o.moss !== undefined ? o.moss : 14); ti++){
      if(tw[ti].l >= 2 && tw[ti].l <= 3 && rr() < 0.5){
        var mp = tw[ti].cv.getPoint(rnd(0.35, 0.9)), mL = rnd(0.7, 1.8), ms = rnd(-0.2, 0.2);
        var mpts = [mp, mp.clone().add(V(ms,-mL*0.35,ms*0.5)), mp.clone().add(V(-ms*0.6,-mL*0.7,ms)), mp.clone().add(V(ms*0.5,-mL,-ms*0.4))];
        hang.push(tubeG(new T.CatmullRomCurve3(mpts), 8, 4, function(t2){ return 0.006+0.011*Math.sin(t2*3.1)*(1-t2*0.4); }, {
          col: function(t2){ return [0.32+0.2*t2, 0.4+0.2*t2, 0.32]; }, sw: function(t2){ return 0.9+t2*1.2; }, uvr: [1, 1]
        }));
      }
    }
    if(hang.length){
      var mm = new T.Mesh(mergeG(hang), swayMat(new T.MeshStandardMaterial({ color: 0x8d9a86, vertexColors: true, roughness: 1 }), 'moss', 1));
      mm.castShadow = true; g.add(mm);
    }
    if(dead){
      var lp = [];
      for(var tj = 0; tj < tw.length; tj++){
        if(tw[tj].l >= 3){
          for(var li = 0; li < 3 && lp.length < (o.leaves !== undefined ? o.leaves : 110); li++){
            if(rr() < 0.55){ var ltt = rnd(0.3, 1); lp.push({ p: tw[tj].cv.getPoint(ltt), tg: tw[tj].cv.getTangent(ltt) }); }
          }
        }
      }
      if(lp.length){
        var lm = swayMat(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: T.DoubleSide }), 'leaf', 1.6);
        var LC = [0xc8641c, 0x8f3a14, 0xe98a2d, 0x5a3a6a, 0x6a4c3a];
        var im = new T.InstancedMesh(leafG, lm, lp.length);
        for(var lx = 0; lx < lp.length; lx++){
          var dir = lp[lx].tg.clone().add(V(rnd(-0.9,0.9), rnd(-0.9,0.2), rnd(-0.9,0.9))).normalize();
          _m.compose(lp[lx].p, _q.setFromUnitVectors(UP, dir).multiply(new T.Quaternion().setFromAxisAngle(UP, rnd(0, 6.28))), _s.setScalar(rnd(0.7, 1.4)));
          im.setMatrixAt(lx, _m); im.setColorAt(lx, new T.Color(pick(LC)));
        }
        im.instanceMatrix.needsUpdate = true; if(im.instanceColor) im.instanceColor.needsUpdate = true;
        g.add(im);
      }
    }
    g.position.set(tX, tY, tZ);
    if(o.scale) g.scale.setScalar(o.scale);
    return { group: g, trunk: trunk, tw: tw, H: H };
  }

  // ---- PAPER LANTERNS ----
  var PAPER = cvTex(256, 256, function(x, w, h){
    var g = x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#ffd9a0'); g.addColorStop(0.5,'#fff3d6'); g.addColorStop(1,'#ffcf94');
    x.fillStyle = g; x.fillRect(0,0,w,h);
    x.fillStyle = 'rgba(70,24,12,.75)';
    for(var i = 0; i < 12; i++) x.fillRect(i*w/12 - 1.5, 0, 3, h);
    x.fillRect(0, h*0.06, w, 3); x.fillRect(0, h*0.94, w, 3);
    var bat = function(cx, cy, s){
      x.beginPath(); x.moveTo(cx,cy-s*0.3); x.quadraticCurveTo(cx+s*0.4,cy-s*0.9,cx+s,cy-s*0.35);
      x.quadraticCurveTo(cx+s*0.75,cy-s*0.2,cx+s*0.7,cy+s*0.2); x.quadraticCurveTo(cx+s*0.4,cy,cx+s*0.2,cy+s*0.35);
      x.lineTo(cx,cy+s*0.1); x.lineTo(cx-s*0.2,cy+s*0.35); x.quadraticCurveTo(cx-s*0.4,cy,cx-s*0.7,cy+s*0.2);
      x.quadraticCurveTo(cx-s*0.75,cy-s*0.2,cx-s,cy-s*0.35); x.quadraticCurveTo(cx-s*0.4,cy-s*0.9,cx,cy-s*0.3); x.fill();
    };
    x.fillStyle = 'rgba(60,18,10,.82)';
    for(var b = 0; b < 12; b += 2) bat((b+0.5)*w/12, h*0.5, w/12*0.34);
    for(var m = 1; m < 12; m += 2){
      var cx = (m+0.5)*w/12;
      x.beginPath(); x.arc(cx, h*0.5, w/12*0.2, 0.5, 5.8); x.arc(cx+w/12*0.07, h*0.5-w/12*0.01, w/12*0.17, 5.6, 0.7, true); x.fill();
    }
  });
  var LANT_COLORS = [0xffa24a, 0xa78bfa, 0xff8a32, 0xffa24a, 0xa78bfa, 0xff9a40, 0xff8a32, 0xa78bfa];
  var lanterns = [];
  function buildLantern(col, idx){
    var pts = [], prof = new T.SplineCurve([[0,-0.3],[0.06,-0.3],[0.14,-0.27],[0.22,-0.2],[0.27,-0.1],[0.29,0],[0.27,0.1],[0.22,0.2],[0.14,0.27],[0.06,0.3],[0,0.3]].map(function(a){ return new T.Vector2(a[0],a[1]); }));
    prof.getPoints(20).forEach(function(p){ pts.push(new T.Vector2(Math.max(0.001, p.x), p.y)); });
    var bg = new T.LatheGeometry(pts, 32), pp = bg.attributes.position;
    for(var i = 0; i < pp.count; i++){
      var x = pp.getX(i), z = pp.getZ(i), th = Math.atan2(x, z), k = 1 - 0.075*Math.pow(1 - Math.abs(Math.sin(th*6)), 2);
      pp.setX(i, x*k); pp.setZ(i, z*k);
    }
    smoothN(bg);
    var em = new T.Color(col);
    var pm = new T.MeshStandardMaterial({ color: 0x2a1d44, emissive: em, emissiveMap: PAPER, emissiveIntensity: 0, roughness: 0.75, side: T.DoubleSide, map: PAPER });
    var grp = new T.Group(), sw = new T.Group(); grp.add(sw);
    var chainL = rnd(0.55, 1.0), body = new T.Group(); body.position.y = -chainL - 0.42; sw.add(body);
    var mainMesh = new T.Mesh(bg, pm); body.add(mainMesh);
    var metal = new T.MeshStandardMaterial({ color: 0x2f2236, metalness: 0.7, roughness: 0.4 });
    body.add(
      new T.Mesh(new T.LatheGeometry([[0,0.3],[0.17,0.3],[0.2,0.325],[0.15,0.37],[0.07,0.385],[0,0.385]].map(function(a){ return new T.Vector2(a[0],a[1]); }), 16), metal),
      new T.Mesh(new T.LatheGeometry([[0,-0.3],[0.15,-0.3],[0.19,-0.325],[0.12,-0.35],[0,-0.35]].map(function(a){ return new T.Vector2(a[0],a[1]); }), 16), metal)
    );
    var ring = new T.Mesh(new T.TorusGeometry(0.065, 0.01, 5, 12), metal); ring.position.y = 0.42; ring.rotation.y = 0.8; body.add(ring);
    var chain = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(0,0,0), V(0.006,-chainL*0.5,0), V(0,-chainL-0.38,0)]), 6, 0.0075, 4), metal); sw.add(chain);
    var gl = glow(col, 2.6, 0); body.add(gl);
    var gl2 = glow(0xffffff, 1.0, 0); body.add(gl2);
    return { grp: grp, sw: sw, body: body, mat: pm, gl: gl, gl2: gl2, lit: 0, target: 0, a: 0, v: 0, az: rnd(0, 6), idx: idx, col: col, flick: rnd(0, 9), t0: 0, cast: mainMesh };
  }
  function placeLanterns(tObj, count){
    var cands = [];
    for(var i = 0; i < tObj.tw.length; i++){
      var br = tObj.tw[i];
      if(br.l === 2 || br.l === 3){
        for(var k = 0; k < 4; k++){
          var p = br.cv.getPoint(rnd(0.45, 0.92)), w = p.clone().add(tObj.group.position);
          if(w.y > 2.6 && w.y < 7.6 && p.z > -0.6 && p.z < 4 && Math.abs(w.x) < 5.4) cands.push(p);
        }
      }
    }
    var used = []; cands.sort(function(){ return rr() - 0.5; });
    for(var ci = 0; ci < cands.length && used.length < count; ci++){
      var cand = cands[ci], ok = true;
      for(var ui = 0; ui < used.length; ui++) if(used[ui].distanceTo(cand) <= 1.35){ ok = false; break; }
      if(ok) used.push(cand);
    }
    for(var u = 0; u < used.length; u++){
      var L = buildLantern(LANT_COLORS[u % 8], u);
      L.grp.position.copy(used[u]);
      // Pre-light 3 festive lanterns so the night tree glows immediately on load
      if(u === 0 || u === 2 || u === 4){ L.target = 1; L.lit = 1; }
      tObj.group.add(L.grp); lanterns.push(L);
    }
  }

  // ---- SDF-CARVED 3D PUMPKINS ----
  var SKIN = cvTex(256, 256, function(x, w, h){
    x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
    for(var i = 0; i < 36; i++){
      x.strokeStyle = rr()<0.5 ? 'rgba(30,30,30,'+(0.1+rr()*0.18)+')' : 'rgba(230,230,230,'+(0.08+rr()*0.14)+')';
      x.lineWidth = 2 + rr()*4; x.beginPath(); var xx = rr()*w; x.moveTo(xx, 0);
      for(var y = 0; y <= h; y += 32){ xx += (rr()-0.5)*5; x.lineTo(xx, y); }
      x.stroke();
    }
  }, [3, 1.2]);

  var PK_VARIANTS = [{rib:11,h:0.84,s:1.3},{rib:12,h:0.78,s:4.1},{rib:10,h:0.88,s:7.7}];
  var pkGeoCache = [];
  function pumpkinGeo(vi){
    if(pkGeoCache[vi]) return pkGeoCache[vi];
    var v = PK_VARIANTS[vi], NR = 56, NP = 42, N = v.rib, P = [], Cc = [], Uv = [], I = [];
    for(var j = 0; j <= NP; j++){
      var ph = j/NP*Math.PI, sp = Math.sin(ph), cp = Math.cos(ph);
      for(var i = 0; i <= NR; i++){
        var th = i/NR*6.2832, cr = Math.pow(Math.abs(Math.cos(N*th*0.5)), 0.5), rib = 1 - 0.125*(1-cr);
        var rf = 1 + (rib-1)*Math.pow(sp, 0.6);
        var dimple = Math.exp(-Math.pow(ph/0.34, 2)) + Math.exp(-Math.pow((Math.PI-ph)/0.4, 2));
        var nz = 1 + (fbm(Math.cos(th)*1.3+v.s, cp*1.3, Math.sin(th)*1.3, 3) - 0.5)*0.08;
        var r = rf * nz;
        P.push(sp*Math.cos(th)*r, cp*v.h*(1+0.03*Math.sin(th*2+v.s)) - Math.sign(cp)*dimple*0.2, sp*Math.sin(th)*r);
        var a = (0.58+0.42*cr)*(0.78+0.22*sp), pole = Math.min(1, dimple*0.8), bot = ph>1.9 ? (0.65+0.35*sstep(3.1,1.9,ph)) : 1;
        Cc.push(0.8*lerp(1,0.5,pole)*a*bot, 0.8*lerp(0.43+0.13*cr,0.36,pole)*a*bot, 0.8*lerp(0.06+0.04*cr,0.1,pole)*a*bot);
        Uv.push(i/NR, j/NP);
      }
    }
    for(var jj = 0; jj < NP; jj++) for(var ii = 0; ii < NR; ii++){
      var a0 = jj*(NR+1)+ii, b0 = a0+NR+1; I.push(a0, a0+1, b0, b0, a0+1, b0+1);
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(Uv, 2));
    g.setIndex(I); smoothN(g); g.computeBoundingBox();
    g.userData.minY = g.boundingBox.min.y; g.userData.h = v.h;
    return pkGeoCache[vi] = g;
  }

  var GLSL_FACE =
    'varying vec3 vLP;uniform float uFlick;\\n' +
    'float sdTri(vec2 p,vec2 a,vec2 b,vec2 c){vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c;\\n' +
    ' vec2 pq0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.),pq1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.),pq2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.);\\n' +
    ' float s=sign(e0.x*e2.y-e0.y*e2.x);\\n' +
    ' vec2 d=min(min(vec2(dot(pq0,pq0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(pq1,pq1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(pq2,pq2),s*(v2.x*e2.y-v2.y*e2.x)));\\n' +
    ' return -sqrt(d.x)*sign(d.y);}\\n' +
    'float sdE(vec2 p,vec2 c,vec2 r){vec2 q=(p-c)/r;return(length(q)-1.)*min(r.x,r.y);}\\n' +
    'float carveD(vec2 p){\\n' +
    '  vec2 q=vec2(abs(p.x),p.y);float d=1e3;\\n' +
    '  #if EXPR==0\\n' +
    '    d=min(d,sdTri(q,vec2(.20,.08),vec2(.50,.08),vec2(.37,.38))-.012);\\n' +
    '    float nA=length(p-vec2(0.,-.05))-.55,nB=length(p-vec2(0.,.2))-.5;\\n' +
    '    float th=.11*(1.-abs(2.*fract(p.x*4.4+.5)-1.))*step(abs(p.x),.4);\\n' +
    '    d=min(d,max(nA,th-nB));\\n' +
    '    d=min(d,sdTri(p,vec2(-.07,.0),vec2(.07,.0),vec2(0.,.11)));\\n' +
    '  #elif EXPR==1\\n' +
    '    d=min(d,sdE(q,vec2(.34,.2),vec2(.1,.145)));\\n' +
    '    float sA=length(p-vec2(0.,-.1))-.5,sB=length(p-vec2(0.,.02))-.44;\\n' +
    '    d=min(d,max(sA,-sB));\\n' +
    '    d=min(d,sdTri(p,vec2(-.06,-.02),vec2(.06,-.02),vec2(0.,.08)));\\n' +
    '  #elif EXPR==2\\n' +
    '    vec2 ec=vec2(.34,.22);float e=abs(length(q-ec-vec2(0.,.05))-.135)-.03;e=max(e,q.y-(ec.y+.05));d=min(d,e);\\n' +
    '    float m=abs(length(p-vec2(0.,.1))-.32)-.03;m=max(m,p.y-(-.12));m=max(m,abs(p.x)-.2);d=min(d,m);\\n' +
    '  #elif EXPR==3\\n' +
    '    vec2 ec=vec2(.34,.2);d=min(d,max(length(q-ec)-.13,q.y-ec.y));\\n' +
    '    d=min(d,sdE(p,vec2(0.,-.3),vec2(.11,.16)));\\n' +
    '  #else\\n' +
    '    d=min(d,sdTri(q,vec2(.2,.06),vec2(.5,.1),vec2(.24,.34))-.01);\\n' +
    '    float oO=length(p-vec2(0.,-.66))-.46,oI=length(p-vec2(0.,-.84))-.46;\\n' +
    '    d=min(d,max(oO,-oI));\\n' +
    '  #endif\\n' +
    '  return d;}';

  function pumpkinMats(expr){
    var flickU = { value: 1 }, brightU = { value: 1 };
    var outer = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0, bumpMap: SKIN, bumpScale: 0.45, color: 0xffffff });
    outer.customProgramCacheKey = function(){ return 'pk' + expr; };
    outer.onBeforeCompile = function(s){
      s.uniforms.uFlick = flickU;
      s.vertexShader = 'varying vec3 vLP;\\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\\nvLP=position;');
      s.fragmentShader = '#define EXPR ' + expr + '\\n' + GLSL_FACE + '\\n' + s.fragmentShader
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\\nfloat cd=1e3;bool fr=vLP.z>.22;if(fr){cd=carveD(vLP.xy);if(cd<0.)discard;}')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\\nif(fr){float rim=smoothstep(.055,.0,cd);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.98,.66,.22),rim*.9);totalEmissiveRadiance+=vec3(1.,.5,.12)*rim*uFlick*1.5+vec3(1.,.38,.07)*smoothstep(.4,.0,cd)*.22*uFlick;}totalEmissiveRadiance+=vec3(.09,.026,.0)*uFlick;');
    };
    var inner = new T.MeshBasicMaterial({ color: 0xffffff, side: T.BackSide });
    inner.customProgramCacheKey = function(){ return 'pkin'; };
    inner.onBeforeCompile = function(s){
      s.uniforms.uB = brightU;
      s.vertexShader = 'varying vec3 vLP;\\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\\nvLP=position;');
      s.fragmentShader = 'varying vec3 vLP;uniform float uB;\\n' + s.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\\nfloat dd=length(vLP-vec3(0.,-.3,0.));float gl=1./(1.+dd*dd*2.4);vec3 cc=mix(vec3(.62,.13,.01),vec3(1.,.8,.32),gl);cc*=.8+.35*sin(vLP.x*17.+vLP.y*11.)*sin(vLP.z*13.);diffuseColor.rgb=cc*uB;');
    };
    return { outer: outer, inner: inner, flick: flickU, bright: brightU };
  }

  var PLEAF = (function(){
    var s = new T.Shape();
    s.moveTo(0,0); s.bezierCurveTo(0.1,0.05,0.3,0.08,0.34,0.24); s.lineTo(0.5,0.34); s.lineTo(0.4,0.5);
    s.bezierCurveTo(0.44,0.64,0.3,0.8,0.12,0.78); s.lineTo(0,0.98); s.lineTo(-0.12,0.78);
    s.bezierCurveTo(-0.3,0.8,-0.44,0.64,-0.4,0.5); s.lineTo(-0.5,0.34); s.lineTo(-0.34,0.24); s.bezierCurveTo(-0.3,0.08,-0.1,0.05,0,0);
    var g = new T.ShapeGeometry(s, 6), p = g.attributes.position;
    for(var i = 0; i < p.count; i++){ var x = p.getX(i), y = p.getY(i); p.setZ(i, -Math.abs(x)*0.35 + y*y*0.22); }
    g.computeVertexNormals(); return g;
  })();

  var pumpkins = [], PK_HIT = [];
  var PK_SLOTS = [[-1.55,5.4,1.0,0.35],[1.75,4.5,0.82,-0.3],[-3.5,3.1,0.88,0.5],[3.3,2.3,0.7,-0.5],[0.35,7.4,0.6,0.1],[-4.1,6.4,0.56,0.5],[3.7,6.6,0.58,-0.4],[1.5,1.9,0.5,-0.2],[-0.5,3.5,0.55,0.2]];
  var rt = 0;

  function makePumpkin(slotIdx, expr, withVine){
    var sl = PK_SLOTS[slotIdx], vi = slotIdx % 3, geo = pumpkinGeo(vi), M = pumpkinMats(expr), s = sl[2];
    var root = new T.Group(), body = new T.Group(); root.add(body);
    var outer = new T.Mesh(geo, M.outer); outer.castShadow = true; outer.receiveShadow = true; body.add(outer);
    var inner = new T.Mesh(geo, M.inner); inner.scale.setScalar(0.935); body.add(inner);
    var h = geo.userData.h;
    var sc = new T.CatmullRomCurve3([V(0,h-0.3,0), V(0.03,h-0.08,0), V(0.1,h+0.12,0.02), V(0.19,h+0.3,0.05)], false, 'centripetal');
    var stem = new T.Mesh(tubeG(sc, 10, 8, function(t, th){ return (0.15-0.075*t)*(1+0.18*Math.cos(5*th))*(1+0.5*Math.pow(1-t,6))+(t>0.92?-0.02:0); }, { col: function(t){ return [0.3+0.16*t, 0.27+0.1*(1-t), 0.1+0.05*t]; }, uvr: [1,1] }), new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.85 }));
    stem.castShadow = true; body.add(stem);
    var cal = new T.Mesh(new T.LatheGeometry([[0,0.02],[0.09,0.02],[0.24,-0.03],[0.3,-0.1],[0.26,-0.12],[0.1,-0.05],[0,-0.04]].map(function(a){ return new T.Vector2(a[0],a[1]); }), 8), new T.MeshStandardMaterial({ color: 0x6b6a2e, roughness: 0.9, flatShading: true }));
    cal.position.set(0, h-0.2, 0); body.add(cal);
    if(withVine){
      var pts = []; for(var k = 0; k <= 18; k++){ var t = k/18, a = t*9; pts.push(V(Math.cos(a)*(0.04+0.06*t)+0.02, h-0.1+t*0.22, Math.sin(a)*(0.04+0.06*t)+0.4*t)); }
      body.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, 0.012, 4), new T.MeshStandardMaterial({ color: 0x5c6a36, roughness: 0.9 })));
      var lf = new T.Mesh(PLEAF, new T.MeshStandardMaterial({ color: 0x3e5a2c, roughness: 0.8, side: T.DoubleSide }));
      lf.scale.setScalar(0.55); lf.position.set(0.06, h-0.12, 0.04); lf.rotation.set(-1.2, 0.9, 0.2); body.add(lf);
    }
    var candle = new T.Mesh(new T.CylinderGeometry(0.09, 0.1, 0.26, 10), new T.MeshBasicMaterial({ color: 0xdacba0 })); candle.position.set(0, -h+0.2, 0); body.add(candle);
    var flame = new T.Group(); flame.position.set(0, -h+0.46, 0); body.add(flame);
    var fo = new T.Mesh(new T.LatheGeometry([[0,0],[0.07,0.03],[0.085,0.12],[0.05,0.26],[0,0.4]].map(function(a){ return new T.Vector2(a[0],a[1]); }), 10), new T.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false }));
    var fi = new T.Mesh(new T.LatheGeometry([[0,0],[0.035,0.03],[0.04,0.1],[0.02,0.2],[0,0.27]].map(function(a){ return new T.Vector2(a[0],a[1]); }), 8), new T.MeshBasicMaterial({ color: 0xfff2c0 }));
    var fg = glow(0xff8a2a, 1.5, 0.9); fg.position.y = 0.2; flame.add(fo, fi, fg);
    var halo = glow(0xff7a1e, 3.6*s, 0); halo.position.set(0, 0.2*s, 0.6*s); root.add(halo);
    var spill = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: softTex, color: 0xff7a22, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0, fog: true }));
    spill.rotation.x = -Math.PI / 2; spill.scale.set(3.4*s, 4.4*s, 1); spill.position.set(0, 0.045, 1.9*s); spill.renderOrder = 2; root.add(noRay(spill));
    var ao = aoDecal(3.3*s, 3.3*s, 0, 0, 0.9); ao.position.set(0, 0.04, 0); root.add(ao);
    var x = sl[0], z = sl[1]; root.position.set(x, gh(x, z), z); root.rotation.y = sl[3];
    var off = -geo.userData.minY; body.position.y = off * s; body.scale.set(s*rnd(0.95,1.08), s*rnd(0.92,1.04), s*rnd(0.95,1.08));
    var hit = new T.Mesh(new T.SphereGeometry(1.15*s, 8, 6), new T.MeshBasicMaterial({ visible: false })); hit.position.y = 0.85*s; root.add(hit);
    var P = { root: root, body: body, M: M, flame: flame, fg: fg, halo: halo, spill: spill, s: s, slot: slotIdx, expr: expr, off: off, born: rt, spawn: 0, hop: -1, flare: 0, ph: rnd(0, 9), act: -99, hit: hit, base: body.scale.clone(), h: h };
    hit.userData.ref = P; PK_HIT.push(hit); pumpkins.push(P); world.add(root);
    return P;
  }
  function removePumpkin(P){
    world.remove(P.root);
    var i = pumpkins.indexOf(P); if(i >= 0) pumpkins.splice(i, 1);
    var j = PK_HIT.indexOf(P.hit); if(j >= 0) PK_HIT.splice(j, 1);
    P.M.outer.dispose(); P.M.inner.dispose();
  }

  // ---- FLOATING CLOTH GHOST ----
  var GH_KEYS = [[0,0],[0.05,0.3],[0.12,0.46],[0.2,0.54],[0.28,0.52],[0.36,0.5],[0.44,0.58],[0.54,0.7],[0.68,0.9],[0.84,1.15],[1,1.5]];
  function ghostGeometry(){
    var K = 48, M = 56, P = [], Uv = [], AS = [], I = [];
    var spl = new T.SplineCurve(GH_KEYS.map(function(k){ return new T.Vector2(k[0], k[1]); })), tab = spl.getPoints(200);
    var rOf = function(s){ for(var i = 1; i < tab.length; i++) if(tab[i].x >= s){ var a = tab[i-1], b = tab[i], f = (s-a.x)/Math.max(1e-6, b.x-a.x); return a.y + (b.y-a.y)*f; } return tab[tab.length-1].y; };
    for(var j = 0; j <= M; j++){
      var s = j/M;
      for(var i = 0; i <= K; i++){
        var th = i/K*6.2832, r = rOf(s), y = 1.3 - s*2.6;
        r *= 1 + (0.025+0.075*s)*Math.sin(th*6 + s*4 + 0.5*Math.sin(th*3));
        if(s > 0.86){
          var f = (s-0.86)/0.14, lobe = Math.pow(Math.max(0, Math.cos(7*th+0.4)), 1.3);
          var d = Math.atan2(Math.sin(th+1.5708), Math.cos(th+1.5708));
          var tail = Math.exp(-d*d/0.22) + 0.6*Math.exp(-Math.pow(Math.atan2(Math.sin(th+0.5), Math.cos(th+0.5)), 2)/0.12);
          y -= f*f*(0.08 + 0.4*lobe + 0.95*tail); r *= 1 + f*0.05;
        }
        P.push(Math.cos(th)*r, y, Math.sin(th)*r); Uv.push(i/K, s); AS.push(Math.pow(sstep(0.16, 1, s), 1.4));
      }
    }
    for(var jj = 0; jj < M; jj++) for(var ii = 0; ii < K; ii++){
      var a0 = jj*(K+1)+ii, b0 = a0+K+1; I.push(a0, a0+1, b0, b0, a0+1, b0+1);
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(Uv, 2));
    g.setAttribute('aS', new T.Float32BufferAttribute(AS, 1));
    g.setIndex(I); smoothN(g);
    var arms = [1, -1].map(function(sd){
      var c = new T.CatmullRomCurve3([V(sd*0.48,0.22,0.05), V(sd*0.86,0.3,0.22), V(sd*1.1,0.62,0.42), V(sd*1.12,0.98,0.5)], false, 'centripetal');
      return tubeG(c, 18, 12, function(t){ return (0.2-0.07*t+0.09*sstep(0.55,0.9,t))*(1-0.86*sstep(0.9,1,t))+0.012; }, { sw: function(t){ return 0.25+0.6*t; }, uvr: [1,1] });
    });
    return mergeG([g, arms[0], arms[1]]);
  }
  var ghostU = { uT: U.uT, uWind: { value: new T.Vector3(0.4, 0, -0.3) }, uArm: { value: 0 }, uEye: { value: 1 }, uMouth: { value: 0.25 }, uRim: { value: new T.Color(0x9a86ff) } };
  function ghostMaterial(){
    var m = new T.MeshStandardMaterial({ color: 0xf3e9dc, roughness: 0.88, metalness: 0, transparent: true, opacity: 0.95, side: T.FrontSide, emissive: 0x2a1f55, emissiveIntensity: 1 });
    m.customProgramCacheKey = function(){ return 'ghost'; };
    m.onBeforeCompile = function(s){
      Object.assign(s.uniforms, ghostU);
      s.vertexShader = 'attribute float aS;uniform float uT,uArm;uniform vec3 uWind;varying vec3 vLP;varying float vS;\\n' + s.vertexShader.replace('#include <begin_vertex>',
        'vec3 p=position;vLP=position;vS=aS;\\n' +
        'float side=p.x>=0.?1.:-1.;float aw=smoothstep(.55,.8,abs(p.x))*smoothstep(-.1,.15,p.y);\\n' +
        'vec3 sh=vec3(side*.5,.22,0.);vec3 rel=p-sh;float ang=side*uArm*aw*1.1;float ca=cos(ang),sa=sin(ang);rel.xy=vec2(rel.x*ca-rel.y*sa,rel.x*sa+rel.y*ca);p=sh+rel;\\n' +
        'float w=aS*aS;float at=atan(p.z,p.x);\\n' +
        'p.x+=(uWind.x*.55+sin(uT*1.7+p.y*2.6+p.z*3.)*.07)*w;p.z+=(uWind.z*.55+cos(uT*1.35+p.y*2.2+p.x*3.)*.07)*w;\\n' +
        'p.y+=sin(uT*2.1+at*5.)*.035*w;float fl=sin(uT*3.1+p.y*5.+at*3.)*.04*aw*aS;p.x+=fl*side;p.y+=fl;\\n' +
        'vec3 transformed=p;'
      );
      s.fragmentShader = 'varying vec3 vLP;varying float vS;uniform float uEye,uMouth;uniform vec3 uRim;\\nfloat sdE(vec2 p,vec2 c,vec2 r){vec2 q=(p-c)/r;return(length(q)-1.)*min(r.x,r.y);}\\n' + s.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\\n' +
        '{vec3 Nn=normalize(vNormal);vec3 Vv=normalize(vViewPosition);float fr=pow(1.-clamp(abs(dot(Nn,Vv)),0.,1.),2.3);\\n' +
        ' totalEmissiveRadiance+=uRim*fr*1.3+vec3(.16,.13,.3);\\n' +
        ' float fm=smoothstep(.16,.46,vLP.z);vec2 q=vec2(abs(vLP.x),vLP.y);\\n' +
        ' float de=sdE(q,vec2(.19,.8),vec2(.068,.115*uEye+.002)),dm=sdE(vLP.xy,vec2(0.,.47),vec2(.065*uMouth+.028,.085*uMouth+.03)),d=min(de,dm);\\n' +
        ' float dark=smoothstep(.02,-.02,d)*fm;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.025,.012,.07),dark);totalEmissiveRadiance*=1.-dark*.96;\\n' +
        ' totalEmissiveRadiance+=vec3(.55,.45,1.)*smoothstep(.09,.0,abs(d-.02))*.32*fm*(1.-dark);\\n' +
        ' diffuseColor.a*=(1.-.66*smoothstep(.78,1.,vS));}'
      );
    };
    return m;
  }
  var ghost, GH_HOME = V(2.3, 4.05, 2.4);
  function buildGhost(){
    var root = new T.Group(), inner = new T.Group(); root.add(inner);
    var mesh = new T.Mesh(ghostGeometry(), ghostMaterial()); mesh.frustumCulled = false; inner.add(mesh);
    var halo = glow(0x9a7bff, 5.2, 0.5); halo.position.set(0, 0.2, -0.4); inner.add(halo);
    var hit = new T.Mesh(new T.SphereGeometry(1.2, 8, 6), new T.MeshBasicMaterial({ visible: false })); hit.position.y = 0.15; inner.add(hit);
    var blob = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: AOT, transparent: true, depthWrite: false, opacity: 0.5, color: 0x000000 }));
    blob.rotation.x = -Math.PI / 2; blob.renderOrder = 1; noRay(blob); world.add(blob);
    root.scale.setScalar(1.32); world.add(root);
    ghost = { root: root, inner: inner, mesh: mesh, halo: halo, hit: hit, blob: blob, boo: -1, booK: 1, pos: V(2.4, 4.2, 1.8), vel: V(0, 0, 0), blink: 2, bl: 0, wind: V(0.4, 0, -0.3), curious: 0, yaw: 0 };
    hit.userData.ghost = true;
  }
  function ghostPath(t){ return V(GH_HOME.x+Math.sin(t*0.37)*0.95+Math.sin(t*0.93+1)*0.25, GH_HOME.y+Math.sin(t*0.53)*0.45+Math.sin(t*1.3)*0.1, GH_HOME.z+Math.cos(t*0.29)*1.1); }

  // ---- BATS ----
  function batGeometry(){
    var sh = new T.Shape();
    sh.moveTo(0.05,0.04); sh.quadraticCurveTo(0.22,0.36,0.58,0.3); sh.quadraticCurveTo(0.82,0.44,1.14,0.2);
    sh.quadraticCurveTo(1.0,0.02,0.88,-0.08); sh.quadraticCurveTo(0.82,0.1,0.7,-0.14); sh.quadraticCurveTo(0.6,0.04,0.46,-0.22);
    sh.quadraticCurveTo(0.34,-0.02,0.2,-0.22); sh.quadraticCurveTo(0.12,-0.1,0.05,-0.14); sh.lineTo(0.05,0.04);
    var mk = function(sd){
      var g = new T.ShapeGeometry(sh, 5), p = g.attributes.position, aw = [];
      for(var i = 0; i < p.count; i++){ var x = p.getX(i); p.setX(i, x*sd); p.setZ(i, -x*0.12); aw.push(x); }
      if(sd < 0){ var ix = g.index.array; for(var j = 0; j < ix.length; j += 3){ var tmp = ix[j+1]; ix[j+1] = ix[j+2]; ix[j+2] = tmp; } }
      g.setAttribute('aWing', new T.Float32BufferAttribute(aw, 1)); g.deleteAttribute('uv'); g.deleteAttribute('normal'); return g;
    };
    var body = new T.SphereGeometry(1, 8, 6), bp = body.attributes.position;
    for(var i = 0; i < bp.count; i++) bp.setXYZ(i, bp.getX(i)*0.1, bp.getY(i)*0.085, bp.getZ(i)*0.2);
    body.setAttribute('aWing', new T.Float32BufferAttribute(new Float32Array(bp.count), 1)); body.deleteAttribute('uv'); body.deleteAttribute('normal');
    var head = new T.SphereGeometry(1, 6, 5); head.scale(0.07,0.065,0.07); head.translate(0,0.02,0.21);
    head.setAttribute('aWing', new T.Float32BufferAttribute(new Float32Array(head.attributes.position.count), 1)); head.deleteAttribute('uv'); head.deleteAttribute('normal');
    var gs = [mk(1), mk(-1), body, head], P = [], A = [], I = [], o = 0;
    for(var k = 0; k < gs.length; k++){
      var g = gs[k], p = g.attributes.position, a = g.attributes.aWing;
      for(var ii = 0; ii < p.count; ii++){ P.push(p.getX(ii), p.getY(ii), p.getZ(ii)); A.push(a.getX(ii)); }
      if(g.index) for(var jj = 0; jj < g.index.count; jj++) I.push(g.index.getX(jj)+o); else for(var jj2 = 0; jj2 < p.count; jj2++) I.push(jj2+o);
      o += p.count;
    }
    var m = new T.BufferGeometry(); m.setAttribute('position', new T.Float32BufferAttribute(P, 3)); m.setAttribute('aWing', new T.Float32BufferAttribute(A, 1)); m.setIndex(I);
    return m;
  }
  var BAT_N = 18, batMesh, bats = [];
  function buildBats(){
    var g = batGeometry(), ph = new Float32Array(BAT_N); for(var i = 0; i < BAT_N; i++) ph[i] = rr();
    g.setAttribute('aPh', new T.InstancedBufferAttribute(ph, 1));
    var m = new T.MeshBasicMaterial({ color: 0x0a0714, side: T.DoubleSide }); m.customProgramCacheKey = function(){ return 'bat'; };
    m.onBeforeCompile = function(s){
      s.uniforms.uT = U.uT;
      s.vertexShader = 'attribute float aWing;attribute float aPh;uniform float uT;\\n' + s.vertexShader.replace('#include <begin_vertex>',
        'vec3 transformed=position;float f=sin(uT*(13.+aPh*4.)+aPh*6.28);float w=abs(aWing);transformed.y+=f*w*w*.55+w*.1;transformed.x*=1.-.14*abs(f)*step(.001,w);transformed.z+=-f*w*.12;');
    };
    batMesh = new T.InstancedMesh(g, m, BAT_N); batMesh.frustumCulled = false; batMesh.raycast = function(){}; world.add(batMesh);
    for(var j = 0; j < BAT_N; j++){
      var grp = j < 10 ? 0 : 1;
      bats.push({ c: grp ? V(rnd(-3,5), rnd(10,15), rnd(-16,-8)) : V(rnd(-4,3), rnd(7.5,12), rnd(-12,-3)), r: V(rnd(3.5,9), rnd(0.8,2.2), rnd(2,5)), w: rnd(0.16,0.34)*(rr()<0.5?1:-1), ph: rnd(0,6.3), s: rnd(0.55,1.0), pan: 0, pos: V(0,0,0), vel: V(0,0,1), roll: 0 });
    }
  }
  function batPos(b, t, out){
    var a = t*b.w + b.ph, k = 1 + b.pan*1.6;
    return out.set(b.c.x+Math.cos(a)*b.r.x*k, b.c.y+Math.sin(a*1.7+b.ph)*b.r.y+Math.sin(a*0.5)*0.6*b.pan, b.c.z+Math.sin(a)*b.r.z*k+Math.cos(a*2.3)*b.pan*1.5);
  }
  function updateBats(t, dt, vis){
    var p2 = V(0,0,0);
    for(var i = 0; i < BAT_N; i++){
      var b = bats[i]; b.pan = Math.max(0, b.pan - dt*0.35);
      batPos(b, t, b.pos); batPos(b, t+0.05, p2); var vel = p2.sub(b.pos); b.vel.lerp(vel, 0.2);
      _m.lookAt(vel.lengthSq() > 1e-6 ? vel : V(0,0,1), V(0,0,0), UP); _q.setFromRotationMatrix(_m);
      var tr = clamp((b.w > 0 ? -1 : 1)*0.9 + Math.sin(t*2+b.ph)*0.25, -1, 1);
      b.roll += ((tr*0.5 + b.pan*Math.sin(t*9+b.ph)*0.5) - b.roll) * Math.min(1, dt*3);
      _q.multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1), b.roll));
      _m.compose(b.pos, _q, _s.setScalar(vis ? b.s*(1+b.pan*0.2) : 0.0001));
      batMesh.setMatrixAt(i, _m);
    }
    batMesh.instanceMatrix.needsUpdate = true;
  }
  function scatterBats(k){ for(var i = 0; i < bats.length; i++) bats[i].pan = Math.min(1.5, bats[i].pan + (k||1)*rnd(0.7, 1.1)); }

  // ---- HAUNTED MANSION & GRAVESTONES ----
  function warp(g, amp, ph){
    var p = g.attributes.position;
    for(var i = 0; i < p.count; i++){
      var x = p.getX(i), y = p.getY(i);
      p.setX(i, x + Math.sin(y*0.45+ph)*amp*0.6 + y*y*amp*0.012);
      p.setY(i, y + Math.sin(x*0.5+ph*1.7)*amp*0.25);
    }
    g.computeVertexNormals(); return g;
  }
  var WOOD = cvTex(128, 128, function(x, w, h){
    x.fillStyle = '#3a2c52'; x.fillRect(0,0,w,h);
    for(var i = 0; i < 16; i++){ x.fillStyle = 'rgba(14,8,28,.65)'; x.fillRect(i*w/16, 0, 2, h); }
  }, [0.28, 0.22]);
  var SHINGLE = cvTex(128, 128, function(x, w, h){
    x.fillStyle = '#241a3a'; x.fillRect(0,0,w,h);
    for(var r = 0; r < 10; r++) for(var c = 0; c < 8; c++){
      x.fillStyle = 'rgba(34,24,62,.9)'; x.fillRect(c*16+(r%2?8:0), r*12.8, 14, 11);
      x.fillStyle = 'rgba(8,4,18,.7)'; x.fillRect(c*16+(r%2?8:0), r*12.8+11, 14, 2);
    }
  }, [1.4, 1.4]);
  var houseWin = [];
  function archWin(w, h){ var s = new T.Shape(), r = w/2; s.moveTo(-r,0); s.lineTo(r,0); s.lineTo(r,h-r); s.absarc(0,h-r,r,0,Math.PI,false); s.lineTo(-r,0); return s; }
  function buildHouse(){
    var G = new T.Group(), wall = new T.MeshStandardMaterial({ map: WOOD, color: 0xb09bd8, roughness: 1 }), roofM = new T.MeshStandardMaterial({ map: SHINGLE, color: 0xcbb8ee, roughness: 0.95, side: T.DoubleSide }), trim = new T.MeshStandardMaterial({ color: 0x120c22, roughness: 1 });
    var ext = function(sh, d, mat, x, y, z, amp, ph){ var g = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 8 }); g.translate(0,0,-d/2); warp(g,amp,ph); var m = new T.Mesh(g,mat); m.position.set(x,y,z); G.add(m); };
    var hall = new T.Shape(); hall.moveTo(-3.3,0); hall.lineTo(3.3,0); hall.lineTo(3.4,4.6); hall.lineTo(0.3,7.4); hall.lineTo(-3.4,4.7); hall.lineTo(-3.3,0);
    ext(hall, 4.2, wall, 0, 0, 0, 0.1, 0.3);
    var slope = function(x0,y0,x1,y1,len,th){ var dx=x1-x0, dy=y1-y0, L=Math.hypot(dx,dy)+0.9, g=new T.BoxGeometry(L,th,len,8,1,4); warp(g,0.07,x0); var m=new T.Mesh(g,roofM); m.position.set((x0+x1)/2,(y0+y1)/2+th*0.5,0); m.rotation.z=Math.atan2(dy,dx); G.add(m); };
    slope(-3.7,4.6,0.3,7.55,5.2,0.3); slope(0.3,7.55,3.8,4.55,5.2,0.3);
    var tw = new T.Mesh(warp(new T.LatheGeometry([[1.3,0],[1.2,4],[1.12,8]].map(function(a){ return new T.Vector2(a[0],a[1]); }), 16), 0.12, 2.2), wall); tw.position.set(-4.35, 0, -0.4); G.add(tw);
    var tr = new T.Mesh(warp(new T.LatheGeometry([[1.75,8],[1.35,8.35],[1.02,9.7],[0.6,11.3],[0.28,12.6],[0.1,13.6],[0,14.2]].map(function(a){ return new T.Vector2(a[0],a[1]); }), 16), 0.1, 1.1), roofM); tr.position.copy(tw.position); tr.rotation.z = 0.05; G.add(tr);
    var wing = new T.Shape(); wing.moveTo(0,0); wing.lineTo(3,0); wing.lineTo(3,3.1); wing.lineTo(0.2,3.5); wing.lineTo(0,0); ext(wing, 3.2, wall, 3.3, 0, 0.4, 0.08, 1.9);
    var wr = new T.Mesh(warp(new T.BoxGeometry(3.9,0.26,3.9,4,1,3), 0.06, 3), roofM); wr.position.set(4.85, 3.55, 0.4); wr.rotation.z = -0.14; G.add(wr);
    var ch = new T.Mesh(warp(new T.BoxGeometry(0.8,3.1,0.8,2,4,2), 0.08, 5.5), trim); ch.position.set(2.1, 6.7, -0.5); G.add(ch);
    var addWin = function(x, y, z, w, h, col, on){
      var g = new T.ShapeGeometry(archWin(w, h), 8), mm = new T.MeshBasicMaterial({ color: on ? col : 0x151024, side: T.DoubleSide, fog: true }), m = new T.Mesh(g, mm);
      m.position.set(x, y, z); G.add(m);
      if(on){ var sp = glow(col, w*4.2, 0.35); sp.position.set(x, y+h*0.5, z+0.4); G.add(sp); houseWin.push({ m: mm, sp: sp, base: col, ph: rnd(0, 9) }); }
    };
    var OR = 0xffa54a, VI = 0xa78bfa;
    addWin(-1.9,1.2,2.12,0.85,1.5,OR,true); addWin(1.9,1.2,2.12,0.85,1.5,VI,false);
    addWin(-1.9,3.2,2.12,0.85,1.45,VI,true); addWin(0,3.2,2.12,0.85,1.45,OR,true);
    addWin(0.3,5.5,2.12,0.6,0.9,OR,true); addWin(-4.35,5.3,0.85,0.6,1.7,OR,true); addWin(4.9,0.9,2.04,0.7,1.3,OR,true);
    var pk = new T.InstancedMesh(new T.BoxGeometry(0.2, 1.5, 0.08), trim, 28);
    for(var i = 0; i < 28; i++){
      var a = (i/27 - 0.5)*2.5, x = Math.sin(a)*9, z = 3.6 + Math.cos(a)*5.5 - 5.5 + Math.abs(Math.sin(a))*2;
      _m.compose(V(x,-0.1,z+4), _q.setFromEuler(_e.set(rnd(-0.12,0.12),rnd(-0.1,0.1),rnd(-0.2,0.2))), _s.set(1,rnd(0.7,1.15),1));
      pk.setMatrixAt(i, _m);
    }
    G.add(pk);
    var hy = gh(HOUSE.x, HOUSE.z); G.position.set(HOUSE.x, hy-0.2, HOUSE.z); G.rotation.y = -0.2; G.scale.setScalar(0.84);
    G.traverse(function(o){ o.raycast = function(){}; }); world.add(G);
  }
  function buildStones(){
    var sh = new T.Shape(), w = 0.5, h = 0.85; sh.moveTo(-w,0); sh.lineTo(w,0); sh.lineTo(w*0.96,h); sh.absarc(0,h,w*0.96,0,Math.PI,false); sh.lineTo(-w,0);
    var gG = new T.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 8 }); gG.translate(0,0,-0.1);
    var cP = gG.attributes.position, cc = [];
    for(var i = 0; i < cP.count; i++){ var mo = sstep(0.45, 0, cP.getY(i))*0.6; cc.push(0.5*(1-mo*0.3), 0.48+0.1*mo, 0.62*(1-mo*0.5)); }
    gG.setAttribute('color', new T.Float32BufferAttribute(cc, 3));
    var mt = new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.95 });
    var coords = [[7.4,-5.5],[9.6,-8.6],[5.6,-9.4],[10.8,-12.5],[7.6,-13.5],[-9.2,-9],[-11.4,-14]];
    for(var j = 0; j < coords.length; j++){
      var x = coords[j][0], z = coords[j][1], m = new T.Mesh(gG, mt), k = rnd(0.8, 1.3);
      m.scale.set(k, k*rnd(0.8,1.3), k); m.position.set(x, gh(x,z)-0.05, z); m.rotation.set(rnd(-0.08,0.08), rnd(-0.5,0.2), rnd(-0.16,0.16));
      m.castShadow = m.receiveShadow = true; m.raycast = function(){}; world.add(m);
      world.add(aoDecal(1.7*k, 1.2*k, x, z, 0.7));
    }
  }

  // ---- GRASS, GROUND FOG, MOON RAYS, FIREFLIES, LEAVES, SPARKLES, RUNE CIRCLE ----
  var grass;
  function buildGrass(){
    var P = [], C = [], I = [], o = 0, nb = 5;
    for(var b = 0; b < nb; b++){
      var a = b/nb*3.1416 + rnd(-0.3, 0.3), h = rnd(0.7, 1), w = rnd(0.05, 0.085), cx = rnd(-0.09, 0.09), cz = rnd(-0.09, 0.09), lean = rnd(-0.2, 0.22);
      for(var k = 0; k <= 3; k++){
        var t = k/3, hw = w*(1-t*0.9), px = Math.cos(a), pz = Math.sin(a), lx = Math.cos(a+1.57)*lean*t*t*h, lz = Math.sin(a+1.57)*lean*t*t*h;
        var sds = [-1, 1];
        for(var si = 0; si < 2; si++){ P.push(cx+px*hw*sds[si]+lx, t*h, cz+pz*hw*sds[si]+lz); var c = 0.35+0.65*t; C.push(c,c,c); }
      }
      for(var k2 = 0; k2 < 3; k2++){ var a0 = o+k2*2; I.push(a0, a0+1, a0+2, a0+1, a0+3, a0+2); }
      o += 8;
    }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    var m = new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: T.DoubleSide }); m.customProgramCacheKey = function(){ return 'grass'; };
    m.onBeforeCompile = function(s){
      s.uniforms.uT = U.uT; s.uniforms.uG = U.uG;
      s.vertexShader = 'uniform float uT;uniform float uG;\\n' + s.vertexShader.replace('#include <begin_vertex>',
        'vec3 transformed=position;float wph=instanceMatrix[3].x*.6+instanceMatrix[3].z*.5;float sw=position.y*position.y;transformed.x+=sin(uT*1.6+wph)*.1*sw*(1.+uG*2.);transformed.z+=cos(uT*1.3+wph*1.2)*.07*sw;');
    };
    var N = 1400; grass = new T.InstancedMesh(g, m, N);
    var GC = [0x232c1e, 0x2c3a22, 0x22222e, 0x3a3a24, 0x28382a, 0x33284a];
    var n = 0;
    while(n < N){
      var x = rnd(-13, 14), z = rnd(-17, 10);
      if(Math.abs(x - pathX(z)) < 1.1 && rr() < 0.9) continue;
      var k = rnd(0.2, 0.42) * (1 + 0.5*fbm(x*0.2, 0, z*0.2, 2));
      _m.compose(V(x, gh(x,z)-0.02, z), _q.setFromAxisAngle(UP, rnd(0, 6.28)), _s.set(k*1.1, k, k*1.1));
      grass.setMatrixAt(n, _m); grass.setColorAt(n, new T.Color(pick(GC)).multiplyScalar(rnd(0.8, 1.3))); n++;
    }
    grass.instanceMatrix.needsUpdate = true; if(grass.instanceColor) grass.instanceColor.needsUpdate = true;
    grass.receiveShadow = true; grass.raycast = function(){}; world.add(grass);
  }

  var fogPlanes = [], fogL = [V(0,-9,0), V(0,-9,0), V(0,-9,0), V(0,-9,0)], fogI = [0, 0, 0, 0];
  function buildFog(){
    var specs = [[0.14,0.5,0.34,[0.06,0.02]],[0.62,0.36,0.26,[-0.05,0.03]],[1.35,0.26,0.18,[0.04,-0.02]]];
    for(var i = 0; i < specs.length; i++){
      var sp = specs[i];
      var m = new T.Mesh(new T.PlaneGeometry(110, 100), new T.ShaderMaterial({
        transparent: true, depthWrite: false, fog: false,
        uniforms: { uT: U.uT, uNoise: { value: NOISE_TEX }, uSc: { value: sp[1] }, uDen: { value: sp[2] }, uDir: { value: new T.Vector2(sp[3][0], sp[3][1]) }, uOff: { value: rnd(0, 4) }, uCol: { value: new T.Color(i < 2 ? 0x6f5ca8 : 0x5a4a92) }, uL: { value: fogL }, uLI: { value: fogI } },
        vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader:
          'varying vec3 vW;uniform float uT,uSc,uDen,uOff;uniform sampler2D uNoise;uniform vec2 uDir;uniform vec3 uCol;uniform vec3 uL[4];uniform float uLI[4];\\n' +
          'void main(){vec2 p=vW.xz*uSc*.055+uDir*uT*.28+uOff;\\n' +
          '  vec2 ns=texture2D(uNoise,p).rg; float n=ns.r*.65+ns.g*.35; float a=smoothstep(.36,.8,n)*uDen;\\n' +
          '  float dc=length(vW.xz-cameraPosition.xz);a*=smoothstep(3.,11.,dc)*(1.-smoothstep(38.,70.,dc));a*=smoothstep(8.,-14.,vW.z-6.)*.5+.5;\\n' +
          '  vec3 col=uCol;float gl=0.;for(int i=0;i<4;i++){vec2 d=vW.xz-uL[i].xz;float f=exp(-dot(d,d)*.16)*uLI[i];col+=vec3(1.,.5,.14)*f*.9;gl+=f;}\\n' +
          '  a*=1.+gl*1.2;gl_FragColor=vec4(col,a);}'
      }));
      m.rotation.x = -Math.PI / 2; m.position.set(0, sp[0], -8); m.renderOrder = 3 + i; m.raycast = function(){};
      world.add(m); fogPlanes.push(m);
    }
  }

  var rays = [];
  function buildRays(){
    var tex = cvTex(64, 256, function(x, w, h){
      var g = x.createLinearGradient(0,0,0,h); g.addColorStop(0,'rgba(255,255,255,.95)'); g.addColorStop(0.5,'rgba(255,255,255,.3)'); g.addColorStop(1,'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0,0,w,h);
      var m = x.createLinearGradient(0,0,w,0); m.addColorStop(0,'rgba(0,0,0,1)'); m.addColorStop(0.5,'rgba(0,0,0,0)'); m.addColorStop(1,'rgba(0,0,0,1)');
      x.globalCompositeOperation = 'destination-out'; x.fillStyle = m; x.fillRect(0,0,w,h);
    });
    var specs = [[-0.16,7,0.07],[0.06,10,0.06],[0.24,6,0.05],[-0.36,5,0.04]];
    for(var i = 0; i < specs.length; i++){
      var pv = new T.Group(); pv.position.set(MOON_POS.x+rnd(-3,3), MOON_POS.y-2, -40); pv.rotation.z = specs[i][0];
      var m = new T.Mesh(new T.PlaneGeometry(specs[i][1], 48), new T.MeshBasicMaterial({ map: tex, color: 0xb7a6ff, transparent: true, opacity: specs[i][2], blending: T.AdditiveBlending, depthWrite: false, fog: false }));
      m.position.y = -24; m.raycast = function(){}; pv.add(m); m.renderOrder = -70; scene.add(pv);
      rays.push({ pv: pv, m: m, op: specs[i][2], ph: rnd(0, 9) });
    }
  }

  var flies, FLY_N = 72, flyData = [];
  function buildFlies(){
    var g = new T.BufferGeometry(), pos = new Float32Array(FLY_N*3), col = new Float32Array(FLY_N*3);
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
    var CC = [0xa8c96c, 0xa78bfa, 0xff9a40, 0xa8c96c];
    for(var i = 0; i < FLY_N; i++) flyData.push({ c: V(rnd(-9,9), rnd(0.6,3.8), rnd(-10,8)), r: rnd(0.4,1.6), w: rnd(0.2,0.6), ph: rnd(0,9), col: new T.Color(pick(CC)) });
    flies = new T.Points(g, new T.PointsMaterial({ size: 0.32, map: softTex, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
    flies.frustumCulled = false; flies.raycast = function(){}; world.add(flies);
  }
  function updateFlies(t){
    var p = flies.geometry.attributes.position.array, c = flies.geometry.attributes.color.array;
    for(var i = 0; i < FLY_N; i++){
      var f = flyData[i];
      p[i*3] = f.c.x + Math.sin(t*f.w+f.ph)*f.r + Math.sin(t*f.w*2.3)*0.3;
      p[i*3+1] = f.c.y + Math.sin(t*f.w*1.4+f.ph*2)*0.45;
      p[i*3+2] = f.c.z + Math.cos(t*f.w*0.9+f.ph)*f.r;
      var tw = Math.pow(0.5+0.5*Math.sin(t*(1.2+f.w*3)+f.ph*3), 2)*0.9 + 0.05;
      c[i*3] = f.col.r*tw; c[i*3+1] = f.col.g*tw; c[i*3+2] = f.col.b*tw;
    }
    flies.geometry.attributes.position.needsUpdate = flies.geometry.attributes.color.needsUpdate = true;
  }

  var leavesFall, LF_N = 52, lfData = [];
  function buildLeavesFall(){
    var m = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide });
    leavesFall = new T.InstancedMesh(leafG, m, LF_N); leavesFall.frustumCulled = false; leavesFall.raycast = function(){};
    var LC = [0xc8641c, 0x8f3a14, 0xe98a2d, 0x5a3a6a, 0xb85a1a];
    for(var i = 0; i < LF_N; i++){
      lfData.push({ p: V(rnd(-8,8), rnd(0.3,9), rnd(-4,7)), v: V(0, -rnd(0.25,0.6), 0), r: V(rnd(0,6),rnd(0,6),rnd(0,6)), w: V(rnd(-2,2),rnd(-2,2),rnd(-2,2)), s: rnd(0.8,1.5), ph: rnd(0,9) });
      leavesFall.setColorAt(i, new T.Color(pick(LC)));
    }
    if(leavesFall.instanceColor) leavesFall.instanceColor.needsUpdate = true;
    world.add(leavesFall);
  }
  function updateLeaves(t, dt){
    for(var i = 0; i < LF_N; i++){
      var l = lfData[i];
      l.p.x += (Math.sin(t*0.5+l.ph)*0.4 + 0.45 + U.uG.value*2.2)*dt;
      l.p.y += l.v.y*dt; l.p.z += Math.cos(t*0.4+l.ph)*0.18*dt;
      l.r.x += l.w.x*dt; l.r.y += l.w.y*dt; l.r.z += l.w.z*dt;
      if(l.p.y < gh(l.p.x, l.p.z) + 0.06) l.p.set(rnd(-9,6), rnd(7,10), rnd(-5,5));
      if(l.p.x > 11) l.p.x = -10;
      _m.compose(l.p, _q.setFromEuler(_e.set(l.r.x, l.r.y, l.r.z)), _s.setScalar(l.s));
      leavesFall.setMatrixAt(i, _m);
    }
    leavesFall.instanceMatrix.needsUpdate = true;
  }
  function leafBurst(n){
    for(var k = 0; k < (n || 22); k++){
      var l = lfData[Math.floor(rr()*LF_N)];
      l.p.set(treeObj.group.position.x+rnd(-3.5,3.5), treeObj.group.position.y+rnd(4,8), rnd(-1.5,2.5));
      l.v.y = -rnd(0.5, 1.1); l.w.set(rnd(-4,4), rnd(-4,4), rnd(-4,4));
    }
  }

  var SP_N = 360, sp = { pos: new Float32Array(SP_N*3), col: new Float32Array(SP_N*4), siz: new Float32Array(SP_N), vel: new Float32Array(SP_N*3), life: new Float32Array(SP_N), max: new Float32Array(SP_N), grav: new Float32Array(SP_N) }, spMesh, spIx = 0;
  function buildSparkles(){
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(sp.pos, 3));
    g.setAttribute('aCol', new T.BufferAttribute(sp.col, 4));
    g.setAttribute('aSize', new T.BufferAttribute(sp.siz, 1));
    spMesh = new T.Points(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
      uniforms: { uMap: { value: starTex }, uScale: { value: 380 } },
      vertexShader: 'attribute vec4 aCol;attribute float aSize;varying vec4 vC;uniform float uScale;void main(){vC=aCol;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=aSize*uScale/max(.1,-mv.z);gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'varying vec4 vC;uniform sampler2D uMap;void main(){vec4 t=texture2D(uMap,gl_PointCoord);gl_FragColor=vec4(vC.rgb,1.)*t*vC.a;}'
    }));
    spMesh.frustumCulled = false; spMesh.renderOrder = 20; spMesh.raycast = function(){}; world.add(spMesh);
  }
  function spark(p, n, cols, speed, life, size, grav, spread, up){
    speed = speed || 2; life = life || 1.2; size = size || 0.22; grav = grav !== undefined ? grav : -1.2; spread = spread || 1; up = up !== undefined ? up : 0.4;
    for(var k = 0; k < n; k++){
      var i = spIx = (spIx + 1) % SP_N, c = new T.Color(pick(cols)), a = rnd(0, 6.28), e = rnd(-0.3, 1), sp_ = rnd(0.3, 1)*speed;
      sp.pos[i*3] = p.x+rnd(-0.1,0.1); sp.pos[i*3+1] = p.y+rnd(-0.1,0.1); sp.pos[i*3+2] = p.z+rnd(-0.1,0.1);
      sp.vel[i*3] = Math.cos(a)*Math.sqrt(1-e*e)*sp_*spread; sp.vel[i*3+1] = e*sp_*0.8 + up*speed*rnd(0.2,1); sp.vel[i*3+2] = Math.sin(a)*Math.sqrt(1-e*e)*sp_*spread;
      sp.col[i*4] = c.r; sp.col[i*4+1] = c.g; sp.col[i*4+2] = c.b; sp.col[i*4+3] = 1;
      sp.siz[i] = size*rnd(0.5, 1.3); sp.life[i] = sp.max[i] = life*rnd(0.6, 1.2); sp.grav[i] = grav;
    }
  }
  function updateSparkles(dt){
    for(var i = 0; i < SP_N; i++){
      if(sp.life[i] <= 0){ sp.col[i*4+3] = 0; continue; }
      sp.life[i] -= dt;
      var f = Math.max(0, sp.life[i]/sp.max[i]);
      sp.vel[i*3+1] += sp.grav[i]*dt;
      var d = Math.exp(-dt*0.8); sp.vel[i*3] *= d; sp.vel[i*3+2] *= d;
      sp.pos[i*3] += sp.vel[i*3]*dt; sp.pos[i*3+1] += sp.vel[i*3+1]*dt; sp.pos[i*3+2] += sp.vel[i*3+2]*dt;
      sp.col[i*4+3] = Math.min(1, f*2.5)*(0.7 + 0.3*Math.sin(i*7+f*30));
    }
    var ga = spMesh.geometry.attributes; ga.position.needsUpdate = ga.aCol.needsUpdate = ga.aSize.needsUpdate = true;
  }

  var RUNE = cvTex(256, 256, function(x, w, h){
    x.translate(w/2, h/2); x.scale(0.5, 0.5); x.lineCap = 'round';
    var ring = function(r, lw, a){ x.strokeStyle = 'rgba(168,201,108,'+a+')'; x.lineWidth = lw; x.beginPath(); x.arc(0,0,r,0,6.2832); x.stroke(); };
    ring(240,4,0.95); ring(226,1.5,0.8); ring(168,3,0.9); ring(150,1.5,0.7); ring(70,2.5,0.8);
    x.strokeStyle = 'rgba(167,139,250,.95)'; x.lineWidth = 2.5;
    x.beginPath(); for(var k = 0; k <= 5; k++){ var a = k*2*6.2832/5 - 1.5708; k ? x.lineTo(Math.cos(a)*166, Math.sin(a)*166) : x.moveTo(Math.cos(a)*166, Math.sin(a)*166); } x.stroke();
    x.beginPath(); for(var k2 = 0; k2 <= 6; k2++){ var a2 = k2*6.2832/6; k2 ? x.lineTo(Math.cos(a2)*226, Math.sin(a2)*226) : x.moveTo(Math.cos(a2)*226, Math.sin(a2)*226); } x.stroke();
    var g = x.createRadialGradient(0,0,0,0,0,70); g.addColorStop(0,'rgba(167,139,250,.5)'); g.addColorStop(1,'rgba(167,139,250,0)'); x.fillStyle = g; x.fillRect(-80,-80,160,160);
  });
  var runeM, ringM, rings = [];
  function buildMagicProps(){
    runeM = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: RUNE, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0, fog: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    runeM.rotation.x = -Math.PI / 2; runeM.position.set(0, 0.1, 3.4); runeM.renderOrder = 6; runeM.raycast = function(){}; world.add(runeM);
    ringM = new T.Mesh(new T.RingGeometry(0.8, 1, 48), new T.MeshBasicMaterial({ color: 0xffb86a, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0, side: T.DoubleSide, fog: false }));
    ringM.rotation.x = -Math.PI / 2; ringM.renderOrder = 6; ringM.raycast = function(){}; world.add(ringM);
  }
  function shockRing(x, z, color, size, dur){
    var m = ringM.clone(); m.material = ringM.material.clone(); m.material.color.set(color);
    m.position.set(x, gh(x, z) + 0.09, z); m.userData = { t: 0, size: size || 4, dur: dur || 1.1 };
    world.add(m); rings.push(m);
  }

  // ---- ASSEMBLE SCENE ----
  var treeObj, treeHit;
  function assemble(){
    buildGrass(); buildStones(); buildHouse();
    var TX = -2.9, TZ = -2.2;
    treeObj = buildTree({ x: TX, z: TZ, scale: 1.2 }); world.add(treeObj.group);
    world.add(aoDecal(8.4, 8.4, TX, TZ, 0.95));
    treeHit = new T.Mesh(new T.CylinderGeometry(3.6, 2.6, 11, 8), new T.MeshBasicMaterial({ visible: false }));
    treeHit.position.set(TX, gh(TX, TZ) + 5.4, TZ); treeHit.userData.tree = true; world.add(treeHit);
    placeLanterns(treeObj, 8);
    var distTrees = [[HOUSE.x+9,HOUSE.z+4],[HOUSE.x-9.5,HOUSE.z+6],[-14,-24]];
    for(var dt = 0; dt < distTrees.length; dt++){
      var tr = buildTree({ x: distTrees[dt][0], z: distTrees[dt][1], levels: 3, budget: 48, roots: false, moss: 0, leaves: 0, H: 5.2, limbs: [[0.2,0.5,0.6,3.4],[2.9,0.4,0.7,3.2],[-1.2,0.8,0.9,2.6],[1.8,0.6,1,2.2]] });
      tr.group.scale.setScalar(1.1 + dt*0.15); world.add(tr.group);
    }
    var initP = [[0,0],[1,1],[2,2],[3,3]];
    for(var p = 0; p < initP.length; p++){
      var P = makePumpkin(initP[p][0], initP[p][1], initP[p][0] % 2 === 0);
      P.spawn = 1; P.act = -50 + initP[p][0]; P.born = -100 + initP[p][0];
    }
    buildGhost(); buildBats(); buildFog(); buildRays(); buildFlies(); buildLeavesFall(); buildSparkles(); buildMagicProps();
    scene.updateMatrixWorld(true);
  }
  assemble();

  // ---- RUNTIME STATE & INTERACTION ----
  var isDark = !!CFG.isDark;
  var animOn = !!CFG.anim;
  var fogAndBatsOn = !!CFG.fogAndBats;
  var quality = CFG.quality !== undefined ? CFG.quality : 1;
  var paused = false;
  var wishes = Array.isArray(CFG.wishes) && CFG.wishes.length ? CFG.wishes : ['Chúc bạn một đêm Halloween nhiệm màu và thật nhiều cảm hứng.'];
  var wishIdx = 0;

  var tt = 0, ent = 1, lastMs = 0, rafId = 0, treeShake = 0, magicT = -1, magicDur = 4.4, moonPulse = 0, runeSpin = 0;
  var yaw = 0, yawT = 0, idleT = 0, orbitBase = 0;
  var ray = new T.Raycaster(), ndc = new T.Vector2();
  var _w = new T.Vector3(), CAM_LOOK = V(0.1, 4.6, 0);

  var easeOutBack = function(x){ var c1 = 1.70158, c3 = c1 + 1; return 1 + c3*Math.pow(x-1, 3) + c1*Math.pow(x-1, 2); };
  var easeInOut = function(x){ return x < 0.5 ? 2*x*x : 1 - Math.pow(-2*x+2, 2)/2; };
  var flick = function(t, ph){ return 0.86 + 0.13*Math.sin(t*7.3+ph) + 0.08*Math.sin(t*13.7+ph*2) + 0.05*Math.sin(t*23.1+ph*3); };

  function nextWish(custom){
    var text = custom && custom.length ? custom : wishes[wishIdx++ % wishes.length];
    post({ type: 'wish', text: text, duration: 4200 });
  }

  function applyTheme(){
    U.uLight.value = isDark ? 0 : 1;
    R.setClearColor(isDark ? 0x100D1D : 0xF6F0FA, 1);
    scene.fog.color.setHex(isDark ? 0x1d1236 : 0xd0b7e6);
    scene.fog.density = isDark ? 0.0125 : 0.0102;
    hemi.color.setHex(isDark ? 0x7a63c8 : 0xe4c7ff);
    hemi.groundColor.setHex(isDark ? 0x1e1236 : 0x6f5588);
    hemi.intensity = isDark ? 0.78 : 1.05;
    moonL.intensity = isDark ? 1.15 : 1.25;
    fillL.intensity = isDark ? 0.62 : 0.88;
    warmL.intensity = isDark ? 0.28 : 0.45;
  }

  function applyQuality(){
    var dpr = Math.min(window.devicePixelRatio || 1, [0.95, 1.25, 1.65][quality] || 1.25);
    R.setPixelRatio(dpr);
    grass.count = [600, 1000, 1400][quality] || 1000;
    resize();
  }

  function resize(){
    var w = host.clientWidth || window.innerWidth || 390;
    var h = host.clientHeight || window.innerHeight || 460;
    R.setSize(w, h, false);
    cam.aspect = w / Math.max(1, h);
    cam.updateProjectionMatrix();
  }

  function spawnPumpkin(expr){
    var used = {};
    for(var i = 0; i < pumpkins.length; i++) used[pumpkins[i].slot] = true;
    var slot = -1;
    for(var s = 0; s < PK_SLOTS.length; s++) if(!used[s]){ slot = s; break; }
    if(slot < 0){
      var old = pumpkins.slice().sort(function(a, b){ return a.born - b.born; })[0];
      slot = old.slot; removePumpkin(old);
    }
    var P = makePumpkin(slot, expr, rr() < 0.5);
    P.born = rt; P.spawn = 0; P.act = rt; P.flare = 1;
    R.shadowMap.needsUpdate = true;
    var w = P.root.position;
    spark(V(w.x, w.y+0.5*P.s, w.z), 42, [0xff8a32, 0xffc46b, 0xa78bfa, 0xf3e9dc], 3.2, 1.5, 0.28, -1.4, 1, 0.7);
    shockRing(w.x, w.z, 0xff8a32, 3.2*P.s+1.4, 1.0);
    ghost.curious = 1.5;
  }

  function lightLantern(){
    var L = null;
    for(var i = 0; i < lanterns.length; i++) if(lanterns[i].target < 1){ L = lanterns[i]; break; }
    if(!L){
      // Pulse all lanterns if already lit
      for(var j = 0; j < lanterns.length; j++) lanterns[j].v += rnd(1.0, 1.8) * (rr()<0.5?1:-1);
      return;
    }
    L.target = 1; L.t0 = rt; L.v += 1.0;
    var w = new T.Vector3(); L.body.getWorldPosition(w);
    spark(w, 34, [L.col, 0xffd9a0, 0xf3e9dc, 0xa78bfa], 2.2, 1.5, 0.24, -0.6, 1, 0.9);
    shockRing(w.x, w.z, L.col, 2.2, 1.0);
  }

  function ghostBoo(k){
    ghost.boo = 0; ghost.booK = k || 1;
    scatterBats(0.8 * (k || 1));
    spark(ghost.root.position, 38, [0xa78bfa, 0xf3e9dc, 0xc8b8ff], 3.4, 1.4, 0.26, -0.4, 1, 0.5);
  }
  function pumpkinHop(P){
    if(P.hop >= 0) return;
    P.hop = 0; P.flare = 1; P.act = rt;
    var w = P.root.position;
    spark(V(w.x, w.y+P.s*1.1, w.z), 26, [0xff8a32, 0xffc46b, 0xfff0d0], 2.6, 1.0, 0.24, -1.8, 0.8, 0.9);
    ghost.curious = 1;
  }
  function treeTap(){
    treeShake = 1; U.uG.value = 1; leafBurst(24); scatterBats(1);
    for(var i = 0; i < lanterns.length; i++) lanterns[i].v += rnd(1.2, 2.2)*(rr()<0.5?1:-1);
    spark(V(treeHit.position.x, treeHit.position.y+3.2, treeHit.position.z+0.8), 22, [0xc8641c, 0xe98a2d, 0xa78bfa], 1.6, 1.4, 0.2, -1.4, 1.4, 0.1);
  }
  function triggerMagic(){
    magicT = 0; moonPulse = 1; scatterBats(1.2); ghostBoo(0.7);
  }

  function hexToExpr(hexNum){
    // Map the 5 Halloween mood hex codes cleanly to SDF pumpkin expressions 0..4
    if(hexNum === 0xFF8A32) return 0; // Rạng rỡ / Tuyệt vời
    if(hexNum === 0xFFB84D) return 1; // Vui vẻ
    if(hexNum === 0xA8C96C) return 2; // Bình thường / Bình yên
    if(hexNum === 0xA78BFA) return 3; // Mệt mỏi
    if(hexNum === 0xC084FC) return 4; // Khó khăn
    return Math.abs(hexNum || 0) % 5;
  }

  var _colMagic = new T.Color(0xa8c96c), _colRim = new T.Color(0x9a86ff), _tmpV = new T.Vector3(), _tmpMv = new T.Vector3();
  function frame(dt){
    rt += dt; if(animOn) tt += dt;
    U.uT.value = tt; U.uG.value *= Math.exp(-dt * 1.1);
    ent = Math.min(1, ent + dt / 2.6);
    var e = 1 - Math.pow(1 - ent, 3);
    cam.position.set(0, 3.6 + (1-e)*1.8, 17.8 + (1-e)*4.8);
    cam.lookAt(CAM_LOOK.x, CAM_LOOK.y, 0);

    idleT += dt; if(idleT > 2.2) yawT *= Math.exp(-dt * 1.2);
    yaw += (yawT - yaw) * Math.min(1, dt * 6);
    world.rotation.y = yaw;
    sky.position.copy(cam.position);

    moonPulse = Math.max(0, moonPulse - dt * 0.7);
    var mhOps = [0.42, 0.45, 0.35];
    for(var mi = 0; mi < moonHalo.length; mi++) moonHalo[mi].material.opacity = mhOps[mi]*(1 + Math.sin(tt*0.4+mi)*0.06 + moonPulse*0.9);
    moon.scale.setScalar(1 + moonPulse * 0.04);
    for(var ri = 0; ri < rays.length; ri++) rays[ri].m.material.opacity = rays[ri].op*(0.75+0.25*Math.sin(tt*0.35+rays[ri].ph))*(1+moonPulse*1.5);

    treeShake *= Math.exp(-dt * 2.4);
    treeObj.group.rotation.z = Math.sin(rt*26)*0.012*treeShake;
    treeObj.group.rotation.x = Math.sin(tt*0.5)*0.002;

    var order = pumpkins.slice().sort(function(a, b){ return b.act - a.act; });
    for(var pi = 0; pi < pumpkins.length; pi++){
      var P = pumpkins[pi];
      P.spawn = Math.min(1, P.spawn + dt / (animOn ? 1.0 : 0.01));
      var sc = Math.max(0.0001, easeOutBack(P.spawn));
      var hy = 0, sq = 1, spin = 0;
      if(P.hop >= 0){
        P.hop += dt; var u = P.hop / 0.8;
        if(u >= 1) P.hop = -1;
        else{
          hy = Math.sin(Math.min(1, Math.max(0, (u-0.1)/0.8))*Math.PI)*0.9*P.s;
          sq = u < 0.12 ? 1 - 0.16*(u/0.12) : u > 0.9 ? 1 - 0.14*Math.sin((u-0.9)/0.1*Math.PI) : 1 + 0.07*Math.sin(u*Math.PI);
          spin = Math.sin(u*Math.PI)*0.5;
        }
      }
      P.flare = Math.max(0, P.flare - dt*0.7);
      var fl = flick(tt, P.ph)*(1 + P.flare*0.7);
      P.body.scale.set(P.base.x*sc/Math.sqrt(sq), P.base.y*sc*sq, P.base.z*sc/Math.sqrt(sq));
      P.body.position.y = P.off*P.base.y*sc + hy;
      P.root.rotation.y = PK_SLOTS[P.slot][3] + spin + Math.sin(tt*0.3+P.ph)*0.04;
      P.root.rotation.z = Math.sin(tt*0.6+P.ph)*0.008;
      P.M.flick.value = fl*(0.9 + 0.1*P.spawn); P.M.bright.value = 0.95*fl*(0.4 + 0.6*P.spawn);
      P.flame.scale.set(1+0.1*Math.sin(tt*11+P.ph), 1+0.28*Math.sin(tt*9.3+P.ph*2)+0.08*Math.sin(tt*21+P.ph), 1+0.1*Math.cos(tt*10+P.ph));
      P.flame.rotation.z = Math.sin(tt*5+P.ph)*0.12;
      P.fg.material.opacity = Math.min(1, 0.75*fl);
      P.halo.material.opacity = 0.23*fl*P.spawn; P.spill.material.opacity = 0.32*fl*P.spawn;
    }
    for(var fi = 0; fi < 4; fi++){
      var Po = order[fi];
      if(Po){ Po.root.getWorldPosition(fogL[fi]); fogI[fi] = Math.min(1.4, flick(tt, Po.ph)*(0.35+Po.flare*0.6))*Po.spawn; }
      else fogI[fi] = 0;
      if(fi < PL.length){
        if(!Po){ PL[fi].intensity = 0; }
        else{
          var pw = Po.root.position;
          PL[fi].position.set(pw.x, pw.y+Po.s*0.9, pw.z+Po.s*0.35);
          PL[fi].intensity = (1.5+Po.flare*1.8)*Math.pow(Po.s,0.6)*flick(tt,Po.ph)*Po.spawn;
          PL[fi].distance = 8 + Po.s*3;
        }
      }
    }

    var litNow = lanterns.filter(function(l){ return l.lit > 0.05; }).sort(function(a, b){ return b.t0 - a.t0; });
    for(var li = 0; li < lanterns.length; li++){
      var L = lanterns[li];
      L.lit += (L.target - L.lit)*Math.min(1, dt*(L.target > L.lit ? 2.6 : 1.2));
      var lf = flick(tt, L.flick), lt = L.lit;
      L.mat.emissiveIntensity = lt*(1.15+0.2*lf)*(magicT>=0?1.25:1);
      L.mat.color.setRGB(0.17+0.8*lt*0.9, 0.11+0.55*lt*0.8, 0.27+0.14*lt*(L.col===0xa78bfa?1:-0.4));
      L.gl.material.opacity = lt*0.62*lf; L.gl2.material.opacity = lt*0.5*lf;
      L.gl.scale.setScalar(2.4 + 0.2*lf + Math.max(0, 1-(rt-L.t0)*1.6)*1.4*lt);
      var wnd = Math.sin(tt*0.7+L.az)*0.35 + Math.sin(tt*1.9+L.az*2)*0.12 + U.uG.value*Math.sin(tt*5+L.az)*1.4;
      L.v += (-7.5*L.a - 0.6*L.v + wnd)*dt; L.a = clamp(L.a + L.v*dt, -0.9, 0.9);
      L.sw.rotation.z = L.a; L.sw.rotation.x = Math.sin(tt*0.6+L.az)*0.05 + L.a*0.3;
    }
    for(var ll = 0; ll < LL.length; ll++){
      var L2 = litNow[ll];
      if(!L2){ LL[ll].intensity = 0; }
      else{
        L2.body.getWorldPosition(_w); world.worldToLocal(_w); LL[ll].position.copy(_w);
        LL[ll].color.set(L2.col === 0xa78bfa ? 0x9d86ff : 0xffa85a);
        LL[ll].intensity = L2.lit * 2.0 * flick(tt, L2.flick);
      }
    }

    var G = ghost, gp = ghostPath(tt);
    G.vel.copy(gp).sub(G.pos); G.pos.lerp(gp, Math.min(1, dt*4));
    var booK = 0, spinA = 0, scl = 1.32, armUp = 0, mouth = 0.22 + 0.08*Math.sin(tt*1.1), eye = 1;
    if(G.boo >= 0){
      G.boo += dt; var gu = G.boo / 1.7;
      if(gu >= 1) G.boo = -1;
      else{
        booK = Math.sin(gu*Math.PI); spinA = easeInOut(Math.min(1, gu*1.15))*6.2832;
        scl = 1.32*(1 + 0.18*booK*G.booK); armUp = sstep(0,0.2,gu)*(1-sstep(0.7,1,gu));
        mouth = 0.3 + 1.5*armUp; eye = 1 + 0.45*armUp;
      }
    }
    G.curious = Math.max(0, G.curious - dt);
    _tmpMv.copy(G.vel).multiplyScalar(1/Math.max(dt, 0.001)*0.12).clampLength(0, 0.9);
    _tmpV.set(0.5+Math.sin(tt*0.6)*0.25-_tmpMv.x*1.4, 0, -0.3+Math.cos(tt*0.45)*0.15-_tmpMv.z*1.4);
    G.wind.lerp(_tmpV, Math.min(1, dt*2.5));
    ghostU.uWind.value.copy(G.wind);
    G.blink -= dt; if(G.blink < 0){ G.blink = 2.4 + rr()*3; G.bl = 0.18; } G.bl -= dt;
    var ba = G.bl > 0 ? Math.sin(G.bl/0.18*Math.PI) : 0;
    ghostU.uEye.value = eye*(1-ba*0.92)*(1+G.curious*0.15); ghostU.uMouth.value = mouth;
    ghostU.uArm.value = armUp*0.9 + 0.14 + Math.sin(tt*1.5)*0.06;
    G.root.position.set(G.pos.x, G.pos.y + booK*0.7 + Math.sin(tt*1.7)*0.12, G.pos.z + booK*0.9);
    var faceCam = Math.atan2(cam.position.x - G.root.position.x, cam.position.z - G.root.position.z);
    G.yaw += ((faceCam*0.8 + clamp(_tmpMv.x*0.8, -0.5, 0.5)) - G.yaw)*Math.min(1, dt*3);
    G.root.rotation.set(clamp(_tmpMv.z*0.05,-0.2,0.2)+Math.sin(tt*1.1)*0.03, G.yaw+spinA, clamp(-_tmpMv.x*0.12,-0.3,0.3)+Math.sin(tt*0.9)*0.04);
    G.root.scale.setScalar(scl);
    G.halo.material.opacity = 0.42 + 0.12*Math.sin(tt*1.3) + booK*0.5; G.halo.scale.setScalar(5.2 + booK*3);
    gLight.position.set(G.root.position.x, G.root.position.y + 0.6, G.root.position.z + 0.8); gLight.intensity = 1.5 + 0.4*Math.sin(tt*1.3) + booK*3.2 + (magicT>=0?1.2:0);
    var gy = gh(G.root.position.x, G.root.position.z), hh = Math.max(0, G.root.position.y - gy);
    G.blob.position.set(G.root.position.x, gy+0.05, G.root.position.z);
    G.blob.scale.set(2.8+hh*0.16, 2.8+hh*0.16, 1); G.blob.material.opacity = 0.5/(1+hh*0.18);

    if(magicT >= 0){
      magicT += dt; var mu = magicT/magicDur, fade = mu < 0.12 ? mu/0.12 : 1 - sstep(0.6, 1, mu);
      runeSpin += dt*0.5; runeM.material.opacity = fade*0.95;
      var rs = Math.min(11, 1.5 + mu*14); runeM.scale.set(rs, rs, 1); runeM.rotation.z = runeSpin; runeM.position.y = gh(0, 3.4) + 0.1;
      ghostU.uRim.value.lerp(_colMagic, Math.min(1, dt*3));
      if(Math.floor(magicT*14) !== Math.floor((magicT-dt)*14)){
        for(var mk = 0; mk < 3; mk++){
          var ma = magicT*3 + mk*2.094, mr = Math.max(0.6, rs*0.42*(1-mu*0.4));
          spark(_tmpV.set(Math.cos(ma)*mr, 0.2, 3.4+Math.sin(ma)*mr*0.55), 2, [0xa8c96c, 0xa78bfa, 0xd7e8a0], 1.6, 1.8, 0.26, 0.9, 0.2, 2.4);
        }
        spark(G.root.position, 3, [0xa8c96c, 0xa78bfa, 0xf3e9dc], 1.4, 1.4, 0.22, -0.5, 1, 0.2);
      }
      if(magicT < 0.1 || Math.floor(magicT*2.2) !== Math.floor((magicT-dt)*2.2)){
        shockRing(0, 3.4, [0xa8c96c, 0xa78bfa, 0xd7e8a0][Math.floor(magicT*2.2) % 3], rs*0.9, 1.2);
      }
      for(var mp = 0; mp < pumpkins.length; mp++) pumpkins[mp].flare = Math.max(pumpkins[mp].flare, fade*0.8);
      if(magicT > magicDur*0.55 && magicT-dt <= magicDur*0.55){ for(var mp2 = 0; mp2 < pumpkins.length; mp2++) if(pumpkins[mp2].hop < 0) pumpkins[mp2].hop = 0; }
      if(magicT > magicDur){ magicT = -1; runeM.material.opacity = 0; }
    } else {
      ghostU.uRim.value.lerp(_colRim, Math.min(1, dt*1.5));
    }

    for(var rgi = rings.length - 1; rgi >= 0; rgi--){
      var rm = rings[rgi], rd = rm.userData; rd.t += dt; var ru = rd.t / rd.dur;
      rm.scale.setScalar(0.2 + ru*rd.size); rm.material.opacity = (1 - ru)*0.8;
      if(ru >= 1){ world.remove(rm); rm.material.dispose(); rings.splice(rgi, 1); }
    }
    for(var wi = 0; wi < houseWin.length; wi++){
      var hw = houseWin[wi], wf = 0.75 + 0.25*Math.sin(tt*2.3+hw.ph)*Math.sin(tt*5.1+hw.ph*2) + 0.1*Math.sin(tt*0.8+hw.ph);
      hw.sp.material.opacity = 0.38*wf; hw.m.color.setHex(hw.base).multiplyScalar(0.8+0.3*wf);
    }

    for(var fg = 0; fg < fogPlanes.length; fg++) fogPlanes[fg].visible = fogAndBatsOn;
    updateBats(tt, dt, fogAndBatsOn);
    updateFlies(tt);
    updateLeaves(tt, dt);
    updateSparkles(dt);
  }

  function loop(now){
    if(paused){ rafId = 0; lastMs = 0; return; }
    var dt = lastMs ? Math.min(0.05, (now - lastMs) / 1000) : 0.016;
    lastMs = now;
    frame(dt);
    R.render(scene, cam);
    rafId = requestAnimationFrame(loop);
  }
  function startLoop(){
    if(!rafId && !paused){ lastMs = 0; rafId = requestAnimationFrame(loop); }
  }

  function pickAt(nx, ny){
    ndc.set(nx * 2 - 1, -(ny * 2 - 1));
    ray.setFromCamera(ndc, cam);
    var objs = PK_HIT.concat([ghost.hit, treeHit], lanterns.map(function(l){ return l.cast; }));
    var hits = ray.intersectObjects(objs, false);
    if(hits.length){
      var o = hits[0].object;
      if(o.userData.ref){ pumpkinHop(o.userData.ref); nextWish(); post({type:'interact',target:'gift'}); return; }
      if(o.userData.ghost){ ghostBoo(1); nextWish(); post({type:'interact',target:'man'}); return; }
      if(o.userData.tree){ treeTap(); nextWish(); post({type:'interact',target:'tree'}); return; }
      lightLantern(); treeTap(); nextWish(); post({type:'interact',target:'star'}); return;
    }
    treeTap();
    nextWish();
    post({type:'interact',target:'tree'});
  }

  window.__LG3D = {
    setTheme: function(dark){ isDark = !!dark; applyTheme(); frame(0.001); R.render(scene, cam); },
    setAnim: function(v){ animOn = !!v; },
    setSnow: function(v){ fogAndBatsOn = !!v; },
    setQuality: function(q){ quality = q; applyQuality(); },
    setPaused: function(p){ paused = !!p; if(!paused) startLoop(); },
    setWishes: function(arr){ if(Array.isArray(arr) && arr.length) wishes = arr; },
    setScrollY: function(){},
    pickAt: pickAt,
    orbitStart: function(){ orbitBase = yawT; idleT = 0; },
    orbitMove: function(dnx){ yawT = clamp(orbitBase + dnx * 1.9, -0.55, 0.55); idleT = 0; },
    orbitEnd: function(){ idleT = 0; },
    replayEntrance: function(){ ent = 0; for(var i = 0; i < pumpkins.length; i++) pumpkins[i].spawn = 0; },
    gust: function(){ treeTap(); },
    addBauble: function(hexNum){ spawnPumpkin(hexToExpr(hexNum)); },
    addGift: function(){ lightLantern(); nextWish(); },
    tapStar: function(){ triggerMagic(); nextWish(); },
    celebrate: function(msg){ triggerMagic(); nextWish(msg); }
  };

  window.addEventListener('resize', resize);
  applyTheme();
  applyQuality();
  frame(0.016);
  R.render(scene, cam);
  startLoop();
  post({ type: 'ready' });
  setTimeout(function(){
    if(wishes.length) post({ type: 'wish', text: wishes[0], duration: 4800 });
  }, 1100);
})();
</script>
</body>
</html>`;
}
