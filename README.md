# Portafolio Web 3D Interactivo · Junior Orlando Cantor Arévalo

**En vivo:** [Vercel](https://jcantor.vercel.app/) · [GitHub Pages](https://cantor11.github.io/dev/).

![Portada del portafolio](public/og-cover.png)

Portafolio de Junior Orlando Cantor Arévalo (Ingeniería de Sistemas, Universidad del Valle): un recorrido 3D por cinco estaciones (perfil, experiencia, habilidades, proyectos y contacto) con una versión HTML equivalente para quien prefiera leer. Proyecto de la materia Diseño de Experiencias Web 3D (Jira `PW3D`), implementado con React 18, TypeScript estricto, Three.js, React Three Fiber, Drei, Postprocessing, GSAP y Zustand. Cubre los Sprints 1 y 2 (`PW3D-7` a `PW3D-12`), los temas de la bitácora posteriores a esa entrega (semanas 12 a 14) y la semana 7 (física con Rapier).

**Calidad verificada en CI en cada push y pull request:** typecheck, ESLint con `jsx-a11y`, 95 pruebas unitarias con umbral de cobertura, E2E con Playwright y axe (WCAG 2.2 AA), presupuesto de bundle y CSP en producción.

## Flujo de la aplicación

1. **Portada 2D** (`src/pages/landing/`): cubierta grafito con trazo SVG que se desenrolla, titular editorial, render propio de la escena y acceso directo a cada estación. Pesa unos 65 KB gzip de JS: la escena 3D se carga con `React.lazy` y se precarga en tiempo ocioso.
2. **Loader** (`LoaderPanel`, `LoadingOverlay`): anillos de plano que se dibujan con el progreso real de recursos; al terminar, el grafito se abre en seis persianas que descubren la escena.
3. **Escena 3D**: un vuelo de introducción recorre el campus mientras las estaciones se "construyen" con un frente de revelado GLSL. Después la escena se navega con cámara cinemática, teclado (`1` a `5`, flechas, `Escape`) y HUD bilingüe ES/EN.
4. **Fondo de ingeniería** (`src/pages/portfolio/backdrop/`): cielo cubemap por tema, cubo Rubik que se mezcla y se resuelve, horizonte de torres de datos con ventanas que se encienden a su propio ritmo, satélites con enlaces, brazo robótico con IK, calculadora gigante que teclea cuentas, abanico de muestras de color, compás que traza un círculo, radiotelescopio, tren de engranajes que engranan de verdad y una torre de celosía. En Equilibrado y Máximo se suman luces empotradas en los caminos y anillos de LED en las plazas.
5. **Interacción**: Packet Runner (juego original en el monitor del escritorio), asistente con preguntas sugeridas en Contacto y pedidos con física Rapier en GSS. Las fichas se abren con una apertura desde el control que las invoca.
6. **Sonido** generado en el navegador con Web Audio API: lofi procedural y efectos sintetizados, con un botón que silencia todo en la portada y en el HUD.
7. **Versión sin 3D** (`src/pages/classic/`): portafolio de una página generado de los mismos datos que las fichas. Tiene:
   - navegación fija con la sección actual y barra de progreso;
   - consola interactiva en el hero (`help`, `whoami`, `proyectos`, `stack`, `contacto`, `cv`, `3d`, `tema`, `idioma`);
   - experiencia en línea de tiempo, casos de estudio, habilidades por dominio y formación;
   - un scrollytelling "Trabajemos juntos" (plano Idea, Datos, Software, Producto que se dibuja con el scroll, con parallax);
   - formulario de contacto real y un asistente flotante con preguntas fijadas.

   Se abre desde la portada, desde Ajustes y sola cuando el navegador no tiene WebGL2.
9. **Navegación:** recargar siempre vuelve a la portada. `Esc` o la flecha de la cabecera 3D vuelven a ella desde el recorrido. Una ruta inexistente muestra la página `404.html`, bilingüe y con el tema guardado.
8. **Resiliencia** (`src/components/errors/`, `src/utils/recovery.ts`): si falla un modelo, un chunk o la GPU, el loader se aparta y aparece una tarjeta con Reintentar, versión sin 3D y hoja de vida. La pérdida del contexto WebGL reconstruye la escena y un redeploy con la pestaña abierta se recupera con una recarga.

## Arquitectura del proyecto

- `src/pages/landing/`: portada 2D, cubierta `ScribbleCover` y su línea de tiempo pura `scribbleTimeline.ts`.
- `src/pages/portfolio/`: orquestador `PortfolioPage.tsx` separado en `controls/` (`CameraRig.tsx`), `lights/`, `staging/` (`PortfolioStaging.tsx`, `StudioTimeline.tsx`), `postprocessing/`, `world/` (estaciones y `StationLabel.tsx`) y `lab/` (laboratorio WebGPU y TSL).
- `src/components/canvas/`: lienzo WebGL2, cargador DRACO (`GlbModel.tsx`), nodos interactivos y `StudioGroup.tsx`.
- `src/components/hud/` y `src/components/modals/`: HUD bilingüe, control de sonido, loader y fichas 2.5D sobre `<dialog>` nativo.
- `src/shaders/`: GLSL propio (`blueprintGrid`, `etlPulse`) y la extensión de materiales `studioSurface` (chunks `.glsl` más `studioSurface.ts`).
- `src/audio/`: bus de audio compartido, motor lofi procedural (`lofiEngine.ts`), efectos sintetizados (`sfx.ts`) y pulso de la baliza (`speechPulse.ts`).
- `src/pages/portfolio/backdrop/`: piezas de fondo instanciadas; lógica pura en `src/utils/rubik.ts` y `src/utils/robotArm.ts`.
- `src/games/deskArcade/`: juegos y controles en la pantalla del PC. La escena 3D se renderiza bajo demanda después de encuadrar el monitor. Packet Runner conserva su motor determinista en `src/games/packetRunner/`.
- `src/components/assistant/` y `src/data/assistantKnowledge.ts`: asistente con respuestas predefinidas tomadas de la hoja de vida.
- `src/pages/portfolio/world/gss/`: física con `@react-three/rapier` (chunk `physics-rapier`, carga bajo demanda) y la notificación de pedidos.
- `src/components/motion/` y `src/utils/aperture.ts`: rollover de letras, decodificado de rótulos y apertura de las fichas.
- `src/stores/` y `src/data/`: estado global con Zustand y datos reales de la hoja de vida.
- `scripts/build-assets.mjs`: pipeline reproducible de modelos (UV2, baking, DRACO y WebP); la geometría vive en `scripts/lib/stationModels.mjs` y el kit low-poly en `scripts/lib/modelKit.mjs`.
- `scripts/audit-models.mjs`: auditoría con BVH (`three-mesh-bvh`) que detecta penetraciones de más de 4 mm entre piezas de distinto ensamblaje y grupos de piezas que no llegan al suelo.
- `src/pages/plate/PlateStudio.tsx`: estudio solo de desarrollo (`/?plate`) que renderiza el escritorio con fondo transparente para la lámina de la portada; queda fuera del build de producción.

## Comandos

Requiere Node 22 (`.nvmrc`).

```bash
npm install
npm run assets:build   # regenera modelos, AO horneado, texturas, cubemap y OG
npm run assets:audit   # verifica que ningún modelo tenga colisiones ni piezas flotantes
npm run dev
npm run typecheck
npm run lint           # incluye reglas de accesibilidad (jsx-a11y)
npm run test           # Vitest + Testing Library (jsdom)
npm run test:coverage  # con umbral mínimo de cobertura
npm run build:pages    # build con base /dev/ para GitHub Pages
npm run check:bundle   # techos gzip por chunk y precargas de la portada
npm run test:e2e       # Playwright + axe contra el build (después de build:pages)
```

## Despliegue en Vercel y formulario de contacto

El sitio es estático (Vite) más una función serverless:

- `api/contact.ts` (`POST /api/contact`):
  - valida el mensaje;
  - filtra bots con un campo trampa oculto y un tiempo mínimo de llenado;
  - acepta solo el propio origen y aplica un límite básico por IP;
  - envía el correo con la API REST de [Resend](https://resend.com), con `reply_to` al visitante.
- La clave nunca llega al navegador: vive como variable de entorno en Vercel (`.env.example` lista todas).
- Si el despliegue carece de un endpoint de envío, el formulario deja un borrador en pantalla para copiarlo al correo web o abrirlo en una app de correo.

Pasos:

1. Crear una cuenta en Resend y una API key con permiso de envío (`re_...`).
2. Importar el repositorio en Vercel. `vercel.json` ya fija el framework Vite, el build, la carpeta `dist`, las cabeceras de seguridad y la caché inmutable de `assets/`.
3. En Vercel, ir a Settings, luego Environment Variables, y definir:
   - `RESEND_API_KEY`;
   - `CONTACT_TO_EMAIL` (bandeja que recibe los mensajes);
   - opcionalmente `CONTACT_FROM_EMAIL` y `ALLOWED_ORIGINS`.
4. Sin dominio verificado, Resend solo permite el remitente `onboarding@resend.dev` y solo entrega al correo de la propia cuenta de Resend. Para enviar desde `contacto@tu-dominio`, verificar el dominio en Resend (registros DNS) y cambiar `CONTACT_FROM_EMAIL`.
5. Desplegar. Para probar la función en local: `npx vercel dev`, que sirve Vite y `api/` juntos.

## Calidad, seguridad y despliegue

- **CI** (`.github/workflows/deploy-pages.yml`): cada push y pull request corre typecheck, lint, pruebas con cobertura, build, presupuesto de bundle y E2E. Solo los push a `develop` o `main` despliegan a GitHub Pages, y un deploy nunca se cancela a medias. Dependabot propone actualizaciones semanales; las versiones mayores del stack 3D se actualizan a mano.
- **E2E** (`e2e/`): axe WCAG 2.2 AA en la portada y la versión clásica, 390 px sin scroll horizontal, el 3D carga o muestra la tarjeta de recuperación (en CI, sin GPU, por la ruta de software) y un chunk caído termina en tarjeta, nunca en pantalla en blanco. `alignment.spec.ts` mide la portada y la versión sin 3D de 360 a 1440 px (también en inglés y tema claro) y falla si un botón o enlace tiene el texto descentrado en su caja, si los hijos de una fila centrada no comparten eje, si bordes apilados casi coinciden (1,5 a 6 px) o si algo se sale de su tarjeta.
- **Presupuesto** (`scripts/check-bundle.mjs`): techo gzip por chunk y control de los módulos iniciales en las portadas de ambos idiomas.
- **Sin scroll del documento**: cada vista hace scroll en su propio contenedor; los enlaces internos de la versión sin 3D no tocan la URL ni el documento (`src/utils/documentScroll.ts`).
- **CSP** inyectada en el build (GitHub Pages no permite cabeceras): solo el propio sitio, `wasm-unsafe-eval` para Rapier y DRACO, y `blob:` para los workers de DRACO y troika. `Referrer-Policy: strict-origin-when-cross-origin`.
- **Privacidad**: los teléfonos viven solo en el PDF de la hoja de vida; una prueba revisa todos los archivos de texto versionados.
- **SEO**. Vercel sirve las portadas canónicas en `/` y `/en/`, conectadas con `hreflang`. El sitemap incluye ambas portadas y sus políticas de privacidad. GitHub Pages conserva esas canónicas en el espejo bajo `/dev/`. Las fechas `dateModified` y `lastmod` registran la última actualización significativa del contenido.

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
- El motor 3D y los datos de las fichas quedan fuera de la portada. El asistente se descarga al abrirlo. El escenario conserva sus cubemaps PNG y WebP y carga el de iluminación sin incluir decodificadores HDR ajenos a la escena.
- La portada precarga la ilustración adaptable y un subconjunto Newsreader con los caracteres de «Junior Cantor». Los títulos internos usan los pesos 400 a 500 con el eje óptico completo; la fuente original queda disponible para otros alfabetos. Los dos archivos se derivan del WOFF2 latino de `@fontsource-variable/newsreader` con `fonttools subset --text="Junior Cantor"` y `fonttools varLib.instancer wght=400:500`, respectivamente.
- Teclado completo: atajos 1 a 5 y flechas que ignoran Alt, Ctrl y Meta y se pueden apagar en Ajustes (WCAG 2.1.4); pestañas reales entre modelos de una estación; "Empujar paquetes" da al teclado el mismo empujón que el clic; el foco vuelve al título de la estación al cerrar una ficha.
- Lectores de pantalla: h1 y región por vista, anuncio "Estación 2 de 5", enlaces que avisan si abren pestaña nueva, botón de sonido con nombre estable y `aria-pressed`, loader que anuncia solo inicio y fin.
- Idioma y tema se recuerdan. La primera visita a la raíz muestra español y `/en/` abre en inglés. El tema inicial sigue el esquema de color del sistema. En tema claro el cobre de texto (`#A3410F`) cumple AA en todas las superficies.
- Zonas seguras del notch en las barras del HUD y panel de Ajustes con scroll en pantallas bajas.
- Con una ficha abierta la escena deja de dibujarse; solo la estación activa participa del raycast; las texturas idénticas entre GLB se suben una sola vez.

Telemetría de la escena en Sobre Mí (vista por defecto):

| Perfil gráfico | Draw calls | Triángulos | Texturas en GPU |
| --- | --- | --- | --- |
| Antes del plan F1 a F7 (Equilibrado) | 48 | 12.9k | sin medir |
| Rendimiento | 67 | 16.4k | 27 (antes 41) |
| Equilibrado | 73 | 19.8k | 43 (antes 57) |
| Máximo | 73 | 19.8k | 61 (antes 75) |

El presupuesto del plan era de 80 draw calls y 35k triángulos. La escena se mantiene en 144 FPS (tope de vsync) en una GPU de escritorio. El perfil inicial sigue al hardware (4 GB o 4 núcleos o menos empiezan en Rendimiento) y, si los FPS caen, el ajuste automático primero baja la resolución y luego el perfil.

## Reemplazo opcional de modelos Blender

Los `.glb` de `public/models-3d/` se generan con `npm run assets:build`. Para sustituir alguno por un modelo esculpido en Blender, mantener los nombres de nodo animables (`pr_ring_outer` > `pr_ring_inner` > `pr_web3d_core` anidados, `ct_beacon_ring`), los materiales emisores (`ledSage`, `ledCopper`, `beaconLens`) y el presupuesto de 18,000 triángulos.

## Modelos y hoja de vida

- Habilidades: una columna por dominio y un módulo apilado por herramienta citada en el CV (7, 6, 6 y 8).
- Formación: una placa por año de 2021 a 2026 con un remache por formación de ese año (1, 1, 2, 1, 1, 4).
- Uplanner: rack de pipelines, consola de Streamlit y unidad de paridad de origen y destino.
- Global System Solutions: app de pedidos con módulos de autenticación, API REST y pedidos.
- Contacto: hoja de vida en su atril y tarjetero con las tres referencias profesionales.

## Créditos y licencias

- Código: licencia MIT (`LICENSE`). El contenido personal (textos de perfil, hoja de vida en PDF, nombre e imágenes del autor) no está cubierto por esa licencia y conserva todos los derechos.
- Tipografías: Newsreader e IBM Plex Sans/Mono (SIL Open Font License 1.1), autoalojadas con `@fontsource`. El favicon traza "JC" en Newsreader.
- Three.js, React Three Fiber, Drei y Postprocessing (MIT); Rapier (Apache-2.0); decodificador DRACO de Google (Apache-2.0); GSAP (licencia estándar de GreenSock, sin costo).
- Modelos 3D, texturas, cubemaps y música lofi: generados por los scripts y el código de este repositorio.
