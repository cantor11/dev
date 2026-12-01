# Portafolio Web 3D Interactivo · Junior Orlando Cantor Arévalo

Proyecto de la materia Diseño de Experiencias Web 3D (Jira `PW3D`), implementado con React 18, TypeScript estricto, Three.js, React Three Fiber, Drei, Postprocessing, GSAP y Zustand. Cubre los Sprints 1 y 2 (`PW3D-7` a `PW3D-12`), los temas de la bitácora posteriores a esa entrega (semanas 12 a 14) y la semana 7 (física con Rapier).

## Flujo de la aplicación

1. **Portada 2D** (`src/pages/landing/`): cubierta grafito con trazo SVG que se desenrolla, titular editorial, render propio de la escena y acceso directo a cada estación. Pesa unos 65 KB gzip de JS: la escena 3D se carga con `React.lazy` y se precarga en tiempo ocioso.
2. **Loader** (`LoaderPanel`, `LoadingOverlay`): anillos de plano que se dibujan con el progreso real de recursos; al terminar, el grafito se abre en seis persianas que descubren la escena.
3. **Escena 3D**: un vuelo de introducción recorre el campus mientras las estaciones se "construyen" con un frente de revelado GLSL. Después la escena se navega con cámara cinemática, teclado (`1` a `5`, flechas, `Escape`) y HUD bilingüe ES/EN.
4. **Fondo de ingeniería** (`src/pages/portfolio/backdrop/`): cielo cubemap por tema, cubo Rubik que se mezcla y se resuelve, horizonte de torres de datos con ventanas que se encienden a su propio ritmo, satélites con enlaces, brazo robótico con IK, calculadora gigante que teclea cuentas, abanico de muestras de color, compás que traza un círculo, radiotelescopio, tren de engranajes que engranan de verdad y una torre de celosía. En Equilibrado y Máximo se suman luces empotradas en los caminos y anillos de LED en las plazas.
5. **Interacción**: Packet Runner (juego original en el monitor del escritorio), asistente con preguntas sugeridas en Contacto y pedidos con física Rapier en GSS. Las fichas se abren con una apertura desde el control que las invoca.
6. **Sonido** generado en el navegador con Web Audio API: lofi procedural y efectos sintetizados, con un botón que silencia todo en la portada y en el HUD.

## Arquitectura del proyecto

- `src/pages/landing/`: portada 2D, cubierta `ScribbleCover` y su línea de tiempo pura `scribbleTimeline.ts`.
- `src/pages/portfolio/`: orquestador `PortfolioPage.tsx` separado en `controls/` (`CameraRig.tsx`), `lights/`, `staging/` (`PortfolioStaging.tsx`, `StudioTimeline.tsx`), `postprocessing/`, `world/` (estaciones y `StationLabel.tsx`) y `lab/` (laboratorio WebGPU y TSL).
- `src/components/canvas/`: lienzo WebGL2, cargador DRACO (`GlbModel.tsx`), nodos interactivos y `StudioGroup.tsx`.
- `src/components/hud/` y `src/components/modals/`: HUD bilingüe, control de sonido, loader y fichas 2.5D sobre `<dialog>` nativo.
- `src/shaders/`: GLSL propio (`blueprintGrid`, `etlPulse`) y la extensión de materiales `studioSurface` (chunks `.glsl` más `studioSurface.ts`).
- `src/audio/`: bus de audio compartido, motor lofi procedural (`lofiEngine.ts`), efectos sintetizados (`sfx.ts`) y pulso de la baliza (`speechPulse.ts`).
- `src/pages/portfolio/backdrop/`: piezas de fondo instanciadas; lógica pura en `src/utils/rubik.ts` y `src/utils/robotArm.ts`.
- `src/games/packetRunner/`: motor determinista, render en canvas y bus de entrada del juego; `world/DeskArcade.tsx` lo pinta en la pantalla del monitor.
- `src/components/assistant/` y `src/data/assistantKnowledge.ts`: asistente con respuestas predefinidas tomadas de la hoja de vida.
- `src/pages/portfolio/world/gss/`: física con `@react-three/rapier` (chunk `physics-rapier`, carga bajo demanda) y la notificación de pedidos.
- `src/components/motion/` y `src/utils/aperture.ts`: rollover de letras, decodificado de rótulos y apertura de las fichas.
- `src/stores/` y `src/data/`: estado global con Zustand y datos reales de la hoja de vida.
- `scripts/build-assets.mjs`: pipeline reproducible de modelos (UV2, baking, DRACO y WebP); la geometría vive en `scripts/lib/stationModels.mjs` y el kit low-poly en `scripts/lib/modelKit.mjs`.
- `scripts/audit-models.mjs`: auditoría con BVH (`three-mesh-bvh`) que detecta penetraciones de más de 4 mm entre piezas de distinto ensamblaje y grupos de piezas que no llegan al suelo.
- `src/pages/plate/PlateStudio.tsx`: estudio solo de desarrollo (`/?plate`) que renderiza el escritorio con fondo transparente para la lámina de la portada; queda fuera del build de producción.

