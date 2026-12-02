import { Component, type ReactNode, Suspense, lazy, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { GlbModel } from '@/components/canvas/GlbModel';
import { InteractiveNode } from '@/components/canvas/InteractiveNode';
import { getStationById } from '@/data/portfolioData';
import etlPulseFrag from '@/shaders/etlPulse.frag';
import etlPulseVert from '@/shaders/etlPulse.vert';
import { studioUniforms } from '@/shaders/studioSurface';
import { GssNotification } from '@/pages/portfolio/world/gss/GssNotification';
import { loadOrderDrop } from '@/pages/portfolio/world/gss/loadOrderDrop';
import { GSS_CENTER } from '@/pages/portfolio/world/gss/orderDropPlan';
import { StationLabel } from '@/pages/portfolio/world/StationLabel';
import { usePortfolioStore } from '@/stores/usePortfolioStore';

/** Rapier and its WASM load only after the first "Registrar pedido". */
const OrderDrop = lazy(loadOrderDrop);

/** While the physics chunk downloads, the HUD says so (the fallback lives in the canvas). */
function PhysicsLoading() {
  useEffect(() => {
    const { setPhysicsStatus } = usePortfolioStore.getState();
    setPhysicsStatus('loading');
    return () => {
      if (usePortfolioStore.getState().physicsStatus === 'loading') setPhysicsStatus('idle');
    };
  }, []);
  return null;
}

/** A physics failure (chunk or WASM) stays local: the rest of the scene keeps running. */
class PhysicsBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.error('Physics demo failed to load:', error);
    usePortfolioStore.getState().setPhysicsStatus('failed');
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function ExperienceDiorama() {
  const station = getStationById('experiencia');
  const locale = usePortfolioStore((s) => s.locale);
  const ordersPlaced = usePortfolioStore((s) => s.ordersPlaced);
  const isHere = usePortfolioStore((s) => s.currentSection === 'experiencia');
  const resetOrders = usePortfolioStore((s) => s.resetOrders);

  // Leaving the station unmounts the physics world, so the count starts over
  useEffect(() => {
    if (!isHere) resetOrders();
  }, [isHere, resetOrders]);

  const conduitSpecs = useMemo(
    () => [
      {
        id: 'primary',
        baseColor: '#274a39',
        pulseColor: '#5cb88d',
        speed: 0.65,
        density: 3.0,
        radius: 0.024,
        points: [
          new THREE.Vector3(-2.55, 1.15, 0.5),
          new THREE.Vector3(-2.2, 0.42, 0.7),
          new THREE.Vector3(-1.7, 0.36, 0.45),
          new THREE.Vector3(-1.45, 1.05, 0.25),
        ],
      },
      {
        id: 'secondary',
        baseColor: '#4a2d1b',
        pulseColor: '#eb8647',
        speed: 0.85,
        density: 2.5,
        radius: 0.022,
        points: [
          new THREE.Vector3(-2.55, 1.32, 0.45),
          new THREE.Vector3(-2.15, 1.85, 0.25),
          new THREE.Vector3(-1.65, 1.98, 0.05),
          new THREE.Vector3(-1.45, 1.85, -0.05),
        ],
      },
      {
        id: 'tertiary',
        baseColor: '#4a2d1b',
        pulseColor: '#d98b5f',
        speed: 0.72,
        density: 2.6,
        radius: 0.02,
        points: [
          new THREE.Vector3(-0.75, 0.88, 0.1),
          new THREE.Vector3(0.45, 0.28, 0.35),
          new THREE.Vector3(1.55, 0.42, 0.35),
          new THREE.Vector3(2.15, 0.9, 0.35),
        ],
      },
    ],
    [],
  );

  // Curved conduits linking the Uplanner ETL console, server cabinet, and GSS client bay
  const conduits = useMemo(
    () =>
      conduitSpecs.map((spec) => ({
        id: spec.id,
        geometry: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spec.points), 40, spec.radius, 8, false),
        uniforms: {
          uTime: studioUniforms.uStudioTime,
          uBaseColor: { value: new THREE.Color(spec.baseColor) },
          uPulseColor: { value: new THREE.Color(spec.pulseColor) },
          uSpeed: { value: spec.speed },
          uDensity: { value: spec.density },
          uStudioReveal: studioUniforms.uStudioReveal,
        },
      })),
    [conduitSpecs],
  );

  useEffect(
    () => () => {
      for (const conduit of conduits) conduit.geometry.dispose();
    },
    [conduits],
  );

  return (
    <group name="station-experiencia" position={station.position}>
      <InteractiveNode nodeId="uplanner-rack" position={[-1.45, 0, -0.1]}>
        <GlbModel url="/models-3d/uplanner-datacenter.glb" />
      </InteractiveNode>

      <InteractiveNode nodeId="gss-mobile" position={GSS_CENTER}>
        <GlbModel url="/models-3d/gss-mobile.glb" />
      </InteractiveNode>

      {/* Procedural GLSL ETL Pulse Conduits (Layer 0) */}
      <group name="etl-fiber-conduits">
        {conduits.map((conduit) => (
          <mesh key={conduit.id} geometry={conduit.geometry}>
            <shaderMaterial
              vertexShader={etlPulseVert}
              fragmentShader={etlPulseFrag}
              uniforms={conduit.uniforms}
              transparent
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      {/* GSS choreography: a push notification next to the phone every few seconds */}
      <GssNotification position={[3.08, 2.12, 0.6]} />

      {ordersPlaced > 0 && isHere && (
        <PhysicsBoundary>
          <Suspense fallback={<PhysicsLoading />}>
            <OrderDrop />
          </Suspense>
        </PhysicsBoundary>
      )}

      <StationLabel
        position={[-1.45, 2.86, -0.15]}
        fontSize={0.145}
        text={locale === 'es' ? 'Uplanner · Airflow y Polars' : 'Uplanner · Airflow & Polars'}
      />

      <StationLabel
        position={[GSS_CENTER[0], 2.75, GSS_CENTER[2]]}
        fontSize={0.14}
        text={locale === 'es' ? 'GSS · App Móvil REST' : 'GSS · Mobile REST App'}
      />
    </group>
  );
}
