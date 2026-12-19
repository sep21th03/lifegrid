# Winter wallpaper scene bundle

`winter-scene-v1.bin` is generated from the current Winter Three.js scene without changing its runtime renderer:

```sh
npm run generate:winter-wallpaper-scene
npm run check:winter-wallpaper-scene
```

The exporter evaluates the bundled scene at a 390×844 reference viewport, then stores its perspective camera, lake and tree configuration, world transforms, indexed geometry, source-order instanced transforms/colors, material values, day/night light presets, renderer color space/tone mapping/exposure, per-particle snowfall motion, and custom shader sources/uniforms. The native renderer builds a half-resolution cached reflection target and a per-frame refraction snapshot for the ice; the current source scene has no image texture maps to pack.

## Binary layout

- 8-byte magic: `LGWLP001`.
- 4-byte unsigned little-endian manifest length.
- UTF-8 JSON manifest with schema version `1`.
- Binary payload; geometry and instance-block offsets are relative to the start of this payload and aligned to four bytes.
- Numeric blocks include their element type, byte length, and SHA-256 checksum. Position attributes use normalized signed 16-bit values with per-geometry scale/offset; normals use normalized signed 16-bit values, colors use normalized unsigned 8-bit values, and UV/point-size attributes use 16-bit floats. Other attribute and index types are retained.

The exporter verifies header, manifest/payload lengths, block alignment and checksums, object references, scene presence, and the maximum position quantization error before writing. `--check` rebuilds in memory and compares the deterministic result with the checked-in asset.

## Format choice and measured source size

The scene is built procedurally at runtime and contains merged geometry, instanced foliage, and custom shader materials rather than a canonical authored GLB. A standard glTF export would still require custom sidecar shader data and exact instance/scene-construction handling, plus a native importer; the versioned compact bundle preserves the constructed source meshes and their placements directly, with no added importer dependency. The high-quality source capture contains 686,722 unique-geometry vertices and 32,493 instances in a 16.09 MiB binary bundle; every static instance is drawn at every quality preset, while snowfall uses the exact particle counts declared by the Three.js quality profile. The shared wallpaper engine owns generic geometry/instance bounds, normal transforms, color conversion, lighting profiles, and draw budgets so future theme adapters can reuse them.

Visual baseline: the LifeGrid Winter scene and wallpaper preview are both captured at 720×1600 (9:20). Compare only the shared scene region; app content overlays can include personal LifeGrid data and should not be committed as image artifacts.

The scene adapter declares GLES 3 as the minimum. The capability fallback uses a privacy-scrubbed 720×700 crop containing only the source scene's sky, trees, shore, and near-lake region; the wallpaper service extends the lake with a small Canvas gradient and sparse ice veins. It is only drawn when GLES/capabilities are unavailable or initialization fails; normal rendering remains live GLES.