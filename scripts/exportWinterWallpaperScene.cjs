/* eslint-env node, es2021 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { Buffer } = require('node:buffer');
const ts = require('typescript');

const projectRoot = path.resolve(__dirname, '..');
const sceneSourcePath = path.join(projectRoot, 'src/features/scene3d/buildWinterSceneHtml.ts');
const threeSourcePath = path.join(projectRoot, 'src/features/scene3d/threeSource.ts');
const outputPath = path.join(projectRoot, 'android/app/src/main/assets/wallpaper/winter-scene-v1.bin');
const referenceSize = { width: 390, height: 844 };
const bundleMagic = Buffer.from('LGWLP001');

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function readExportedString(filePath, identifier) {
  const source = fs.readFileSync(filePath, 'utf8');
  const sourceFile = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  for (const statement of sourceFile.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (ts.isIdentifier(declaration.name) && declaration.name.text === identifier && declaration.initializer) {
        const initializer = ts.isAsExpression(declaration.initializer)
          ? declaration.initializer.expression
          : declaration.initializer;
        if (ts.isStringLiteralLike(initializer) || ts.isNoSubstitutionTemplateLiteral(initializer)) {
          return { source, value: initializer.text };
        }
      }
    }
  }
  throw new Error(`Could not read string export ${identifier} from ${path.relative(projectRoot, filePath)}`);
}

function getWinterSceneFunction(source) {
  const sourceFile = ts.createSourceFile(sceneSourcePath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const declaration = sourceFile.statements.find(statement =>
    ts.isFunctionDeclaration(statement) && statement.name && statement.name.text === 'winterScene');
  if (!declaration) throw new Error('Could not find winterScene function');
  const functionText = source.slice(declaration.getStart(sourceFile), declaration.end).replace(/^export\s+/, '');
  const transpiled = ts.transpileModule(functionText, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
    reportDiagnostics: true,
  });
  const errors = (transpiled.diagnostics || []).filter(diagnostic =>
    diagnostic.category === ts.DiagnosticCategory.Error);
  if (errors.length) {
    throw new Error(errors.map(error => ts.flattenDiagnosticMessageText(error.messageText, '\n')).join('\n'));
  }
  return transpiled.outputText;
}

function createSceneCapture() {
  const canvas = { addEventListener() {}, removeEventListener() {} };
  const host = { clientWidth: referenceSize.width, clientHeight: referenceSize.height };
  const document = {
    hidden: true,
    getElementById: id => (id === 'cv' ? canvas : id === 'cvw' ? host : null),
    addEventListener() {},
    removeEventListener() {},
    createElement: () => ({ getContext: () => null }),
    createElementNS: () => ({ style: {} }),
  };
  const sandbox = {
    document,
    navigator: { hardwareConcurrency: 8, deviceMemory: 8 },
    performance: { now: () => 0 },
    innerWidth: referenceSize.width,
    innerHeight: referenceSize.height,
    devicePixelRatio: 1,
    addEventListener() {},
    removeEventListener() {},
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    console,
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);

  const three = readExportedString(threeSourcePath, 'THREE_MIN_JS');
  vm.runInContext(three.value, sandbox, { filename: 'three.min.js', timeout: 10000 });
  if (!sandbox.THREE) throw new Error('Bundled Three.js did not expose THREE in the offline capture context');

  class CaptureRenderer {
    constructor() {
      this.pixelRatio = 1;
      this.width = referenceSize.width;
      this.height = referenceSize.height;
    }
    setPixelRatio(value) { this.pixelRatio = value; }
    setSize(width, height) { this.width = width; this.height = height; }
    getDrawingBufferSize(target) { return target.set(this.width * this.pixelRatio, this.height * this.pixelRatio); }
    setClearColor() {}
    setRenderTarget() {}
    clear() {}
    render() {}
    dispose() {}
  }
  class CaptureRenderTarget {
    constructor(width, height) {
      this.width = width;
      this.height = height;
      this.texture = { isTexture: true, isRenderTargetTexture: true };
    }
    setSize(width, height) { this.width = width; this.height = height; }
    dispose() {}
  }
  sandbox.THREE.WebGLRenderer = CaptureRenderer;
  sandbox.THREE.WebGLRenderTarget = CaptureRenderTarget;

  let sceneFunction = getWinterSceneFunction(fs.readFileSync(sceneSourcePath, 'utf8'));
  const captureAnchor = /resize\(\);\s*setTheme\(config\.isDark\);/;
  if (!captureAnchor.test(sceneFunction)) throw new Error('Winter scene capture anchor changed; exporter needs review');
  sceneFunction = sceneFunction.replace(
    captureAnchor,
    `browser.__WINTER_EXPORT_CAPTURE__ = {
      scene, camera, lake: LAKE, cameraPosition, cameraTarget, treeDefs,
      trees: trees.map(tree => ({ x: tree.x, z: tree.z, height: tree.h, phase: tree.phase, scale: tree.root.scale.x })),
      treeObjectRoles: new Map(trees.flatMap(({ root }) => {
        const [trunk, branches, snowBranches, needles, snowClumps] = root.children;
        return [
          [trunk, 'tree-trunk'],
          [branches, 'tree-boughs'],
          [snowBranches, 'tree-snow-boughs'],
          [needles, 'tree-needles'],
          ...(snowClumps ? [[snowClumps, 'tree-snow-clumps']] : []),
        ];
      }).concat(
        clouds.children.map(object => [object, 'day-cloud']),
        [[snowCaps, 'rock-snow-caps']],
      )),
      dayOnlyObjects: new Set(clouds.children),
      nightOnlyObjects: new Set([aurora]),
      shaderMaterials: { ice: iceMaterial, underIce: underWater.material, sky: sky.material, aurora: aurora.material },
      lights: scene.children.filter(object => object.isLight),
      renderer, snowPoints, snowData,
    };
    scene.updateMatrixWorld(true);
    resize(); setTheme(config.isDark);
    const serializeLight = light => ({
      color: light.color && light.color.isColor ? '#' + light.color.getHexString() : null,
      groundColor: light.groundColor && light.groundColor.isColor ? '#' + light.groundColor.getHexString() : null,
      intensity: light.intensity,
      position: light.position ? light.position.toArray() : null,
      distance: light.distance != null ? light.distance : null,
    });
    const captureThemePreset = () => {
      const lights = scene.children.filter(object => object.isLight);
      return {
        hemisphere: serializeLight(lights.find(light => light.isHemisphereLight)),
        directional: lights.filter(light => light.isDirectionalLight).map(serializeLight),
        point: serializeLight(lights.find(light => light.isPointLight)),
        fog: { color: '#' + scene.fog.color.getHexString(), density: scene.fog.density },
      };
    };
    const themePresets = { day: captureThemePreset() };
    setTheme(true); themePresets.night = captureThemePreset(); setTheme(false);
    browser.__WINTER_EXPORT_CAPTURE__.themePresets = themePresets;
    browser.__WINTER_EXPORT_CAPTURE__.rendering = {
      colorSpace: renderer.outputEncoding === THREE.sRGBEncoding ? 'srgb' : 'linear',
      toneMapping: renderer.toneMapping === THREE.ACESFilmicToneMapping ? 'aces-filmic' : 'none',
      exposure: renderer.toneMappingExposure,
    };
    const motion = snowData.flatMap(item => [
      (item.fall - 0.8) / (2.5 - 0.8),
      item.phase / (Math.PI * 2),
      (item.depth - 0.4) / (1.5 - 0.4),
    ]);
    snowPoints.name = 'wallpaper-snowfall';
    snowPoints.geometry.setAttribute('color', new THREE.Float32BufferAttribute(motion, 3));`
  );
  vm.runInContext(`${sceneFunction}\nwinterScene({isDark:false,anim:false,snow:true,quality:2,autoQuality:false,fullScreen:false,wishes:[]});`, sandbox, {
    filename: 'winter-scene-export.js',
    timeout: 30000,
  });
  if (!sandbox.__WINTER_EXPORT_CAPTURE__) throw new Error('Winter scene did not expose its export snapshot');
  return { capture: sandbox.__WINTER_EXPORT_CAPTURE__, threeSourceHash: sha256(three.value) };
}

function typedArrayBytes(array) {
  return Buffer.from(array.buffer, array.byteOffset, array.byteLength);
}

/* eslint-disable no-bitwise */
function floatToHalf(value) {
  const float = new Float32Array(1);
  const bits = new Uint32Array(float.buffer);
  float[0] = value;
  const sign = (bits[0] >>> 16) & 0x8000;
  let exponent = ((bits[0] >>> 23) & 0xff) - 127 + 15;
  let mantissa = bits[0] & 0x7fffff;
  if (exponent <= 0) {
    if (exponent < -10) return sign;
    mantissa = (mantissa | 0x800000) >>> (1 - exponent);
    return sign | ((mantissa + 0x1000) >>> 13);
  }
  if (exponent >= 31) return sign | 0x7c00 | (mantissa ? 0x0200 : 0);
  return sign | (exponent << 10) | ((mantissa + 0x1000) >>> 13);
}
/* eslint-enable no-bitwise */

