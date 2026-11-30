import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  patchStudioMaterial,
  resolveEmitter,
  studioDepthMaterial,
  studioUniforms,
} from '@/shaders/studioSurface';
import { createChamferBoxGeometry, createChamferPrismGeometry } from '@/utils/chamferGeometry';

function triangleCount(geometry: THREE.BufferGeometry): number {
  return geometry.getAttribute('position').count / 3;
}

function everyFaceOutward(geometry: THREE.BufferGeometry): boolean {
  const pos = geometry.getAttribute('position');
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    const normal = b.clone().sub(a).cross(c.clone().sub(a));
    const centroid = a.clone().add(b).add(c).divideScalar(3);
    if (normal.dot(centroid) <= 0) return false;
  }
  return true;
}

function compileWith(material: THREE.Material, lib: 'standard' | 'depth') {
  const source = THREE.ShaderLib[lib];
  const shader = {
    uniforms: {} as Record<string, THREE.IUniform>,
    vertexShader: source.vertexShader,
    fragmentShader: source.fragmentShader,
  };
  material.onBeforeCompile(shader as never, {} as THREE.WebGLRenderer);
  return shader;
}

describe('Week 12 topology: chamfered low-poly primitives', () => {
  it('builds a 44-triangle chamfered box with every face pointing outward', () => {
    const box = createChamferBoxGeometry(1, 0.5, 0.8, 0.05);
    expect(triangleCount(box)).toBe(44);
    expect(everyFaceOutward(box)).toBe(true);
    box.computeBoundingBox();
    expect(box.boundingBox!.max.x).toBeCloseTo(0.5);
    expect(box.boundingBox!.max.y).toBeCloseTo(0.25);
  });

  it('builds faceted prisms with chamfered rims and outward winding', () => {
    const segments = 8;
    const prism = createChamferPrismGeometry(0.28, 0.31, 0.14, segments, 0.014);
    expect(triangleCount(prism)).toBe(2 * (segments - 2) + 3 * segments * 2);
    expect(everyFaceOutward(prism)).toBe(true);
  });
});

describe('Week 13 GLSL: studio surface material extension', () => {
  it('maps baked material names to emitter behaviours', () => {
    expect(resolveEmitter('ledSage')).toBe('led');
    expect(resolveEmitter('ledCopper')).toBe('led');
    expect(resolveEmitter('beaconLens')).toBe('beacon');
    expect(resolveEmitter('darkAnodized')).toBeNull();
  });

  it('injects reveal, scan and LED chunks while sharing the global uniforms', () => {
    const material = new THREE.MeshStandardMaterial({ name: 'ledSage' });
    patchStudioMaterial(material, 'test-model');
    const shader = compileWith(material, 'standard');

    expect(shader.vertexShader).toContain('vStudioWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    expect(shader.fragmentShader).toContain('#define STUDIO_PULSE_LED');
    expect(shader.fragmentShader).toContain('if (studioEdge > 0.0) discard;');
    expect(shader.fragmentShader).toContain('totalEmissiveRadiance += uStudioAccent');
    expect(shader.uniforms.uStudioReveal).toBe(studioUniforms.uStudioReveal);
    expect(material.customProgramCacheKey()).toBe('studio-surface-led');
  });

  it('patches each material once and keeps shadow depth in sync with the reveal', () => {
    const material = new THREE.MeshStandardMaterial({ name: 'satinCopper' });
    patchStudioMaterial(material, 'first');
    const firstHook = material.onBeforeCompile;
    patchStudioMaterial(material, 'second');
    expect(material.onBeforeCompile).toBe(firstHook);
    expect(material.userData.studioScanKey).toBe('first');

    const depth = compileWith(studioDepthMaterial, 'depth');
    expect(depth.fragmentShader).toContain('if (studioEdge > 0.0) discard;');
    expect(depth.uniforms.uStudioReveal).toBe(studioUniforms.uStudioReveal);
  });
});
