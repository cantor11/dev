import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

export async function generateStudioCubemap(rootDir) {
  const cubemapDir = path.join(rootDir, 'public', 'cubemap', 'studio');
  fs.mkdirSync(cubemapDir, { recursive: true });

  const faces = {
    py: `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#2A2723"/>
      <rect x="28" y="28" width="200" height="200" rx="18" fill="#FFF4E4" fill-opacity="0.88"/>
      <rect x="52" y="52" width="152" height="152" rx="10" fill="#FFFFFF"/>
    </svg>`,
    ny: `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#141311"/>
      <rect x="16" y="16" width="224" height="224" fill="#1C1A17"/>
    </svg>`,
    px: `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#36322C"/>
          <stop offset="55%" stop-color="#22201C"/>
          <stop offset="100%" stop-color="#141311"/>
        </linearGradient>
      </defs>
      <rect width="256" height="256" fill="url(#g)"/>
      <rect x="20" y="36" width="216" height="28" rx="4" fill="#F5E6D3" fill-opacity="0.65"/>
      <rect x="40" y="116" width="176" height="6" fill="#EB8647" fill-opacity="0.45"/>
    </svg>`,
    nx: `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#33373E"/>
          <stop offset="55%" stop-color="#202226"/>
          <stop offset="100%" stop-color="#141311"/>
        </linearGradient>
      </defs>
      <rect width="256" height="256" fill="url(#g)"/>
      <rect x="24" y="42" width="208" height="24" rx="4" fill="#DCE4EE" fill-opacity="0.58"/>
    </svg>`,
    pz: `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#35312B"/>
          <stop offset="60%" stop-color="#1E1C19"/>
          <stop offset="100%" stop-color="#141311"/>
        </linearGradient>
      </defs>
      <rect width="256" height="256" fill="url(#g)"/>
      <rect x="32" y="34" width="192" height="22" rx="4" fill="#F3EFE6" fill-opacity="0.52"/>
    </svg>`,
    nz: `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#2F2C27"/>
          <stop offset="60%" stop-color="#1B1A17"/>
          <stop offset="100%" stop-color="#141311"/>
        </linearGradient>
      </defs>
      <rect width="256" height="256" fill="url(#g)"/>
      <rect x="48" y="44" width="160" height="18" rx="4" fill="#E8D7C3" fill-opacity="0.44"/>
    </svg>`,
  };

  for (const [name, svg] of Object.entries(faces)) {
    await sharp(Buffer.from(svg)).png().toFile(path.join(cubemapDir, `${name}.png`));
  }
  console.log('[cubemap] Generated 6-face architectural studio cubemap in public/cubemap/studio/');
}

export async function generateFloorStonePbr(pbrDir) {
  const size = 512;
  const albedoRaw = Buffer.alloc(size * size * 4);
  const roughRaw = Buffer.alloc(size * size * 4);
  const normalRaw = Buffer.alloc(size * size * 4);
  const aoRaw = Buffer.alloc(size * size * 4);

  for (let y = 0; y < size; y++) {
    const tileY = y % 128;
    const mortarY = tileY < 3 || tileY > 125;
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const tileX = x % 128;
      const mortarX = tileX < 3 || tileX > 125;
      const isJoint = mortarX || mortarY;

      const wave =
        Math.sin(x * 0.045 + y * 0.02) * 5 +
        Math.cos(x * 0.11 - y * 0.09) * 3 +
        Math.sin((x + y) * 0.23) * 2;

      const val = isJoint ? 168 : Math.max(175, Math.min(242, Math.round(212 + wave)));
      albedoRaw[idx] = val;
      albedoRaw[idx + 1] = val - 3;
      albedoRaw[idx + 2] = val - 8;
      albedoRaw[idx + 3] = 255;

      const rVal = isJoint ? 228 : Math.max(135, Math.min(215, Math.round(176 - wave * 1.6)));
      roughRaw[idx] = rVal;
      roughRaw[idx + 1] = rVal;
      roughRaw[idx + 2] = rVal;
      roughRaw[idx + 3] = 255;

      const nx = isJoint ? (mortarX ? 108 : 128) : Math.round(128 + Math.cos(x * 0.15) * 7);
      const ny = isJoint ? (mortarY ? 108 : 128) : Math.round(128 + Math.sin(y * 0.15) * 7);
      normalRaw[idx] = nx;
      normalRaw[idx + 1] = ny;
      normalRaw[idx + 2] = 250;
      normalRaw[idx + 3] = 255;

      const ao = isJoint ? 132 : Math.round(224 + Math.sin(x * 0.05) * 10);
      aoRaw[idx] = ao;
      aoRaw[idx + 1] = ao;
      aoRaw[idx + 2] = ao;
      aoRaw[idx + 3] = 255;
    }
  }

  await sharp(albedoRaw, { raw: { width: size, height: size, channels: 4 } })
    .webp({ quality: 86 })
    .toFile(path.join(pbrDir, 'stone-albedo.webp'));
  await sharp(roughRaw, { raw: { width: size, height: size, channels: 4 } })
    .webp({ quality: 86 })
    .toFile(path.join(pbrDir, 'stone-roughness.webp'));
  await sharp(normalRaw, { raw: { width: size, height: size, channels: 4 } })
    .webp({ quality: 86 })
    .toFile(path.join(pbrDir, 'stone-normal.webp'));
  await sharp(aoRaw, { raw: { width: size, height: size, channels: 4 } })
    .webp({ quality: 86 })
    .toFile(path.join(pbrDir, 'stone-ao.webp'));

  console.log('[pbr] Generated 512x512 honed stone floor PBR maps (WebP)');
}