function packAttribute(name, attribute, bounds) {
  const source = attribute.array;
  if (source.constructor.name !== 'Float32Array') {
    return {
      bytes: typedArrayBytes(source),
      type: source.constructor.name,
      componentType: source.constructor.name,
      normalized: !!attribute.normalized,
      decode: null,
    };
  }

  if (name === 'position' && bounds) {
    const min = bounds.min;
    const max = bounds.max;
    const offset = min.map((value, axis) => (value + max[axis]) * 0.5);
    const scale = min.map((value, axis) => (max[axis] - value) * 0.5);
    const packed = new Int16Array(source.length);
    let maxError = 0;
    for (let i = 0; i < source.length; i++) {
      const axis = i % attribute.itemSize;
      packed[i] = scale[axis] === 0 ? 0 : Math.round(Math.max(-1, Math.min(1, (source[i] - offset[axis]) / scale[axis])) * 32767);
      const restored = packed[i] / 32767 * scale[axis] + offset[axis];
      maxError = Math.max(maxError, Math.abs(source[i] - restored));
    }
    return {
      bytes: typedArrayBytes(packed),
      type: 'Int16Array',
      componentType: 'SHORT',
      normalized: true,
      decode: { scale, offset, maxAbsoluteError: maxError },
    };
  }

  if (name === 'normal') {
    const packed = new Int16Array(source.length);
    for (let i = 0; i < source.length; i++) packed[i] = Math.round(Math.max(-1, Math.min(1, source[i])) * 32767);
    return { bytes: typedArrayBytes(packed), type: 'Int16Array', componentType: 'SHORT', normalized: true, decode: null };
  }

  if (name === 'color') {
    const packed = new Uint8Array(source.length);
    for (let i = 0; i < source.length; i++) packed[i] = Math.round(Math.max(0, Math.min(1, source[i])) * 255);
    return { bytes: typedArrayBytes(packed), type: 'Uint8Array', componentType: 'UNSIGNED_BYTE', normalized: true, decode: null };
  }

  if (name === 'uv' || name === 'aSize') {
    const packed = new Uint16Array(source.length);
    for (let i = 0; i < source.length; i++) packed[i] = floatToHalf(source[i]);
    return { bytes: typedArrayBytes(packed), type: 'Float16', componentType: 'HALF_FLOAT', normalized: false, decode: null };
  }

  return {
    bytes: typedArrayBytes(source),
    type: source.constructor.name,
    componentType: 'FLOAT',
    normalized: !!attribute.normalized,
    decode: null,
  };
}

