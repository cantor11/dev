import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

function renderWorkstationSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512" viewBox="0 0 1024 512">
    <rect width="1024" height="512" fill="#161513"/>
    <rect x="0" y="0" width="210" height="512" fill="#1E1D1A"/>
    <line x1="210" y1="0" x2="210" y2="512" stroke="#34312B" stroke-width="2"/>
    <line x1="210" y1="44" x2="1024" y2="44" stroke="#34312B" stroke-width="2"/>
    <text x="24" y="30" fill="#B5AFA4" font-family="monospace" font-size="14" font-weight="600">PORTFOLIO / SRC</text>
    <text x="24" y="80" fill="#EB8647" font-family="monospace" font-size="14">pipeline_parity.py</text>
    <text x="24" y="110" fill="#B5AFA4" font-family="monospace" font-size="14">airflow_dags.py</text>
    <text x="24" y="140" fill="#B5AFA4" font-family="monospace" font-size="14">SceneCanvas.tsx</text>
    <text x="24" y="170" fill="#B5AFA4" font-family="monospace" font-size="14">CameraRig.tsx</text>
    <text x="24" y="200" fill="#5CB88D" font-family="monospace" font-size="14">blueprintGrid.frag</text>

    <rect x="210" y="0" width="210" height="44" fill="#1E1D1A"/>
    <rect x="210" y="42" width="210" height="2" fill="#EB8647"/>
    <text x="234" y="28" fill="#F3EFE6" font-family="monospace" font-size="14">pipeline_parity.py</text>
    <text x="454" y="28" fill="#B5AFA4" font-family="monospace" font-size="14">SceneCanvas.tsx</text>

    <g font-family="monospace" font-size="16">
      <text x="238" y="92" fill="#726D64">01</text><text x="276" y="92" fill="#EB8647">import</text><text x="348" y="92" fill="#F3EFE6">polars as pl</text>
      <text x="238" y="124" fill="#726D64">02</text><text x="276" y="124" fill="#EB8647">from</text><text x="328" y="124" fill="#F3EFE6">airflow.decorators import dag, task</text>
      <text x="238" y="172" fill="#726D64">04</text><text x="276" y="172" fill="#5CB88D">@task</text>
      <text x="238" y="204" fill="#726D64">05</text><text x="276" y="204" fill="#EB8647">def</text><text x="318" y="204" fill="#F3EFE6">verify_batch_parity(src_uri: str):</text>
      <text x="238" y="236" fill="#726D64">06</text><text x="304" y="236" fill="#B5AFA4">df = pl.scan_parquet(src_uri)</text>
      <text x="238" y="268" fill="#726D64">07</text><text x="304" y="268" fill="#B5AFA4">summary = df.group_by("tenant_id").agg([</text>
      <text x="238" y="300" fill="#726D64">08</text><text x="332" y="300" fill="#5CB88D">pl.len().alias("row_count"),</text>
      <text x="238" y="332" fill="#726D64">09</text><text x="332" y="332" fill="#5CB88D">pl.col("checksum").sum(),</text>
      <text x="238" y="364" fill="#726D64">10</text><text x="304" y="364" fill="#B5AFA4">]).collect()</text>
      <text x="238" y="396" fill="#726D64">11</text><text x="304" y="396" fill="#EB8647">return</text><text x="376" y="396" fill="#F3EFE6">summary.to_dicts()</text>
    </g>

    <rect x="238" y="432" width="750" height="54" rx="4" fill="#1E1D1A" stroke="#34312B" stroke-width="2"/>
    <circle cx="262" cy="459" r="6" fill="#5CB88D"/>
    <text x="282" y="464" fill="#F3EFE6" font-family="sans-serif" font-size="15">Parity audit check complete: Airflow DAG + Polars columnar engine</text>
  </svg>`;
}

function renderUplannerSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512" viewBox="0 0 1024 512">
    <rect width="1024" height="512" fill="#161513"/>
    <rect x="28" y="28" width="968" height="456" rx="6" fill="#1E1D1A" stroke="#34312B" stroke-width="2"/>
    <text x="56" y="72" fill="#EB8647" font-family="sans-serif" font-size="15" font-weight="600">UPLANNER Â· DATA INFRASTRUCTURE</text>
    <text x="56" y="106" fill="#F3EFE6" font-family="sans-serif" font-size="26" font-weight="600">Apache Airflow DAG + Polars Parity Monitor</text>
    <line x1="56" y1="128" x2="968" y2="128" stroke="#34312B" stroke-width="2"/>

    <g transform="translate(56, 175)">
      <rect width="188" height="120" rx="6" fill="#161513" stroke="#726D64" stroke-width="2"/>
      <text x="20" y="38" fill="#B5AFA4" font-family="monospace" font-size="13">01 EXTRACT</text>
      <text x="20" y="68" fill="#F3EFE6" font-family="sans-serif" font-size="18" font-weight="600">SQL Sources</text>
      <text x="20" y="96" fill="#5CB88D" font-family="monospace" font-size="13">Schema synced</text>
    </g>

    <line x1="244" y1="235" x2="292" y2="235" stroke="#EB8647" stroke-width="3"/>

    <g transform="translate(292, 175)">
      <rect width="196" height="120" rx="6" fill="#161513" stroke="#EB8647" stroke-width="2"/>
      <text x="20" y="38" fill="#EB8647" font-family="monospace" font-size="13">02 TRANSFORM</text>
      <text x="20" y="68" fill="#F3EFE6" font-family="sans-serif" font-size="18" font-weight="600">Polars Engine</text>
      <text x="20" y="96" fill="#B5AFA4" font-family="monospace" font-size="13">Lazy columnar</text>
    </g>

    <line x1="488" y1="235" x2="536" y2="235" stroke="#EB8647" stroke-width="3"/>

    <g transform="translate(536, 175)">
      <rect width="196" height="120" rx="6" fill="#161513" stroke="#5CB88D" stroke-width="2"/>
      <text x="20" y="38" fill="#5CB88D" font-family="monospace" font-size="13">03 VALIDATE</text>
      <text x="20" y="68" fill="#F3EFE6" font-family="sans-serif" font-size="18" font-weight="600">Parity Audit</text>
      <text x="20" y="96" fill="#5CB88D" font-family="monospace" font-size="13">Rules verified</text>
    </g>

    <line x1="732" y1="235" x2="780" y2="235" stroke="#5CB88D" stroke-width="3"/>

    <g transform="translate(780, 175)">
      <rect width="188" height="120" rx="6" fill="#161513" stroke="#726D64" stroke-width="2"/>
      <text x="20" y="38" fill="#B5AFA4" font-family="monospace" font-size="13">04 EXPOSE</text>
      <text x="20" y="68" fill="#F3EFE6" font-family="sans-serif" font-size="18" font-weight="600">Streamlit UI</text>
      <text x="20" y="96" fill="#B5AFA4" font-family="monospace" font-size="13">Internal audit</text>
    </g>

    <rect x="56" y="346" width="912" height="100" rx="6" fill="#161513" stroke="#34312B" stroke-width="2"/>
    <text x="80" y="384" fill="#F3EFE6" font-family="sans-serif" font-size="17" font-weight="600">Schema Migration &amp; Business Rules Governance</text>
    <text x="80" y="418" fill="#B5AFA4" font-family="monospace" font-size="14">Python Â· Apache Airflow Â· Polars Â· SQL / NoSQL Â· Corporate Web Audits</text>
  </svg>`;
}

function renderGssMobileSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="1024" viewBox="0 0 512 1024">
    <rect width="512" height="1024" fill="#F4F1EA"/>
    <rect x="0" y="0" width="512" height="148" fill="#161513"/>
    <text x="36" y="64" fill="#EB8647" font-family="monospace" font-size="16" font-weight="600">GLOBAL SYSTEM SOLUTIONS</text>
    <text x="36" y="108" fill="#F3EFE6" font-family="sans-serif" font-size="30" font-weight="600">GestiÃ³n de Pedidos</text>

    <rect x="32" y="182" width="448" height="72" rx="8" fill="#FFFFFF" stroke="#D5CEBF" stroke-width="2"/>
    <circle cx="64" cy="218" r="8" fill="#1F6B4B"/>
    <text x="88" y="224" fill="#161513" font-family="sans-serif" font-size="19" font-weight="600">REST API Sync Â· Auth Verified</text>

    <g transform="translate(32, 286)">
      <rect width="448" height="168" rx="8" fill="#FFFFFF" stroke="#8C867B" stroke-width="2"/>
      <text x="24" y="44" fill="#57524A" font-family="monospace" font-size="16">PEDIDO #GSS-4092</text>
      <text x="24" y="88" fill="#161513" font-family="sans-serif" font-size="24" font-weight="600">Registro y despacho activo</text>
      <rect x="24" y="112" width="134" height="32" rx="4" fill="#B84A14"/>
      <text x="40" y="133" fill="#F4F1EA" font-family="monospace" font-size="15">EN RUTA</text>
    </g>

    <g transform="translate(32, 482)">
      <rect width="448" height="168" rx="8" fill="#FFFFFF" stroke="#D5CEBF" stroke-width="2"/>
      <text x="24" y="44" fill="#57524A" font-family="monospace" font-size="16">PEDIDO #GSS-4091</text>
      <text x="24" y="88" fill="#161513" font-family="sans-serif" font-size="24" font-weight="600">Sincronizado con backend</text>
      <rect x="24" y="112" width="156" height="32" rx="4" fill="#1F6B4B"/>
      <text x="40" y="133" fill="#F4F1EA" font-family="monospace" font-size="15">CONFIRMADO</text>
    </g>

    <g transform="translate(32, 678)">
      <rect width="448" height="168" rx="8" fill="#FFFFFF" stroke="#D5CEBF" stroke-width="2"/>
      <text x="24" y="44" fill="#57524A" font-family="monospace" font-size="16">PEDIDO #GSS-4090</text>
      <text x="24" y="88" fill="#161513" font-family="sans-serif" font-size="24" font-weight="600">Entrega validada en cliente</text>
      <rect x="24" y="112" width="156" height="32" rx="4" fill="#E6E0D4"/>
      <text x="40" y="133" fill="#161513" font-family="monospace" font-size="15">COMPLETADO</text>
    </g>

    <rect x="0" y="904" width="512" height="120" fill="#161513"/>
    <text x="36" y="956" fill="#F3EFE6" font-family="sans-serif" font-size="18">Auth Â· Endpoints REST Â· QA ProducciÃ³n</text>
    <text x="36" y="990" fill="#B5AFA4" font-family="monospace" font-size="14">Enero 2024 a Junio 2024</text>
  </svg>`;
}

function renderContactCvSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="896" viewBox="0 0 640 896">
    <rect width="640" height="896" fill="#F4F1EA"/>
    <rect x="24" y="24" width="592" height="848" fill="#FFFFFF" stroke="#D5CEBF" stroke-width="2"/>
    <rect x="24" y="24" width="592" height="10" fill="#B84A14"/>

    <text x="58" y="98" fill="#B84A14" font-family="monospace" font-size="15" font-weight="600">HOJA DE VIDA Â· CALI, COLOMBIA</text>
    <text x="58" y="148" fill="#161513" font-family="Georgia, serif" font-size="34" font-weight="600">Junior Orlando Cantor</text>
    <text x="58" y="186" fill="#57524A" font-family="sans-serif" font-size="20">IngenierÃ­a de Sistemas Â· Software, Datos e IA</text>
    <line x1="58" y1="214" x2="582" y2="214" stroke="#161513" stroke-width="2"/>

    <text x="58" y="262" fill="#B84A14" font-family="monospace" font-size="14" font-weight="600">EXPERIENCIA PROFESIONAL</text>
    <text x="58" y="298" fill="#161513" font-family="sans-serif" font-size="19" font-weight="600">Uplanner Â· Practicante de InvestigaciÃ³n y Desarrollo</text>
    <text x="58" y="326" fill="#57524A" font-family="monospace" font-size="15">Agentes de IA Â· Airflow Â· Polars Â· Streamlit</text>

    <text x="58" y="380" fill="#161513" font-family="sans-serif" font-size="20" font-weight="600">Global System Solutions Â· Servicios profesionales</text>
    <text x="58" y="408" fill="#57524A" font-family="monospace" font-size="15">App mÃ³vil de pedidos Â· APIs REST Â· Auth Â· QA</text>
    <line x1="58" y1="444" x2="582" y2="444" stroke="#D5CEBF" stroke-width="2"/>

    <text x="58" y="492" fill="#B84A14" font-family="monospace" font-size="14" font-weight="600">FORMACIÃ“N Y COMPETENCIAS</text>
    <text x="58" y="528" fill="#161513" font-family="sans-serif" font-size="18">Universidad del Valle (9.Âº semestre aprobado)</text>
    <text x="58" y="560" fill="#57524A" font-family="sans-serif" font-size="17">Python Â· TypeScript Â· React Â· Three.js Â· Docker Â· AWS Â· GCP</text>
    <text x="58" y="594" fill="#57524A" font-family="sans-serif" font-size="17">10 formaciones y certificaciones (2021 a 2026)</text>
    <line x1="58" y1="636" x2="582" y2="636" stroke="#D5CEBF" stroke-width="2"/>

    <text x="58" y="684" fill="#B84A14" font-family="monospace" font-size="14" font-weight="600">CONTACTO DIRECTO</text>
    <text x="58" y="722" fill="#161513" font-family="monospace" font-size="19" font-weight="600">jcantor.dev@gmail.com</text>
    <text x="58" y="758" fill="#57524A" font-family="monospace" font-size="16">linkedin.com/in/junior-cantor-arevalo</text>
    <text x="58" y="794" fill="#57524A" font-family="monospace" font-size="15">github.com/cantor11 Â· Remoto / HÃ­brido</text>
    <text x="58" y="826" fill="#57524A" font-family="monospace" font-size="14">TelÃ©fono directo y referencias en CV PDF</text>
  </svg>`;
}

export async function prepareScreenTextures(screensDir) {
  const specs = [
    { target: 'workstation-code-screen.png', svg: renderWorkstationSvg() },
    { target: 'uplanner-etl-screen.png', svg: renderUplannerSvg() },
    { target: 'gss-mobile-screen.png', svg: renderGssMobileSvg() },
    { target: 'contact-cv-screen.png', svg: renderContactCvSvg() },
  ];

  const results = {};
  for (const item of specs) {
    const targetPath = path.join(screensDir, item.target);
    await sharp(Buffer.from(item.svg)).png().toFile(targetPath);
    results[item.target] = fs.readFileSync(targetPath);
  }
  console.log('[textures] Generated palette-coherent editorial SVG->PNG screens');
  return results;
}