export async function generateOgCoverCard(rootDir) {
  const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#11100E"/>
    <rect x="44" y="44" width="1112" height="542" rx="10" fill="#161513" stroke="#34312B" stroke-width="2"/>
    <rect x="44" y="44" width="1112" height="6" fill="#EB8647"/>

    <text x="96" y="132" fill="#EB8647" font-family="monospace" font-size="18" font-weight="600">PORTAFOLIO INTERACTIVO WEB 3D · CALI, COLOMBIA</text>
    <text x="96" y="216" fill="#F3EFE6" font-family="Georgia, serif" font-size="56" font-weight="600">Junior Orlando Cantor Arévalo</text>
    <text x="96" y="274" fill="#B5AFA4" font-family="sans-serif" font-size="26">Ingeniería de Sistemas · Software Full-Stack, Ingeniería de Datos y WebGL2</text>

    <line x1="96" y1="318" x2="1104" y2="318" stroke="#34312B" stroke-width="2"/>

    <g transform="translate(96, 356)">
      <rect width="312" height="124" rx="6" fill="#1E1D1A" stroke="#34312B" stroke-width="2"/>
      <text x="24" y="42" fill="#EB8647" font-family="monospace" font-size="15">01 I+D Y DATOS</text>
      <text x="24" y="76" fill="#F3EFE6" font-family="sans-serif" font-size="22" font-weight="600">Uplanner</text>
      <text x="24" y="104" fill="#B5AFA4" font-family="monospace" font-size="15">Agentes IA · Airflow · Polars</text>
    </g>

    <g transform="translate(444, 356)">
      <rect width="312" height="124" rx="6" fill="#1E1D1A" stroke="#34312B" stroke-width="2"/>
      <text x="24" y="42" fill="#5CB88D" font-family="monospace" font-size="15">02 DESARROLLO MÓVIL Y REST</text>
      <text x="24" y="76" fill="#F3EFE6" font-family="sans-serif" font-size="22" font-weight="600">Global System Solutions</text>
      <text x="24" y="104" fill="#B5AFA4" font-family="monospace" font-size="15">APIs REST · Auth · Producción</text>
    </g>

    <g transform="translate(792, 356)">
      <rect width="312" height="124" rx="6" fill="#1E1D1A" stroke="#34312B" stroke-width="2"/>
      <text x="24" y="42" fill="#EB8647" font-family="monospace" font-size="15">03 FORMACIÓN Y ARQUITECTURA</text>
      <text x="24" y="76" fill="#F3EFE6" font-family="sans-serif" font-size="22" font-weight="600">Universidad del Valle</text>
      <text x="24" y="104" fill="#B5AFA4" font-family="monospace" font-size="15">React · Three.js · AWS · GCP</text>
    </g>

    <text x="96" y="542" fill="#B5AFA4" font-family="monospace" font-size="17">linkedin.com/in/jr-cantor · github.com/cantor11 · jcantor.dev@gmail.com</text>
  </svg>`;

  await sharp(Buffer.from(ogSvg))
    .png()
    .toFile(path.join(rootDir, 'public', 'og-cover.png'));
  console.log('[seo] Generated 1200x630 Open Graph cover at public/og-cover.png');
}

/**
 * Visible sky cubemaps (scene background), one per theme. Side faces share
 * the same vertical gradient so the horizon is seamless; the horizon tone is
 * also the fog colour, so distant set pieces melt into it.
 */
const SKY_THEMES = {
  dark: {
    zenith: '#0b0806',
    upper: '#17100b',
    horizon: '#312015',
    glow: '#522915',
    below: '#23170f',
    ridges: ['#231911', '#18120e'],
    line: '#eb8647',
    lineOpacity: 0.05,
    stars: true,
  },
  light: {
    zenith: '#626967',
    upper: '#787e7a',
    horizon: '#929086',
    below: '#676865',
    ridges: ['#797b74', '#626b62'],
    line: '#8c867b',
    lineOpacity: 0.09,
    stars: false,
  },
};

// Matching heights at x=0 and x=1024 keep the ridges continuous across cube faces.
function ridgePath(height, amplitude, phase) {
  const segments = 96;
  const points = Array.from({ length: segments + 1 }, (_, i) => {
    const t = i / segments;
    const envelope = Math.sin(Math.PI * t) ** 2;
    const crest = 2 * Math.abs(Math.sin(t * 13 + phase)) - 1;
    const relief = Math.sin(t * 8 + phase) + 0.55 * crest + 0.13 * Math.sin(t * 43 + phase);
    return `${(t * 1024).toFixed(2)},${(height + amplitude * relief * envelope).toFixed(2)}`;
  });
  return `M${points.join(' L')} V530 H0 Z`;
}

function skySideSvg(theme, seed) {
  const t = SKY_THEMES[theme];
  let rand = seed >>> 0;
  const random = () => {
    rand = (rand * 1664525 + 1013904223) >>> 0;
    return rand / 4294967296;
  };
  let stars = '';
  if (t.stars) {
    for (let i = 0; i < 90; i++) {
      const x = random() * 1024;
      const y = random() * 430;
      const r = random() < 0.12 ? 1.6 : 0.9;
      const o = (0.25 + random() * 0.55) * (1 - y / 520);
      stars += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="#f3efe6" fill-opacity="${o.toFixed(2)}"/>`;
    }
  }
  // Survey lines: faint drafting meridians and a few parallels above the horizon
  let lines = '';
  for (let i = 1; i < 8; i++) {
    lines += `<line x1="${i * 128}" y1="0" x2="${i * 128}" y2="512" stroke="${t.line}" stroke-opacity="${t.lineOpacity * 0.6}" stroke-width="1"/>`;
  }
  for (const y of [180, 300]) {
    lines += `<line x1="0" y1="${y}" x2="1024" y2="${y}" stroke="${t.line}" stroke-opacity="${t.lineOpacity}" stroke-width="1"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${t.zenith}"/>
        <stop offset="32%" stop-color="${t.upper}"/>
        <stop offset="47%" stop-color="${t.horizon}"/>
        ${t.glow ? `<stop offset="50%" stop-color="${t.glow}"/>` : ''}
        <stop offset="53%" stop-color="${t.horizon}"/>
        <stop offset="64%" stop-color="${t.below}"/>
        <stop offset="100%" stop-color="${t.below}"/>
      </linearGradient>
    </defs>
    <rect width="1024" height="1024" fill="url(#sky)"/>
    ${stars}
    ${lines}
    <path d="${ridgePath(478, 18, seed * 0.7)}" fill="${t.ridges[0]}"/>
    <path d="${ridgePath(501, 8, seed * 1.3)}" fill="${t.ridges[1]}"/>
  </svg>`;
}