function smoothMountainNormals(geometry, object) {
  const positions = geometry.attributes.position;
  const normals = geometry.attributes.normal;
  if (
    geometry.index || !positions || !normals || positions.count !== 1500 ||
    object.position.z >= -55 || object.position.y <= 1
  ) return null;

  const accumulated = new Map();
  for (let index = 0; index < positions.count; index++) {
    const key = [positions.getX(index), positions.getY(index), positions.getZ(index)]
      .map(value => value.toFixed(5))
      .join(',');
    const sum = accumulated.get(key) || [0, 0, 0];
    sum[0] += normals.getX(index);
    sum[1] += normals.getY(index);
    sum[2] += normals.getZ(index);
    accumulated.set(key, sum);
  }
  const smoothed = new Float32Array(normals.count * 3);
  for (let index = 0; index < normals.count; index++) {
    const key = [positions.getX(index), positions.getY(index), positions.getZ(index)]
      .map(value => value.toFixed(5))
      .join(',');
    const normal = accumulated.get(key);
    const length = Math.hypot(normal[0], normal[1], normal[2]) || 1;
    smoothed[index * 3] = normal[0] / length;
    smoothed[index * 3 + 1] = normal[1] / length;
    smoothed[index * 3 + 2] = normal[2] / length;
  }
  return { ...normals, array: smoothed };
}

function vectorArray(value) {
  if (!value) return null;
  if (value.toArray) return value.toArray();
  return Array.from(value);
}

