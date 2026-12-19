const assert = require('node:assert/strict');
const { Buffer } = require('node:buffer');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const bundlePath = path.resolve(__dirname, '../android/app/src/main/assets/wallpaper/winter-scene-v1.bin');
const bytes = fs.readFileSync(bundlePath);
const magic = Buffer.from('LGWLP001');
assert.ok(bytes.subarray(0, 8).equals(magic), 'bundle magic must identify schema version 1');
const manifestLength = bytes.readUInt32LE(8);
const manifestStart = 12;
const payloadStart = manifestStart + manifestLength;
const manifest = JSON.parse(bytes.toString('utf8', manifestStart, payloadStart));
const payload = bytes.subarray(payloadStart);

const byteWidths = {
  Float16: 2,
  Float32Array: 4,
  Int8Array: 1,
  Int16Array: 2,
  Int32Array: 4,
  Uint8Array: 1,
  Uint16Array: 2,
  Uint32Array: 4,
};

function verifyBlock(block) {
  assert.ok(Number.isInteger(block.dataOffset));
  assert.ok(Number.isInteger(block.byteLength));
  assert.equal(block.dataOffset % 4, 0, 'binary blocks should be four-byte aligned');
  assert.ok(block.dataOffset >= 0 && block.dataOffset + block.byteLength <= payload.byteLength);
  assert.ok(byteWidths[block.type], `unknown binary component type ${block.type}`);
  assert.equal(block.byteLength % byteWidths[block.type], 0);
  const contents = payload.subarray(block.dataOffset, block.dataOffset + block.byteLength);
  assert.equal(crypto.createHash('sha256').update(contents).digest('hex'), block.dataSha256);
  return contents;
}

test('exports source camera, viewport, lake, and both tree rows', () => {
  assert.equal(manifest.schemaVersion, 1);
  assert.deepEqual(manifest.referenceViewport, { width: 390, height: 844, aspect: 390 / 844 });
  assert.deepEqual(manifest.camera.position, [0, 12.5, 29]);
  assert.deepEqual(manifest.camera.target, [0, 0, -7]);
  assert.equal(manifest.camera.fov, 44);
  assert.ok(manifest.lake.ax > 0);
  assert.ok(manifest.lake.az > 0);
  assert.ok(manifest.treeDefinitionCount >= 10);
  assert.ok(manifest.trees.some(tree => tree.x < 0));
  assert.ok(manifest.trees.some(tree => tree.x > 0));
  assert.ok(manifest.objects.some(object => object.dayOnly));
  assert.ok(manifest.objects.some(object => object.nightOnly));
});

test('packs every geometry attribute and index range with a valid checksum', () => {
  const geometryIds = new Set();
  for (const geometry of manifest.geometries) {
    geometryIds.add(geometry.id);
    for (const [name, attribute] of Object.entries(geometry.attributes)) {
      verifyBlock(attribute);
      assert.equal(attribute.byteLength, attribute.count * attribute.itemSize * byteWidths[attribute.type], name);
      if (name === 'position' && attribute.decode) {
        assert.ok(attribute.decode.maxAbsoluteError <= Math.max(...attribute.decode.scale) / 32767 + 1e-5);
      }
    }
    if (geometry.index) verifyBlock(geometry.index);
  }
  assert.ok(manifest.objects.every(object => geometryIds.has(object.geometryId)));
});

test('retains source-order instances, shader sidecars, and material metadata', () => {
  assert.ok(manifest.metrics.instances >= 10000);
  assert.ok(manifest.metrics.instancedObjects > 0);
  assert.equal(manifest.binaryFormat.instancePolicy, 'source order is retained; all static instances are rendered at every quality preset');
  assert.ok(manifest.shaderSidecars.ice.fragmentSource.includes('uResolution'));
  assert.ok(manifest.materials.some(material => material.role === 'ice'));
  const materialIds = new Set(manifest.materials.map(material => material.id));
  for (const object of manifest.objects) {
    assert.ok(object.materialIds.every(id => materialIds.has(id)));
    if (object.instanceMatrices) {
      const matrices = verifyBlock(object.instanceMatrices);
      assert.equal(object.instanceCount * 16 * Float32Array.BYTES_PER_ELEMENT, matrices.byteLength);
      if (object.instanceColors) verifyBlock(object.instanceColors);
    }
  }
});

test('exports source lighting presets, output color space, and tone mapping settings', () => {
  assert.deepEqual(manifest.rendering, { colorSpace: 'srgb', toneMapping: 'aces-filmic', exposure: 1.08 });
  assert.equal(manifest.lighting.presets.day.hemisphere.intensity, 1.35);
  assert.equal(manifest.lighting.presets.night.hemisphere.intensity, 1.04);
  assert.equal(manifest.lighting.presets.day.directional[0].intensity, 1.75);
  assert.equal(manifest.lighting.presets.night.directional[0].intensity, 0.48);
  assert.equal(manifest.lighting.presets.day.fog.density, 0.009);
});

test('preserves per-particle snowfall motion data in the exported scene', () => {
  const snow = manifest.objects.find(object => object.name === 'wallpaper-snowfall');
  assert.ok(snow, 'snowfall points should be explicitly identified in the bundle');
  assert.deepEqual(snow.particleCountByQuality, { powerSaving: 240, balanced: 400, high: 620 });
  const geometry = manifest.geometries.find(item => item.id === snow.geometryId);
  assert.ok(geometry.attributes.color, 'snow points should retain their source motion profile');
  assert.equal(geometry.attributes.color.count, geometry.attributes.position.count);
  assert.equal(geometry.attributes.color.itemSize, 3);
});