function skyCapSvg(theme, top) {
  const t = SKY_THEMES[theme];
  if (!top) return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="${t.below}"/></svg>`;
  // Dome: concentric survey circles and radial meridians, very faint
  let rings = '';
  for (const r of [140, 280, 420]) {
    rings += `<circle cx="512" cy="512" r="${r}" fill="none" stroke="${t.line}" stroke-opacity="${t.lineOpacity * 0.7}" stroke-width="1"/>`;
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    rings += `<line x1="512" y1="512" x2="${(512 + Math.cos(a) * 724).toFixed(1)}" y2="${(512 + Math.sin(a) * 724).toFixed(1)}" stroke="${t.line}" stroke-opacity="${t.lineOpacity * 0.5}" stroke-width="1"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="${t.zenith}"/>${rings}</svg>`;
}

export async function generateSkyCubemaps(rootDir) {
  for (const theme of Object.keys(SKY_THEMES)) {
    const dir = path.join(rootDir, 'public', 'cubemap', `sky-${theme}`);
    fs.mkdirSync(dir, { recursive: true });
    const faces = {
      px: skySideSvg(theme, 11),
      nx: skySideSvg(theme, 23),
      pz: skySideSvg(theme, 37),
      nz: skySideSvg(theme, 53),
      py: skyCapSvg(theme, true),
      ny: skyCapSvg(theme, false),
    };
    for (const [name, svg] of Object.entries(faces)) {
      const isSide = name[1] !== 'y';
      await sharp(Buffer.from(svg)).webp(isSide ? { lossless: true } : { quality: 88 }).toFile(path.join(dir, `${name}.webp`));
    }
  }
  console.log('[cubemap] Generated visible sky cubemaps (dark and light) in public/cubemap/sky-*/');
}