function serializeValue(value) {
  if (value == null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value;
  if (value.isColor) return { kind: 'color', hex: `#${value.getHexString()}` };
  if (value.isVector2 || value.isVector3 || value.isVector4) return { kind: value.constructor.name, values: value.toArray() };
  if (value.isMatrix3 || value.isMatrix4) return { kind: value.constructor.name, values: value.elements.slice() };
  if (value.isTexture) return { kind: 'texture', type: value.constructor.name };
  if (ArrayBuffer.isView(value)) return Array.from(value);
  if (Array.isArray(value)) return value.map(serializeValue);
  return { kind: value.constructor && value.constructor.name ? value.constructor.name : 'object' };
}

function serializeMaterial(material, roleByMaterial) {
  const role = roleByMaterial.get(material) || null;
  const value = {
    sourceOrder: material.id,
    type: material.type,
    role,
    color: material.color && material.color.isColor ? `#${material.color.getHexString()}` : null,
    roughness: material.roughness != null ? material.roughness : null,
    metalness: material.metalness != null ? material.metalness : null,
    opacity: material.opacity != null ? material.opacity : 1,
    transparent: !!material.transparent,
    depthWrite: material.depthWrite != null ? material.depthWrite : true,
    side: material.side != null ? material.side : null,
    vertexColors: !!material.vertexColors,
    hasMap: !!material.map,
    hasNormalMap: !!material.normalMap,
  };
  if (material.isShaderMaterial) {
    value.shader = {
      vertexSha256: sha256(material.vertexShader),
      fragmentSha256: sha256(material.fragmentShader),
      vertexSource: material.vertexShader,
      fragmentSource: material.fragmentShader,
      uniforms: Object.fromEntries(
        Object.entries(material.uniforms || {}).map(([name, uniform]) => [name, serializeValue(uniform ? uniform.value : undefined)])
      ),
    };
  }
  return value;
}

function readSnowCountsByQuality(sceneSource) {
  const match = sceneSource.match(/activeSnowCount\s*=\s*\[([^\]]+)\]\s*\[\s*quality\s*\]/);
  if (!match) throw new Error('Could not read the source snowfall counts for each quality preset');
  const counts = match[1].split(',').map(value => Number(value.trim()));
  if (counts.length !== 3 || counts.some(value => !Number.isInteger(value) || value <= 0)) {
    throw new Error('Source snowfall quality counts must contain three positive integers');
  }
  return { powerSaving: counts[0], balanced: counts[1], high: counts[2] };
}

function isObjectVisible(object) {
  let current = object;
  while (current) {
    if (!current.visible) return false;
    current = current.parent;
  }
  return true;
}