## Comandos

```bash
npm install
npm run assets:build   # regenera modelos, AO horneado, texturas, cubemap y OG
npm run assets:audit   # verifica que ningún modelo tenga colisiones ni piezas flotantes
npm run dev
npm run typecheck
npm run lint
npm run test
npm run build:pages    # build con base /web3D-project/ para GitHub Pages
```

## Trazabilidad Jira (Sprints 1 y 2)

- `PW3D-7`: pipeline Vite + React 18 + TypeScript estricto, WebGL2 (`SRGBColorSpace`, `ACESFilmicToneMapping`), DPR adaptativo, resize con debounce y soporte `.glsl`/`.vert`/`.frag`.
- `PW3D-8`: `OrbitControls` con ángulo polar entre 15° y 85°, damping, iluminación PBR, sombras PCF suaves y cubemap de estudio.
- `PW3D-9`: cámara cinemática GSAP con arco sinusoidal, resolución de clics concurrentes, History API (`#sobre-mi` a `#contacto`) y atajos de teclado.
- `PW3D-10`: raycasting filtrado por `THREE.Layers` (`INTERACTIVE_LAYER = 1`), outline cobre selectivo, escala suave y cursor reactivo.
- `PW3D-11`: diorama de experiencia en **Uplanner** (rack y pulsos ETL) y **Global System Solutions** (app móvil y módulos REST) con fichas 2.5D.
- `PW3D-12`: modelos `.glb` bajo 18,000 triángulos por estación, DRACO + WebP y decodificador local en `public/draco/`.

## Bitácora después de la entrega de Sprints 1 y 2

