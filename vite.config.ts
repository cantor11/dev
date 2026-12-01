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

/** Day of the build: feeds the JSON-LD `dateModified` and the sitemap `lastmod`. */
const BUILD_DATE = new Date().toISOString().slice(0, 10);

/**
 * Content Security Policy for the deployed site. GitHub Pages cannot send
 * headers, so it goes in a meta tag, and only in production (the dev server
 * injects inline scripts for HMR). Every source is the site itself:
 * - 'wasm-unsafe-eval': Rapier and the DRACO decoder compile WebAssembly;
 * - blob: workers and scripts: the DRACO decoder and troika (3D text) run in
 *   workers built from blob URLs, and troika's worker importScripts() its
 *   own blob modules (blocking that left the station labels, and the loader
 *   waiting for them, hanging forever);
 * - data:/blob: images: textures embedded in the GLBs are decoded as blobs;
 * - 'unsafe-inline' styles: React style props and the CSS custom properties
 *   written at runtime (pointer light, magnetic CTA).
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval' blob:",
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' blob: data:",
  "media-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

function productionHead(): Plugin {
  let outDir = 'dist';
  return {
    name: 'production-head',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    transformIndexHtml(html) {
      return html
        .replace(
          '<meta charset="UTF-8" />',
          `<meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}" />
    <meta name="referrer" content="strict-origin-when-cross-origin" />`,
        )
        .replace(/"dateModified": "\d{4}-\d{2}-\d{2}"/, `"dateModified": "${BUILD_DATE}"`);
    },
    closeBundle() {
      const sitemap = path.join(outDir, 'sitemap.xml');
      if (!fs.existsSync(sitemap)) return;
      const xml = fs.readFileSync(sitemap, 'utf8').replace(/<lastmod>[^<]*<\/lastmod>/g, `<lastmod>${BUILD_DATE}</lastmod>`);
      fs.writeFileSync(sitemap, xml);
    },
  };
}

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
    productionHead(),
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
      // The portfolio and a designed 404 page (served by Vercel and GitHub Pages for missing routes)
      input: {
        index: path.resolve(__dirname, 'index.html'),
        notFound: path.resolve(__dirname, '404.html'),
      },
      output: {
        manualChunks(id) {
          // Vite's dynamic-import preload helper must not be hoisted into a 3D chunk,
          // otherwise the entry statically imports three + R3F just to reach it
          if (
            id.includes('vite/preload-helper') ||
            id.includes('vite/modulepreload-polyfill') ||
            id.includes('commonjsHelpers')
          ) {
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
