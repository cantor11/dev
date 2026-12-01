varying vec3 vWorldPosition;
varying float vViewDistance;

void main() {
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vWorldPosition = worldPosition.xyz;
  vec4 viewPosition = viewMatrix * worldPosition;
  vViewDistance = length(viewPosition.xyz);
  gl_Position = projectionMatrix * viewPosition;
}
