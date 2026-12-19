import { buildWinterSceneHtml } from './buildWinterSceneHtml';
import { extractSceneScript } from './buildUnifiedSceneHostHtml';

const buildScene = (isDark = false) =>
  buildWinterSceneHtml({
    isDark,
    anim: true,
    snow: true,
    quality: 2,
    autoQuality: true,
    fullScreen: true,
    wishes: ['Stay present'],
  });
const buildScript = (isDark = false) => extractSceneScript(buildScene(isDark));

describe('buildWinterSceneHtml', () => {
  it('builds the winter palette and a two-sided spruce lake scene', () => {
    const script = buildScript();

    expect(script).toMatch(/0xf1f6fa/i);
    expect(script).toMatch(/0x193e36/i);
    expect(script).toContain('vec3(.525,.749,.851)');
    expect(script).toContain('vec3(.157,.341,.459)');
    expect(script).toMatch(/treeDefs\s*=\s*\[/);
    expect(script).toMatch(/<\s*16/);
    expect(script).toMatch(/lakeSurfaceGeometry\(0\.015,\s*38,\s*192\)/);
  });

  it('provides interactive fractures, drag continuation, and timed refreezing', () => {
    const script = buildScript();

    expect(script).toContain('fracture(');
    expect(script).toMatch(/life:\s*4\.15/);
    expect(script).toMatch(/fractures\.length\s*>=\s*7/);
    expect(script).toContain('startWaterWake');
    expect(script).toContain('moveWaterWake');
    expect(script).toContain('endWaterWake');
  });

  it('supports day/night, snowfall, pause, and emits ready after the first render', () => {
    const script = buildScript(true);

    expect(script).toContain('"isDark":true');
    expect(script).toContain('uNight');
    expect(script).toContain('snowPoints.visible');
    expect(script).toContain('setPaused');
    const firstRender = script.indexOf('renderer.render(scene');
    const readyMessage = script.search(/post\(\{\s*type:\s*['"]ready['"]\s*\}\)/);
    expect(firstRender).toBeGreaterThanOrEqual(0);
    expect(readyMessage).toBeGreaterThan(firstRender);
  });

  it('keeps the scene crisp and scales render work with a 60 FPS target', () => {
    const script = buildScript();

    expect(script).toMatch(/antialias:\s*false/);
    expect(script).toContain('[1, 1.08, 1.28][quality]');
    expect(script).toContain('activeSnowCount = [240, 400, 620][quality]');
    expect(script).toContain('const FRAME_INTERVAL = 1000 / 60');
    expect(script).toContain('const reflectionInterval = [6, 4, 2][quality]');
    expect(script).toContain('autoQualityEnabled');
    expect(script).toContain('const branchDepth = drag ? (quality === 2 ? 1 : 0) : 2');
    expect(script).toContain('"autoQuality":true');
  });

  it('extracts valid scene JavaScript for the persistent unified host', () => {
    const script = buildScript();

    expect(script).toContain('startWaterWake');
    expect(script).toContain('function winterScene(config)');
    expect(script).not.toContain('[bytecode]');
    expect(script).not.toContain('WinterSceneOptions');
    // eslint-disable-next-line no-new-func
    expect(() => new Function(script)).not.toThrow();
  });
});