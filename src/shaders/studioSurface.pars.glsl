varying vec3 vStudioWorld;
varying float vStudioId;

uniform float uStudioTime;
uniform float uStudioReveal;
uniform vec3 uStudioAccent;
uniform float uStudioScan;
uniform float uStudioAudio;

float studioHash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float studioNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = studioHash(i);
  float b = studioHash(i + vec2(1.0, 0.0));
  float c = studioHash(i + vec2(0.0, 1.0));
  float d = studioHash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// Signed distance (world units) from the construction front that rises from
// the floor while the scene is revealed. Positive means not yet built.
float studioRevealEdge() {
  float front = mix(-0.4, 3.4, uStudioReveal);
  float planeEdge = vStudioWorld.y - front;
  // Grain adds at most 0.11 m and the copper rim extends another 0.06 m.
  // Outside that band the fragment is fully built or discarded either way.
  if (planeEdge < -0.17 || planeEdge > 0.11) return planeEdge;
  float grain = (studioNoise(vStudioWorld.xz * 6.0) - 0.5) * 0.22;
  return vStudioWorld.y + grain - front;
}