| Semana | Tema | Implementación |
|---|---|---|
| 12 | UV Wrapping, Topología y Baking | `scripts/build-assets.mjs`: chaflanes planos de un segmento (44 a 60 triángulos por pieza), fusión de piezas estáticas por material (de 14 a 21 mallas por modelo a 6 a 9), desplegado UV2 por cartas planas empaquetadas en un atlas de 512 px con sonda de visibilidad, y oclusión ambiental horneada con rayos coseno-ponderados contra un BVH (`three-mesh-bvh`) en `TEXCOORD_1`. Modelos de 2.0k a 4.3k triángulos y 90 a 145 KB (más de 90% menos que el GLB sin optimizar). |
| 13 | Shaders y GLSL | `src/shaders/studioSurface*`: extensión `onBeforeCompile` de los materiales PBR con revelado de construcción (y material de profundidad para sombras), banda de escaneo al pasar el cursor, LEDs con ritmo propio (id por LED en UV0) y baliza reactiva al audio. `blueprintGrid.frag` suma un pulso de datum al llegar a cada estación. La misma extensión coreografía las estaciones sin draw calls extra: cuchillas del rack en cascada, placas de año que giran y brillo sobre el CV. El horizonte de servidores usa ventanas procedurales por instancia. |
| 14 | WebGPU y TSL | `src/pages/portfolio/lab/`: laboratorio aislado con `WebGPURenderer` y los dos shaders GLSL portados a nodos TSL. Compila a WGSL en WebGPU y a GLSL en el respaldo WebGL2. Se abre desde la ficha "Arquitectura Web 3D" y su chunk (`three/webgpu`) solo se descarga en ese momento. |
| 6 | Multimedia 3D | `src/audio/`: lofi procedural (acordes, bajo y batería con swing) con planificador sobre el reloj de audio, `AnalyserNode` para visuales reactivos, efectos de interfaz sintetizados con límite de frecuencia y un único `AudioContext` compartido. |
| 7 | Físicas | `src/pages/portfolio/world/gss/OrderDrop.tsx`: mundo Rapier acotado a la estación GSS con colliders fijos y hasta 12 paquetes instanciados que caen en una bandeja; el clic aplica un impulso escalado por la masa y el choque suena según la velocidad. El WASM viaja en su propio chunk y solo se descarga con el primer pedido. |

## Accesibilidad y rendimiento

- Movimiento ambiental pausable desde el panel gráfico y desactivado automáticamente con `prefers-reduced-motion`. La elección hecha en el sitio se recuerda y tiene prioridad sobre la del sistema, así que quien tenga las animaciones apagadas en el sistema operativo puede activarlas aquí (portada y escena).
- Colapsables del HUD con `inert` cuando están cerrados, objetivos táctiles de 44 px en móvil y sin scroll horizontal en 390, 768 y 1440 px.
- Chunks separados: `react-vendor`, `three-core`, `r3f-ecosystem`, `three-webgpu`, `physics-rapier` y la página 3D diferida. La portada precarga solo `vite-runtime` y `react-vendor`.
- Fuentes autoalojadas con `@fontsource` (sin hoja bloqueante ni peticiones a terceros) y precarga de la lámina de la portada desde el HTML.
- Medición en móvil (CPU 4x, Fast 4G): LCP de 1.15 s y CLS de 0. Lighthouse móvil: accesibilidad, buenas prácticas y SEO en 100.

Telemetría de la escena en Sobre Mí (vista por defecto):

| Perfil gráfico | Draw calls | Triángulos | Texturas |
| --- | --- | --- | --- |
| Antes del plan F1 a F7 (Equilibrado) | 48 | 12.9k | sin medir |
| Rendimiento | 67 | 16.4k | 41 |
| Equilibrado | 73 | 19.8k | 57 |
| Máximo | 73 | 19.8k | 75 |

El presupuesto del plan era de 80 draw calls y 35k triángulos. La escena se mantiene en 144 FPS (tope de vsync) en una GPU de escritorio; el ajuste automático baja de perfil si los FPS caen.

## Reemplazo opcional de modelos Blender

Los `.glb` de `public/models-3d/` se generan con `npm run assets:build`. Para sustituir alguno por un modelo esculpido en Blender, mantener los nombres de nodo animables (`pr_ring_outer` > `pr_ring_inner` > `pr_web3d_core` anidados, `ct_beacon_ring`), los materiales emisores (`ledSage`, `ledCopper`, `beaconLens`) y el presupuesto de 18,000 triángulos.

## Modelos y hoja de vida

- Habilidades: una columna por dominio y un módulo apilado por herramienta citada en el CV (7, 6, 6 y 8).
- Formación: una placa por año de 2021 a 2026 con un remache por formación de ese año (1, 1, 2, 1, 1, 4).
- Uplanner: rack de pipelines, consola de Streamlit y unidad de paridad de origen y destino.
- Global System Solutions: app de pedidos con módulos de autenticación, API REST y pedidos.
- Contacto: hoja de vida en su atril y tarjetero con las tres referencias profesionales.
