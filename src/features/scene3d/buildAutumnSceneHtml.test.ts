import { buildAutumnSceneHtml } from './buildAutumnSceneHtml';

describe('buildAutumnSceneHtml', () => {
  it('throttles water render targets while keeping the main scene render active', () => {
    const html = buildAutumnSceneHtml({
      isDark: false,
      anim: true,
      leaves: true,
      quality: 2,
      fullScreen: true,
      wishes: [],
    });

    expect(html).toContain('const reflectionInterval=S.q===1?3:2;');
    expect(html).toContain('const refractionInterval=S.q===1?4:3;');
    expect(html).toContain('renderWorld(frameN === 1, frameN);');
    expect(html).toContain('R.render(scene,cam);');
  });
});