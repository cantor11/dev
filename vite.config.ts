import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import glsl from 'vite-plugin-glsl';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [
    react(),
    tailwindcss(),
    glsl({
      include: ['**/*.glsl', '**/*.vert', '**/*.frag'],
      defaultExtension: 'glsl',
    }),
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
