/**
 * What the browser can offer the 3D view, checked before its chunk downloads:
 * - `hardware`: WebGL2 on a real GPU.
 * - `software`: WebGL2 only through a software rasterizer (no GPU, blocklisted
 *   driver, some VMs). It works, but slowly, so the visitor is asked first.
 * - `none`: no WebGL2 at all.
 * The probe contexts are released right away so they never count against the
 * browser's limit of live WebGL contexts.
 */
export type WebGLSupport = 'hardware' | 'software' | 'none';

let cached: WebGLSupport | null = null;

function release(gl: WebGL2RenderingContext): void {
  gl.getExtension('WEBGL_lose_context')?.loseContext();
}

function probe(): WebGLSupport {
  if (typeof document === 'undefined') return 'none';
  try {
    const strict = document
      .createElement('canvas')
      .getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (strict) {
      release(strict);
      return 'hardware';
    }
    const loose = document.createElement('canvas').getContext('webgl2');
    if (loose) {
      release(loose);
      return 'software';
    }
  } catch {
    // Some privacy modes throw instead of returning null
  }
  return 'none';
}

export function detectWebGLSupport(): WebGLSupport {
  cached ??= probe();
  return cached;
}