function buildBundle(capture, threeSourceHash, sceneSource) {
  const geometryByHash = new Map();
  const materialByHash = new Map();
  const objectList = [];
  const payloadParts = [];
  let payloadByteLength = 0;
  const roleByMaterial = new Map(Object.entries(capture.shaderMaterials).map(([role, material]) => [material, role]));
  let instanceCount = 0;
  let vertexCount = 0;
  let indexCount = 0;

  const appendPayload = bytes => {
    const padding = (4 - (payloadByteLength % 4)) % 4;
    if (padding) {
      payloadParts.push(Buffer.alloc(padding));
      payloadByteLength += padding;
    }
    const dataOffset = payloadByteLength;
    payloadParts.push(bytes);
    payloadByteLength += bytes.byteLength;
    return { dataOffset, byteLength: bytes.byteLength };
  };

  capture.scene.traverse(object => {
    if (!object.isMesh && !object.isPoints) return;
    const geometry = object.geometry;
    geometry.computeBoundingBox();
    const bounds = geometry.boundingBox
      ? { min: vectorArray(geometry.boundingBox.min), max: vectorArray(geometry.boundingBox.max) }
      : null;
    const attributes = {};
    const attributePacks = {};
    const smoothedMountainNormal = smoothMountainNormals(geometry, object);
    for (const [name, attribute] of Object.entries(geometry.attributes)) {
      if (attribute.isInterleavedBufferAttribute) {
        throw new Error(`Interleaved geometry attribute ${name} is not supported by the scene bundle`);
      }
      const pack = packAttribute(name, name === 'normal' && smoothedMountainNormal ? smoothedMountainNormal : attribute, bounds);
      attributes[name] = {
        itemSize: attribute.itemSize,
        normalized: pack.normalized,
        count: attribute.count,
        type: pack.type,
        componentType: pack.componentType,
        byteLength: pack.bytes.byteLength,
        decode: pack.decode,
        dataSha256: sha256(pack.bytes),
      };
      attributePacks[name] = pack;
    }
    const indexBytes = geometry.index ? typedArrayBytes(geometry.index.array) : null;
    const index = geometry.index
      ? {
        type: geometry.index.array.constructor.name,
        componentType: geometry.index.array.constructor.name,
        byteLength: indexBytes.byteLength,
        dataSha256: sha256(indexBytes),
      }
      : null;
    const geometryDefinition = {
      attributes,
      index,
      bounds,
      groups: geometry.groups,
      normalSmoothing: smoothedMountainNormal ? 'weld-duplicate-mountain-vertices' : null,
    };
    const geometryHash = sha256(JSON.stringify(geometryDefinition));
    if (!geometryByHash.has(geometryHash)) {
      const packedAttributes = Object.fromEntries(
        Object.entries(attributes).map(([name, attribute]) => [name, {
          ...attribute,
          ...appendPayload(attributePacks[name].bytes),
        }]),
      );
      const packedIndex = indexBytes
        ? { ...index, ...appendPayload(indexBytes) }
        : null;
      geometryByHash.set(geometryHash, {
        id: `g-${geometryHash.slice(0, 16)}`,
        attributes: packedAttributes,
        index: packedIndex,
        bounds,
        groups: geometry.groups,
        normalSmoothing: geometryDefinition.normalSmoothing,
      });
      vertexCount += geometry.attributes.position ? geometry.attributes.position.count : 0;
      indexCount += geometry.index ? geometry.index.count : 0;
    }

    const sourceMaterials = Array.isArray(object.material) ? object.material : [object.material];
    const materialIds = sourceMaterials.map(material => {
      const definition = serializeMaterial(material, roleByMaterial);
      const { sourceOrder, ...materialProperties } = definition;
      const materialHash = sha256(JSON.stringify(materialProperties));
      const existing = materialByHash.get(materialHash);
      if (existing) {
        existing.sourceOrder = Math.min(existing.sourceOrder, sourceOrder);
      } else {
        materialByHash.set(materialHash, {
          id: `m-${materialHash.slice(0, 16)}`,
          ...materialProperties,
          sourceOrder,
        });
      }
      return `m-${materialHash.slice(0, 16)}`;
    });
    const item = {
      kind: object.isInstancedMesh ? 'instancedMesh' : object.isPoints ? 'points' : 'mesh',
      name: object.name || null,
      parentName: object.parent && object.parent.name ? object.parent.name : null,
      treeRole: capture.treeObjectRoles.get(object) || null,
      geometryId: `g-${geometryHash.slice(0, 16)}`,
      materialIds,
      matrixWorld: object.matrixWorld.elements.slice(),
      visible: isObjectVisible(object) || capture.nightOnlyObjects.has(object),
      dayOnly: capture.dayOnlyObjects.has(object),
      nightOnly: capture.nightOnlyObjects.has(object),
      renderOrder: object.renderOrder != null ? object.renderOrder : 0,
      frustumCulled: object.frustumCulled !== false,
      castShadow: !!object.castShadow,
      receiveShadow: !!object.receiveShadow,
    };
    if (object === capture.snowPoints) {
      item.particleCountByQuality = readSnowCountsByQuality(sceneSource);
    }
    if (object.isInstancedMesh) {
      const activeInstanceCount = Math.min(object.count, object.instanceMatrix.array.length / 16);
      item.instanceCount = activeInstanceCount;
      const sourceMatrices = object.instanceMatrix.array.subarray(0, activeInstanceCount * 16);
      const sourceColors = object.instanceColor && object.instanceColor.array
        ? object.instanceColor.array.subarray(0, activeInstanceCount * 3)
        : null;
      const instanceMatrixBytes = typedArrayBytes(sourceMatrices);
      item.instanceMatrices = {
        type: sourceMatrices.constructor.name,
        ...appendPayload(instanceMatrixBytes),
        dataSha256: sha256(instanceMatrixBytes),
      };
      const instanceColorBytes = sourceColors ? typedArrayBytes(sourceColors) : null;
      item.instanceColors = instanceColorBytes
        ? {
          type: sourceColors.constructor.name,
          ...appendPayload(instanceColorBytes),
          dataSha256: sha256(instanceColorBytes),
        }
        : null;
      instanceCount += activeInstanceCount;
    }
    objectList.push(item);
  });

  const camera = capture.camera;
  const shaderSidecars = Object.fromEntries(
    Object.entries(capture.shaderMaterials).map(([role, material]) => [role, {
      vertexSha256: sha256(material.vertexShader),
      fragmentSha256: sha256(material.fragmentShader),
      vertexSource: material.vertexShader,
      fragmentSource: material.fragmentShader,
      uniforms: Object.fromEntries(
        Object.entries(material.uniforms || {}).map(([name, uniform]) => [name, serializeValue(uniform ? uniform.value : undefined)]),
      ),
    }]),
  );
  const lights = capture.lights.map(light => ({
    type: light.type,
    color: light.color && light.color.isColor ? `#${light.color.getHexString()}` : null,
    groundColor: light.groundColor && light.groundColor.isColor ? `#${light.groundColor.getHexString()}` : null,
    intensity: light.intensity != null ? light.intensity : 0,
    position: light.position ? light.position.toArray() : null,
    distance: light.distance != null ? light.distance : null,
  }));
  const bundle = {
    schemaVersion: 1,
    exporterVersion: 1,
    source: {
      sceneFile: path.relative(projectRoot, sceneSourcePath),
      sceneSha256: sha256(sceneSource),
      threeSourceFile: path.relative(projectRoot, threeSourcePath),
      threeSourceSha256: threeSourceHash,
    },
    referenceViewport: { ...referenceSize, aspect: referenceSize.width / referenceSize.height },
    rendering: capture.rendering,
    camera: {
      type: camera.type,
      fov: camera.fov,
      near: camera.near,
      far: camera.far,
      position: capture.cameraPosition.toArray(),
      target: capture.cameraTarget.toArray(),
    },
    lake: {
      ...capture.lake,
      centerX: { nearOffset: 0, farOffset: -2.6, nearZ: -6, farZ: -28 },
      shape: 'source-procedural-implicit-ellipse-fbm',
      note: 'Exact rendered boundary is present in exported lake/bank meshes; analytic values preserve source scene configuration.',
    },
    trees: capture.trees,
    treeDefinitionCount: capture.trees.length,
    explicitTreeDefinitionCount: capture.treeDefs.length,
    palette: {
      snow: '#F1F6FA',
      needle: ['#173B34', '#214B3D', '#2B5948'],
      ice: '#86BFD9',
      deepIce: '#285775',
      night: '#101C35',
    },
    lighting: {
      lights,
      presets: capture.themePresets,
      fog: capture.scene.fog
        ? { type: capture.scene.fog.type, color: `#${capture.scene.fog.color.getHexString()}`, density: capture.scene.fog.density != null ? capture.scene.fog.density : null }
        : null,
    },
    shaderSidecars,
    binaryFormat: {
      magic: bundleMagic.toString('ascii'),
      headerBytes: 12,
      manifestEncoding: 'UTF-8 JSON',
      payloadOffsetsRelativeTo: 'start of binary payload after manifest',
      payloadByteLength,
      floatEncoding: 'IEEE-754 little-endian',
      instancePolicy: 'source order is retained; all static instances are rendered at every quality preset',
    },
    textures: [],
    materials: Array.from(materialByHash.values()),
    geometries: Array.from(geometryByHash.values()),
    objects: objectList,
    metrics: {
      meshObjects: objectList.filter(object => object.kind !== 'points').length,
      pointObjects: objectList.filter(object => object.kind === 'points').length,
      instancedObjects: objectList.filter(object => object.kind === 'instancedMesh').length,
      instances: instanceCount,
      uniqueGeometries: geometryByHash.size,
      uniqueMaterials: materialByHash.size,
      vertices: vertexCount,
      indices: indexCount,
    },
  };
  const manifest = Buffer.from(JSON.stringify(bundle), 'utf8');
  const header = Buffer.alloc(12);
  bundleMagic.copy(header, 0);
  header.writeUInt32LE(manifest.byteLength, 8);
  return { bundle, buffer: Buffer.concat([header, manifest, ...payloadParts]) };
}

