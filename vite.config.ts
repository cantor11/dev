import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import glsl from 'vite-plugin-glsl';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * public/ also holds the inputs of scripts/build-assets.mjs (metal PNGs and
 * screen renders that end up inside the GLBs, the DRACO encoder, raw models).
 * Nothing requests them at runtime, so they are removed from dist after the
 * build instead of being deployed.
 */
const BUILD_ONLY_ASSETS = [
  'textures/screens',
  'textures/pbr/metal-albedo.png',
  'textures/pbr/metal-normal.png',
  'textures/pbr/metal-roughness.png',
  'draco/draco_encoder.js',
  'models-3d/raw',
];

function pruneBuildOnlyAssets(): Plugin {
  let outDir = 'dist';
  return {
    name: 'prune-build-only-assets',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      for (const relative of BUILD_ONLY_ASSETS) {
        fs.rmSync(path.join(outDir, relative), { recursive: true, force: true });
      }
    },
  };
}

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [
    react(),
    tailwindcss(),
    glsl({
      include: ['**/*.glsl', '**/*.vert', '**/*.frag'],
      defaultExtension: 'glsl',
    }),
    pruneBuildOnlyAssets(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Vite's dynamic-import preload helper must not be hoisted into a 3D chunk,
          // otherwise the entry statically imports three + R3F just to reach it
          if (id.includes('vite/preload-helper') || id.includes('commonjsHelpers')) {
            return 'vite-runtime';
          }
          // React runtime stays separate so the 2D landing never pulls the 3D chunks
          if (/node_modules\/(react|react-dom|scheduler|zustand|use-sync-external-store)\//.test(id)) {
            return 'react-vendor';
          }
          // The WebGPU build (TSL lab) is a separate, on-demand chunk
          if (id.includes('node_modules/three/build/three.webgpu')) return 'three-webgpu';
          // Rapier (WASM inlined) only loads when the GSS order drop is opened
          if (id.includes('node_modules/@react-three/rapier/') || id.includes('node_modules/@dimforge/')) {
            return 'physics-rapier';
          }
          if (id.includes('node_modules/three/')) return 'three-core';
          if (
            id.includes('node_modules/@react-three/') ||
            id.includes('node_modules/postprocessing/')
          ) {
            return 'r3f-ecosystem';
          }
          if (id.includes('node_modules/gsap/')) return 'gsap-motion';
          return undefined;
        },
      },
    },
  },
});
