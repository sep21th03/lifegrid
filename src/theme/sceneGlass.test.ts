import { getSceneGlassSurfaceStyle } from './sceneGlass';

describe('getSceneGlassSurfaceStyle', () => {
  it('keeps the scene visible behind a translucent accent-edged surface', () => {
    const style = getSceneGlassSurfaceStyle('#E8A1BC');

    expect(style.backgroundColor).toBe('rgba(18, 35, 32, 0.46)');
    expect(style.borderColor).toBe('#E8A1BC88');
    expect(style.borderTopColor).toBe('rgba(245, 250, 247, 0.56)');
  });
});