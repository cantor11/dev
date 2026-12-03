import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import glsl from 'vite-plugin-glsl';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Day of the build: feeds the JSON-LD `dateModified` and the sitemap `lastmod`. */
const BUILD_DATE = new Date().toISOString().slice(0, 10);

/**
 * Content Security Policy for the deployed site. GitHub Pages cannot send
 * headers, so it goes in a meta tag, and only in production (the dev server
 * injects inline scripts for HMR). Every source is the site itself:
 * - The theme bootstrap is inlined so it can run before paint without a request;
 *   its exact source is authorized by a hash in this policy and in Vercel's header.
 * - 'wasm-unsafe-eval': Rapier and the DRACO decoder compile WebAssembly;
 * - blob: workers and scripts: the DRACO decoder and troika (3D text) run in
 *   workers built from blob URLs, and troika's worker importScripts() its
 *   own blob modules (blocking that left the station labels, and the loader
 *   waiting for them, hanging forever);
 * - data:/blob: images: textures embedded in the GLBs are decoded as blobs;
 * - 'unsafe-inline' styles: React style props and the CSS custom properties
 *   written at runtime (pointer light, magnetic CTA).
 */
function contactEndpointOrigin(): string {
  const raw = (process.env.VITE_CONTACT_ENDPOINT ?? '').trim();
  if (!raw || raw.startsWith('/')) return '';
  try {
    return new URL(raw).origin;
  } catch {
    return '';
  }
}

const CONTACT_ORIGIN = contactEndpointOrigin();

function contentSecurityPolicy(themeScriptHash: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' '${themeScriptHash}' 'wasm-unsafe-eval' blob: https://challenges.cloudflare.com`,
    "worker-src 'self' blob:",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self' blob: data: https://challenges.cloudflare.com${CONTACT_ORIGIN ? ` ${CONTACT_ORIGIN}` : ''}`,
    'frame-src https://challenges.cloudflare.com',
    "media-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

function productionHead(): Plugin {
  let outDir = 'dist';
  let themeHash: string;
  return {
    name: 'production-head',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
      const entry = fs.readFileSync(path.join(config.root, 'index.html'), 'utf8');
      const themeSource = entry.match(/<script data-theme-init>([\s\S]*?)<\/script>/)?.[1];
      if (themeSource === undefined) throw new Error('Missing inline theme bootstrap');
      themeHash = `sha256-${createHash('sha256')
        .update(themeSource.replace(/\r\n?/g, '\n'))
        .digest('base64')}`;
      const vercelHeaders = fs.readFileSync(path.join(__dirname, 'vercel.json'), 'utf8');
      if (!vercelHeaders.includes(`'${themeHash}'`)) {
        throw new Error(`Update the theme bootstrap hash in vercel.json to '${themeHash}'`);
      }
    },
    transformIndexHtml(html) {
      return html
        .replace(
          '<meta charset="UTF-8" />',
          `<meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy(themeHash)}" />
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

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [
    react(),
    tailwindcss(),
    glsl({
      include: ['**/*.glsl', '**/*.vert', '**/*.frag'],
      defaultExtension: 'glsl',
    }),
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
