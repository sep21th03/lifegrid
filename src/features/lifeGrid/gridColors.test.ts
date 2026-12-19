import { getTransparentSpringGridColors } from './gridColors';

describe('getTransparentSpringGridColors', () => {
  it('keeps elapsed, recent, milestone, and current cells distinct over the scene', () => {
    const colors = getTransparentSpringGridColors();

    expect(colors.lived).toBe('#B7DCCD');
    expect(colors.recent).toBe('#F4A6BF');
    expect(colors.milestone).toBe('#C95682');
    expect(colors.currentCore).toBe('#F5FAF7');
    expect(new Set([colors.lived, colors.recent, colors.milestone]).size).toBe(3);
    expect(colors.currentGlow[0]).toBe('rgba(232, 161, 188, 0.95)');
  });
});