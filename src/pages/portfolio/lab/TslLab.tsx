import { useEffect, useRef, useState } from 'react';
import {
  CatmullRomCurve3,
  Clock,
  Color,
  Mesh,
  MeshBasicNodeMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  TubeGeometry,
  Vector3,
  WebGPURenderer,
} from 'three/webgpu';
import {
  ETL_PULSE_TSL_SOURCE,
  createBlueprintGridNode,
  createEtlPulseNodes,
} from '@/pages/portfolio/lab/tslShaders';
import etlPulseFrag from '@/shaders/etlPulse.frag';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

type LabStatus =
  | { state: 'loading' }
  | { state: 'ready'; backend: 'webgpu' | 'webgl2' }
  | { state: 'error'; message: string };

const LAB_PALETTE = {
  dark: ['#191816', '#282521', '#484138'],
  light: ['#50514e', '#686861', '#817b70'],
} as const;

const CONDUITS = [
  {
    points: [
      [-2.2, 0.25, 0.6],
      [-1.0, 0.9, 0.2],
      [0.0, 0.35, -0.3],
      [1.2, 1.0, -0.1],
      [2.2, 0.4, 0.5],
    ],
    radius: 0.05,
    base: '#274a39',
    pulse: '#5cb88d',
    speed: 0.65,
    density: 3.0,
  },
  {
    points: [
      [-2.0, 1.2, -0.8],
      [-0.6, 0.5, -0.4],
      [0.6, 1.3, 0.1],
      [2.0, 0.6, -0.6],
    ],
    radius: 0.045,
    base: '#4a2d1b',
    pulse: '#eb8647',
    speed: 0.85,
    density: 2.5,
  },
  {
    points: [
      [-1.6, 0.15, 1.2],
      [0.0, 0.6, 0.9],
      [1.6, 0.2, 1.3],
    ],
    radius: 0.04,
    base: '#4a2d1b',
    pulse: '#d98b5f',
    speed: 0.72,
    density: 2.6,
  },
] as const;

/**
 * Isolated WebGPU + TSL viewport. It owns its own WebGPURenderer,
 * which uses WebGPU when the browser exposes it and falls back to WebGL2
 * otherwise; the main WebGL2 scene and its postprocessing are untouched.
 */