function verifyBundle(buffer) {
  if (buffer.byteLength < 12 || !buffer.subarray(0, 8).equals(bundleMagic)) {
    throw new Error('Invalid Winter bundle header');
  }
  const manifestLength = buffer.readUInt32LE(8);
  const manifestEnd = 12 + manifestLength;
  if (manifestEnd > buffer.byteLength) throw new Error('Winter bundle manifest length exceeds the file size');
  const manifest = JSON.parse(buffer.toString('utf8', 12, manifestEnd));
  const payload = buffer.subarray(manifestEnd);
  if (payload.byteLength !== manifest.binaryFormat.payloadByteLength) {
    throw new Error('Winter bundle payload length does not match the manifest');
  }
  if (manifest.schemaVersion !== 1 || manifest.binaryFormat.magic !== bundleMagic.toString('ascii')) {
    throw new Error('Unsupported Winter bundle schema or magic');
  }
  if (manifest.camera.type !== 'PerspectiveCamera' || manifest.trees.length < 2) {
    throw new Error('Winter bundle is missing the perspective camera or tree rows');
  }

  const bytesPerComponent = {
    Float16: 2,
    Float32Array: 4,
    Int8Array: 1,
    Int16Array: 2,
    Int32Array: 4,
    Uint8Array: 1,
    Uint16Array: 2,
    Uint32Array: 4,
  };
  const geometryById = new Map(manifest.geometries.map(geometry => [geometry.id, geometry]));
  const materialIds = new Set(manifest.materials.map(material => material.id));
  const verifyBlock = block => {
    if (!block || !Number.isInteger(block.dataOffset) || !Number.isInteger(block.byteLength)) {
      throw new Error('Winter bundle contains an invalid binary block descriptor');
    }
    const typeBytes = bytesPerComponent[block.type];
    if (!typeBytes || block.dataOffset < 0 || block.dataOffset % 4 !== 0 || block.dataOffset + block.byteLength > payload.byteLength) {
      throw new Error(`Winter bundle binary block is invalid (${block.type})`);
    }
    if (block.byteLength % typeBytes !== 0) throw new Error(`Winter bundle block alignment is invalid (${block.type})`);
    if (block.dataSha256 && sha256(payload.subarray(block.dataOffset, block.dataOffset + block.byteLength)) !== block.dataSha256) {
      throw new Error('Winter bundle binary block checksum mismatch');
    }
  };

  for (const geometry of manifest.geometries) {
    for (const attribute of Object.values(geometry.attributes)) {
      verifyBlock(attribute);
      if (attribute.byteLength !== attribute.count * attribute.itemSize * bytesPerComponent[attribute.type]) {
        throw new Error(`Winter geometry attribute length mismatch in ${geometry.id}`);
      }
      if (attribute.decode && attribute.decode.maxAbsoluteError > Math.max(...attribute.decode.scale) / 32767 + 1e-5) {
        throw new Error(`Winter position quantization exceeds its declared error bound in ${geometry.id}`);
      }
    }
    if (geometry.index) verifyBlock(geometry.index);
  }
  for (const object of manifest.objects) {
    if (!geometryById.has(object.geometryId) || object.materialIds.some(id => !materialIds.has(id))) {
      throw new Error('Winter object references an unknown geometry or material');
    }
    if (object.instanceMatrices) verifyBlock(object.instanceMatrices);
    if (object.instanceColors) verifyBlock(object.instanceColors);
  }

  if (manifest.metrics.vertices <= 0 || manifest.metrics.instances <= 0 || manifest.objects.length <= 0) {
    throw new Error('Winter bundle does not contain renderable scene data');
  }
  return manifest;
}

function main() {
  const { capture, threeSourceHash } = createSceneCapture();
  const sceneSource = fs.readFileSync(sceneSourcePath, 'utf8');
  const { bundle, buffer } = buildBundle(capture, threeSourceHash, sceneSource);
  verifyBundle(buffer);
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(outputPath)) throw new Error(`Missing exported bundle ${path.relative(projectRoot, outputPath)}`);
    const current = fs.readFileSync(outputPath);
    if (!current.equals(buffer)) throw new Error('Winter scene bundle is stale; rerun scripts/exportWinterWallpaperScene.cjs');
  } else {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, buffer);
  }
  console.log(`${process.argv.includes('--check') ? 'Verified' : 'Exported'} ${path.relative(projectRoot, outputPath)}`);
  console.log(`Scene data: ${bundle.metrics.vertices} vertices, ${bundle.metrics.instances} instances, ${(buffer.byteLength / 1024 / 1024).toFixed(2)} MiB`);
}

main();