#!/usr/bin/env node
/**
 * Bundle budget for the production build (run after `npm run build:pages`).
 *
 * - Every named chunk has a gzip ceiling about 10% above its size when the
 *   budget was set, so growth is a decision, not an accident.
 * - Both language entries must keep first-paint JavaScript limited to the
 *   shared cover and vendor chunks. Three.js, R3F and Rapier stay off the cover.
 *
 * Exit code 1 lists every chunk over budget.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const ASSETS = path.join(DIST, 'assets');

/** gzip KB ceilings (measured 2026-12-01, +~10%). */
const BUDGET_KB = {
  'main.js': 22,
  'main.css': 13,
  'react-vendor.js': 52,
  'vite-runtime.js': 3,
  'PortfolioPage.js': 56,
  // One-page portfolio with console, project domain filter, scrollytelling and contact form (2026-12-02);
  // the assistant is its own lazy chunk and its styles ship as ClassicPage.css
  'ClassicPage.js': 17,
  'ClassicPage.css': 4,
  // Shared by the 2D and 3D views. The cover doesn't download it.
  'projectCases.js': 16,
  'AssistantPanel.js': 8,
  'gsap-motion.js': 30,
  'three-core.js': 190,
  'r3f-ecosystem.js': 200,
  'three-webgpu.js': 162,
  'physics-rapier.js': 825,
  'TslLab.js': 4,
  'OrderDrop.js': 3,
};
/** Any other chunk (small lazy pieces). */
const DEFAULT_KB = 8;
const COVER_CHUNKS = ['main', 'vite-runtime', 'react-vendor'];

if (!fs.existsSync(ASSETS)) {
  console.error('[bundle] dist/assets not found: run `npm run build:pages` first.');
  process.exit(1);
}

const sizes = new Map();
for (const file of fs.readdirSync(ASSETS)) {
  if (!/\.(js|css)$/.test(file)) continue;
  const name = file.replace(/-[\w-]{8}\.(js|css)$/, '.$1');
  const kb = zlib.gzipSync(fs.readFileSync(path.join(ASSETS, file)), { level: 9 }).length / 1024;
  sizes.set(name, (sizes.get(name) ?? 0) + kb);
}

const failures = [];
for (const [name, kb] of [...sizes].sort((a, b) => b[1] - a[1])) {
  const limit = BUDGET_KB[name] ?? DEFAULT_KB;
  const ok = kb <= limit;
  console.log(`${ok ? 'ok  ' : 'OVER'} ${name.padEnd(22)} ${kb.toFixed(1).padStart(6)} KB / ${limit} KB`);
  if (!ok) failures.push(`${name}: ${kb.toFixed(1)} KB > ${limit} KB`);
}

for (const entry of ['index.html', 'en/index.html']) {
  const html = fs.readFileSync(path.join(DIST, entry), 'utf8');
  const modules = [...html.matchAll(/<(?:script[^>]+type="module"[^>]+src|link[^>]+rel="modulepreload"[^>]+href)="[^"]*\/([\w-]+)-[\w-]{8}\.js"/g)]
    .map((match) => match[1]);
  console.log(`${entry} initial modules: ${modules.join(', ') || '(none)'}`);
  const unexpected = modules.filter((name) => !COVER_CHUNKS.includes(name));
  if (!modules.includes('main')) failures.push(`${entry} is missing the shared entry script`);
  if (unexpected.length > 0) failures.push(`${entry} loads ${unexpected.join(', ')}`);
}

if (failures.length > 0) {
  console.error(`\n[bundle] Budget exceeded:\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log('\n[bundle] Within budget.');