export default function TslLab() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<LabStatus>({ state: 'loading' });
  const locale = usePortfolioStore((s) => s.locale);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    const renderer = new WebGPURenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new Scene();
    const [background, minor, major] = LAB_PALETTE[usePortfolioStore.getState().theme];
    const skyColor = new Color(background);
    scene.background = skyColor;
    const camera = new PerspectiveCamera(40, 16 / 9, 0.1, 100);

    const grid = createBlueprintGridNode(background, minor, major, 9);
    const applyPalette = (theme: keyof typeof LAB_PALETTE) => {
      const [background, minor, major] = LAB_PALETTE[theme];
      skyColor.set(background);
      grid.uBackground.value.set(background);
      grid.uMinor.value.set(minor);
      grid.uMajor.value.set(major);
    };
    const unsubscribe = usePortfolioStore.subscribe((state, previous) => {
      if (state.theme !== previous.theme) applyPalette(state.theme);
    });
    const floorMaterial = new MeshBasicNodeMaterial();
    floorMaterial.colorNode = grid.colorNode;
    const floor = new Mesh(new PlaneGeometry(30, 30), floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const timeUniforms = CONDUITS.map((conduit) => {
      const nodes = createEtlPulseNodes(conduit.base, conduit.pulse, conduit.speed, conduit.density);
      const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
      material.colorNode = nodes.colorNode;
      const curve = new CatmullRomCurve3(conduit.points.map(([x, y, z]) => new Vector3(x, y, z)));
      scene.add(new Mesh(new TubeGeometry(curve, 72, conduit.radius, 10, false), material));
      return nodes.uTime;
    });

    const resize = () => {
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    const clock = new Clock();
    let elapsed = 0;
    let orbit = 0.7;

    const initialized = renderer.init();

    initialized
      .then(() => {
        if (disposed) return;
        resize();
        const backend = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend
          ? 'webgpu'
          : 'webgl2';
        setStatus({ state: 'ready', backend });
        void renderer.setAnimationLoop(() => {
          const dt = Math.min(clock.getDelta(), 0.1);
          if (usePortfolioStore.getState().ambientMotion) {
            elapsed += dt;
            orbit += dt * 0.12;
          }
          for (const uTime of timeUniforms) uTime.value = elapsed;
          camera.position.set(Math.sin(orbit) * 5.6, 2.4, Math.cos(orbit) * 5.6);
          camera.lookAt(0, 0.45, 0);
          renderer.render(scene, camera);
        });
      })
      .catch((error: unknown) => {
        if (!disposed) {
          setStatus({ state: 'error', message: error instanceof Error ? error.message : String(error) });
        }
      });

    return () => {
      disposed = true;
      resizeObserver.disconnect();
      unsubscribe();
      scene.traverse((object) => {
        if (object instanceof Mesh) {
          object.geometry.dispose();
          (object.material as MeshBasicNodeMaterial).dispose();
        }
      });
      // WebGPURenderer cannot be disposed before init() settles (StrictMode
      // remounts or a fast "back" click), so tear it down once it has.
      initialized
        .then(async () => {
          await renderer.setAnimationLoop(null);
          renderer.dispose();
        })
        .catch(() => undefined);
    };
  }, []);

  const backendLabel =
    status.state === 'ready'
      ? status.backend === 'webgpu'
        ? 'WebGPU (WGSL)'
        : locale === 'es'
          ? 'WebGL2 de respaldo (GLSL)'
          : 'WebGL2 fallback (GLSL)'
      : null;

  return (
    <div className="space-y-4">
      <div
        className="relative overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-muted)]"
        style={{ aspectRatio: '16 / 9' }}
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full"
          role="img"
          aria-label={
            locale === 'es'
              ? 'Ductos ETL con pulsos de datos sobre la rejilla de plano, renderizados con nodos TSL'
              : 'ETL conduits with data pulses over the blueprint grid, rendered with TSL nodes'
          }
        />
        <p
          role="status"
          aria-live="polite"
          className="absolute left-3 top-3 rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-[11px] text-[var(--text-secondary)]"
        >
          {status.state === 'loading' &&
            (locale === 'es' ? 'Iniciando WebGPURenderer…' : 'Starting WebGPURenderer…')}
          {status.state === 'ready' && (
            <>
              {locale === 'es' ? 'Backend activo: ' : 'Active backend: '}
              <span className="text-[var(--accent-primary)]">{backendLabel}</span>
            </>
          )}
          {status.state === 'error' &&
            (locale === 'es'
              ? `No se pudo iniciar el renderer: ${status.message}`
              : `Renderer failed to start: ${status.message}`)}
        </p>
      </div>

      <p className="max-w-[70ch] text-sm leading-relaxed text-[var(--text-primary)]">
        {locale === 'es'
          ? 'Los dos shaders GLSL de la escena (pulso ETL y rejilla de plano) reescritos como grafos de nodos TSL. El mismo grafo se compila a WGSL cuando el navegador ofrece WebGPU y a GLSL sobre WebGL2 cuando no, sin tocar el código del material.'
          : 'The two GLSL shaders of the scene (ETL pulse and blueprint grid) rewritten as TSL node graphs. The same graph compiles to WGSL when the browser exposes WebGPU and to GLSL on WebGL2 otherwise, without changing the material code.'}
      </p>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {[
          { id: 'lab-glsl-source', label: 'GLSL · src/shaders/etlPulse.frag', source: etlPulseFrag.trim() },
          { id: 'lab-tsl-source', label: 'TSL · src/pages/portfolio/lab/tslShaders.ts', source: ETL_PULSE_TSL_SOURCE },
        ].map(({ id, label, source }) => (
          <figure key={id} className="min-w-0">
            <figcaption id={id} className="mb-1.5 font-mono text-[11px] text-[var(--text-secondary)]">
              {label}
            </figcaption>
            {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Keyboard focus lets the reader scroll the code. */}
            <pre role="region" aria-labelledby={id} tabIndex={0} className="max-h-72 overflow-auto rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 font-mono text-[11px] leading-relaxed text-[var(--text-primary)]">
              <code>{source}</code>
            </pre>
          </figure>
        ))}
      </div>
    </div>
  );
}
