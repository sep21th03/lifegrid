import { THREE_MIN_JS } from './threeSource';
import { WINTER_SCENE_SOURCE } from './winterSceneSource';

export interface WinterSceneOptions {
  isDark: boolean;
  anim: boolean;
  snow: boolean;
  quality: 0 | 1 | 2;
  autoQuality?: boolean;
  fullScreen?: boolean;
  wishes: string[];
}

export function winterScene(config: WinterSceneOptions) {
  const browser = globalThis as any;
  const T = browser.THREE;
  const canvas = browser.document.getElementById('cv');
  const host = browser.document.getElementById('cvw');
  const post = (value: object) => {
    try {
      browser.ReactNativeWebView?.postMessage(JSON.stringify(value));
    } catch {}
  };
  if (!T || !canvas || !host) {
    post({ type: 'webglError', reason: 'winter-scene-unavailable' });
    return;
  }

  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const smooth = (a: number, b: number, v: number) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  let seed = 260218;
  const rand = (a = 0, b = 1) => {
    seed = (seed * 16807) % 2147483647;
    return a + (seed / 2147483647) * (b - a);
  };
  const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  const LAKE = { cx: 0, cz: -2, ax: 11, az: 24 };
  const lakeCenterX = (z: number) => -2.6 * smooth(-6, -28, z);
  function hash3(x: number, y: number, z: number) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }
  function noise3(x: number, y: number, z: number) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = x - xi, yf = y - yi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    return lerp(
      lerp(lerp(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), u), lerp(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), u), v),
      lerp(lerp(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), u), lerp(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), u), v),
      w,
    );
  }
  const fbm = (x: number, y: number, z: number, octaves = 3) => {
    let sum = 0, amp = 0.5, freq = 1;
    for (let i = 0; i < octaves; i++) {
      sum += amp * noise3(x * freq, y * freq, z * freq);
      amp *= 0.5;
      freq *= 2.03;
    }
    return sum;
  };
  function lakeS(x: number, z: number) {
    const cx = lakeCenterX(z), k = 1 - 0.34 * smooth(-8, -30, z);
    const u = (x - cx) / (LAKE.ax * k), v = (z - LAKE.cz) / LAKE.az;
    const edge = Math.sqrt(u * u + v * v);
    const wobble = (fbm(x * 0.12 + 4.1, 1.7, z * 0.12) - 0.5) * 0.55 + 0.07 * Math.sin(z * 0.33 + 1.2);
    return (1 - edge + wobble * 0.4) * 7.6;
  }
  function lakeEdgeX(z: number, side: number) {
    const center = lakeCenterX(z);
    let low = 0, high = 32;
    for (let i = 0; i < 18; i++) {
      const mid = (low + high) * 0.5;
      if (lakeS(center + side * mid, z) > 0) low = mid;
      else high = mid;
    }
    return center + side * low;
  }
  function lakeSurfaceGeometry(y: number, rings = 34, segments = 144) {
    const positions: number[] = [], indices: number[] = [], edge = new Float32Array(segments);
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * Math.PI * 2, dx = Math.cos(angle), dz = Math.sin(angle);
      let low = 0, high = 38;
      for (let n = 0; n < 18; n++) {
        const mid = (low + high) * 0.5;
        if (lakeS(LAKE.cx + dx * mid, LAKE.cz + dz * mid) > 0) low = mid;
        else high = mid;
      }
      edge[i] = low;
    }
    for (let r = 0; r <= rings; r++) {
      const t = r / rings;
      for (let i = 0; i < segments; i++) {
        const angle = (i / segments) * Math.PI * 2, distance = edge[i] * t;
        const x = LAKE.cx + Math.cos(angle) * distance, z = LAKE.cz + Math.sin(angle) * distance;
        positions.push(x, y + Math.sin(z * 0.22 + x * 0.4) * 0.009, z);
      }
    }
    for (let r = 0; r < rings; r++) for (let i = 0; i < segments; i++) {
      const next = (i + 1) % segments, a = r * segments + i, b = (r + 1) * segments + i;
      indices.push(a, r * segments + next, b, r * segments + next, (r + 1) * segments + next, b);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(44, 390 / 844, 0.5, 500);
  const cameraPosition = V(0, 12.5, 29), cameraTarget = V(0, 0, -7);
  camera.position.copy(cameraPosition);
  camera.lookAt(cameraTarget);
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(browser.devicePixelRatio || 1, [1, 1.08, 1.28][config.quality]));
  renderer.setSize(host.clientWidth || browser.innerWidth, host.clientHeight || browser.innerHeight, false);
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const hemi = new T.HemisphereLight(0xeaf5ff, 0x66869a, 1.35); scene.add(hemi);
  const sun = new T.DirectionalLight(0xffedcf, 1.75); sun.position.set(-16, 26, 19); scene.add(sun);
  const fill = new T.DirectionalLight(0xa6d7f0, 0.66); fill.position.set(15, 11, -25); scene.add(fill);
  const ambient = new T.PointLight(0xb5eaff, 0.35, 75); ambient.position.set(0, 8, -16); scene.add(ambient);
  scene.fog = new T.FogExp2(0xcfe3f2, 0.009);

  const skyUniforms = { uNight: { value: 0 }, uT: { value: 0 } };
  const sky = new T.Mesh(new T.SphereGeometry(220, 32, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: skyUniforms,
    vertexShader: 'varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `varying vec3 vDir;uniform float uNight,uT;float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}void main(){float y=clamp(vDir.y*.5+.5,0.,1.);vec3 day=mix(vec3(.82,.91,.98),vec3(.30,.58,.79),smoothstep(.15,.95,y));day=mix(day,vec3(.94,.91,.85),pow(1.-y,8.)*.48);float stars=smoothstep(.997,.9994,n(vDir*430.))*smoothstep(.12,.45,y);vec3 night=mix(vec3(.035,.07,.15),vec3(.10,.18,.34),smoothstep(.03,.9,y));night+=stars*vec3(.60,.78,1.);gl_FragColor=vec4(mix(day,night,uNight),1.);}`,
  }));
  scene.add(sky);
  const auroraUniforms = { uT: { value: 0 }, uNight: { value: 0 } };
  const aurora = new T.Mesh(new T.PlaneGeometry(150, 54), new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: auroraUniforms,
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `varying vec2 vUv;uniform float uT,uNight;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}void main(){float x=vUv.x;float wave=.48+.11*sin(x*8.+uT*.22)+.045*sin(x*17.-uT*.31);float turbulence=noise(vec2(x*12.,uT*.08));float curtain=exp(-pow((vUv.y-wave-(turbulence-.5)*.11)*8.,2.));float veil=exp(-pow((vUv.y-wave-.13)*5.,2.));float alpha=(curtain*.5+veil*.16)*(.55+.45*noise(vec2(x*18.,uT*.12)))*uNight;vec3 c=mix(vec3(.29,.83,.68),vec3(.61,.49,.89),smoothstep(.2,.82,x));gl_FragColor=vec4(c,alpha);}`,
  }));
  aurora.position.set(0, 34, -104); scene.add(aurora);
  const clouds = new T.Group(); scene.add(clouds);
  for (let i = 0; i < 7; i++) {
    const cloud = new T.Mesh(new T.SphereGeometry(1, 10, 7), new T.MeshBasicMaterial({ color: 0xf6fbff, transparent: true, opacity: 0.09, depthWrite: false, fog: false }));
    cloud.position.set(rand(-45, 45), rand(28, 47), rand(-86, -48));
    cloud.scale.set(rand(7, 17), rand(1.1, 2.8), rand(1.4, 3.1));
    clouds.add(cloud);
  }

  const snowMaterial = new T.MeshStandardMaterial({ color: 0xf1f6fa, roughness: 0.93, vertexColors: true, side: T.DoubleSide });
  function makeBank(side: number) {
    const nx = 28, nz = 94, positions: number[] = [], colors: number[] = [], indices: number[] = [];
    for (let j = 0; j <= nz; j++) {
      const z = lerp(-38, 31, j / nz), edge = lakeEdgeX(z, side);
      for (let i = 0; i <= nx; i++) {
        const d = lerp(0.03, 23, i / nx), x = edge + side * d;
        const ridge = Math.sin(z * 0.11 + i * 0.28) * 0.22 + Math.sin(z * 0.043 + i) * 0.3;
        positions.push(x, 0.02 + Math.min(d, 9) * 0.13 + ridge * smooth(0.3, 5, d), z);
        const glint = 0.92 + 0.06 * Math.sin(x * 0.57 + z * 0.33) + rand(-0.025, 0.025);
        colors.push(0.77 * glint, 0.87 * glint, 0.96 * glint);
      }
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + nx + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    const bank = new T.Mesh(geometry, snowMaterial); bank.receiveShadow = true; scene.add(bank);
  }
  makeBank(-1); makeBank(1);

  function makeMountain(seedOffset: number, x: number, z: number, width: number, height: number) {
    const geometry = new T.IcosahedronGeometry(1, 4), p = geometry.attributes.position, colors: number[] = [];
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const n = Math.sin((vx + seedOffset) * 7.1) * Math.cos(vz * 6.2) * 0.075;
      const h = Math.max(-0.1, vy + n);
      p.setXYZ(i, vx * width * 0.5, h * height, vz * width * 0.26);
      const snow = smooth(0.37, 0.82, h + n * 0.55), shade = 0.85 + 0.15 * Math.sin(vx * 11 + seedOffset);
      const c = new T.Color(0x526e89).lerp(new T.Color(0xf1f6fa), snow);
      colors.push(c.r * shade, c.g * shade, c.b * shade);
    }
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3)); geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
    mesh.position.set(x, height * 0.32, z); mesh.scale.y = 0.8; scene.add(mesh);
  }
  const mountainDefs: [number, number, number, number][] = [[-31,-67,35,18],[-13,-72,29,14],[8,-76,39,20],[31,-69,35,17],[49,-82,28,14]];
  mountainDefs.forEach((m, i) => makeMountain(i * 0.71, m[0], m[1], m[2], m[3]));

  function tubeGeometry(points: number[][], radius: number, topOnly = false) {
    const curve = new T.CatmullRomCurve3(points.map(p => V(p[0], p[1], p[2])));
    const steps = 7, radial = topOnly ? 5 : 6, verts: number[] = [], indices: number[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, center = curve.getPointAt(t), tangent = curve.getTangentAt(t).normalize();
      let up = V(0, 1, 0).addScaledVector(tangent, -tangent.y).normalize();
      if (up.lengthSq() < 0.001) up.set(1, 0, 0);
      const side = tangent.clone().cross(up).normalize(), r = Math.max(0.003, radius * Math.pow(1 - t, 0.78));
      for (let j = 0; j <= radial; j++) {
        const a = topOnly ? lerp(-1.06, 1.06, j / radial) : (j / radial) * Math.PI * 2;
        const direction = up.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a));
        verts.push(center.x + direction.x * r, center.y + direction.y * r + (topOnly ? 0.009 : 0), center.z + direction.z * r);
      }
    }
    for (let i = 0; i < steps; i++) for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j, b = a + radial + 1;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(verts, 3)); geometry.setIndex(indices); geometry.computeVertexNormals();
    return geometry;
  }
  function mergeGeometries(geometries: any[]) {
    const positions: number[] = [], normals: number[] = [], indices: number[] = [];
    let offset = 0;
    geometries.forEach(geometry => {
      const p = geometry.attributes.position, n = geometry.attributes.normal;
      for (let i = 0; i < p.count; i++) positions.push(p.getX(i), p.getY(i), p.getZ(i)), normals.push(n.getX(i), n.getY(i), n.getZ(i));
      const ix = geometry.index;
      for (let i = 0; i < ix.count; i++) indices.push(ix.getX(i) + offset);
      offset += p.count;
    });
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3)); geometry.setIndex(indices);
    return geometry;
  }
  const barkMat = new T.MeshStandardMaterial({ color: 0x554d49, roughness: 0.95 });
  const boughMat = new T.MeshStandardMaterial({ color: 0x193e36, roughness: 0.88, vertexColors: true });
  const driftSnow = new T.MeshStandardMaterial({ color: 0xf1f6fa, roughness: 0.84 });
  const sprigGeo = new T.ConeGeometry(0.22, 0.82, 7, 3), snowClumpGeo = new T.IcosahedronGeometry(1, 1);
  const treeHits: any[] = [], trees: any[] = [];
  function addSpruce(x: number, z: number, height: number, scale = 1, detailed = true) {
    const root = new T.Group(); root.position.set(x, -0.22, z); root.scale.setScalar(scale); scene.add(root);
    const h = height, trunk = new T.Mesh(new T.CylinderGeometry(0.13, 0.33, h * 0.84, 9), barkMat);
    trunk.position.y = h * 0.42; root.add(trunk);
    const greenGeos: any[] = [], whiteGeos: any[] = [], sprigs: any[] = [], snowClumps: any[] = [];
    const levels = detailed ? 9 : 6, radialCount = detailed ? 9 : 7;
    for (let tier = 0; tier < levels; tier++) {
      const f = tier / (levels - 1), y = h * (0.16 + f * 0.75);
      const radius = h * (0.5 * Math.pow(1 - f, 0.88) + 0.025), count = radialCount + (tier % 2);
      for (let k = 0; k < count; k++) {
        const angle = (k / count) * Math.PI * 2 + tier * 0.53 + rand(-0.12, 0.12);
        const length = radius * rand(0.82, 1.08), dx = Math.cos(angle), dz = Math.sin(angle), droop = length * rand(0.12, 0.22);
        const path = [[0,y,0],[dx*length*0.48,y-droop*0.65,dz*length*0.48],[dx*length*0.82,y-droop*0.9,dz*length*0.82],[dx*length,y-droop*0.55,dz*length]];
        greenGeos.push(tubeGeometry(path, h * (0.014 - f * 0.008)));
        whiteGeos.push(tubeGeometry(path, h * (0.019 - f * 0.009), true));
        const twigCount = detailed ? 4 : 2;
        for (let twig = 0; twig < twigCount; twig++) {
          const t = 0.32 + (twig / Math.max(1, twigCount - 1)) * 0.54;
          const bx = dx * length * t, bz = dz * length * t, by = y - droop * t;
          const side = (twig % 2 ? 1 : -1) * (0.16 + rand(0, 0.08));
          const tx = dx * 0.72 - dz * side, tz = dz * 0.72 + dx * side, branchLen = length * (0.34 - twig * 0.035);
          const twigPath = [[bx,by,bz],[bx+tx*branchLen*0.56,by-branchLen*0.08,bz+tz*branchLen*0.56],[bx+tx*branchLen,by+branchLen*0.025,bz+tz*branchLen]];
          greenGeos.push(tubeGeometry(twigPath, h * (0.009 - f * 0.004)));
          whiteGeos.push(tubeGeometry(twigPath, h * (0.012 - f * 0.005), true));
          const direction = V(tx + dx * 0.34, 0.35 + rand(0, 0.18), tz + dz * 0.34).normalize();
          const rotation = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), direction), samples = detailed ? 5 : 4;
          for (let n = 0; n < samples; n++) {
            const u = 0.16 + (n / (samples - 1)) * 0.8;
            const pos = V(bx + tx * branchLen * u, by - branchLen * 0.03 * u, bz + tz * branchLen * u);
            const size = (1 - f * 0.28) * rand(0.84, 1.16);
            sprigs.push(new T.Matrix4().compose(pos, rotation, V(size, size, size)));
            if (rand() < 0.72) {
              const cap = pos.clone().add(V(0, 0.09 + rand(0, 0.035), 0)), capScale = rand(0.18, 0.31) * (1 - f * 0.18);
              snowClumps.push(new T.Matrix4().compose(cap, rotation, V(capScale * 1.45, capScale * 0.42, capScale * 0.82)));
            }
          }
          if (twig < (detailed ? 2 : 1)) {
            const split = 0.42 + rand(-0.08, 0.08), ax = bx + tx * branchLen * split;
            const ay = by - branchLen * 0.03 * split, az = bz + tz * branchLen * split;
            const splay = (twig % 2 ? 1 : -1) * (0.3 + rand(0, 0.12));
            const sx = tx * 0.72 - tz * splay, sz = tz * 0.72 + tx * splay, childLen = branchLen * rand(0.34, 0.46);
            const childPath = [[ax,ay,az],[ax+sx*childLen*0.52,ay+childLen*0.035,az+sz*childLen*0.52],[ax+sx*childLen,ay+childLen*0.025,az+sz*childLen]];
            greenGeos.push(tubeGeometry(childPath, h * (0.0058 - f * 0.0024)));
            whiteGeos.push(tubeGeometry(childPath, h * (0.008 - f * 0.003), true));
            const childDirection = V(sx + tx * 0.28, 0.42 + rand(0, 0.16), sz + tz * 0.28).normalize();
            const childRotation = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), childDirection);
            const childSamples = detailed ? 3 : 2;
            for (let n = 0; n < childSamples; n++) {
              const u = 0.16 + (n / Math.max(1, childSamples - 1)) * 0.7;
              const childPos = V(ax + sx * childLen * u, ay + childLen * 0.025 * u, az + sz * childLen * u);
              const childSize = (1 - f * 0.25) * rand(0.58, 0.78);
              sprigs.push(new T.Matrix4().compose(childPos, childRotation, V(childSize, childSize, childSize)));
              if (rand() < 0.76) {
                const cap = childPos.clone().add(V(0, 0.065 + rand(0, 0.025), 0)), capScale = rand(0.13, 0.22) * (1 - f * 0.16);
                snowClumps.push(new T.Matrix4().compose(cap, childRotation, V(capScale * 1.5, capScale * 0.38, capScale * 0.78)));
              }
            }
          }
        }
      }
    }
    const branches = new T.Mesh(mergeGeometries(greenGeos), boughMat); root.add(branches);
    const snow = new T.Mesh(mergeGeometries(whiteGeos), driftSnow); root.add(snow);
    const needleMesh = new T.InstancedMesh(sprigGeo, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }), sprigs.length);
    const needleColor = new T.Color();
    sprigs.forEach((matrix: any, i: number) => {
      needleMesh.setMatrixAt(i, matrix);
      needleColor.setHex([0x173b34, 0x214b3d, 0x2b5948][Math.floor(rand(0, 3))]);
      needleMesh.setColorAt(i, needleColor);
    });
    needleMesh.castShadow = true; needleMesh.receiveShadow = true; needleMesh.frustumCulled = false; root.add(needleMesh);
    if (snowClumps.length) {
      const snowMesh = new T.InstancedMesh(snowClumpGeo, driftSnow, snowClumps.length);
      snowClumps.forEach((matrix: any, i: number) => snowMesh.setMatrixAt(i, matrix));
      snowMesh.castShadow = true; snowMesh.receiveShadow = true; snowMesh.frustumCulled = false; root.add(snowMesh);
    }
    if (detailed) {
      const hit = new T.Mesh(new T.SphereGeometry(h * 0.48, 9, 7), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      hit.position.y = h * 0.48; hit.userData.tree = root; root.add(hit); treeHits.push(hit);
    }
    trees.push({ root, phase: rand(0, 7), shake: 0, x, z, h });
  }
  const treeDefs: [number, number, number, number, boolean][] = [[-11.8,8,11,1,true],[11.6,4,10.5,1,true],[-12.8,-8,11.5,1,true],[11.8,-13,11,1,true],[-9.5,-22,8.5,1,false],[8,-24,9,1,false],[-15,-19,9.5,1,false],[15,-20,9.5,1,false],[-3,-32,8,1,false],[5,-34,8.5,1,false]];
  treeDefs.forEach(d => addSpruce(d[0], d[1], d[2], d[3], d[4]));
  for (let i = 0; i < 16; i++) addSpruce(-21 + i * 2.8 + rand(-0.35, 0.35), -45 - rand(0, 3.5), rand(5.2, 7), 0.58, false);

  const temp = new T.Object3D();
  const rockGeo = new T.IcosahedronGeometry(1, 2), rockMat = new T.MeshStandardMaterial({ color: 0x6c8493, roughness: 0.88 });
  const rocks = new T.InstancedMesh(rockGeo, rockMat, 34), snowCaps = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), driftSnow, 22);
  let rockCount = 0, capCount = 0;
  for (let i = 0; i < 34; i++) {
    const z = rand(-24, 19), side = i % 2 ? 1 : -1, x = lakeEdgeX(z, side) + side * rand(0.3, 3.8), size = rand(0.24, 0.85);
    temp.position.set(x, -0.16 + size * 0.35, z); temp.rotation.set(rand(-0.2, 0.2), rand(0, 6.2), rand(-0.18, 0.18)); temp.scale.set(size * 1.35, size * 0.65, size); temp.updateMatrix(); rocks.setMatrixAt(rockCount++, temp.matrix);
    if (i % 2 === 0 && capCount < 22) { temp.position.set(x - 0.08, -0.16 + size * 0.88, z - 0.03); temp.rotation.set(0, rand(0, 6.2), 0); temp.scale.set(size * 0.8, size * 0.22, size * 0.7); temp.updateMatrix(); snowCaps.setMatrixAt(capCount++, temp.matrix); }
  }
  rocks.count = rockCount; snowCaps.count = capCount; scene.add(rocks, snowCaps);
  const shrubs = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ color: 0x8db4c4, roughness: 0.75 }), 52);
  for (let i = 0; i < 52; i++) {
    const z = rand(-24, 21), side = i % 2 ? 1 : -1, x = lakeEdgeX(z, side) + side * rand(0.5, 5), size = rand(0.12, 0.4);
    temp.position.set(x, rand(0.05, 0.4), z); temp.scale.set(size * 1.3, size * 0.85, size); temp.rotation.set(rand(0, 1), rand(0, 6), rand(0, 1)); temp.updateMatrix(); shrubs.setMatrixAt(i, temp.matrix);
  }
  scene.add(shrubs);

  const underWaterUniforms = { uT: { value: 0 }, uNight: { value: 0 } };
  const underWater = new T.Mesh(lakeSurfaceGeometry(-0.34, 22, 112), new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: underWaterUniforms,
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vW;uniform float uT,uNight;void main(){float a=sin(vW.x*1.2+uT*.8)*.5+sin(vW.z*.42-uT*.46)*.5;float c=pow(max(0.,sin(vW.x*2.7+sin(vW.z*.5+uT)*.7+uT*1.3)),8.);vec3 col=mix(vec3(.10,.36,.53),vec3(.157,.341,.459),uNight);col+=vec3(.13,.35,.47)*(.15+a*.12+c*.12);gl_FragColor=vec4(col,.34);}`,
  }));
  scene.add(underWater);
  const reflectionTarget = new T.WebGLRenderTarget(384, 512, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat, depthBuffer: true });
  const refractionTarget = new T.WebGLRenderTarget(384, 512, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat, depthBuffer: true });
  const mirrorCamera = new T.PerspectiveCamera(), texMatrix = new T.Matrix4();
  const iceUniforms = { tReflection: { value: reflectionTarget.texture }, tRefraction: { value: refractionTarget.texture }, uTex: { value: texMatrix }, uT: { value: 0 }, uNight: { value: 0 }, uResolution: { value: new T.Vector2(390, 844) } };
  const iceMaterial = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: iceUniforms,
    vertexShader: 'uniform mat4 uTex;varying vec3 vW;varying vec3 vN;varying vec4 vProj;void main(){vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;vN=normalize(mat3(modelMatrix)*normal);vProj=uTex*wp;gl_Position=projectionMatrix*viewMatrix*wp;}',
    fragmentShader: `uniform sampler2D tReflection,tRefraction;uniform float uT,uNight;uniform vec2 uResolution;varying vec3 vW;varying vec3 vN;varying vec4 vProj;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}void main(){vec2 p=vW.xz;float flow=sin(p.x*.62+sin(p.y*.24+uT*.28)*.8)*.5+sin(p.y*.83-uT*.34+p.x*.18)*.5;float grain=noise(p*.48+vec2(uT*.025,-uT*.018));float veins=1.-smoothstep(.018,.075,abs(sin(p.x*.77+p.y*.34+grain*2.6)*sin(p.y*.58-p.x*.21+grain*2.)));float hair=1.-smoothstep(.012,.036,abs(sin(p.x*1.8-p.y*.48+noise(p*.7)*3.)));float bubbles=1.-smoothstep(.02,.09,abs(fract(noise(p*2.4+floor(uT*.02))*13.)-.5));vec3 N=normalize(vN+vec3(.07*sin(p.y*.62+uT*.35)+.035*flow,0.,.06*cos(p.x*.5-uT*.22)));vec3 V=normalize(cameraPosition-vW);float fres=.09+.68*pow(1.-max(dot(N,V),0.),4.);vec2 uv=vProj.xy/vProj.w;vec2 distort=N.xz*.016+vec2(flow*.002,-flow*.003);vec3 reflected=texture2D(tReflection,clamp(uv+distort,.002,.998)).rgb;vec3 under=mix(vec3(.525,.749,.851),vec3(.157,.341,.459),.48+flow*.1+grain*.08);under=mix(under,vec3(.063,.11,.208),uNight*.45);vec2 screenUv=gl_FragCoord.xy/uResolution;vec3 refracted=texture2D(tRefraction,clamp(screenUv+N.xz*.024+vec2(flow*.002,-flow*.003),.002,.998)).rgb;vec3 base=mix(under,refracted,.27);base=mix(base,reflected,.33+fres*.48);float glint=pow(max(dot(reflect(-normalize(vec3(-.5,.8,.42)),N),V),0.),46.);base+=vec3(.55,.78,.9)*glint*.25;base+=vec3(.32,.68,.83)*(veins*.12+hair*.06+bubbles*.035);base+=vec3(.3,.72,.63)*pow(max(0.,sin(p.x*1.7+p.y*.37+uT*.2)),20.)*(.018+uNight*.045);base=mix(base,vec3(.86,.95,1.),fres*.2);float far=smoothstep(20.,57.,-p.y);base=mix(base,uNight>.5?vec3(.063,.11,.208):vec3(.62,.78,.87),far*.42);gl_FragColor=vec4(base,.84);}`,
  });
  const ice = new T.Mesh(lakeSurfaceGeometry(0.015, 38, 192), iceMaterial); ice.renderOrder = 3; ice.frustumCulled = false; scene.add(ice);
  const bubbleCount = 170, bubblePositions = new Float32Array(bubbleCount * 3), bubbleSizes = new Float32Array(bubbleCount);
  for (let i = 0; i < bubbleCount; i++) {
    let x = 0, z = 0;
    do { z = rand(-23, 19); x = rand(lakeEdgeX(z, -1), lakeEdgeX(z, 1)); } while (lakeS(x, z) < 0.7);
    bubblePositions.set([x, 0.04 + rand(0, 0.1), z], i * 3); bubbleSizes[i] = rand(0.018, 0.085);
  }
  const bubbleGeometry = new T.BufferGeometry(); bubbleGeometry.setAttribute('position', new T.BufferAttribute(bubblePositions, 3)); bubbleGeometry.setAttribute('aSize', new T.BufferAttribute(bubbleSizes, 1));
  const bubbles = new T.Points(bubbleGeometry, new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uT: { value: 0 } },
    vertexShader: 'attribute float aSize;uniform float uT;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(aSize*100./max(1.,-mv.z),1.,7.);vA=.18+.16*sin(uT*1.5+position.x*5.);}',
    fragmentShader: 'varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=(1.-smoothstep(.22,.5,d))*vA;gl_FragColor=vec4(.8,.96,1.,a);}',
  }));
  scene.add(bubbles);

  const snowCount = 620, snowPositions = new Float32Array(snowCount * 3), snowData: any[] = [];
  let activeSnowCount = snowCount;
  for (let i = 0; i < snowCount; i++) {
    snowPositions.set([rand(-19, 19), rand(0, 25), rand(-40, 24)], i * 3);
    snowData.push({ fall: rand(0.8, 2.5), phase: rand(0, 6.28), size: rand(1.4, 5.8), depth: rand(0.4, 1.5) });
  }
  const snowGeometry = new T.BufferGeometry(); snowGeometry.setAttribute('position', new T.BufferAttribute(snowPositions, 3).setUsage(T.DynamicDrawUsage));
  snowGeometry.setAttribute('aSize', new T.Float32BufferAttribute(snowData.map(d => d.size), 1));
  const snowPoints = new T.Points(snowGeometry, new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uOpacity: { value: 0.72 } },
    vertexShader: 'attribute float aSize;uniform float uT,uOpacity;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(aSize*170./max(1.,-mv.z),1.2,9.);vA=uOpacity*(.54+.46*sin(uT*1.3+position.x));}',
    fragmentShader: 'varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=(1.-smoothstep(.18,.5,d))*vA;gl_FragColor=vec4(.91,.97,1.,a);}',
  }));
  snowPoints.frustumCulled = false; snowPoints.visible = config.snow; scene.add(snowPoints);
  const shardCount = 180, shardPositions = new Float32Array(shardCount * 3).fill(-999), shardGeometry = new T.BufferGeometry();
  shardGeometry.setAttribute('position', new T.BufferAttribute(shardPositions, 3).setUsage(T.DynamicDrawUsage));
  const shards = new T.Points(shardGeometry, new T.PointsMaterial({ color: 0xb5ddf5, size: 0.16, transparent: true, opacity: 0.95, depthWrite: false, sizeAttenuation: true })); scene.add(shards);
  const shardPool = Array.from({ length: shardCount }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
  function burst(x: number, z: number, count = 24, originY = 0.08) {
    let added = 0;
    for (const p of shardPool) {
      if (p.life > 0) continue;
      const angle = rand(0, Math.PI * 2), speed = rand(0.4, 2.1);
      p.life = rand(0.7, 1.8); p.x = x + rand(-0.14, 0.14); p.y = originY; p.z = z + rand(-0.14, 0.14);
      p.vx = Math.cos(angle) * speed; p.vz = Math.sin(angle) * speed; p.vy = rand(0.5, 2.4);
      if (++added >= count) break;
    }
  }

  const fractures: any[] = [];
  const crackMaterial = new T.MeshBasicMaterial({ color: 0x468caf, transparent: true, opacity: 0.72, depthWrite: false, side: T.DoubleSide });
  const glowMaterial = new T.MeshBasicMaterial({ color: 0xd8f5ff, transparent: true, opacity: 0.7, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
  function ribbon(points: number[][], width: number, material: any, group: any) {
    const vertices: number[] = [], indices: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 1;
      const nx = -dz / len, nz = dx / len, p = points[i], w = width * (i === 0 || i === points.length - 1 ? 0.34 : 1);
      vertices.push(p[0] + nx * w, 0.072, p[1] + nz * w, p[0] - nx * w, 0.072, p[1] - nz * w);
      if (i < points.length - 1) { const q = i * 2; indices.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    }
    const geometry = new T.BufferGeometry(); geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3)); geometry.setIndex(indices); geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, material.clone()); mesh.renderOrder = 4; mesh.userData.isIceGlow = material === glowMaterial; group.add(mesh);
  }
  function addCrackBranch(group: any, x: number, z: number, angle: number, length: number, width: number, depth: number, pointsOut: number[][]) {
    const segments = Math.max(4, Math.round(length * 3)), points = [[x, z]];
    let px = x, pz = z, heading = angle;
    for (let i = 1; i <= segments; i++) {
      const t = i / segments; heading += rand(-0.22, 0.22) * (1 - t * 0.35);
      const step = length / segments; px += Math.cos(heading) * step; pz += Math.sin(heading) * step;
      if (lakeS(px, pz) <= 0) break;
      points.push([px, pz]); pointsOut.push([px, pz]);
    }
    if (points.length < 2) return;
    ribbon(points, width, crackMaterial, group); ribbon(points, width * 2.6, glowMaterial, group);
    if (depth > 0) for (let i = 1; i < points.length - 1; i++) {
      if (i / points.length < 0.35 || rand() > 0.22) continue;
      const sign = rand() < 0.5 ? -1 : 1, branchAngle = heading + sign * rand(0.52, 1.16);
      addCrackBranch(group, points[i][0], points[i][1], branchAngle, length * rand(0.2, 0.52), width * 0.56, depth - 1, pointsOut); break;
    }
  }
  function fracture(x: number, z: number, preferredAngle: number | null = null, drag = false, origin: any = null, force = 1) {
    while (fractures.length >= 7) {
      const old = fractures.shift(); scene.remove(old.group);
      old.group.traverse((o: any) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    }
    const group = new T.Group(); scene.add(group); const points: number[][] = [];
    if (origin) {
      const d = Math.hypot(x - origin.x, z - origin.z), a = Math.atan2(z - origin.z, x - origin.x), path = [];
      for (let i = 0; i <= 4; i++) { const t = i / 4; path.push([lerp(origin.x, x, t) + Math.sin(a + t * 1.7) * Math.sin(t * Math.PI) * 0.035, lerp(origin.z, z, t) + Math.cos(a + t * 1.7) * Math.sin(t * Math.PI) * 0.035]); }
      ribbon(path, clamp(d * 0.035, 0.024, 0.052), crackMaterial, group); ribbon(path, clamp(d * 0.09, 0.065, 0.13), glowMaterial, group);
    }
    const spokes = drag ? (quality === 0 ? 1 : 2) : 7 + Math.floor(rand(0, 3)), reach = drag ? clamp(0.72 + force * 0.35, 0.7, 1.8) : 1;
    const branchDepth = drag ? (quality === 2 ? 1 : 0) : 2;
    for (let i = 0; i < spokes; i++) {
      const angle = preferredAngle == null ? rand(0, Math.PI * 2) : preferredAngle + (i === 0 ? 0 : (i % 2 ? 1 : -1) * rand(0.48, 2.5));
      addCrackBranch(group, x, z, angle, rand(drag ? 1.1 : 1.5, drag ? 2.1 : 3.5) * reach, i === 0 ? 0.042 : 0.025, branchDepth, points);
    }
    fractures.push({ group, age: 0, life: 4.15, points }); burst(x, z, drag ? [4, 8, 12][quality] : 30);
  }

  const raycaster = new T.Raycaster(), ndc = new T.Vector2(), lakePlane = new T.Plane(V(0, 1, 0), -0.015), hitPoint = V(0, 0, 0);
  function setRay(x: number, y: number) { ndc.set(x * 2 - 1, -y * 2 + 1); raycaster.setFromCamera(ndc, camera); }
  function iceAt(x: number, y: number) { setRay(x, y); return raycaster.ray.intersectPlane(lakePlane, hitPoint) && lakeS(hitPoint.x, hitPoint.z) > 0 ? hitPoint.clone() : null; }
  function treeAt(x: number, y: number) { setRay(x, y); const hit = raycaster.intersectObjects(treeHits, false)[0]; return hit ? hit.object.userData.tree : null; }
  let lastIce: any = null, windX = 0, windZ = 0, windLife = 0, lastDragCrackAt = 0;
  const treesShake = (tree: any) => { const item = trees.find(t => t.root === tree); if (item) { item.shake = 1; burst(item.x, item.z, 14, item.h * 0.58); } };
  const pickAt = (x: number, y: number) => {
    const tree = treeAt(x, y);
    if (tree) { treesShake(tree); post({ type: 'interact', target: 'tree' }); return; }
    const point = iceAt(x, y);
    if (point) { fracture(point.x, point.z); post({ type: 'interact', target: 'gift' }); if (config.wishes.length) post({ type: 'wish', text: config.wishes[0], duration: 2400 }); }
  };
  const startWake = (x: number, y: number) => { const point = iceAt(x, y); lastIce = point; if (point) fracture(point.x, point.z); };
  const moveWake = (x: number, y: number) => {
    if (!lastIce) return;
    const point = iceAt(x, y); if (!point) return;
    const distance = point.distanceTo(lastIce);
    const now = browser.performance.now();
    if (distance > 0.72 && now - lastDragCrackAt >= 45) {
      const angle = Math.atan2(point.z - lastIce.z, point.x - lastIce.x), speed = clamp(distance * 2.5, 0.7, 2.2);
      fracture(point.x, point.z, angle, true, lastIce.clone(), speed);
      windX = Math.cos(angle); windZ = Math.sin(angle); windLife = 1.6; lastIce.copy(point); lastDragCrackAt = now;
    }
  };
  const endWake = () => { lastIce = null; };

  const underObjects = [ice, underWater, bubbles, snowPoints, shards];
  const mirrorPos = V(0, 0, 0), mirrorDir = V(0, 0, 0);
  let night = false, animations = config.anim, snowOn = config.snow, quality: 0 | 1 | 2 = config.quality;
  let autoQualityEnabled = !!config.autoQuality, autoQualityCeiling = 2;
  let time = 0, last = 0, frame = 0, raf = 0, paused = false, disposed = false;
  let fpsElapsed = 0, fpsFrames = 0, autoSlowSince = 0, autoStableSince = 0, autoQualityHoldUntil = 0;
  const FRAME_INTERVAL = 1000 / 60;
  function resize() {
    const width = host.clientWidth || browser.innerWidth, height = host.clientHeight || browser.innerHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(browser.devicePixelRatio || 1, [1, 1.08, 1.28][quality]));
    renderer.setSize(width, height, false); camera.aspect = width / height;
    camera.position.copy(cameraPosition); camera.lookAt(cameraTarget); camera.updateProjectionMatrix();
    renderer.getDrawingBufferSize(iceUniforms.uResolution.value);
    const targetWidth = Math.max(256, Math.round(width * [0.34, 0.48, 0.62][quality]));
    const targetHeight = Math.max(320, Math.round(height * [0.34, 0.48, 0.62][quality]));
    reflectionTarget.setSize(targetWidth, targetHeight); refractionTarget.setSize(targetWidth, targetHeight);
  }
  function setTheme(isNight: boolean) {
    night = !!isNight; const value = night ? 1 : 0;
    skyUniforms.uNight.value = value; auroraUniforms.uNight.value = value;
    underWaterUniforms.uNight.value = value; iceUniforms.uNight.value = value;
    hemi.color.setHex(night ? 0x8297bd : 0xeaf5ff); hemi.groundColor.setHex(night ? 0x253450 : 0x66869a); hemi.intensity = night ? 1.04 : 1.35;
    sun.color.setHex(night ? 0xb8c9f1 : 0xffedcf); sun.intensity = night ? 0.48 : 1.75;
    fill.color.setHex(night ? 0x83dbc1 : 0xa6d7f0); fill.intensity = night ? 0.9 : 0.66;
    ambient.color.setHex(night ? 0x65ddb5 : 0xb5eaff); ambient.intensity = night ? 0.52 : 0.35;
    (scene.fog as any).color.setHex(night ? 0x172744 : 0xcfe3f2);
    renderer.setClearColor(night ? 0x101c35 : 0xdcecff, 1); clouds.visible = !night;
  }
  function setQuality(q: number, auto?: boolean) {
    if (auto !== undefined) {
      autoQualityEnabled = auto;
      autoQualityCeiling = auto ? deviceQualityCeiling() : 2;
    }
    quality = clamp(Math.round(q), 0, 2) as 0 | 1 | 2;
    if (autoQualityEnabled) quality = Math.min(quality, autoQualityCeiling) as 0 | 1 | 2;
    resize();
    activeSnowCount = [240, 400, 620][quality];
    snowGeometry.setDrawRange(0, activeSnowCount);
  }
  function setFullScreen(_value: boolean) { resize(); }
  const setScrollY = (_value: number) => undefined;
  function renderReflection() {
    camera.getWorldPosition(mirrorPos); mirrorCamera.position.set(mirrorPos.x, -mirrorPos.y, mirrorPos.z);
    camera.getWorldDirection(mirrorDir); mirrorDir.y *= -1;
    mirrorCamera.up.copy(camera.up); mirrorCamera.up.y *= -1;
    mirrorCamera.lookAt(mirrorCamera.position.clone().add(mirrorDir));
    mirrorCamera.projectionMatrix.copy(camera.projectionMatrix); mirrorCamera.updateMatrixWorld();
    mirrorCamera.projectionMatrixInverse.copy(mirrorCamera.projectionMatrix).invert();
    texMatrix.set(0.5,0,0,0.5,0,0.5,0,0.5,0,0,0.5,0.5,0,0,0,1).multiply(mirrorCamera.projectionMatrix).multiply(mirrorCamera.matrixWorldInverse);
    const previousPosition = sky.position.clone(), visibility = underObjects.map(o => o.visible);
    sky.position.copy(mirrorCamera.position); underObjects.forEach(o => o.visible = false);
    renderer.setRenderTarget(reflectionTarget); renderer.clear(); renderer.render(scene, mirrorCamera); renderer.setRenderTarget(null);
    underObjects.forEach((o, i) => o.visible = visibility[i]); sky.position.copy(previousPosition);
  }
  function renderRefraction() {
    const wasVisible = ice.visible; ice.visible = false;
    renderer.setRenderTarget(refractionTarget); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null); ice.visible = wasVisible;
  }
  function update(dt: number) {
    if (animations) time += dt;
    skyUniforms.uT.value = time; auroraUniforms.uT.value = time; underWaterUniforms.uT.value = time;
    iceUniforms.uT.value = time; bubbles.material.uniforms.uT.value = time; snowPoints.material.uniforms.uT.value = time;
    if (animations && snowOn) {
      const positions = snowGeometry.attributes.position;
      for (let i = 0; i < activeSnowCount; i++) {
        const data = snowData[i]; let x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
        x += (Math.sin(time * 0.7 + data.phase) * 0.28 + windX * windLife * 0.8) * dt * data.depth;
        z += (Math.cos(time * 0.33 + data.phase) * 0.12 + windZ * windLife * 0.6) * dt * data.depth; y -= data.fall * dt * data.depth;
        if (y < -0.1) { y = 24 + rand(0, 4); x = rand(-19, 19); z = rand(-40, 24); }
        if (x > 22) x = -22; if (x < -22) x = 22;
        positions.setXYZ(i, x, y, z);
      }
      positions.needsUpdate = true;
    }
    if (windLife > 0) windLife = Math.max(0, windLife - dt);
    const shardAttr = shardGeometry.attributes.position;
    let shardsDirty = false;
    for (let i = 0; i < shardPool.length; i++) {
      const p = shardPool[i]; if (p.life <= 0) continue;
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= 2.2 * dt;
      if (p.life <= 0) shardAttr.setXYZ(i, -999, -999, -999); else shardAttr.setXYZ(i, p.x, p.y, p.z);
      shardsDirty = true;
    }
    if (shardsDirty) shardAttr.needsUpdate = true;
    for (let i = fractures.length - 1; i >= 0; i--) {
      const fractureItem = fractures[i]; fractureItem.age += dt;
      if (fractureItem.age >= fractureItem.life - 0.95 && !fractureItem.refreeze) {
        fractureItem.refreeze = true;
        fractureItem.points.filter((_: any, index: number) => index % 5 === 0).slice(0, 8).forEach((p: number[]) => burst(p[0], p[1], 1, 0.08));
      }
      const fade = fractureItem.age < fractureItem.life - 0.95 ? 1 : clamp((fractureItem.life - fractureItem.age) / 0.95, 0, 1);
      fractureItem.group.traverse((o: any) => { if (o.material) o.material.opacity = (o.userData.isIceGlow ? 1 : 0.72) * fade; });
      if (fractureItem.age >= fractureItem.life) {
        scene.remove(fractureItem.group); fractureItem.group.traverse((o: any) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); fractures.splice(i, 1);
      }
    }
    trees.forEach(tree => {
      tree.shake *= Math.exp(-dt * 2.7);
      tree.root.rotation.z = (animations ? Math.sin(time * 0.72 + tree.phase) * 0.006 : 0) + tree.shake * 0.055;
      tree.root.rotation.x = (animations ? Math.cos(time * 0.51 + tree.phase) * 0.004 : 0) - tree.shake * 0.035;
    });
    if (animations) clouds.children.forEach((cloud: any, i: number) => { cloud.position.x += Math.sin(time * 0.035 + i) * dt * 0.12; });
  }
  function deviceQualityCeiling() {
    const cores = Number(browser.navigator?.hardwareConcurrency) || 4;
    const memory = Number(browser.navigator?.deviceMemory) || 0;
    if (cores <= 4 || (memory > 0 && memory <= 4)) return 0;
    if (cores <= 6 || (memory > 0 && memory <= 6)) return 1;
    return 2;
  }
  function updateAutoQuality(fps: number, now: number) {
    if (!autoQualityEnabled) return;
    if (fps < 48) {
      autoStableSince = 0;
      if (!autoSlowSince) autoSlowSince = now;
      if (now - autoSlowSince > 1800 && quality > 0) {
        setQuality(quality - 1);
        autoSlowSince = 0;
        autoQualityHoldUntil = now + 12000;
      }
      return;
    }
    autoSlowSince = 0;
    if (fps < 57 || now < autoQualityHoldUntil || quality >= autoQualityCeiling) {
      autoStableSince = 0;
      return;
    }
    if (!autoStableSince) autoStableSince = now;
    if (now - autoStableSince > 15000) {
      setQuality(quality + 1);
      autoStableSince = now;
      autoQualityHoldUntil = now + 12000;
    }
  }
  function renderFrame(now: number) {
    if (disposed || paused || browser.document.hidden) return;
    raf = requestAnimationFrame(renderFrame);
    if (!last) last = now;
    if (now - last < FRAME_INTERVAL) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; update(dt);
    fpsElapsed += dt; fpsFrames++;
    if (fpsElapsed >= 1) {
      updateAutoQuality(fpsFrames / fpsElapsed, now);
      fpsElapsed = 0; fpsFrames = 0;
    }
    const reflectionInterval = [6, 4, 2][quality], refractionInterval = [8, 6, 3][quality];
    if (frame % reflectionInterval === 0) renderReflection();
    if (frame % refractionInterval === 0) renderRefraction();
    renderer.render(scene, camera); frame++;
  }
  function sync() {
    const shouldRun = !paused && !browser.document.hidden;
    if (shouldRun && !raf) { last = 0; raf = requestAnimationFrame(renderFrame); }
    else if (!shouldRun && raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  const onResize = () => resize();
  const onVisibility = () => sync();
  browser.addEventListener('resize', onResize); browser.document.addEventListener('visibilitychange', onVisibility);
  const onPageHide = () => { disposed = true; cancelAnimationFrame(raf); reflectionTarget.dispose(); refractionTarget.dispose(); renderer.dispose(); };
  browser.addEventListener('pagehide', onPageHide);

  resize(); setTheme(config.isDark); setQuality(config.quality, config.autoQuality); setFullScreen(!!config.fullScreen);
  renderReflection(); renderRefraction();
  renderer.render(scene, camera);
  browser.__LG3D = {
    addBauble: (_hex: number) => { const tree = trees[Math.floor(rand(0, trees.length))]; treesShake(tree.root); },
    addGift: () => { const point = V(0, 0, -6); fracture(point.x, point.z); },
    tapStar: () => { for (let i = 0; i < 4; i++) fracture(rand(-4, 4), rand(-12, 8)); },
    gust: () => { windX = rand(-1, 1); windZ = rand(-1, 1); windLife = 2.2; },
    celebrate: (_message?: string) => { for (let i = 0; i < 4; i++) fracture(rand(-4, 4), rand(-12, 8)); },
    replayEntrance: () => {},
    setTheme: (value: boolean) => setTheme(value),
    setAnim: (value: boolean) => { animations = !!value; },
    setSnow: (value: boolean) => { snowOn = !!value; snowPoints.visible = snowOn; },
    setQuality: (value: number, auto?: boolean) => setQuality(value, auto),
    setPaused: (value: boolean) => { paused = !!value; sync(); },
    setWishes: (value: string[]) => { if (Array.isArray(value)) config.wishes = value; },
    setScrollY,
    setFullScreen,
    pickAt,
    startWaterWake: startWake,
    moveWaterWake: moveWake,
    endWaterWake: endWake,
    orbitStart: () => {}, orbitMove: (_delta: number) => {}, orbitEnd: () => {},
  };
  post({ type: 'ready' });
  sync();
}

export function buildWinterSceneHtml(options: WinterSceneOptions): string {
  const config = JSON.stringify({
    isDark: options.isDark,
    anim: options.anim,
    snow: options.snow,
    quality: options.quality,
    autoQuality: options.autoQuality ?? false,
    fullScreen: !!options.fullScreen,
    wishes: options.wishes,
  });
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" /><style>html,body,#cvw{width:100%;height:100%;margin:0;overflow:hidden;background:transparent}#cv{position:absolute;inset:0;width:100%;height:100%;display:block}</style></head><body><div id="cvw"><canvas id="cv"></canvas></div><script>${THREE_MIN_JS}</script><script>${WINTER_SCENE_SOURCE};winterScene(${config});</script></body></html>`;
}