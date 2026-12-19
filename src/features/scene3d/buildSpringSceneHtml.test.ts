import { buildSpringSceneHtml } from './buildSpringSceneHtml';

const buildScene = (isDark = false) =>
  buildSpringSceneHtml({
    isDark,
    anim: true,
    leaves: true,
    quality: 1,
    fullScreen: true,
    wishes: [],
  });

describe('buildSpringSceneHtml', () => {
  it('uses the spring lake palette and a lighter foreground density', () => {
    const html = buildScene();

    expect(html).toContain('lake:0x317c79,blossom:0xe8a1bc');
    expect(html).toContain('buildGrass(1800,300);buildLitter(380)');
    expect(html).toContain('for(let i=0;i<180;i++){const px=rr()*w');
    expect(html).toContain('leafN:2500,leaf:1.0,shadow:true');
    expect(html).not.toContain('buildGrass(5200,820);buildLitter(1100)');
  });

  it('brightens night water without removing water interaction APIs', () => {
    const html = buildScene(true);

    expect(html).toContain('hemi.intensity=night?.76:.92');
    expect(html).toContain('night?[.13,.34,.36]:[.192,.486,.475]');
    expect(html).toContain('function startWaterWake');
    expect(html).toContain('function moveWaterWake');
    expect(html).toContain('endWaterWake');
  });

  it('updates the water refraction less often at the highest quality', () => {
    const html = buildScene();

    expect(html).toContain(
      'const updateRefraction=RT.on&&(frameId==null||(S.q===1?frameId%4===2:frameId%3===0));',
    );
    expect(html).not.toContain(
      'const updateRefraction=RT.on&&(frameId==null||(S.q===1?frameId%4===2:frameId%2===0));',
    );
  });

  it('keeps the output resolution sharp while reducing work through quality presets', () => {
    const html = buildScene();

    expect(html).toContain('antialias:false');
    expect(html).toContain('[1,1.08,1.25][q]');
    expect(html).toContain('targetMs=1000/60');
    expect(html).toContain('const now=performance.now(),target=60;');
    expect(html).toContain('if(S.anim&&motes&&motes.visible)');
    expect(html).not.toContain('autoScale');
  });

  it('signals readiness only after the first scene frame is rendered', () => {
    const html = buildScene();

    expect(html).toContain(
      "renderWorld(frameN%2===1,frameN);if(!firstFrameReady){firstFrameReady=true;post({type:'ready'});}",
    );
  });
});
