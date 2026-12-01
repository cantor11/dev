uniform vec3 uGridColor;
uniform vec3 uMajorColor;
uniform vec3 uBackgroundColor;
uniform float uCellSize;
uniform float uMajorStep;
uniform float uFadeDistance;
uniform vec2 uPulseOrigin;
uniform float uPulseAge;
uniform vec3 uPulseColor;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;

varying vec3 vWorldPosition;
varying float vViewDistance;

float gridLine(vec2 coord, float scale, float lineWidth) {
  vec2 scaled = coord / scale;
  vec2 grid = abs(fract(scaled - 0.5) - 0.5) / fwidth(scaled);
  float line = min(grid.x, grid.y);
  return 1.0 - min(line / lineWidth, 1.0);
}

// Datum pulse: one thin ring that expands from the station the camera just
// reached, like a surveyor marking a reference point on the drafting floor.
float datumPulse(vec2 coord) {
  if (uPulseAge < 0.0 || uPulseAge > 4.0) return 0.0;
  float dist = length(coord - uPulseOrigin);
  float radius = uPulseAge * 5.5;
  float width = fwidth(dist) * 1.5 + 0.04;
  float ring = 1.0 - smoothstep(0.0, width, abs(dist - radius));
  float fade = exp(-uPulseAge * 1.15) * (1.0 - smoothstep(12.0, 18.0, radius));
  return ring * fade;
}

void main() {
  vec2 xz = vWorldPosition.xz;
  float minorGrid = gridLine(xz, uCellSize, 0.9);
  float majorGrid = gridLine(xz, uCellSize * uMajorStep, 1.15);

  float dist = length(xz - vec2(0.0, -5.0));
  float radialFade = 1.0 - smoothstep(uFadeDistance * 0.35, uFadeDistance, dist);

  vec3 color = uBackgroundColor;
  color = mix(color, uGridColor, minorGrid * 0.16 * radialFade);
  color = mix(color, uMajorColor, majorGrid * 0.34 * radialFade);
  color = mix(color, uPulseColor, datumPulse(xz) * 0.55);
  // Same fog as the scene so the floor melts into the sky horizon
  color = mix(color, uFogColor, smoothstep(uFogNear, uFogFar, vViewDistance));

  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
