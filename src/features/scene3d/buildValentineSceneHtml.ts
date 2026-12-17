import { THREE_MIN_JS } from './threeSource';

export interface ValentineSceneOptions {
  isDark: boolean;
  anim: boolean;
  petals: boolean;
  quality: 0 | 1 | 2;
  wishes: string[];
}

/**
 * Generates a 100% self-contained, offline HTML document rendering the
 * LifeGrid Valentine 3D Enchanted Love Garden scene (moonlit/morning valley,
 * gnarled cherry blossom tree with live mood-blooming flowers, opening velvet
 * roses, wax-sealed love letters, satin gift box with golden heart sparks,
 * faceted ruby heart pendants, fairy-light garlands, fluttering 3D butterflies,
 * drifting rose petals & fireflies) powered by bundled Three.js r128.
 */
export function buildValentineSceneHtml(opts: ValentineSceneOptions): string {
  const initialConfig = JSON.stringify({
    isDark: opts.isDark,
    anim: opts.anim,
    petals: opts.petals,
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
#sky,#garden{
  position:absolute;inset:0;width:100%;height:100%;display:block;
}
</style>
</head>
<body>
<div id="cvw">
  <canvas id="sky"></canvas>
  <canvas id="garden"></canvas>
</div>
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

  if(!T){
    post({type:'webglError',reason:'three-missing'});
    return;
  }

  var skyCanvas = document.getElementById('sky');
  var canvas = document.getElementById('garden');
  var host = document.getElementById('cvw');

  var renderer;
  try{
    renderer = new T.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
  }catch(e){
    post({type:'webglError',reason:String(e)});
    return;
  }

  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  var scene = new T.Scene();
  var cam = new T.PerspectiveCamera(33, 1, 0.12, 60);

  var makeRandom = function(seed){
    return function(a, b){
      seed = (seed * 16807) % 2147483647;
      return a + ((b - a) * seed) / 2147483647;
    };
  };

  // Match Three.js r170 ColorManagement: convert sRGB hex colors into linear
  // space before writing to vertexColors / instanceColor buffers when using sRGBEncoding.
  function linCol(hex){
    return new T.Color(hex).convertSRGBToLinear();
  }

  function texture(w, h, fn){
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    fn(c.getContext('2d'), w, h);
    var map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    return map;
  }

  function surface(nx, ny, sample){
    var g = new T.BufferGeometry(),
      position = [],
      color = [],
      uv = [],
      indices = [];
    for(var j = 0; j <= ny; j++){
      for(var i = 0; i <= nx; i++){
        var u = i / nx, v = j / ny;
        var res = sample(u, v, i, j);
        position.push(res[0], res[1], res[2]);
        color.push(res[3] !== undefined ? res[3] : 1, res[4] !== undefined ? res[4] : 1, res[5] !== undefined ? res[5] : 1);
        uv.push(res[6] !== undefined ? res[6] : u, res[7] !== undefined ? res[7] : v);
        var q = j * (nx + 1) + i;
        if(i && j) indices.push(q - nx - 2, q - nx - 1, q, q - nx - 2, q, q - 1);
      }
    }
    g.setIndex(indices);
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }

  function batch(gs){
    var g = new T.BufferGeometry(), idx = [];
    var count = 0;
    for(var p = 0; p < gs.length; p++){
      var part = gs[p];
      var arrIdx = part.index.array;
      for(var ii = 0; ii < arrIdx.length; ii++) idx.push(arrIdx[ii] + count);
      count += part.attributes.position.count;
    }
    for(var k in gs[0].attributes){
      var size = gs[0].attributes[k].itemSize;
      var arr = new Float32Array(count * size);
      var offset = 0;
      for(var p2 = 0; p2 < gs.length; p2++){
        var data = gs[p2].attributes[k].array;
        arr.set(data, offset);
        offset += data.length;
      }
      g.setAttribute(k, new T.BufferAttribute(arr, size));
    }
    g.setIndex(idx);
    return g;
  }

  // ---- 1. ROMANTIC VALLEY 2D BACKDROP ----
  function paintValley(cEl, lay){
    var x = lay.x, y = lay.y, p = lay.p, w = lay.w, h = lay.h, light = lay.light;
    // Soft-focus blurred valley backdrop renders identically at 0.85x density with 4x less CPU blur stall
    var density = Math.min(0.85, window.devicePixelRatio || 1);
    cEl.width = Math.max(2, Math.floor(w * density));
    cEl.height = Math.max(2, Math.floor(h * density));
    var ctx = cEl.getContext('2d');
    var r = makeRandom(863);
    var sin = Math.sin, cos = Math.cos, PI = Math.PI;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cEl.width, cEl.height);
    ctx.scale(density, density);
    ctx.translate(x, y);
    ctx.scale(p, p);
    var l = -x / p, tTop = -y / p, b = (h - y) / p, right = (w - x) / p;
    var col = function(night, day){ return light ? day : night; };

    function radial(rx, ry, rw, rh, color, edge){
      ctx.save();
      ctx.translate(rx, ry);
      ctx.scale(rw, rh);
      var gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      gr.addColorStop(0, color);
      gr.addColorStop(1, edge || (color.slice(0, 7) + '00'));
      ctx.fillStyle = gr;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    function dot(dx, dy, dr, dc){
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, PI * 2);
      ctx.fillStyle = dc;
      ctx.fill();
    }

    var skyGrad = ctx.createLinearGradient(0, tTop, 0, 3.8);
    var skyCols = light
      ? ['#fff4ef', '#f8e5de', '#f2cbc1', '#ffebd5', '#b5928c']
      : ['#190f20', '#2d1932', '#562541', '#9d4b5d', '#31152a'];
    var stops = [0, 0.29, 0.58, 0.81, 1];
    for(var si = 0; si < stops.length; si++) skyGrad.addColorStop(stops[si], skyCols[si]);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(l, tTop, w / p, h / p);

    radial(0.93, 0.85, 6, 4, col('#ff99795e', '#fff8cdcc'));
    for(var i = 0; i < 48; i++){
      radial(r(-8, 7), r(-1, 2.7), r(0.5, 4.0), r(0.12, 0.55), col('#edae9816', '#fff4dd56'));
    }
    if(!light){
      for(var s = 0; s < 115; s++) dot(r(-9, 9), r(tTop, 1), r(0.004, 0.017), '#ffd7a688');
    }

    // Moon above the orchard (tucked neatly upper-right so it never clashes with greeting text)
    var mx = 3.55, my = -3.45;
    radial(mx, my, 1.75, 1.75, col('#ffc6a94a', '#fff9c9aa'));
    radial(mx, my, 0.72, 0.72, col('#ffdb9d48', '#fff8e888'));
    dot(mx, my, 0.33, col('#ffe9c6', '#fffee5'));
    for(var m = 0; m < 32; m++){
      var ma = r(0, PI * 2), md = r(0, 0.26);
      dot(mx + cos(ma) * md, my + sin(ma) * md, r(0.015, 0.05), col('#d99a7024', '#fff9b125'));
    }

    function layer(blur, paint){
      var far = document.createElement('canvas');
      far.width = cEl.width;
      far.height = cEl.height;
      var dst = far.getContext('2d');
      dst.setTransform(ctx.getTransform());
      paint(dst);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      try{ ctx.filter = 'blur(' + (blur * p * density).toFixed(1) + 'px)'; }catch(_){}
      ctx.drawImage(far, 0, 0);
      ctx.restore();
    }

    var hillBlurs = [0.075, 0.052, 0.036];
    var hillColsL = ['#c392967c', '#a783888c', '#856767aa'];
    var hillColsD = ['#63334a94', '#47243ccb', '#29172de6'];
    for(var k = 0; k < 3; k++){
      (function(kk){
        layer(hillBlurs[kk], function(c){
          c.fillStyle = light ? hillColsL[kk] : hillColsD[kk];
          c.beginPath();
          c.moveTo(l - 1, b + 1);
          for(var u = l - 1; u < right + 1; u += 0.055){
            var horizon = 1.59 + 0.68 * kk - 0.18 * sin(u * 2.6 + kk) - 0.37 * cos(u * 1.28 + kk) - 0.05 * Math.abs(u) + r(-0.22, 0.17);
            c.lineTo(u, horizon);
          }
          c.lineTo(right + 1, b + 1);
          c.fill();
        });
      })(k);
    }

    function distantTree(c, x0, y0, len, dir, dep){
      var x1 = x0 + sin(dir) * len, y1 = y0 - cos(dir) * len;
      c.lineWidth = 0.009 + Math.pow(len, 1.55) * 0.031;
      c.beginPath();
      c.moveTo(x0, y0);
      c.quadraticCurveTo(x0 * 0.54 + x1 * 0.46 + r(-0.2, 0.2), y0 * 0.55 + y1 * 0.45, x1, y1);
      c.stroke();
      if(dep === 0){
        for(var j = 0; j < 10; j++){
          c.fillStyle = light
            ? ['#b67c7566', '#ba6b7666', '#f2aba36e'][j % 3]
            : ['#40162f8c', '#391931bb', '#731d416f'][j % 3];
          c.beginPath();
          c.ellipse(x1 + r(-0.5, 0.5), y1 + r(-0.29, 0.3), r(0.08, 0.4), r(0.05, 0.32), r(-1, 1), 0, PI * 2);
          c.fill();
        }
      }else{
        for(var j2 = 0; j2 < 3; j2++){
          distantTree(c, x1, y1, len * r(0.46, 0.79), dir + (j2 - 1) * 0.69 + r(-0.24, 0.28), dep - 1);
        }
      }
    }

    layer(0.062, function(c){
      c.strokeStyle = col('#2c1328b5', '#8558676a');
      var sides = [-1, 1];
      for(var s2 = 0; s2 < 2; s2++){
        var side = sides[s2];
        distantTree(c, side * 5.93, 2.83, 2.8, -side * 0.1, 4);
        distantTree(c, side * 4.85, 2.39, 1.51, side * 0.12, 3);
      }
    });

    for(var f = 0; f < 95; f++){
      var fu = r(-7.8, 7.8), fv = r(0.85, 3.75), fa = r(0.012, 0.068);
      radial(fu, fv, fa * 3, fa * 3, col('#ffad7075', '#fff0c9af'));
      dot(fu, fv, fa, col('#ffce8971', '#fffbdd7f'));
    }

    var haze = ctx.createLinearGradient(0, 1.8, 0, 4.7);
    haze.addColorStop(0, col('#190e1b00', '#fff4ef00'));
    haze.addColorStop(1, col('#190e1b', '#fff4ef'));
    ctx.fillStyle = haze;
    ctx.fillRect(l, 1.8, w / p, h / p);
  }

  // ---- ENVIRONMENT & LIGHTING ----
  var envRaw = texture(256, 128, function(c, w, h){
    var g = c.createLinearGradient(0, 0, 0, h);
    var stops = [[0,'#ffc5ae'],[0.44,'#b8778c'],[0.52,'#f8dca0'],[0.63,'#6a3e4f'],[1,'#261529']];
    for(var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff4de';
    var xs = [12, 109, 246, 365, 401];
    for(var j = 0; j < xs.length; j++) c.fillRect(xs[j] * 0.5, 17, ((xs[j] % 27) + 3) * 0.5, 48);
  });
  envRaw.mapping = T.EquirectangularReflectionMapping;
  // Apply PMREM reflections selectively ONLY to shiny ruby gems, gold filigree & foil ribbons
  // (avoids expensive cubemap IBL lookups across 100k+ matte petal/leaf/rose pixels!)
  var envMapTex = envRaw;
  try{
    var pmrem = new T.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    envMapTex = pmrem.fromEquirectangular(envRaw).texture;
    pmrem.dispose();
  }catch(_){
    envMapTex = envRaw;
  }

  var skyLight = new T.HemisphereLight(0xebe1ff, 0xaa627a, 0.72);
  var keyLight = new T.DirectionalLight(0xffe5cb, 0.92);
  keyLight.position.set(-4 * 1.65, 8 * 1.65, 6 * 1.65);
  keyLight.castShadow = true;
  keyLight.target.position.set(0, 2.5, 0);
  scene.add(keyLight.target);
  keyLight.shadow.camera.left = -7.4;
  keyLight.shadow.camera.right = 7.4;
  keyLight.shadow.camera.bottom = -6;
  keyLight.shadow.camera.top = 6;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 30;
  keyLight.shadow.camera.updateProjectionMatrix();
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.radius = 2.6;
  keyLight.shadow.normalBias = 0.037;
  keyLight.shadow.bias = -0.0009;

  var rimLight = new T.DirectionalLight(0xffbbb0, 0.98);
  rimLight.position.set(5, 6, -4);
  var fillLight = new T.PointLight(0xffba82, 1.55, 8.5, 1.5);
  fillLight.position.set(0.1, 3.7, 2.46);
  scene.add(skyLight, keyLight, rimLight, fillLight);

  // ---- 2. GROUND & MEADOW ----
  function createGround(){
    var rand = makeRandom(512), sin = Math.sin, cos = Math.cos, PI = Math.PI;
    var floorMap = texture(512, 384, function(c, w, h){
      c.scale(w / 20, h / 15);
      c.translate(10, 9);
      c.fillStyle = '#66424a';
      c.fillRect(-10, -9, 20, 15);
      function stain(sx, sz, sw, sd, shade){
        c.save();
        c.translate(sx, sz);
        c.scale(sw, sd);
        var g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, shade);
        g.addColorStop(0.53, shade.slice(0, 7) + '67');
        g.addColorStop(1, shade.slice(0, 7) + '00');
        c.fillStyle = g;
        c.fillRect(-1, -1, 2, 2);
        c.restore();
      }
      stain(0, 2, 4.8, 4.8, '#c7856abb');
      for(var i = 0; i < 1600; i++){
        var gx = rand(-9, 9), gz = rand(-8, 6);
        c.fillStyle = ['#824d525c', '#3118255e', '#e6a7863d', '#34182752'][i % 4];
        c.beginPath();
        c.ellipse(gx, gz, rand(0.05, 0.36), rand(0.04, 0.18), rand(0, PI), 0, 2 * PI);
        c.fill();
      }
      stain(-3.89, 0.4, 2.86, 4, '#28101bdd');
      stain(3.89, 0.4, 2.86, 4, '#28101bdd');
      for(var p = 0; p < 520; p++){
        c.fillStyle = ['#fdabafce', '#c83b56c7', '#e87079d7', '#9e1446bf'][p % 4];
        c.beginPath();
        c.ellipse(rand(-6, 6), rand(-5, 5.7), rand(0.03, 0.12), rand(0.023, 0.06), rand(-PI, PI), 0, 2 * PI);
        c.fill();
      }
      var shadows = [[0,0,2.5,1.98],[1.68,1.3,1.65,1.55],[-1.75,1.35,1.47,0.67],[0,2.45,1.15,0.94]];
      for(var s = 0; s < shadows.length; s++){
        var sh = shadows[s];
        stain(sh[0], sh[1], sh[2]*1.5, sh[3]*1.5, '#280b1cd9');
        stain(sh[0], sh[1], sh[2], sh[3], '#190914fc');
        stain(sh[0], sh[1], sh[2]*0.82, sh[3]*0.78, '#120615f8');
      }
      c.globalCompositeOperation = 'destination-in';
      var edge = c.createLinearGradient(0, -9, 0, 6);
      edge.addColorStop(0, '#0000');
      edge.addColorStop(0.32, '#000');
      edge.addColorStop(0.85, '#000');
      edge.addColorStop(1, '#0000');
      c.fillStyle = edge;
      c.fillRect(-10, -9, 20, 15);
      var sides = c.createLinearGradient(-10, 0, 10, 0);
      sides.addColorStop(0, '#0000');
      sides.addColorStop(0.24, '#000');
      sides.addColorStop(0.76, '#000');
      sides.addColorStop(1, '#0000');
      c.fillStyle = sides;
      c.fillRect(-10, -9, 20, 15);
    });
    floorMap.anisotropy = 4;
    var ground = new T.Mesh(
      new T.PlaneGeometry(20, 15),
      new T.MeshStandardMaterial({ map: floorMap, transparent: true, roughness: 0.89, depthWrite: false, envMapIntensity: 0.25 })
    );
    ground.receiveShadow = true;
    ground.rotation.x = -PI / 2;
    ground.position.z = -1.5;
    ground.renderOrder = -2;
    scene.add(ground);

    var meadow = [];
    for(var i2 = 0; i2 < 1100; i2++){
      var mx = rand(-7.6, 7.6), mz = rand(-5.4, 2.92), md = Math.abs(mx);
      var mh = rand(0.11, 0.49) * Math.min(1.25, 0.55 + Math.pow(md / 4, 2)) * Math.min(1, (8 - md) * 0.45);
      if(md < 2.68 && mz > -0.35) continue;
      var lean = rand(-0.36, 0.36);
      var hue = linCol([0x596843, 0x4a4c35, 0x743641, 0x92615b, 0x446344][i2 % 5]);
      (function(bx, bz, bh, blean, bhue){
        meadow.push(surface(1, 2, function(u, v){
          var cv = 0.09 + v * 0.94;
          return [
            bx + (u - 0.5) * (0.044 - 0.044 * v) + blean * v * v,
            v * bh,
            bz + 0.19 * v * v,
            bhue.r * cv, bhue.g * cv, bhue.b * cv
          ];
        }));
      })(mx, mz, mh, lean, hue);
    }
    scene.add(new T.Mesh(batch(meadow), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
  }

  // ---- 3. ENCHANTED BLOSSOM TREE ----
  function createTree(){
    var r = makeRandom(121);
    var V = function(x, y, z){ return new T.Vector3(x || 0, y || 0, z || 0); };
    var TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, pow = Math.pow;
    var clock = { value: 0 };

    function breeze(m, flutter){
      flutter = flutter || 0;
      m.customProgramCacheKey = function(){ return 'breeze' + flutter; };
      m.onBeforeCompile = function(s){
        s.uniforms.gardenTime = clock;
        s.vertexShader = 'uniform float gardenTime;\\n' + s.vertexShader.replace(
          '#include <project_vertex>',
          'vec4 wp = vec4(transformed, 1.0);\\n' +
          '#ifdef USE_INSTANCING\\n' +
          '  wp = instanceMatrix * wp;\\n' +
          '#endif\\n' +
          'float bHeight = smoothstep(1.0, 8.0, wp.y);\\n' +
          'float ba = gardenTime * 1.32 + wp.y * 0.77 + wp.z * 0.8;\\n' +
          'float bf = sin(wp.x * 5.1 + wp.z * 2.3 + wp.y * 3.5 + gardenTime * 3.2);\\n' +
          'wp.x += bHeight * (0.072 * sin(ba) + 0.04 * sin(ba * 0.58 + wp.x * 0.69) + ' + flutter.toFixed(3) + ' * bf);\\n' +
          'wp.y += bHeight * (0.039 * sin(ba + wp.x * 0.95) + ' + flutter.toFixed(3) + ' * bf);\\n' +
          'wp.z += bHeight * 0.04 * cos(ba * 0.86 + wp.x * 0.97);\\n' +
          'vec4 mvPosition = modelViewMatrix * wp;\\n' +
          'gl_Position = projectionMatrix * mvPosition;'
        );
      };
      return m;
    }

    var wood = [], sprays = [];
    function branch(points, radii, sides, steps){
      sides = sides || 10;
      steps = steps || (points.length * 4);
      var pts = points.map(function(pt){ return pt.isVector3 ? pt : V(pt[0], pt[1], pt[2]); });
      var path = new T.CatmullRomCurve3(pts);
      var phase = r(0, TAU), length = path.getLength();
      var frames = path.computeFrenetFrames(steps, false);
      var centers = path.getSpacedPoints(steps);
      var g = surface(sides, steps, function(u, t, i, j){
        var a = u * TAU, h = t * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(h));
        var base = T.MathUtils.lerp(radii[k], radii[k + 1], h - k);
        var phi = a + phase + t * 1.26 + 0.12 * sin(8 * t);
        var groove = 0.52 * sin(6 * phi) + 0.28 * sin(3 * phi + t) + 0.2 * cos(10 * phi);
        var radius = base * (1 + groove * 0.165);
        var p = centers[j].clone().addScaledVector(frames.normals[j], radius * cos(a)).addScaledVector(frames.binormals[j], radius * sin(a));
        var ao = (0.74 + 0.22 * groove) * Math.min(1, 0.52 + p.y * 0.55);
        return [p.x, p.y, p.z, ao, ao * 0.96, ao * 0.93, u * Math.max(1, Math.round(radii[0] * 6)), t * length * 0.6];
      });
      var n = g.attributes.normal;
      for(var j = 0; j <= steps; j++){
        var idx0 = j * (sides + 1);
        var wv = V().fromBufferAttribute(n, idx0).add(V().fromBufferAttribute(n, idx0 + sides)).normalize();
        n.setXYZ(idx0, wv.x, wv.y, wv.z);
        n.setXYZ(idx0 + sides, wv.x, wv.y, wv.z);
      }
      wood.push(g);
      return path;
    }

    branch([[0.06,-0.25,0.05],[0.17,0.45,0],[0.03,1,0.02],[-0.27,1.78,0.05],[-0.22,2.38,0],[0.19,3.12,-0.05],[0.27,3.79,-0.16],[0.11,4.3,-0.19],[-0.52,5.24,-0.3]],[0.86,0.54,0.45,0.398,0.36,0.337,0.27,0.21,0.09],22,42);
    for(var k = 0; k < 10; k++){
      var ka = (TAU * k) / 10 + 0.2, kx = cos(ka), kz = sin(ka), kb = r(1.3, 2.1);
      branch([[-0.19,1.36,0.02],[0.1+0.25*cos(ka+0.37),0.78,0.25*sin(ka+0.37)],[0.12+0.52*kx,0.27,0.55*kz],[kx,0.09,kz],[kb*kx,-0.062,kb*kz]],[0.1,0.19,0.21,0.12,0.005],9);
    }
    branch([[0.46,0.08,0.26],[0.33,0.62,0.29],[-0.16,1.44,0.32],[-0.44,2.24,0.21],[-0.29,2.92,0.1],[-0.03,3.51,0]],[0.28,0.18,0.126,0.106,0.139,0.08],11);
    branch([[-0.58,0.12,0.35],[-0.17,0.81,0.3],[0.06,1.59,0.27],[-0.03,2.12,0.32],[0.14,2.58,0.23],[0.67,3.08,0.23]],[0.26,0.19,0.122,0.098,0.12,0.105],11);

    var limb = function(arr, rad){ return branch(arr, rad, rad[0] > 0.15 ? 12 : 8); };
    var lowL = limb([[-0.24,2.14,0],[-0.48,2.85,0.08],[-1.29,3.59,0.2],[-2.25,3.89,0.31],[-2.93,4.44,0.34],[-3.66,4.65,0.2],[-4.06,5.16,0]],[0.27,0.246,0.174,0.105,0.062,0.034,0.015]);
    var left = limb([[-0.22,2.72,-0.12],[-0.51,3.35,-0.12],[-0.98,3.87,-0.05],[-1.22,4.51,-0.2],[-1.97,5.28,-0.27],[-2.14,5.97,-0.16],[-1.88,6.64,0.1],[-2.38,7.26,0.05]],[0.227,0.186,0.16,0.14,0.103,0.066,0.034,0.013]);
    var wideL = limb([[-1.25,4.57,-0.19],[-1.96,4.91,-0.2],[-2.7,4.99,-0.23],[-3.29,5.31,-0.31],[-3.67,6.43,-0.11]],[0.125,0.089,0.057,0.042,0.01]);
    var innerL = limb([[0.26,3.73,-0.18],[0.06,4.52,-0.12],[-0.47,5.17,-0.19],[-0.64,5.97,0.14],[-1.41,6.61,0.29],[-1.45,7.21,0.24]],[0.177,0.143,0.103,0.071,0.038,0.009]);
    var lowR = limb([[-0.21,2.13,0.1],[0.31,2.81,0.2],[1.12,3.22,0.26],[1.62,3.83,0.33],[2.5,4.12,0.34],[3.15,4.71,0.1],[3.94,4.96,0.1]],[0.246,0.218,0.164,0.113,0.081,0.053,0.012]);
    var right = limb([[0.14,3.01,-0.06],[0.56,3.61,-0.08],[1.25,4.08,-0.11],[1.67,4.95,-0.13],[1.66,5.78,-0.05],[2.12,6.32,-0.19],[2.17,7.33,-0.21]],[0.226,0.166,0.129,0.099,0.075,0.047,0.013]);
    var wideR = limb([[1.34,4.27,-0.11],[2.13,4.69,-0.03],[2.92,4.98,0.14],[3.13,5.61,0.31],[3.62,6.34,0.28]],[0.133,0.102,0.061,0.04,0.01]);
    var innerR = limb([[0.07,4.12,-0.2],[0.64,4.89,-0.1],[0.7,5.48,0.03],[1.12,6.28,0.38],[1.79,6.97,0.32]],[0.145,0.11,0.077,0.044,0.011]);

    function fork(parent, at, tips){
      var start = parent.getPointAt(at);
      for(var i = 0; i < tips.length; i++){
        var tp = tips[i];
        var p = V(tp[0], tp[1], tp[2]), sz = tp[3] !== undefined ? tp[3] : 0.5;
        var bend = start.clone().lerp(p, 0.55);
        bend.x += r(-0.18, 0.18); bend.y += r(-0.24, 0.08); bend.z += r(-0.22, 0.22);
        branch([start, bend, p], [Math.min(0.064, start.distanceTo(p) * 0.057), 0.029, 0.007], 5, 7);
        sprays.push({ p: p, size: sz });
      }
    }
    fork(lowL, 0.33, [[-1.62,3.78,0.78,0.28],[-1.46,4.35,0.29,0.37]]);
    fork(lowL, 0.54, [[-2.86,3.94,0.26,0.38],[-2.21,4.7,0.68,0.45]]);
    fork(lowL, 0.72, [[-3.63,4.44,0.05,0.45],[-3.12,4.88,1.05,0.43]]);
    fork(lowL, 0.96, [[-4.05,5.19,0.36,0.48],[-4.17,5.62,-0.19,0.38]]);
    fork(wideL, 0.4, [[-2.91,5.5,-0.67,0.57],[-2.53,5.69,0.9,0.61]]);
    fork(wideL, 0.66, [[-3.64,5.36,0.58,0.53],[-3.22,5.98,1.02,0.57]]);
    fork(wideL, 0.88, [[-3.98,6.04,0.17,0.49],[-3.56,6.6,-0.12,0.5],[-3.03,6.79,0.56,0.58]]);
    fork(left, 0.53, [[-2.36,6.17,-1.09,0.6],[-1.31,5.42,0.78,0.59]]);
    fork(left, 0.73, [[-2.56,6.25,0.44,0.66],[-2.61,6.89,-0.71,0.57]]);
    fork(left, 0.85, [[-2.65,7.08,0.08,0.47],[-1.87,7.31,-0.18,0.54],[-2.06,6.77,1.05,0.56]]);
    fork(innerL, 0.24, [[-0.43,5.19,1.46,0.44]]);
    fork(innerL, 0.56, [[-1.44,5.88,-0.76,0.58],[-0.27,5.96,-0.55,0.36]]);
    fork(innerL, 0.75, [[-0.7,6.4,0.67,0.51],[-1.56,6.26,1.28,0.59]]);
    fork(innerL, 0.93, [[-1.18,7.17,0.38,0.5],[-0.83,6.9,-0.43,0.34]]);
    fork(lowR, 0.36, [[1.16,3.68,0.72,0.34],[1.46,4.25,-0.32,0.38]]);
    fork(lowR, 0.54, [[2.22,3.95,0.96,0.37],[2.63,4.47,-0.36,0.39]]);
    fork(lowR, 0.7, [[3.19,4.28,0.07,0.39],[2.86,4.71,0.97,0.49]]);
    fork(lowR, 0.89, [[3.9,4.92,0.48,0.49],[4.12,5.47,0.05,0.5]]);
    fork(wideR, 0.35, [[2.35,5.28,0.98,0.54],[2.55,5.38,-0.67,0.54]]);
    fork(wideR, 0.63, [[3.43,5.34,0.5,0.56],[3.67,5.92,-0.62,0.55]]);
    fork(wideR, 0.86, [[3.03,6.18,0.71,0.53],[3.92,6.12,0.14,0.47],[3.61,6.58,0.07,0.45]]);
    fork(right, 0.45, [[1.75,5.17,0.6,0.5],[1.51,5.73,-1.02,0.64]]);
    fork(right, 0.69, [[2.39,5.97,0.53,0.58],[2.87,6.58,-0.67,0.63]]);
    fork(right, 0.88, [[3,6.94,0.27,0.54],[2.21,7.27,0.48,0.53],[1.86,7.38,-0.37,0.48]]);
    fork(innerR, 0.23, [[0.51,5.19,-0.98,0.4]]);
    fork(innerR, 0.48, [[0.34,5.64,0.97,0.49],[1.12,5.58,1.51,0.53]]);
    fork(innerR, 0.68, [[0.51,6.35,-0.23,0.31],[1.05,6.22,0.65,0.57],[1.75,6.64,1.19,0.58]]);
    fork(innerR, 0.82, [[0.93,6.97,0.26,0.44],[1.52,7.21,-0.09,0.5],[2.4,6.54,0.48,0.57]]);

    var leaves = [], blooms = [], buds = [];
    function place(list, p, sc, colVal, rot){
      list.push([p, sc, colVal.isColor ? colVal : linCol(colVal), rot]);
    }
    var pick = function(a){ return a[Math.floor(r(0, a.length))]; };
    var pink = [0xffb9cc, 0xf694ad, 0xe05781, 0xffd8cf, 0xff9aba, 0xe9789a, 0xffc7cf];
    var darkPink = [0xc33458, 0xe05f85, 0xb43258, 0xec7892, 0xd94c76];
    var leafColors = [0x50664c, 0x769262, 0x99636c, 0xb94664, 0x4e6a58, 0xae495d, 0xe47790, 0x475845];

    for(var si = 0; si < sprays.length; si++){
      var sp = sprays[si], spP = sp.p, sz = sp.size;
      var n = Math.floor(3 + sz * 10);
      for(var j = 0; j < n; j++){
        var a = j * 2.3999, l = sz * Math.sqrt((j + 0.5) / n) * r(0.79, 1.21);
        var tip = spP.clone().add(V(cos(a) * l, sin(a) * l * 0.95, r(-sz, sz)));
        var mid = spP.clone().lerp(tip, 0.48);
        mid.y -= 0.07; mid.x += r(-0.06, 0.06);
        branch([spP, mid, tip], [0.016, 0.011, 0.003], 3, 2);
        var shade = tip.z < -0.27 || tip.y < spP.y - 0.15;
        for(var k1 = 0; k1 < 4; k1++){
          var origin = mid.clone().lerp(tip, r(-0.4, 1.16));
          var lc = linCol(pick(leafColors)).multiplyScalar(shade ? 0.62 : 1.1);
          place(leaves, origin, r(0.2, 0.41), lc, new T.Euler(r(-1, 1), r(-1, 1), a - 1.57 + (k1 % 2 ? 1 : -1) * r(0.22, 1.55), 'ZXY'));
        }
        var base = pick(shade ? darkPink : pink);
        for(var k2 = 0; k2 < 3; k2++){
          var q = tip.clone().lerp(mid, k2 * 0.34);
          if(k2){ q.x += r(-0.14, 0.14); q.z += r(-0.13, 0.13); q.y += r(-0.12, 0.12); }
          var isBud = r(0, 1) < 0.23;
          var fc = k2 === 0 ? base : pick(shade ? darkPink : pink);
          place(isBud ? buds : blooms, q, isBud ? r(0.056, 0.095) : r(0.115, 0.228), fc, new T.Euler(r(-0.95, 0.58), r(-1.3, 1.3), r(0, TAU)));
        }
      }
    }

    var bark = texture(256, 512, function(ctx, w, h){
      ctx.fillStyle = '#a77860';
      ctx.fillRect(0, 0, w, h);
      for(var bn = 0; bn < 450; bn++){
        var bx = r(-5, w + 5), by = r(-80, h);
        ctx.strokeStyle = pick(['#52212888', '#4b202068', '#ffccb144', '#642c2366', '#fbae7877']);
        ctx.lineWidth = r(0.4, 3.3);
        ctx.beginPath();
        var lenK = r(16, 30);
        for(var bk = 0; bk < lenK; bk++){
          var bz = by + bk * 3;
          ctx.lineTo(bx + sin(bz * 0.048 + bx * 0.08) * 2.3 + sin(bz * 0.016 + bx * 0.09) * 4 + sin(bz * 0.22 + bx * 0.04) * 0.45, bz);
        }
        ctx.stroke();
      }
    });
    bark.wrapS = bark.wrapT = T.RepeatWrapping;

    var trunk = new T.Mesh(
      batch(wood),
      breeze(new T.MeshStandardMaterial({
        map: bark, vertexColors: true, bumpMap: bark, bumpScale: 0.056,
        roughness: 0.82, color: 0xc19e96, side: T.DoubleSide, envMapIntensity: 0.28
      }), 0)
    );
    trunk.castShadow = trunk.receiveShadow = true;
    scene.add(trunk);

    function trimPoles(g){
      var a = V(), b = V(), c = V(), pos = g.attributes.position, idx = g.index.array, faces = [];
      for(var i = 0; i < idx.length; i += 3){
        a.fromBufferAttribute(pos, idx[i]);
        b.fromBufferAttribute(pos, idx[i + 1]).sub(a);
        c.fromBufferAttribute(pos, idx[i + 2]).sub(a);
        if(b.cross(c).lengthSq() > 1e-11) faces.push(idx[i], idx[i + 1], idx[i + 2]);
      }
      g.setIndex(faces);
    }

    function instances(list, g, mat, flutter){
      trimPoles(g);
      var obj = new T.InstancedMesh(g, breeze(mat, flutter), list.length);
      var dummy = new T.Object3D();
      for(var i = 0; i < list.length; i++){
        var it = list[i];
        dummy.position.copy(it[0]);
        dummy.rotation.copy(it[3]);
        dummy.scale.setScalar(it[1]);
        dummy.updateMatrix();
        obj.setMatrixAt(i, dummy.matrix);
        obj.setColorAt(i, it[2]);
      }
      obj.instanceMatrix.needsUpdate = true;
      if(obj.instanceColor) obj.instanceColor.needsUpdate = true;
      obj.receiveShadow = true;
      obj.castShadow = (list === leaves);
      scene.add(obj);
      return obj;
    }

    function silk(){
      return new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.69, envMapIntensity: 0.25 });
    }

    instances(leaves, surface(2, 3, function(u, v){
      var x = (u - 0.5) * pow(sin(v * Math.PI), 0.81);
      var c = (1 - Math.abs(x) * 0.6) * (0.43 + 0.74 * v) + (u === 0.5 ? 0.13 : 0);
      return [x * 0.43, v, 0.18 * sin(v * 3.7) - Math.abs(x) * 0.17, c, c, c * 0.93];
    }), silk(), 0.035);

    instances(buds, surface(4, 3, function(u, v){
      var x = pow(sin(v * Math.PI), 0.66) * (0.77 + 0.3 * v);
      return [x * cos(u * TAU), v * 2, x * sin(u * TAU), 0.47 + 0.68 * v, 0.19 + 0.79 * v, 0.26 + 0.72 * v];
    }), silk(), 0.025);

    function blossom(layers, detail){
      var parts = [];
      for(var layer = 0; layer < layers; layer++){
        var count = layer === 0 ? 5 : 6;
        for(var i = 0; i < count; i++){
          (function(lay, ii, cnt){
            var a = (TAU * ii) / cnt + 0.51 * lay;
            var lobe = surface(detail, detail - 1, function(u, t){
              var e = u * 2 - 1, edge = e * e;
              var angle = a + 0.72 * e * (0.54 + 0.55 * sin(2.5 * t));
              var d = (0.045 + t * (0.95 - 0.27 * edge - 0.058 * cos(e * Math.PI * 2))) * (1 - 0.27 * lay);
              var z = 0.1 + 0.12 * sin(Math.PI * t) + (0.23 + 0.29 * lay) * t * t + 0.12 * edge * t + 0.044 * sin(a * 7 + u * 7) * t;
              var shade = (0.62 + 0.43 * t) * (1 - 0.1 * edge);
              return [cos(angle) * d, sin(angle) * d, z, shade, (0.13 + 0.98 * t) * shade, (0.32 + 0.74 * t) * shade];
            });
            if(detail === 3){
              lobe.setIndex([1,5,4,1,6,5,1,7,6,4,5,8,8,5,9,5,6,9,9,6,10,6,7,10,10,7,11]);
            }
            parts.push(lobe);
          })(layer, i, count);
        }
      }
      return batch(parts);
    }

    var visibleBlooms = blooms.filter(function(b, i){ return b[0].z > -0.14 || i % 3 !== 0; });
    instances(visibleBlooms, blossom(1, 3), silk(), 0.022);

    var hearts = surface(5, 1, function(u, t){
      var a = u * TAU, l = 0.19 * (1 - t);
      return [l * cos(a), l * sin(a), 0.185 + 0.13 * t, 1, 0.55 + 0.35 * t, 0.14 + 0.34 * t];
    });
    var pollen = linCol(0xffcc71);
    instances(visibleBlooms.map(function(b){ return [b[0], b[1], pollen, b[3]]; }), hearts, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), 0.022);

    // Mood flowers that bloom on the branches when user checks in!
    var sites = [[-0.89,4.68,1.35],[1.33,3.88,1.21],[-2.68,4.93,1.37],[0.32,5.61,1.63],[2.71,5.24,1.54],[-1.73,5.69,1.48],[1.52,6.34,1.64],[-3.47,5.68,1.51]];
    var newFlowers = new T.InstancedMesh(blossom(2, 5), silk(), sites.length);
    var centerMesh = new T.InstancedMesh(hearts, new T.MeshBasicMaterial({ color: 0xffd270, side: T.DoubleSide }), sites.length);
    var flowerPose = new T.Object3D(), opened = [];
    // Initialize instanceColor buffer on r128
    for(var fi = 0; fi < sites.length; fi++){
      newFlowers.setColorAt(fi, linCol(0xff9ea9));
      flowerPose.scale.setScalar(0.0001);
      flowerPose.updateMatrix();
      newFlowers.setMatrixAt(fi, flowerPose.matrix);
      centerMesh.setMatrixAt(fi, flowerPose.matrix);
    }
    newFlowers.count = centerMesh.count = 0;
    newFlowers.frustumCulled = centerMesh.frustumCulled = false;
    scene.add(newFlowers, centerMesh);
    var fIndex = 0;

    function record(tNow, hexNum){
      var id = fIndex++ % sites.length;
      opened[id] = { time: tNow, id: id };
      newFlowers.setColorAt(id, linCol(hexNum || 0xff9ea9));
      if(newFlowers.instanceColor) newFlowers.instanceColor.needsUpdate = true;
      newFlowers.count = centerMesh.count = opened.length;
      var s = sites[id];
      return V(s[0], s[1], s[2]);
    }

    function update(tNow){
      clock.value = tNow;
      if(!opened.length) return;
      for(var i = 0; i < opened.length; i++){
        var op = opened[i];
        if(!op) continue;
        var age = T.MathUtils.smoothstep(tNow - op.time, 0, 1.44);
        var s = sites[op.id];
        var rad = 0.41 * age + 0.022 + 0.065 * sin(Math.PI * age);
        flowerPose.position.set(s[0] + 0.04 * sin(tNow * 1.32 + s[1] * 0.77 + s[2] * 0.8), s[1] + 0.017 * sin(tNow + s[0]), s[2]);
        flowerPose.rotation.set(-0.1, 0.13 * sin(op.id), op.id + 0.91 * age);
        flowerPose.scale.set(rad, rad, 0.34 + 0.14 * sin(age * Math.PI));
        flowerPose.updateMatrix();
        newFlowers.setMatrixAt(op.id, flowerPose.matrix);
        centerMesh.setMatrixAt(op.id, flowerPose.matrix);
      }
      newFlowers.instanceMatrix.needsUpdate = centerMesh.instanceMatrix.needsUpdate = true;
    }
    return { update: update, record: record };
  }

  // ---- 4. OPENING VELVET ROSES ----
  function createRoses(){
    var seed = 80513;
    var random = function(){ seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var range = function(a, b){ return a + (b - a) * random(); };
    var sin = Math.sin, cos = Math.cos, PI = Math.PI, tau = PI * 2;
    var vector = function(x, y, z){ return new T.Vector3(x, y, z); };
    var attr = function(values, size){ return new T.Float32BufferAttribute(values, size || 3); };
    var makeBatch = function(){ return { xyz: [], rgb: [], indices: [] }; };
    var bed = makeBatch(), silkB = makeBatch(), bud = [], stages = [];
    var elapsed = { value: 2.2 };
    var shade = new T.Color();

    function patch(target, rows, cols, sample){
      var offset = target.xyz.length / 3;
      for(var row = 0; row <= rows; row++){
        for(var col = 0; col <= cols; col++){
          var point = sample(row / rows, (col * 2) / cols - 1, row);
          target.xyz.push(point.x, point.y, point.z);
          target.rgb.push(shade.r, shade.g, shade.b);
          if(row && col){
            var i = offset + row * (cols + 1) + col;
            target.indices.push(i - cols - 2, i - cols - 1, i, i - cols - 2, i, i - 1);
          }
        }
      }
    }

    var whorls = [[6,1.0,0.04,0.235,0.135],[5,0.775,0.25,0.158,0.112],[5,0.562,0.38,0.102,0.1],[4,0.383,0.46,0.063,0.084],[3,0.227,0.49,0.035,0.075],[2,0.108,0.51,0.021,0.065]];
    var palettes = [
      [0x550523, 0xdd173c, 0xff6271],
      [0x8b193b, 0xff8497, 0xffded1],
      [0x490e2a, 0xa01239, 0xee4462],
      [0x9e344a, 0xffc0bc, 0xfff0d8],
      [0x651133, 0xe1416c, 0xff97a6]
    ].map(function(cs){ return cs.map(function(c){ return linCol(c); }); });

    function corolla(place, hue, detail, aperture){
      var pal = palettes[hue], shadowC = pal[0], bodyC = pal[1], rimC = pal[2];
      var angle = random() * tau;
      var delay = range(0.02, 1.05);
      var duration = range(1.15, 1.85);
      var rows = detail ? 5 : 3, cols = detail ? 9 : 5;
      for(var ring = 0; ring < whorls.length; ring++){
        if(!detail && ring >= 4) break;
        var w = whorls[ring];
        var count = w[0], reach = w[1], height = w[2], roll = w[3], overlap = w[4];
        for(var k = 0; k < count; k++){
          var start = angle + (tau * k) / count + ring * 2.4 + range(-0.06, 0.06);
          var width = (PI / count) * range(1.38, 1.58);
          var radiusScale = reach * range(0.94, 1.045);
          var heightScale = height + reach * range(-0.077, 0.087);
          var opening = delay + 0.09 * ring + range(-0.08, 0.08);
          var luminous = range(0.86, 1.07) * (1 - 0.048 * ring);
          patch(silkB, rows, cols, function(v, u){
            var edge = u * u;
            var turn = Math.pow(Math.max(0, (v - 0.67) / 0.33), 2);
            var a = start + 0.45 * v + width * u * (0.45 + 0.55 * sin(v * 2.3));
            var ripple = reach * (0.031 * sin(u * 5 + start) + 0.029 * cos(u * 2 - start));
            var curl = roll * (1 + 0.4 * cos(u * 4 + start));
            var span = radiusScale * (0.085 + 0.72 * sin(v * 1.43) + 0.205 * turn);
            var rr = span * (1 - 0.1 * edge - 0.13 * edge * edge) + (overlap * u + ripple) * v;
            var yy = -0.55 + (0.55 + heightScale + curl) * (0.68 * v + 0.32 * sin((PI * v) / 2)) - curl * turn + (ripple - (0.055 + reach * 0.083) * edge * (1 + 0.58 * edge)) * v;
            var closedR = (0.06 + 0.29 * sin(v * PI * 0.98) + 0.043 * v) * (1 - ring * 0.17) + u * 0.018 * v;
            var closedY = -0.55 + v * (1.06 + ring * 0.037 - 0.11 * edge + ripple * 0.6);
            var closed = place(closedR * cos(a), closedY, closedR * sin(a));
            bud.push(closed.x, closed.y, closed.z);
            stages.push(opening, 1 / duration, aperture);
            shade.copy(shadowC).lerp(bodyC, Math.pow(v, 2.4)).lerp(rimC, Math.pow(v, 12) * 0.94).multiplyScalar(luminous * (1 - 0.24 * edge));
            return place(rr * cos(a), yy, rr * sin(a));
          });
        }
      }
    }

    var greens = [0x315c48, 0x4e7452, 0x25473e, 0x476043, 0x6f8053].map(function(hx){ return linCol(hx); });
    function leaf(base, angle, length, lift, fullness){
      var pigment = greens[Math.floor(random() * greens.length)];
      var arc = range(0.12, 0.32), twist = range(-0.78, 0.78);
      var lx = cos(angle), lz = sin(angle);
      if(base.x < -1.1 && base.x > -2.88 && base.z > 1.07 && lx > 0.1) length *= 0.54;
      patch(bed, 4, 2, function(v, u, row){
        var width = Math.pow(sin(PI * v), 0.83) * fullness * (row % 2 ? 1 : 0.84);
        var lateral = width * u;
        var ly = lift * v + sin(PI * v) * arc + width * (u * twist - Math.abs(u) * 0.35);
        shade.copy(pigment).multiplyScalar((0.19 + 0.89 * v) * (u ? 0.91 : 1.32));
        return vector(base.x + length * (v * lx - lateral * lz), base.y + length * ly, base.z + length * (v * lz + lateral * lx));
      });
    }

    function plant(x, y, z, radius, hue, tilt, lean, openness){
      if(openness === undefined) openness = 1;
      var center = vector(x, y, z);
      var orient = new T.Quaternion().setFromEuler(new T.Euler(tilt, lean, range(-0.19, 0.19), 'YXZ'));
      var place = function(a, b, c){ return vector(a, b, c).multiplyScalar(radius).applyQuaternion(orient).add(center); };
      corolla(place, hue, radius >= 0.37, openness);
      var neck = place(0, -0.54, 0);
      var root = vector(x + range(-0.3, 0.3), -0.035, z + range(-0.17, 0.17));
      var bend = range(-0.2, 0.19);
      var stem = function(v){ return root.clone().lerp(neck, v).add(vector(bend * sin(v * PI), 0, -0.18 * sin(v * PI))); };
      patch(bed, 3, 4, function(v, u){
        var width = (0.057 - v * 0.02) * radius;
        shade.copy(greens[3]).multiplyScalar(0.26 + v * 0.52);
        return stem(v).add(vector(width * cos(u * PI), 0, width * sin(u * PI)));
      });
      for(var j = 0; j < 6; j++) leaf(stem(0.17 + j * 0.13), j * 2.4 + x, range(0.32, 0.68), range(-0.17, 0.59), range(0.19, 0.33));
      for(var j2 = 0; j2 < 5; j2++){
        patch(bed, 2, 2, function(v, u){
          var a = (j2 * tau) / 5 + u * 0.51 * sin(PI * v);
          var r2 = 0.014 + v * 0.49;
          shade.copy(greens[1]).multiplyScalar(0.25 + v * 0.63);
          return place(r2 * cos(a), -0.58 + v * 0.46 - 0.17 * Math.pow(v, 4), r2 * sin(a));
        });
      }
    }

    var specs = [
      [-3.1,0.79,2.18,0.58,0,1.06,0.22],[-3.81,0.51,2.13,0.36,4,0.91,-0.43],[-3.69,1.4,1.11,0.48,1,0.95,0.46],
      [-4.29,1.06,0.82,0.4,0,1.22,-0.27],[-4.57,1.88,0.42,0.34,2,0.73,0.18],[-2.97,1.32,0.12,0.34,3,0.89,-0.12],
      [-3.35,1.95,-0.41,0.25,4,0.69,0.29,0.52],[-2.4,0.35,2.36,0.26,1,1.2,0.56],[-2.72,0.62,1.52,0.22,2,0.66,0.52,0.34],
      [3.07,0.65,2.4,0.53,1,0.91,-0.39],[3.72,1.01,1.93,0.43,2,1.04,0.28],[3.28,1.51,0.72,0.51,0,1.13,-0.23],
      [4.13,1.76,0.69,0.4,3,0.83,-0.44],[4.53,1.17,0.22,0.34,4,1.24,0.32],[3.98,0.51,1.25,0.33,0,0.77,0.18],
      [2.66,1.16,-0.09,0.28,4,0.83,-0.28],[2.57,0.42,2.19,0.27,0,0.69,-0.51,0.65],[3.91,2.1,-0.62,0.23,0,0.63,-0.34,0.31],
      [-0.28,0.46,2.4,0.38,4,0.85,-0.44],[0.31,0.43,2.6,0.34,0,1.03,0.12],[0.19,0.69,1.64,0.25,1,0.88,0.51],[-0.63,0.41,1.95,0.2,0,0.79,-0.43,0.38]
    ];
    for(var s = 0; s < specs.length; s++){
      var sp = specs[s];
      plant(sp[0], sp[1], sp[2], sp[3], sp[4], sp[5], sp[6], sp[7]);
    }
    var signs = [-1, 1];
    for(var si = 0; si < 2; si++){
      var sg = signs[si];
      for(var j = 0; j < 6; j++){
        plant(sg * range(1.04, 4.99), range(0.43, 1.14), range(-2.6, -1.2), range(0.155, 0.276), j % 3 === 0 ? 1 : 2, range(0.63, 1.24), range(-0.55, 0.55));
      }
      for(var j2 = 0; j2 < 24; j2++){
        var base = vector(sg * range(2.98, 6.2), 0.014, range(-1.49, 1.64));
        for(var li = 0; li < 4; li++) leaf(base, li * 1.57 + j2, range(0.46, 0.97), range(0.25, 1.26), range(0.11, 0.28));
      }
    }

    function makeMesh(data, name, roughness){
      var g = new T.BufferGeometry();
      g.setIndex(data.indices);
      g.setAttribute('position', attr(data.xyz));
      g.setAttribute('color', attr(data.rgb));
      g.computeVertexNormals();
      var m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: roughness, envMapIntensity: 0.24 });
      var mesh = new T.Mesh(g, m);
      mesh.name = name;
      mesh.receiveShadow = true;
      mesh.castShadow = (data === bed);
      scene.add(mesh);
      return mesh;
    }

    makeMesh(bed, 'Rose leaves and stems', 0.77);
    var roses = makeMesh(silkB, 'Opening roses', 0.65);
    var rg = roses.geometry;
    var openPos = rg.attributes.position;
    var openNorm = rg.attributes.normal;
    rg.setAttribute('position', attr(bud));
    rg.deleteAttribute('normal');
    rg.computeVertexNormals();
    rg.setAttribute('budNormal', rg.attributes.normal);
    rg.setAttribute('budPosition', rg.attributes.position);
    rg.setAttribute('stage', attr(stages));
    rg.setAttribute('position', openPos);
    rg.setAttribute('normal', openNorm);

    roses.material.onBeforeCompile = function(shader){
      shader.uniforms.roseTime = elapsed;
      shader.vertexShader = 'attribute vec3 budNormal, budPosition, stage;\\nuniform float roseTime;\\n' + shader.vertexShader
        .replace('#include <beginnormal_vertex>', 'float rBloom = smoothstep(0.0, 1.0, (roseTime - stage.x) * stage.y) * stage.z;\\nvec3 objectNormal = mix(budNormal, normal, rBloom);')
        .replace('#include <begin_vertex>', 'vec3 transformed = mix(budPosition, position, rBloom);');
    };

    // Start partially bloomed (offset -1.2) so roses look lush immediately & finish opening gracefully
    var start = -1.2;
    return {
      update: function(tNow){ elapsed.value = tNow - start; },
      replay: function(tNow){ start = tNow; elapsed.value = 0; }
    };
  }

  // ---- 5. LOVE LETTERS & SATIN GIFT BOX ----
  function createProps(){
    var sin = Math.sin, cos = Math.cos, PI = Math.PI;
    var V = function(x, y, z){ return new T.Vector3(x, y, z); };
    var grp = function(parent, x, y, z){ var g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };
    var smooth = function(x){ return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); };
    var swatches = {};
    function ink(c){
      if(c && c.isColor) return c;
      if(!swatches[c]) swatches[c] = linCol(c);
      return swatches[c];
    }
    function coat(roughness, metalness, useEnv){
      return new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: roughness, metalness: metalness, envMap: useEnv ? envMapTex : null, envMapIntensity: useEnv ? 1.15 : 0 });
    }
    var paper = coat(0.84, 0.01, false), foil = coat(0.30, 0.50, true), velvet = coat(0.53, 0.08, false);

    function buildBatch(parent, material, build){
      var positions = [], colors = [], indices = [];
      var vert = function(p, c, k){
        if(k === undefined) k = 1;
        var color = ink(c);
        positions.push(p.x, p.y, p.z);
        colors.push(color.r * k, color.g * k, color.b * k);
      };
      function patch(rows, cols, vertex){
        var first = positions.length / 3;
        for(var i = 0; i <= rows; i++){
          for(var j = 0; j <= cols; j++){
            var res = vertex(i / rows, j / cols, i, j);
            vert(res[0], res[1], res[2]);
            if(i && j){
              var a = first + (i - 1) * (cols + 1) + j - 1;
              indices.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1);
            }
          }
        }
      }
      function shape(points, color, transform, shades){
        var path = points.map(function(pt){ return new T.Vector2(pt[0], pt[1]); });
        var start = positions.length / 3;
        for(var i = 0; i < points.length; i++){
          var pt = points[i];
          vert(transform(V(pt[0], pt[1], pt[2])), color, shades ? shades[i] : 1);
        }
        var tris = T.ShapeUtils.triangulateShape(path, []);
        for(var ti = 0; ti < tris.length; ti++){
          indices.push(start + tris[ti][0], start + tris[ti][1], start + tris[ti][2]);
        }
      }
      function stripe(a, b, width, color, transform){
        var n = V(a[1] - b[1], b[0] - a[0], 0).setLength(width / 2);
        patch(1, 1, function(v, u){
          return [transform(V(a[0], a[1], a[2]).lerp(V(b[0], b[1], b[2]), u).addScaledVector(n, 2 * v - 1)), color];
        });
      }
      build({ patch: patch, shape: shape, stripe: stripe });
      var g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      g.setIndex(indices);
      g.computeVertexNormals();
      var mesh = new T.Mesh(g, material);
      mesh.receiveShadow = true;
      mesh.castShadow = (parent.name === 'Love letters' || parent.name === 'Satin gift');
      parent.add(mesh);
      return mesh;
    }

    var letter = grp(scene, -1.75, 0.68, 1.8);
    letter.name = 'Love letters';
    letter.rotation.set(-0.26, 0.21, 0.2);
    var flap = grp(letter, 0, 0.57, 0);
    var insert = grp(letter, 0, 0, 0);
    var behind = new T.Matrix4().makeRotationFromEuler(new T.Euler(0.04, 0.08, -0.54));
    behind.scale(V(0.88, 0.88, 0.88)).setPosition(-0.36, 0.12, -0.26);
    var same = function(v){ return v; };
    var second = function(v){ return v.applyMatrix4(behind); };
    var down = function(v){ return second(v.add(V(0, 0.57, 0))); };

    function pouch(b, f, pink){
      b.shape([[-0.85,-0.57,-0.038],[0.85,-0.57,-0.038],[0.85,0.57,-0.038],[-0.85,0.57,-0.038]], pink ? 0xb95865 : 0xdcb391, f, [0.47,0.47,0.84,0.86]);
      var ss = [-1, 1];
      for(var i = 0; i < 2; i++){
        var s = ss[i];
        b.shape([[s*0.85,0.567,0.018],[s*0.85,-0.565,0.018],[-s*0.07,-0.073,0.028]], pink ? 0xf3979e : 0xffecd1, f, [0.93,0.83,0.63]);
        b.stripe([s*0.838,0.555,0.023], [s*0.838,-0.56,0.023], 0.017, 0xc9995b, f);
        b.stripe([s*0.84,-0.548,0.03], [0,0.127,0.036], 0.034, pink ? 0xbc6272 : 0xb18269, f);
      }
      b.shape([[-0.85,-0.57,0.042],[0.85,-0.57,0.042],[0.85,-0.543,0.042],[0.045,0.118,0.044],[0,0.131,0.044],[-0.045,0.118,0.044],[-0.85,-0.543,0.042]], pink ? 0xffb7bc : 0xfff3da, f, [0.9,0.91,0.93,0.79,0.8,0.8,0.91]);
      for(var j = 0; j < 2; j++){
        var s2 = ss[j];
        b.stripe([s2*0.829,-0.548,0.046], [0,0.105,0.048], 0.016, 0xd1a161, f);
        b.stripe([s2*0.763,-0.548,0.046], [0,0.047,0.048], 0.007, 0xe1ad6a, f);
      }
      b.stripe([-0.824,-0.545,0.047], [0.824,-0.545,0.047], 0.015, 0xd1a161, f);
    }

    function cover(b, f, pink){
      var tip = -0.746;
      b.shape([[-0.85,0,0.037],[0.85,0,0.037],[0.85,-0.023,0.041],[0.068,tip,0.094],[0,tip-0.022,0.096],[-0.068,tip,0.094],[-0.85,-0.023,0.041]], pink ? 0xffbcc5 : 0xfff4db, f, [1,1,1,0.92,0.95,0.92,0.96]);
      var ss = [-1, 1];
      for(var i = 0; i < 2; i++){
        var s = ss[i];
        b.stripe([s*0.827,-0.025,0.049], [s*0.025,-0.747,0.102], 0.021, 0xc49250, f);
        b.stripe([s*0.745,-0.03,0.049], [s*0.017,-0.688,0.102], 0.009, 0xe1ad6a, f);
      }
      b.stripe([-0.827,-0.019,0.049], [0.827,-0.019,0.049], 0.014, 0xda9c54, f);
    }

    function heart(shapeFn, f, x, y, z, radius, fill){
      var edge = [];
      for(var i = 0; i < 32; i++){
        var a = (PI * i) / 16;
        var hh = (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a) + 2) / 16;
        edge.push([x + radius * Math.pow(sin(a), 3), y + radius * hh, z]);
      }
      shapeFn(edge, fill, f);
    }

    function seal(b, f){
      var rings = [[0.208,0.12,0x762323],[0.222,0.139,0xb41432],[0.209,0.166,0xdc1d38],[0.184,0.178,0xe42d43],[0.164,0.154,0x8f1029],[0.157,0.151,0xa71837],[0.15,0.161,0xfed08e],[0.141,0.158,0xd8945e],[0.14,0.153,0xcd2240],[0,0.153,0xb7152f]];
      b.patch(rings.length - 1, 36, function(v, u, i){
        var rg = rings[i], a = 2 * PI * u;
        var d = rg[0] * (1 + (0.046 * sin(5 * a) + 0.023 * sin(9 * a + 0.3)) * (i < 4 ? 1 : 0.1));
        return [f(V(d * cos(a), -0.626 + d * sin(a), rg[1])), rg[2]];
      });
      heart(b.shape, f, 0, -0.642, 0.158, 0.105, 0x7d112a);
      heart(b.shape, f, 0, -0.626, 0.163, 0.099, 0xffda88);
    }

    buildBatch(letter, paper, function(b){ pouch(b, same, false); pouch(b, second, true); cover(b, down, true); });
    buildBatch(letter, foil, function(b){ seal(b, down); });
    buildBatch(flap, paper, function(b){ cover(b, same, false); });
    buildBatch(flap, foil, function(b){ seal(b, same); });
    buildBatch(insert, paper, function(b){
      b.shape([[-0.756,-0.51,0],[0.756,-0.51,0],[0.756,0.47,0],[0.72,0.51,0],[-0.72,0.51,0],[-0.756,0.47,0]], 0xfff7e5, same);
      var ss = [-1, 1];
      for(var i = 0; i < 2; i++){
        var s = ss[i];
        b.stripe([s*0.707,-0.47,0.003], [s*0.707,0.46,0.003], 0.017, 0xd39a54, same);
        b.stripe([s*0.21,0.25,0.004], [s*0.56,0.25,0.004], 0.016, 0xc79854, same);
      }
      b.stripe([-0.71,0.45,0.003], [0.71,0.45,0.003], 0.02, 0xd39a54, same);
      heart(b.shape, same, 0, 0.25, 0.004, 0.148, 0xb52d50);
      for(var j = 0; j < 4; j++){
        var ly = 0.014 - 0.088 * j;
        b.stripe([-0.48,ly,0.003], [j === 3 ? 0.18 : 0.48,ly,0.003], 0.016, 0xca9078, same);
      }
    });

    // Satin Velvet Gift Box
    var gift = grp(scene, 1.68, 0.012, 1.2);
    gift.name = 'Satin gift';
    gift.rotation.y = -0.37;
    var lid = grp(gift, 0, 1.01, 0);

    function shell(b, w, d, profile){
      b.patch(profile.length - 1, 28, function(v, u, i, j){
        var pf = profile[i];
        var r = Math.min(0.047, Math.max(0.013, 0.045 + pf[1]));
        var quad = Math.floor(j / 7);
        var a = ((quad + (j % 7) / 6) * PI) / 2;
        var x = (w + pf[1] - r) * (cos(((quad + 0.5) * PI) / 2) < 0 ? -1 : 1) + r * cos(a);
        var z = (d + pf[1] - r) * (sin(((quad + 0.5) * PI) / 2) < 0 ? -1 : 1) + r * sin(a);
        return [V(x, pf[0], z), pf[2], 0.95 + 0.09 * cos(3 * x + 2 * z)];
      });
    }
    buildBatch(gift, velvet, function(b){
      shell(b, 0.744, 0.635, [[0,-0.024,0x6b1024],[0.02,0,0x9e1333],[0.07,0,0xb91538],[0.35,0,0xc5223e],[0.76,0,0xaf1336],[0.945,0,0x800f2b],[0.998,0,0x671022],[1.018,-0.016,0xbb2441],[1.018,-0.052,0xd42c45],[1.005,-0.064,0x8a1436],[0.12,-0.064,0x45071e]]);
      b.patch(1, 1, function(v, u){ return [V((u - 0.5) * 1.38, 0.125, (v - 0.5) * 1.17), 0x580d1e]; });
    });
    buildBatch(lid, velvet, function(b){
      shell(b, 0.783, 0.674, [[-0.044,-0.017,0x680e2a],[-0.03,0,0xbb1734],[0.035,0,0xe03148],[0.16,0,0xc71d3e],[0.205,-0.006,0xc8213d],[0.221,-0.023,0xe23550],[0.225,-0.043,0xdd2041],[0.225,-0.21,0xb61b35]]);
      b.patch(1, 1, function(v, u){ return [V((u - 0.5) * 1.16, 0.225, (v - 0.5) * 0.94), 0xb61b35]; });
      b.patch(1, 1, function(v, u){ return [V((u - 0.5) * 1.54, -0.029, (v - 0.5) * 1.31), 0x820e2d]; });
    });

    var weave = [[-1,0,0xba6a38],[-0.96,0.005,0xffdaa0],[-0.87,0.005,0xffe3a7],[-0.81,0.002,0xc77d3b],[-0.76,0.004,0xffde96],[-0.41,0.01,0xffbc73],[0.12,0.016,0xf6a65e],[0.55,0.009,0xffce89],[0.78,0.004,0xffda90],[0.82,0.002,0xca7844],[0.89,0.005,0xffd992],[0.97,0.005,0xffedb4],[1,0,0xb95d32]];
    function ribbon(b, rows, pathFn, half){
      var lines = [];
      for(var i = 0; i <= rows; i++) lines.push(pathFn(i / rows));
      b.patch(rows, weave.length - 1, function(v, u, ri, ci){
        var ln = lines[ri], wv = weave[ci];
        return [ln[0].clone().addScaledVector(ln[1], half * wv[0]).addScaledVector(ln[2], wv[1]), wv[2], ln[3] !== undefined ? ln[3] : 1];
      });
    }
    function scrollwork(b, side, dx){
      var front = function(v){ return V(v.x * side, v.y, dx); };
      var pl = function(a){ return [-0.5 + cos(a) * 0.12, 0.16 + sin(a) * 0.072, 0]; };
      for(var i = 0; i < 14; i++) b.stripe(pl(0.28 + (PI * i) / 14), pl(0.28 + (PI * (i + 1)) / 14), 0.011, 0xffcc85, front);
      var stars = [[-0.641,0.175,0.043],[-0.31,0.126,0.031],[-0.46,0.16,0.023]];
      for(var j = 0; j < stars.length; j++){
        var x = stars[j][0], y = stars[j][1], r = stars[j][2];
        b.shape([[x,y+r*1.4,0],[x+r*0.3,y+0.29*r,0],[x+r,y,0],[x+r*0.3,y-0.25*r,0],[x,y-r*1.4,0],[x-r*0.3,y-0.25*r,0],[x-r,y,0],[x-r*0.3,y+0.29*r,0]], 0xffd68e, front);
      }
    }

    buildBatch(gift, foil, function(b){
      shell(b, 0.744, 0.635, [[0.057,0.004,0xeeae68],[0.08,0.004,0xffce83]]);
      shell(b, 0.744, 0.635, [[0.942,0.004,0xd27541],[0.961,0.004,0xf5b57b]]);
      var ss = [-1, 1];
      for(var i = 0; i < 2; i++){
        var s = ss[i];
        ribbon(b, 3, function(t){ return [V(0, 0.008 + t, 0.641 * s), V(1, 0, 0), V(0, 0, s), 0.79 + 0.17 * sin(t * 5)]; }, 0.124);
        ribbon(b, 3, function(t){ return [V(0.75 * s, 0.008 + t, 0), V(0, 0, 1), V(s, 0, 0), 0.8 + 0.19 * sin(t * 4)]; }, 0.123);
        scrollwork(b, s, 0.64);
      }
    });

    buildBatch(lid, foil, function(b){
      shell(b, 0.783, 0.674, [[-0.021,0.003,0xc78045],[0.012,0.003,0xffdf94]]);
      shell(b, 0.783, 0.674, [[0.149,0.003,0xe59e5e],[0.161,0.003,0xffdb98]]);
      var ss = [-1, 1];
      for(var si = 0; si < 2; si++){
        var s = ss[si];
        var dirs = [true, false];
        for(var di = 0; di < 2; di++){
          var across = dirs[di], d = across ? 0.674 : 0.783;
          var pts = [[d+0.006,-0.04,0],[d+0.006,0.13,0],[d+0.006,0.201,0],[d+0.002,0.218,0.43],[d-0.007,0.228,1.1],[d-0.025,0.232,PI/2],[d-0.18,0.232,PI/2],[0,0.232,PI/2]];
          ribbon(b, pts.length - 1, function(t){
            var pt = pts[Math.round(t * (pts.length - 1))];
            return across ? [V(0, pt[1], s * pt[0]), V(1, 0, 0), V(0, sin(pt[2]), s * cos(pt[2]))] : [V(s * pt[0], pt[1], 0), V(0, 0, 1), V(s * cos(pt[2]), sin(pt[2]), 0)];
          }, 0.127);
        }
        var curve = function(p0, p1, p2, p3){
          var mv = function(p){ return V(p[0] * s, p[1], p[2]); };
          return new T.CubicBezierCurve3(mv(p0), mv(p1), mv(p2), mv(p3));
        };
        var loopA = curve([0.028,0.338,0.04],[0.24,0.374,-0.07],[0.706,0.977,-0.016],[0.711,0.612,0.05]);
        var loopB = curve([0.711,0.612,0.05],[0.727,0.235,0.126],[0.32,0.283,0.23],[0.043,0.345,0.101]);
        ribbon(b, 28, function(t){
          var span = t < 0.5 ? loopA : loopB, u = t < 0.5 ? t * 2 : 2 * t - 1;
          var p = span.getPoint(u), axis = span.getTangent(u);
          var w = V(0, 0, 1).cross(axis).cross(axis).normalize();
          w.applyAxisAngle(axis, s * (0.52 * cos(2 * PI * t) - 0.18 * sin(4 * PI * t)));
          var n = w.clone().cross(axis).multiplyScalar(s);
          p.y -= s * 0.048 * sin(PI * t);
          return [p, w.multiplyScalar(0.64 + 0.39 * sin(PI * t)), n, 0.68 + 0.34 * sin(PI * t)];
        }, 0.141);

        var tailA = curve([0.03,0.29,0.07],[0.2,0.375,0.37],[0.435,0.31,0.55],[0.452,0.28,0.69]);
        var tailB = curve([0.452,0.28,0.69],[0.49,0.255,0.85],[0.347,0.018,0.73],[0.555,-0.023,0.82]);
        ribbon(b, 20, function(t){
          var span = t < 0.5 ? tailA : tailB, u = t < 0.5 ? 2 * t : t * 2 - 1;
          var p = span.getPoint(u), axis = span.getTangent(u);
          var w = V(1, 0, 0).cross(axis).cross(axis).normalize();
          w.applyAxisAngle(axis, s * 0.3 * sin(2 * PI * t));
          var n = w.clone().cross(axis);
          return [p, w, n, 0.8 + 0.19 * cos(4 * PI * t)];
        }, 0.102);
      }
      ribbon(b, 20, function(t){
        var a = 2 * PI * t;
        return [V(0, 0.391 + 0.122 * cos(a), 0.076 + 0.145 * sin(a)), V(0.91 + 0.08 * sin(a), 0.15, 0), V(0, cos(a), sin(a))];
      }, 0.123);
    });

    // Heart sparks released when opening gift box
    var sparkTex = texture(96, 96, function(ctx){
      var glow = ctx.createRadialGradient(48, 48, 8, 48, 48, 48);
      glow.addColorStop(0, 'rgba(255,223,174,.65)');
      glow.addColorStop(0.58, 'rgba(255,161,76,.28)');
      glow.addColorStop(1, 'rgba(255,165,94,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 96, 96);
      ctx.beginPath();
      ctx.moveTo(48, 69);
      ctx.bezierCurveTo(45, 65, 18, 47, 28, 35);
      ctx.bezierCurveTo(34, 27, 43, 28, 48, 36);
      ctx.bezierCurveTo(53, 28, 62, 27, 68, 35);
      ctx.bezierCurveTo(78, 47, 51, 65, 48, 69);
      ctx.fillStyle = '#fffada';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#ffde99';
      ctx.stroke();
    });
    var sparkCount = 13;
    var sparks = new T.InstancedMesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({ map: sparkTex, transparent: true, depthWrite: false, toneMapped: false }),
      sparkCount
    );
    sparks.visible = sparks.frustumCulled = false;
    sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for(var spk = 0; spk < sparkCount; spk++) sparks.setColorAt(spk, ink(spk % 3 ? 0xfff2d0 : 0xff89ac));
    if(sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
    gift.add(sparks);
    var sparkObj = new T.Object3D();
    var messageAt = -Infinity, giftAt = -Infinity;

    function update(tNow){
      var m = tNow - messageAt;
      if(isFinite(m)){
        var openP = smooth(m / 0.57) * (1 - smooth((m - 4.2) / 0.65));
        var insP = smooth((m - 0.35) / 0.52) * (1 - smooth((m - 3.9) / 0.55));
        flap.rotation.x = -3.07 * openP;
        insert.position.y = 0.835 * insP;
        if(m >= 4.95){ messageAt = -Infinity; flap.rotation.x = 0; insert.position.y = 0; }
      }
      var age = tNow - giftAt;
      if(!isFinite(age)) return;
      var lift = smooth(age / 0.61) * (1 - smooth((age - 3.35) / 0.79));
      lid.position.set(lift * (0.86 + 0.06 * sin(3 * age)), 1.01 + lift * (1.16 + 0.084 * sin(4 * age)), -lift * 0.32);
      lid.rotation.set(-lift * 0.27, lift * 0.37, -lift * 0.53);
      sparks.visible = age > 0.13 && age < 3.91;
      if(sparks.visible){
        for(var i = 0; i < sparkCount; i++){
          var u = Math.max(0, Math.min(1, (age - 0.13 - (i % 7) * 0.166) / (2.25 + 0.046 * i)));
          var a = i * 2.4;
          sparkObj.position.set(cos(a) * (0.14 + 1.34 * u) - 0.68 * u + 0.21 * sin(a + 5 * u), 0.935 + (3.03 + 1.07 * cos(i * 3)) * Math.pow(u, 0.79), 0.32 + 0.24 * sin(a) + 0.63 * sin(u * PI));
          sparkObj.rotation.set(-0.18, 0.42 + 0.45 * sin(a + 6 * u), 0.28 * sin(5 * u - a));
          var alpha = smooth(u * 6) * (1 - smooth((u - 0.66) / 0.34));
          sparkObj.scale.setScalar(alpha * (0.45 + 0.112 * cos(4 * i)));
          sparkObj.updateMatrix();
          sparks.setMatrixAt(i, sparkObj.matrix);
        }
        sparks.instanceMatrix.needsUpdate = true;
      }
      if(age >= 4.15){ giftAt = -Infinity; lid.position.set(0, 1.01, 0); lid.rotation.set(0, 0, 0); }
    }
    return {
      update: update,
      openLetter: function(tNow){ messageAt = tNow; },
      openGift: function(tNow){ if(tNow - giftAt >= 4.15 || !isFinite(giftAt)) giftAt = tNow; }
    };
  }

  // ---- 6. FACETED RUBY HEART PENDANTS, HANGING LETTERS & FAIRY LIGHTS ----
  function createOrnaments(){
    var V = function(x, y, z){ return new T.Vector3(x, y, z); };
    var sin = Math.sin, cos = Math.cos, PI = Math.PI;
    var gems = [], notes = [], wire = [], lamps = [];
    var gold = new T.MeshStandardMaterial({ color: 0xffc170, metalness: 0.66, roughness: 0.24, emissive: 0x552500, envMap: envMapTex, envMapIntensity: 1.4 });
    var edge = [];
    for(var i = 0; i < 32; i++){
      var a = (2 * PI * i) / 32;
      edge.push(V(Math.pow(sin(a), 3), (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a) + 2) / 16, 0));
    }
    var gemGeo = new T.BufferGeometry(), xyz = [], rgb = [];
    function facet(a, b, c, color){
      var tint = linCol(color);
      var arr = [a, b, c];
      for(var k = 0; k < 3; k++){
        xyz.push(arr[k].x, arr[k].y, arr[k].z);
        rgb.push(tint.r, tint.g, tint.b);
      }
    }
    var tones = [0xffc5c4, 0xd9144f, 0xff6274, 0xff93a2, 0x91042e, 0xffd1b9, 0xca2555];
    for(var gi = 0; gi < 32; gi++){
      var gj = (gi + 1) % 32;
      var ring = function(id, s, z){
        var p = edge[id].clone().multiplyScalar(s);
        p.y += 0.09 * (1 - s); p.z = z; return p;
      };
      var sides = [-1, 1];
      for(var si = 0; si < 2; si++){
        var sd = sides[si];
        var pa = ring(gi, 1, 0), pb = ring(gj, 1, 0), pc = ring(gi, 0.73, 0.23 * sd), pd = ring(gj, 0.73, 0.23 * sd);
        var pe = ring(gi, 0.48, 0.34 * sd), pf = ring(gj, 0.48, 0.34 * sd);
        facet(pa, pb, pc, tones[gi % 7]);
        facet(pb, pc, pd, tones[(gi * 3 + 2) % 7]);
        facet(pc, pd, pe, tones[(gi * 3 + 4) % 7]);
        facet(pe, pf, pd, tones[(gi * 2 + 3) % 7]);
        facet(pe, pf, V(0, 0, 0.44 * sd), gi < 17 ? 0xd41851 : 0xf53965);
      }
    }
    gemGeo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    gemGeo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    gemGeo.computeVertexNormals();

    var gemstone = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.085, metalness: 0.31, envMap: envMapTex, envMapIntensity: 1.9 });
    var settings = batch([
      new T.TorusGeometry(0.13, 0.039, 6, 14).translate(0, 0.43, 0),
      new T.TubeGeometry(new T.CatmullRomCurve3(edge, true), 48, 0.026, 4, true)
    ]);
    var jewels = new T.InstancedMesh(gemGeo, gemstone, 4);
    var frames = new T.InstancedMesh(settings, gold, 4);
    scene.add(jewels, frames);

    var paper = texture(256, 170, function(ctx, w, h){
      ctx.fillStyle = '#edd1a9'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff0d3'; ctx.strokeStyle = '#ad6535'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(w / 2, 66); ctx.lineTo(w, h); ctx.closePath(); ctx.fill(); ctx.stroke();
    });
    var flapMap = texture(256, 170, function(ctx, w){
      ctx.fillStyle = '#fff9e7'; ctx.strokeStyle = '#b8784b'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w / 2, 103); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#bc2443'; ctx.beginPath(); ctx.arc(128, 96, 23, 0, PI * 2); ctx.fill();
      ctx.strokeStyle = '#efac68'; ctx.stroke();
    });
    var letterMesh = new T.InstancedMesh(new T.BoxGeometry(1, 0.66, 0.05), new T.MeshStandardMaterial({ map: paper, roughness: 0.74, envMapIntensity: 0.25 }), 2);
    var flaps = new T.InstancedMesh(new T.PlaneGeometry(1, 0.66).translate(0, -0.33, 0), new T.MeshStandardMaterial({ map: flapMap, alphaTest: 0.45, side: T.DoubleSide, roughness: 0.8, envMapIntensity: 0.25 }), 2);
    scene.add(letterMesh, flaps);

    var hinge = new T.Matrix4(), pickIdx = -1, openedAt = -99;
    function cord(points, r){ wire.push(new T.TubeGeometry(new T.CatmullRomCurve3(points), points.length * 3, r, 4)); }
    function pendant(x, y, z, bottom, s, isLetter){
      var p = V(x, bottom, z);
      cord([V(x, y, z - 0.09), V(x, bottom + s * (isLetter ? 0.3 : 0.53), z)], 0.009);
      (isLetter ? notes : gems).push({ p: p, s: s });
      lamps.push(V(x, y - 0.12, z), V(x, bottom + s * (isLetter ? 0.47 : 0.98), z));
    }
    pendant(-3.24, 4.62, 0.55, 3.21, 0.32, false);
    pendant(-1.12, 3.67, 0.46, 2.49, 0.253, false);
    pendant(1.78, 4.18, 0.96, 2.95, 0.33, false);
    pendant(3.62, 4.99, 0.54, 3.59, 0.255, false);
    pendant(-2.22, 4.07, 0.54, 3.02, 0.62, true);
    pendant(2.86, 4.53, 0.77, 3.29, 0.55, true);

    function garland(from, to, sag, n){
      var path = [];
      var fV = V(from[0], from[1], from[2]), tV = V(to[0], to[1], to[2]);
      for(var i = 0; i <= n; i++){
        var u = i / n, p = fV.clone().lerp(tV, u);
        p.y -= 4 * sag * u * (1 - u);
        p.z += sin(PI * u) * 0.24;
        path.push(p);
        if(i % 2 === 0) lamps.push(p);
      }
      cord(path, 0.012);
    }
    garland([-3.94,5.24,0.54],[-1.42,4.84,1.24],0.76,16);
    garland([-1.42,4.84,1.24],[1.74,5.14,1.13],1.17,20);
    garland([1.74,5.14,1.13],[3.92,5.49,0.53],0.65,16);
    garland([-2.82,4.56,0.63],[-0.28,3.22,0.66],0.45,18);
    garland([-0.28,3.22,0.66],[2.66,4.68,0.74],0.58,20);
    scene.add(new T.Mesh(batch(wire), gold));

    var glowTex = texture(96, 96, function(ctx, w, h){
      var g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
      var st = [[0,'#fffefa'],[0.109,'#fffad9'],[0.16,'#ffcf69dc'],[0.32,'#ffad3f66'],[0.7,'#ff87231c'],[1,'#ff802100']];
      for(var i = 0; i < st.length; i++) g.addColorStop(st[i][0], st[i][1]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
    var bulbs = new T.InstancedMesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({ map: glowTex, opacity: 0.87, transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
      lamps.length
    );
    scene.add(bulbs);

    var o = new T.Object3D();
    function update(tNow){
      for(var i = 0; i < gems.length; i++){
        var gm = gems[i];
        o.position.copy(gm.p);
        o.position.y += 0.054 * sin(tNow * 1.47 + i * 2.1);
        o.rotation.set(-0.13 + 0.13 * sin(i + tNow), 0.68 * sin(tNow * 0.94 + i * 3.73), 0.105 * cos(i * 2 + tNow * 1.4));
        o.scale.setScalar(gm.s);
        o.updateMatrix();
        jewels.setMatrixAt(i, o.matrix);
        frames.setMatrixAt(i, o.matrix);
      }
      for(var ni = 0; ni < notes.length; ni++){
        var nt = notes[ni];
        o.position.copy(nt.p);
        o.rotation.set(-0.18, 0.38 * sin(tNow * 1.42 + ni * 3.4), 0.13 * sin(ni * 3 + tNow * 0.9) + (ni ? -0.15 : 0.1));
        var elapsedN = tNow - openedAt;
        var lift = 0;
        if(pickIdx === ni && elapsedN < 4.5){
          lift = T.MathUtils.smoothstep(elapsedN, 0, 0.75) * (1 - T.MathUtils.smoothstep(elapsedN, 3.6, 4.4));
        }
        o.position.z += lift;
        o.position.y -= 0.15 * lift;
        o.scale.setScalar(nt.s * (1 + 0.58 * lift));
        o.updateMatrix();
        letterMesh.setMatrixAt(ni, o.matrix);
        hinge.makeRotationX(-3.05 * lift).setPosition(0, 0.33, 0.035);
        flaps.setMatrixAt(ni, hinge.premultiply(o.matrix));
      }
      o.rotation.set(0, 0, 0);
      for(var li = 0; li < lamps.length; li++){
        o.position.copy(lamps[li]);
        o.scale.setScalar(0.41 + 0.083 * sin(3.31 * li + tNow * 2.03));
        o.updateMatrix();
        bulbs.setMatrixAt(li, o.matrix);
      }
      jewels.instanceMatrix.needsUpdate = frames.instanceMatrix.needsUpdate = true;
      letterMesh.instanceMatrix.needsUpdate = flaps.instanceMatrix.needsUpdate = bulbs.instanceMatrix.needsUpdate = true;
    }
    update(0);
    return {
      update: update,
      notes: notes,
      openNote: function(tNow, idx){ pickIdx = idx; openedAt = tNow; }
    };
  }

  // ---- 7. BUTTERFLIES, DRIFTING ROSE PETALS & FIREFLIES ----
  function createWind(){
    var sin = Math.sin, cos = Math.cos, PI = Math.PI, exp = Math.exp, sqrt = Math.sqrt, tau = 2 * PI;
    var seed = 9742561;
    var random = function(lo, hi){ seed = (seed * 16807) % 2147483647; return lo + (hi - lo) * (seed / 2147483647); };
    var clamp = function(x, lo, hi){ if(lo === undefined) lo = 0; if(hi === undefined) hi = 1; return Math.max(lo, Math.min(hi, x)); };
    var V = function(x, y, z){ return new T.Vector3(x, y, z); };
    var pose = new T.Object3D();

    function geometry(positions, indices, colors, uv){
      var g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      if(colors) g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      if(uv) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    }
    function makeInst(name, geo, mat, count){
      var mesh = new T.InstancedMesh(geo, mat, count);
      mesh.name = name;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      scene.add(mesh);
      return mesh;
    }

    var lobes = [
      { start:[7,189], center:[79,229],
        outline:[[154,140,184,196],[196,216,175,234],[173,253,156,261],[144,280,131,276],[129,293,115,294],[106,314,89,297],[74,308,68,291],[50,296,43,277],[27,279,24,258],[18,236,7,199]],
        veins:[[96,188,183,212],[94,209,165,239],[94,232,141,264],[87,243,113,285],[56,243,82,294],[42,252,46,274]],
        spots:[[177,215,5],[160,244,6],[140,263,7],[114,281,6],[93,289,5],[70,284,5],[45,268,4]] },
      { start:[6,169], center:[107,141],
        outline:[[66,70,218,24],[252,12,240,49],[227,64,232,77],[215,91,218,105],[199,118,205,130],[189,137,186,152],[172,159,166,174],[151,177,146,192],[131,202,111,199],[57,190,6,194]],
        veins:[[103,72,224,44],[125,96,227,70],[130,122,213,96],[124,144,196,121],[113,141,184,150],[103,180,159,168],[88,178,131,190]],
        spots:[[226,39,5],[216,60,7],[205,88,6],[192,113,6],[178,138,5],[159,159,5],[136,180,4]] }
    ];
    function drawOutline(part, path){
      path.moveTo(part.start[0], part.start[1]);
      for(var i = 0; i < part.outline.length; i++){
        var sg = part.outline[i];
        path.quadraticCurveTo(sg[0], sg[1], sg[2], sg[3]);
      }
      path.closePath();
    }
    function scales(rose){
      return texture(512, 320, function(ctx){
        for(var side = 0; side < 2; side++){
          var part = lobes[side];
          ctx.save();
          ctx.translate(side * 256, 0);
          ctx.beginPath();
          drawOutline(part, ctx);
          var wash = ctx.createRadialGradient(0, 190, 4, 0, 190, side ? 284 : 186);
          var pal = rose ? ['#7f254e','#ed7491','#ffcad1','#fffcec','#fbb99b'] : ['#932b31','#f07133','#ffbc50','#fff5b2','#ff995c'];
          for(var pi = 0; pi < pal.length; pi++) wash.addColorStop(pi / 4, pal[pi]);
          ctx.fillStyle = wash; ctx.fill(); ctx.clip();
          ctx.strokeStyle = rose ? '#56213d' : '#492438';
          ctx.lineWidth = side ? 34 : 25; ctx.stroke();
          ctx.lineWidth = 3; ctx.globalAlpha = 0.76;
          for(var vi = 0; vi < part.veins.length; vi++){
            var vn = part.veins[vi];
            ctx.beginPath(); ctx.moveTo(8, 185); ctx.quadraticCurveTo(vn[0], vn[1], vn[2], vn[3]); ctx.stroke();
          }
          ctx.globalAlpha = 1;
          for(var si = 0; si < part.spots.length; si++){
            var sp = part.spots[si];
            ctx.fillStyle = '#fff3cf'; ctx.beginPath();
            ctx.ellipse(sp[0], sp[1], sp[2] * 0.7, sp[2], side ? 0.79 : -0.5, 0, tau); ctx.fill();
          }
          for(var k = 0; k < 420; k++){
            ctx.fillStyle = k % 3 ? '#ffffff36' : '#8d284a25';
            ctx.fillRect(random(0, 245), random(side ? 26 : 180, side ? 200 : 310), 1.8, 1);
          }
          ctx.restore();
        }
      });
    }
    function wingGeometry(){
      var xyz = [], uv = [], index = [], spokes = 48, rings = 5;
      for(var side = 0; side < 2; side++){
        var part = lobes[side];
        var path = new T.Path();
        drawOutline(part, path);
        var contour = path.getSpacedPoints(spokes);
        var cx = part.center[0], cy = part.center[1];
        var start = xyz.length / 3;
        for(var r = 0; r <= rings; r++){
          var cnt = r ? spokes : 1;
          for(var s = 0; s < cnt; s++){
            var px = cx + (contour[s].x - cx) * (r / rings);
            var py = cy + (contour[s].y - cy) * (r / rings);
            var x = px / 245, y = (183 - py) / 245;
            var z = (side ? 0.035 : -0.035) + 0.16 * x * x - 0.14 * y * y + 0.012 * x * sin(24 * Math.atan2(y, x));
            xyz.push(x, y, z);
            uv.push((px / 256 + side) / 2, 1 - py / 320);
            if(!r) continue;
            var ringStart = start + 1 + (r - 1) * spokes;
            var a = ringStart + s, b = ringStart + ((s + 1) % spokes);
            index.push(a, r === 1 ? start : a - spokes, b);
            if(r > 1) index.push(b, a - spokes, b - spokes);
          }
        }
      }
      return geometry(xyz, index, null, uv);
    }
    function bodyGeometry(){
      var xyz = [], rgb = [], index = [];
      function sweep(sections, steps){
        var start = xyz.length / 3;
        for(var j = 0; j < sections.length; j++){
          var sc = sections[j], c = linCol(sc[4]);
          for(var i = 0; i < steps; i++){
            var a = (i * tau) / steps;
            xyz.push(sc[0] + sc[3] * cos(a), sc[1], sc[2] + 0.89 * sc[3] * sin(a));
            rgb.push(c.r, c.g, c.b);
            if(j === 0) continue;
            var m = start + j * steps + i, n = start + j * steps + ((i + 1) % steps);
            index.push(m, n, m - steps, n, n - steps, m - steps);
          }
        }
      }
      var inkC = 0x431c34, bronze = 0xb06a3c;
      var prof = [[-0.35,0.002],[-0.31,0.021],[-0.27,0.019],[-0.24,0.026],[-0.2,0.022],[-0.15,0.032],[-0.11,0.026],[-0.07,0.04],[-0.025,0.034],[0.04,0.061],[0.1,0.052],[0.136,0.035],[0.167,0.049],[0.2,0.035],[0.213,0.001]];
      sweep(prof.map(function(pr, i){ return [0, pr[0], 0.02 - 0.27 * pr[0] * pr[0], pr[1], i % 2 ? inkC : bronze]; }), 8);
      var sgs = [-1, 1];
      for(var si = 0; si < 2; si++){
        var feeler = [];
        for(var fi = 0; fi <= 10; fi++){
          var f = fi / 10;
          feeler.push([sgs[si] * (0.023 + 0.142 * f * f), 0.191 + 0.26 * f - 0.06 * Math.pow(f, 4), 0.025 + 0.09 * f, fi === 9 ? 0.011 : 0.005, fi > 8 ? bronze : inkC]);
        }
        sweep(feeler, 4);
      }
      return geometry(xyz, index, rgb);
    }

    var bodies = makeInst('Butterflies', bodyGeometry(), new T.MeshPhongMaterial({ vertexColors: true, shininess: 14 }), 2);
    var rightW = wingGeometry(), leftW = rightW.clone().scale(-1, 1, 1);
    leftW.computeVertexNormals();
    var routes = [
      [[-3.3,3.1,1.6],[-3.8,4.1,1],[-3.3,5.8,0.2],[-2.7,5.2,1.9],[-1.6,3.83,2.2],[-0.65,3.48,2.6],[0.2,2.45,2.35],[-1.32,2.1,1.95],[-2.67,2.68,1.6],[-3.45,2.18,1.3]],
      [[3.48,4.72,1.45],[3.83,3.62,0.8],[3.13,2.66,1.5],[2.3,3.12,2.2],[1.06,2.51,2.3],[0.88,3.18,2.1],[2.36,4.35,1.97],[3.39,6.37,0.55],[2.87,6.85,0.24],[3.71,6.07,-0.2]]
    ];
    var butterflies = routes.map(function(points, i){
      var tex = scales(i === 1);
      var silkMat = new T.MeshPhongMaterial({
        map: tex, emissiveMap: tex, emissive: 0x979288, side: T.DoubleSide,
        shininess: 21, specular: 0x775444, opacity: 0.94, transparent: true, depthWrite: false, alphaTest: 0.22
      });
      var pair = new T.Group();
      pair.scale.setScalar(i ? 0.345 : 0.38);
      pair.add(new T.Mesh(leftW, silkMat), new T.Mesh(rightW, silkMat));
      scene.add(pair);
      var path = new T.CatmullRomCurve3(points.map(function(a){ return V(a[0], a[1], a[2]); }), true);
      var next = V(0, 0, 0);
      return function(tNow){
        var phase = tNow * (i ? 1.82 : 2.08) + 2.67 * i;
        var u = (tNow / (i ? 19 : 17) + 0.017 * (sin(phase) - sin(2.67 * i))) % 1;
        if(u < 0) u += 1;
        path.getPointAt(u, pair.position);
        path.getPointAt((u + 0.012) % 1, next);
        var dir = next.sub(pair.position).normalize();
        pair.position.y += 0.086 * sin(phase * 2.31) + 0.026 * sin(phase * 5);
        pair.rotation.set(-0.18 + 0.21 * sin(phase), -0.31 * dir.z + 0.17 * cos(phase), -0.81 * dir.x + 0.08 * cos(phase * 2.1), 'ZXY');
        var flutter = tNow * (i ? 23.6 : 26.2) + 2 * sin(phase * 1.6);
        var glide = clamp((sin(phase * 1.42) - 0.58) / 0.42);
        var ang = 0.41 + (0.86 - glide * 0.67) * sin(flutter);
        pair.children[0].rotation.y = ang;
        pair.children[1].rotation.y = -ang;
        pair.updateMatrix();
        bodies.setMatrixAt(i, pair.matrix);
      };
    });

    function petalGeometry(){
      var xyz = [], rgb = [], index = [];
      for(var j = 0; j <= 7; j++){
        var v = j / 7, width = (0.48 + v * 0.12) * Math.pow(sin(0.08 + v * 2.78), 0.65);
        for(var i = 0; i <= 6; i++){
          var u = i / 3 - 1;
          xyz.push(u * width + 0.11 * v * v, (v - 0.5) * 1.25 + 0.11 * u * u * Math.pow(v, 3), 0.17 * u * u - 0.34 * Math.pow(v - 0.45, 2) + 0.15 * u * v * v);
          rgb.push(0.66 + 0.34 * v, 0.18 + 0.8 * v, 0.38 + 0.6 * v);
          if(j && i){
            var k = j * 7 + i;
            index.push(k - 8, k - 7, k, k - 8, k, k - 1);
          }
        }
      }
      return geometry(xyz, index, rgb);
    }

    var petalsMesh = makeInst('Rose petals', petalGeometry(), new T.MeshPhongMaterial({ side: T.DoubleSide, vertexColors: true, emissive: 0x501026, shininess: 12 }), 25);
    var pColors = [0xff92a9, 0xffbdc9, 0xf16b88, 0xffe2d8, 0xf598a6];
    function release(p, first){
      var z = p.layer === 0 ? random(-2.4, -0.5) : p.layer === 1 ? random(1.3, 3) : random(4.25, 6);
      var scale = 1 - z / 17;
      p.x = random(-4.4, 4.4) * scale;
      var start = random(5.6, 7.95) - 0.45 * Math.abs(p.x);
      p.y = first ? random(0.25, start) : start;
      p.age = first ? 1 : 0;
      p.z = z; p.vx = p.vy = p.spin = 0;
      p.phase = random(0, tau);
      p.speed = random(0.42, 0.79);
      p.width = random(0.085, 0.165);
    }
    var drift = [];
    for(var pi = 0; pi < petalsMesh.count; pi++){
      var pp = { layer: pi < 7 ? 0 : pi < 20 ? 1 : 2 };
      release(pp, true);
      petalsMesh.setColorAt(pi, linCol(pColors[pi % pColors.length]));
      drift.push(pp);
    }
    if(petalsMesh.instanceColor) petalsMesh.instanceColor.needsUpdate = true;

    function gust(x, y, dx, dy){
      var d2 = dx * dx + dy * dy;
      if(d2 < 0.000001) return;
      for(var i = 0; i < drift.length; i++){
        var p = drift[i], depth = 1 - p.z / 17;
        var px = p.x / depth - x, py = 6.2 + (p.y - 6.2) / depth - y;
        var along = clamp(-(px * dx + py * dy) / d2);
        var ox = px + along * dx, oy = py + along * dy;
        var falloff = exp(-0.13 * (ox * ox + oy * oy));
        var force = (falloff * (1.5 + 0.16 * p.z)) / Math.max(1, sqrt(d2) / 3);
        p.vx = clamp(p.vx + dx * force, -5.5, 5.5);
        p.vy = clamp(p.vy + (dy + 0.37 * Math.abs(dx)) * force, -3.5, 3.5);
        p.spin = clamp(p.spin + force * (dx - dy * 0.5) * 1.8, -8, 8);
      }
    }

    var glowTex = texture(64, 64, function(ctx){
      var gr = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, '#fffce8');
      gr.addColorStop(0.17, '#ffeda5eb');
      gr.addColorStop(0.32, '#ffac543d');
      gr.addColorStop(1, '#ff994400');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, 64, 64);
    });
    var lightsMesh = makeInst('Fireflies', new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: glowTex, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.85 }), 14);
    var fireflies = [];
    for(var fi = 0; fi < lightsMesh.count; fi++){
      fireflies.push({ x: random(-4.1, 4.1), y: random(0.65, 4.33), z: random(-0.4, 3.1), speed: random(0.37, 0.74), phase: random(0, tau), width: random(0.15, 0.3) });
    }

    function update(tNow, dt, showPetals){
      dt = clamp(dt || 0, 0, 0.1);
      for(var b = 0; b < butterflies.length; b++) butterflies[b](tNow);
      bodies.instanceMatrix.needsUpdate = true;

      petalsMesh.visible = showPetals;
      if(showPetals){
        var damping = exp(-dt * 1.86);
        for(var i = 0; i < petalsMesh.count; i++){
          var p = drift[i], f = tNow * (1.22 + p.speed) + p.phase;
          p.age += dt;
          p.x += dt * (p.vx + 0.31 * cos(f) + 0.11 * sin(0.51 * tNow + p.z));
          p.y += dt * (p.vy - p.speed + 0.17 * sin(f * 1.46));
          p.vx *= damping; p.vy *= damping; p.spin *= damping;
          p.phase += dt * p.spin;
          if(p.y < 0 || Math.abs(p.x) > 5.55 * (1 - p.z / 17)) release(p, false);
          pose.position.set(p.x, p.y, p.z + 0.21 * sin(f));
          pose.rotation.set(f * 0.94, sin(f * 1.14) * 1.32, f * 0.74);
          pose.scale.setScalar(p.width * clamp(Math.min(p.y, p.age) * 3.4));
          pose.updateMatrix();
          petalsMesh.setMatrixAt(i, pose.matrix);
        }
        petalsMesh.instanceMatrix.needsUpdate = true;
      }

      pose.rotation.set(0, 0, 0);
      for(var j = 0; j < lightsMesh.count; j++){
        var fl = fireflies[j], f2 = tNow * fl.speed + fl.phase;
        pose.position.set(fl.x + 0.28 * sin(f2), fl.y + 0.24 * sin(1.62 * f2), fl.z + 0.16 * cos(f2));
        pose.scale.setScalar(fl.width * (0.62 + 0.38 * sin(f2 * 3.63)));
        pose.updateMatrix();
        lightsMesh.setMatrixAt(j, pose.matrix);
      }
      lightsMesh.instanceMatrix.needsUpdate = true;
    }
    update(0, 0, CFG.petals);
    return { update: update, gust: gust };
  }

  // ---- MOUNT SCENE ----
  createGround();
  var tree = createTree();
  var roses = createRoses();
  var props = createProps();
  var ornaments = createOrnaments();
  var wind = createWind();

  // Golden flower-bloom aura sprite
  var auraTex = texture(128, 128, function(c, w, h){
    var g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#ffffbcff');
    g.addColorStop(0.15, '#ffe7aeaa');
    g.addColorStop(0.39, '#ff937568');
    g.addColorStop(1, '#ff5e3100');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
  var aura = new T.Sprite(new T.SpriteMaterial({ map: auraTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
  aura.visible = false;
  scene.add(aura);

  var isDark = !!CFG.isDark;
  var animOn = !!CFG.anim;
  var petalsOn = !!CFG.petals;
  var quality = CFG.quality !== undefined ? CFG.quality : 1;
  var paused = false;
  var wishes = Array.isArray(CFG.wishes) && CFG.wishes.length ? CFG.wishes : ['Chúc bạn một mùa Valentine dịu dàng và trọn vẹn.'];
  var wishIdx = 0;

  var t = 0, lastMs = 0, rafId = 0;
  var yaw = 0, targetYaw = 0, orbitDeadline = 0, orbitBase = 0, prevDnx = 0;
  var flowerTime = -5, flowerAt = new T.Vector3(0, 4.5, 1.4);
  var layout = { w: 390, h: 460, p: 38, x: 195, y: 240, light: !isDark };
  var skyKey = '';

  function applyThemeLighting(){
    var light = !isDark;
    skyLight.color.set(light ? 0xfff4ea : 0xebe1ff);
    skyLight.groundColor.set(light ? 0xf7b897 : 0xaa627a);
    skyLight.intensity = light ? 1.05 : 0.78;
    keyLight.color.set(light ? 0xfff3eb : 0xffe5cb);
    keyLight.intensity = light ? 1.32 : 1.08;
    rimLight.color.set(light ? 0xffdbba : 0xffbbb0);
    rimLight.intensity = light ? 1.15 : 1.32;
    fillLight.intensity = light ? 1.18 : 2.15;
    renderer.toneMappingExposure = light ? 1.08 : 1.06;
  }

  function resize(){
    var w = host.clientWidth || window.innerWidth || 390;
    var h = host.clientHeight || window.innerHeight || 460;
    var light = !isDark;
    // Frame the enchanted cherry-blossom tree, hanging gems, roses, love letter & velvet gift
    // cleanly below the top greeting area so the whole heart-shaped canopy fits inside the viewport.
    var p = Math.min(w / 10.6, h / 11.4);
    var x = w * 0.5;
    var y = h * 0.56;
    layout = { w: w, h: h, p: p, x: x, y: y, light: light };
    var dprCap = quality === 0 ? 0.95 : quality === 1 ? 1.3 : 1.75;
    var px = Math.min(window.devicePixelRatio || 1, dprCap);
    renderer.setPixelRatio(px);
    renderer.setSize(w, h, false);
    // Compute projection matrix once on resize (instead of every animation frame)
    var depth = Math.hypot(17, 2.45);
    cam.aspect = w / Math.max(1, h);
    cam.fov = (2 * Math.atan(h / (2 * depth * p)) * 180) / Math.PI;
    cam.setViewOffset(w, h, w / 2 - x, h / 2 - y, w, h);
    cam.updateProjectionMatrix();
    applyThemeLighting();
    var ck = [w, h, Math.round(p * 10), light ? 1 : 0].join('/');
    if(ck !== skyKey){
      skyKey = ck;
      paintValley(skyCanvas, layout);
    }
    draw(0);
  }

  function draw(dt){
    yaw += (targetYaw - yaw) * (1 - Math.exp(-dt * 6.2));
    if(t > orbitDeadline) targetYaw *= Math.exp(-dt * 1.15);

    var targetY = 3.55, height = 2.45;
    cam.position.set(17 * Math.sin(yaw), targetY + height, 17 * Math.cos(yaw));
    cam.lookAt(0, targetY, 0);
    cam.updateMatrixWorld();

    tree.update(t);
    roses.update(t);
    props.update(t);
    ornaments.update(t);
    wind.update(t, dt, petalsOn);

    var age = t - flowerTime;
    aura.visible = age >= 0 && age < 2.56;
    if(aura.visible){
      aura.position.copy(flowerAt);
      aura.position.z += 0.45;
      aura.material.opacity = Math.sin((Math.PI * age) / 2.56) * 0.85;
      aura.scale.setScalar(1.5 + age * 0.37);
    }
    renderer.render(scene, cam);
  }

  function loop(now){
    if(paused){ rafId = 0; lastMs = 0; return; }
    var elapsed = lastMs ? (now - lastMs) / 1000 : 0.016;
    var dt = Math.min(0.05, Math.max(0, elapsed));
    lastMs = now;
    if(animOn) t += dt;
    draw(animOn ? dt : 0);
    rafId = requestAnimationFrame(loop);
  }

  function startLoop(){
    if(!rafId && !paused){
      lastMs = 0;
      rafId = requestAnimationFrame(loop);
    }
  }

  function nextWish(custom){
    var text = custom && custom.length ? custom : wishes[wishIdx++ % wishes.length];
    post({ type: 'wish', text: text, duration: 4200 });
  }

  var pickTargets = [
    ['letter', new T.Vector3(-1.75, 0.72, 1.82), 1.15, 0.92],
    ['gift', new T.Vector3(1.68, 0.91, 1.2), 1.15, 1.15],
    ['note0', ornaments.notes[0].p, 0.56, 0.52],
    ['note1', ornaments.notes[1].p, 0.56, 0.52]
  ];

  function pickAt(nx, ny){
    var w = layout.w, h = layout.h, p = layout.p;
    var sx = nx * w, sy = ny * h;
    for(var i = 0; i < pickTargets.length; i++){
      var item = pickTargets[i];
      var q = item[1].clone().project(cam);
      if(Math.abs(((q.x + 1) * w) / 2 - sx) < Math.max(28, item[2] * p) &&
         Math.abs(((1 - q.y) * h) / 2 - sy) < Math.max(28, item[3] * p)){
        var kind = item[0];
        if(kind === 'gift'){
          props.openGift(t);
          nextWish();
          post({ type: 'interact', target: 'gift' });
          return;
        }
        if(kind === 'letter'){
          props.openLetter(t);
          nextWish();
          post({ type: 'interact', target: 'man' });
          return;
        }
        if(kind === 'note0' || kind === 'note1'){
          ornaments.openNote(t, kind === 'note0' ? 0 : 1);
          nextWish();
          post({ type: 'interact', target: 'star' });
          return;
        }
      }
    }
    // Tapping anywhere on the enchanted cherry tree triggers a petal breeze & gentle wish
    wind.gust((nx - 0.5) * 6, 4.6 - ny * 4, (nx > 0.5 ? -1 : 1) * 2.4, 0.6);
    nextWish();
    post({ type: 'interact', target: 'tree' });
  }

  window.__LG3D = {
    setTheme: function(dark){
      isDark = !!dark;
      resize();
    },
    setAnim: function(v){
      animOn = !!v;
      if(!animOn) draw(0);
    },
    setSnow: function(v){
      petalsOn = !!v;
      draw(0);
    },
    setQuality: function(q){
      quality = q;
      resize();
    },
    setPaused: function(p){
      paused = !!p;
      if(!paused) startLoop();
    },
    setWishes: function(arr){
      if(Array.isArray(arr) && arr.length) wishes = arr;
    },
    setScrollY: function(){},
    pickAt: pickAt,
    orbitStart: function(){
      orbitBase = targetYaw;
      prevDnx = 0;
      orbitDeadline = t + 2.4;
    },
    orbitMove: function(dnx){
      var step = dnx - prevDnx;
      prevDnx = dnx;
      targetYaw = T.MathUtils.clamp(orbitBase - dnx * 1.15, -0.38, 0.38);
      orbitDeadline = t + 2.0;
      if(Math.abs(step) > 0.002) wind.gust(0, 4.2, step * 18, 0.25);
    },
    orbitEnd: function(){
      orbitDeadline = t + 1.4;
    },
    replayEntrance: function(){
      roses.replay(t);
      wind.gust(0, 4.5, 2.8, 0.5);
    },
    gust: function(){
      wind.gust(-1.2, 4.6, 4.2, 0.7);
      setTimeout(function(){ wind.gust(1.2, 4.1, -3.5, 0.4); }, 320);
    },
    addBauble: function(hexNum){
      flowerAt = tree.record(t, hexNum);
      flowerTime = t;
      wind.gust(flowerAt.x, flowerAt.y, 1.8, 0.5);
    },
    addGift: function(){
      props.openGift(t);
      nextWish();
    },
    tapStar: function(){
      props.openLetter(t);
      ornaments.openNote(t, 0);
      nextWish();
    },
    celebrate: function(msg){
      props.openGift(t);
      flowerAt = tree.record(t, 0xff9ea9);
      flowerTime = t;
      wind.gust(0, 4.4, 3.6, 0.8);
      nextWish(msg);
    }
  };

  window.addEventListener('resize', resize);
  resize();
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
