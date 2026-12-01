import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SHARED_TEXTURE_NAMES } from '@/components/canvas/GlbModel';

const MODELS_DIR = join(process.cwd(), 'public', 'models-3d');

/** image name -> content hashes found across every GLB (from the binary chunk). */
function imageHashes(): Map<string, Set<string>> {
  const found = new Map<string, Set<string>>();
  for (const file of readdirSync(MODELS_DIR).filter((f) => f.endsWith('.glb'))) {
    const buf = readFileSync(join(MODELS_DIR, file));
    const jsonLength = buf.readUInt32LE(12);
    const json = JSON.parse(buf.subarray(20, 20 + jsonLength).toString('utf8')) as {
      images?: { name?: string; bufferView: number }[];
      bufferViews: { byteOffset?: number; byteLength: number }[];
    };
    const binStart = 20 + jsonLength + 8;
    for (const image of json.images ?? []) {
      const view = json.bufferViews[image.bufferView];
      const start = binStart + (view.byteOffset ?? 0);
      const hash = createHash('sha256').update(buf.subarray(start, start + view.byteLength)).digest('hex');
      const name = image.name ?? '';
      if (!found.has(name)) found.set(name, new Set());
      found.get(name)?.add(hash);
    }
  }
  return found;
}

describe('GLB assets', () => {
  it('only shares textures that are byte for byte identical in every model', () => {
    const hashes = imageHashes();
    for (const name of SHARED_TEXTURE_NAMES) {
      expect(hashes.get(name)?.size, name).toBe(1);
    }
    // The per-model baked AO reuses one name with different content: never shared
    expect((hashes.get('baked-ao')?.size ?? 0) > 1).toBe(true);
    expect(SHARED_TEXTURE_NAMES).not.toContain('baked-ao');
  });
});