test('preserves the source tree branch, needle, and snow-clump meshes', () => {
  const treeObjects = role => manifest.objects.filter(object => object.treeRole === role);
  const snowBoughs = treeObjects('tree-snow-boughs');
  const needles = treeObjects('tree-needles');
  const snowClumps = treeObjects('tree-snow-clumps');
  const rockSnowCaps = treeObjects('rock-snow-caps');

  assert.equal(snowBoughs.length, 26);
  assert.equal(needles.length, 26);
  assert.equal(snowClumps.length, 26);
  assert.equal(rockSnowCaps.length, 1);
  const clumpGeometry = manifest.geometries.find(geometry => geometry.id === snowClumps[0].geometryId);
  assert.ok(!clumpGeometry.index);
  assert.equal(clumpGeometry.attributes.position.count, 240);
  assert.ok(snowBoughs.every(object => object.visible && (object.instanceCount || 0) === 0));
  assert.ok(needles.every(object => object.visible && object.instanceCount > 0 && object.instanceColors));
  assert.ok(snowClumps.every(object => object.visible && object.instanceCount > 0 && !object.instanceColors));
  const snowMaterial = manifest.materials.find(material => material.color === '#f1f6fa' && material.roughness === 0.84);
  const foliageMaterial = manifest.materials.find(material => material.color === '#193e36' && material.roughness === 0.88);
  assert.ok(snowMaterial);
  assert.ok(foliageMaterial);
  assert.equal(snowMaterial.metalness, 0);
  assert.equal(snowMaterial.side, 0);
  assert.ok(foliageMaterial.sourceOrder < snowMaterial.sourceOrder);
  assert.ok(snowBoughs.every(object => object.materialIds.includes(snowMaterial.id)));
  assert.ok(snowClumps.every(object => object.materialIds.includes(snowMaterial.id)));
  assert.equal(rockSnowCaps[0].instanceCount, 17);
  assert.ok(rockSnowCaps[0].materialIds.includes(snowMaterial.id));
  assert.ok(needles.every(object => !object.frustumCulled));
  assert.ok(snowClumps.every(object => !object.frustumCulled));
  assert.ok(snowClumps.reduce((total, object) => total + object.instanceCount, 0) > 10_000);
});

test('preserves source objects that explicitly disable frustum culling', () => {
  const ice = manifest.objects.find(object => object.materialIds.some(id =>
    manifest.materials.find(material => material.id === id)?.role === 'ice'));
  const snow = manifest.objects.find(object => object.name === 'wallpaper-snowfall');
  const iceMaterial = manifest.materials.find(material => material.role === 'ice');

  assert.ok(iceMaterial);
  assert.equal(iceMaterial.side, 2);
  assert.equal(ice.frustumCulled, false);
  assert.equal(snow.frustumCulled, false);
});

test('preserves day-only cloud visibility and its low-opacity source material', () => {
  const clouds = manifest.objects.filter(object => object.dayOnly);

  assert.equal(clouds.length, 7);
  assert.ok(clouds.every(object => object.visible));
  assert.ok(clouds.every(object => {
    const material = manifest.materials.find(item => item.id === object.materialIds[0]);
    return material && material.transparent && material.opacity === 0.09;
  }));
});

test('smooths the source mountain normals without changing their positions or placements', () => {
  const geometryById = new Map(manifest.geometries.map(geometry => [geometry.id, geometry]));
  const mountains = manifest.objects.filter(object =>
    geometryById.get(object.geometryId).normalSmoothing === 'weld-duplicate-mountain-vertices');
  assert.equal(mountains.length, 5);
  for (const object of mountains) {
    const geometry = geometryById.get(object.geometryId);
    assert.equal(geometry.normalSmoothing, 'weld-duplicate-mountain-vertices');
    const positions = verifyBlock(geometry.attributes.position);
    const normals = verifyBlock(geometry.attributes.normal);
    const seen = new Map();
    let duplicateCount = 0;
    for (let index = 0; index < geometry.attributes.position.count; index++) {
      const positionOffset = index * geometry.attributes.position.itemSize * 2;
      const normalOffset = index * geometry.attributes.normal.itemSize * 2;
      const key = [0, 1, 2].map(axis => positions.readInt16LE(positionOffset + axis * 2)).join(',');
      const normal = [0, 1, 2].map(axis => normals.readInt16LE(normalOffset + axis * 2));
      if (seen.has(key)) {
        duplicateCount++;
        assert.deepEqual(normal, seen.get(key));
      } else {
        seen.set(key, normal);
      }
    }
    assert.ok(duplicateCount > 0);
    assert.ok(object.matrixWorld[14] < -60);
  }
});

test('manifest and payload lengths match the versioned binary container', () => {
  assert.equal(payload.byteLength, manifest.binaryFormat.payloadByteLength);
  assert.equal(bytes.byteLength, payloadStart + payload.byteLength);
  assert.equal(manifest.binaryFormat.magic, magic.toString('ascii'));
  assert.ok(manifest.source.sceneSha256.length === 64);
});