import {
  Color,
  Fn,
  abs,
  float,
  fract,
  fwidth,
  length,
  min,
  mix,
  positionWorld,
  pow,
  sin,
  smoothstep,
  uniform,
  uv,
  vec4,
} from 'three/webgpu';

/**
 * Week 14: the two GLSL shaders of the scene (src/shaders/etlPulse.frag and
 * src/shaders/blueprintGrid.frag) ported to TSL. The same node graph compiles
 * to WGSL on WebGPU and to GLSL on the WebGL2 fallback backend.
 */

export function createEtlPulseNodes(base: string, pulse: string, speed: number, density: number) {
  const uTime = uniform(0);
  const uBaseColor = uniform(new Color(base));
  const uPulseColor = uniform(new Color(pulse));
  const uSpeed = uniform(speed);
  const uDensity = uniform(density);

  const colorNode = Fn(() => {
    const flow = fract(uv().x.mul(uDensity).sub(uTime.mul(uSpeed)));
    const head = smoothstep(0.0, 0.16, flow).mul(float(1.0).sub(smoothstep(0.16, 0.52, flow)));
    const core = pow(head, 1.8);
    const tubeShade = abs(sin(uv().y.mul(Math.PI))).mul(0.55).add(0.45);
    const rgb = mix(uBaseColor.mul(0.72), uPulseColor.mul(1.18), core).mul(tubeShade);
    return vec4(rgb, mix(0.7, 0.98, core));
  })();

  return { colorNode, uTime };
}

export function createBlueprintGridNode(background: string, minor: string, major: string, fadeDistance: number) {
  const uBackground = uniform(new Color(background));
  const uMinor = uniform(new Color(minor));
  const uMajor = uniform(new Color(major));
  const uFade = uniform(fadeDistance);

  const colorNode = Fn(() => {
    const xz = positionWorld.xz;

    const minorScaled = xz.div(1.0);
    const minorGrid = abs(fract(minorScaled.sub(0.5)).sub(0.5)).div(fwidth(minorScaled));
    const minorLine = float(1.0).sub(min(min(minorGrid.x, minorGrid.y).div(0.9), 1.0));

    const majorScaled = xz.div(4.0);
    const majorGrid = abs(fract(majorScaled.sub(0.5)).sub(0.5)).div(fwidth(majorScaled));
    const majorLine = float(1.0).sub(min(min(majorGrid.x, majorGrid.y).div(1.15), 1.0));

    const radialFade = float(1.0).sub(smoothstep(uFade.mul(0.35), uFade, length(xz)));
    const withMinor = mix(uBackground, uMinor, minorLine.mul(0.16).mul(radialFade));
    return vec4(mix(withMinor, uMajor, majorLine.mul(0.34).mul(radialFade)), 1.0);
  })();

  return { colorNode, uBackground, uMinor, uMajor };
}

/** Source excerpts shown side by side in the lab (kept in sync with the code above). */
export const ETL_PULSE_TSL_SOURCE = `const colorNode = Fn(() => {
  const flow = fract(uv().x.mul(uDensity).sub(uTime.mul(uSpeed)));
  const head = smoothstep(0.0, 0.16, flow)
    .mul(float(1.0).sub(smoothstep(0.16, 0.52, flow)));
  const core = pow(head, 1.8);
  const tubeShade = abs(sin(uv().y.mul(Math.PI))).mul(0.55).add(0.45);
  const rgb = mix(uBaseColor.mul(0.72), uPulseColor.mul(1.18), core)
    .mul(tubeShade);
  return vec4(rgb, mix(0.7, 0.98, core));
})();

material.colorNode = colorNode; // MeshBasicNodeMaterial`;
