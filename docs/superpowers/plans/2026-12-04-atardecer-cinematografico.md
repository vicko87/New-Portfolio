# Atardecer cinematográfico · Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convertir la escena nocturna del portfolio en un atardecer de cine: cúpula de cielo con degradado y sol, luz cálida rasante con sombras azules, mapa en tonos tierra, cámara más baja con balanceo, y paneles a juego, sin perder fps ni el bloom de las luces.

**Architecture:** Los colores del look viven en `src/scene/theme.ts` (un solo sitio). Un componente nuevo `SkyDome` pinta el cielo con un `ShaderMaterial` corto y sigue a la cámara; `World.tsx` cambia las luces (hemisférica + sol direccional) y la niebla; `MapGround` repinta su paleta; `CameraRig` baja la cámara, la sube en estaciones y le añade un balanceo calculado por una función pura en `cameraMath.ts`. Las partes puras (colores, contraste, balanceo) se prueban con vitest; lo visual se verifica con las capturas y medidas de `D:\pw-tools` contra `vite preview` con GPU real.

**Tech Stack:** Vite 8, React 19, TypeScript 7, three 0.187, @react-three/fiber 9.8, drei 10.7, @react-three/postprocessing 3.2, maath, Tailwind 4, vitest (nuevo, dev), Playwright (D:\pw-tools).

**Spec:** `docs/superpowers/specs/2026-12-04-atardecer-cinematografico-design.md`

## Global Constraints

- Rendimiento: fps medio con `GPU=1` dentro de ±10 % del valor base medido en la Tarea 0 (~40 fps en Intel HD 630, 1440×900); draw calls +2 como máximo (cúpula y suelo base); texturas sin aumento.
- El composer desactiva el tone mapping: los hex del tema salen casi tal cual en pantalla. El shader de la cúpula no tonemapea y termina en `#include <colorspace_fragment>` (así casa con la niebla y con `?fx=0`).
- Número de luces fijo en tiempo de ejecución: 1 hemisférica + 1 direccional + 6 puntuales + 1 foco (8). Nunca montar/desmontar luces.
- Niebla `45 / 175` sin cambiar; `CULL_DISTANCE = 190` en `Stations.tsx` sin cambiar.
- `EffectComposer` sigue con `frameBufferType={UnsignedByteType}`. Bloom `luminanceThreshold 0.85` (subir a 0.9 solo si el cielo lo dispara; nunca bajar el sol).
- Todo color del degradado del cielo (horizonte, medio, cénit, halo) con luminancia sRGB `0.2126 R + 0.7152 G + 0.0722 B ≤ 0.82`; solo el disco solar supera 1.0.
- Todo material nuevo montado al arrancar (lo compila `Precompile`); nada condicional a runtime.
- Comentarios en español explicando lo no obvio (cámara, shader, luces, rendimiento).
- Reglas para reclutadores intactas: botón fijo, fallback, sonido off, dpr `[1, 1.5]`.
- Tras cada tarea: sincronizar `src/` y `docs/` de `D:\portfolio-3d` a `C:\Users\vkolo\Documents\new portfolio 3d` (robocopy, ver Tarea 0).
- Commits pequeños en `main`, mensaje en español, terminados en `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>`. No hacer `git push` (lo hace Victoria).

## Review Focus

1. Texto del HUD (etiquetas `hud-label`/`hud-value` sin fondo) sobre la franja ámbar del horizonte: debe seguir leyéndose. Captura en Minsk y Moscú de la Tarea 7; si no se lee, añadir `text-shadow: 0 1px 2px rgb(0 0 0 / .5)` a `.hud-label` y `.hud-value` (decisión del builder, dentro del alcance "a juego").
2. `?fx=0` (sin postprocesado): el cielo debe verse con los mismos colores (el shader incluye `colorspace_fragment`) y el disco del sol simplemente blanco. Captura con `Q=&fx=0` en la Tarea 3.
3. Versión simple (`?view=simple`): hereda `--color-night` nuevo; el texto debe seguir legible y nada más cambia. Captura en la Tarea 7.
4. Pantalla estrecha (390×844): el sol puede quedar fuera de encuadre, pero el degradado y la luz deben verse igual, sin franjas ni horizonte cortado por la cúpula. Captura móvil en la Tarea 3.
5. Scroll rápido de principio a fin: ningún parón por recompilación de shaders (número de programas constante tras el arranque en `perf.mjs`) y ninguna estación que "aparezca" por el culling (niebla y `CULL_DISTANCE` intactos). Medida en la Tarea 8.

---

### Task 0: Línea base y commit de lo pendiente

**Files:**
- Modify: `D:\pw-tools\shots.mjs:12` (URL base por variable de entorno)
- Create: `D:\pw-tools\sync-docs.cmd`

- [ ] **Paso 1: Confirmar el trabajo de rendimiento pendiente (11 archivos modificados, ya probados)**

```bash
cd D:/portfolio-3d && git add -A && git commit -m "Performance: shaders asíncronos, instancing, mapa 2048, culling

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

- [ ] **Paso 2: `shots.mjs` acepta `BASE`** — cambiar la línea `page.goto('http://localhost:5173/?view=3d' ...)` por `page.goto((process.env.BASE ?? 'http://localhost:5173') + '/?view=3d' + (process.env.Q ?? ''), ...)`.

- [ ] **Paso 3: Script de sincronización** `D:\pw-tools\sync-docs.cmd`:

```bat
robocopy "D:\portfolio-3d\src" "C:\Users\vkolo\Documents\new portfolio 3d\src" /MIR /NJH /NJS /NDL /NFL
robocopy "D:\portfolio-3d\docs" "C:\Users\vkolo\Documents\new portfolio 3d\docs" /MIR /NJH /NJS /NDL /NFL
copy /Y "D:\portfolio-3d\package.json" "C:\Users\vkolo\Documents\new portfolio 3d\package.json" >nul
copy /Y "D:\portfolio-3d\package-lock.json" "C:\Users\vkolo\Documents\new portfolio 3d\package-lock.json" >nul
exit /b 0
```

- [ ] **Paso 4: Build + preview + medidas base**

Run (preview en segundo plano, puerto 4173):
```bash
cd D:/portfolio-3d && npm run build && npx vite preview --port 4173
```
Run (otra consola, GPU real; TEMP en D:):
```powershell
$env:GPU='1'; $env:PLAYWRIGHT_BROWSERS_PATH='D:\pw-tools\browsers'; $env:TEMP='D:\npm-cache\tmp'; $env:TMP='D:\npm-cache\tmp'
cd D:\pw-tools; node perf.mjs http://localhost:4173 | Tee-Object perf-sunset-before.txt
mkdir shots\sunset-before -Force; $env:BASE='http://localhost:4173'; node shots.mjs shots\sunset-before
```
Expected: `perf-sunset-before.txt` con fps, draw calls, texturas, programas; 8 PNG en `shots\sunset-before`. Anotar fps medio (valor de referencia para la restricción ±10 %).

---

### Task 1: vitest + utilidades de color

**Files:**
- Modify: `package.json` (devDependency `vitest`, script `"test": "vitest run"`)
- Create: `src/lib/color.ts`
- Test: `src/lib/color.test.ts`

**Interfaces:**
- Produces: `hexToRgb(hex: string): [number, number, number]` (0..1), `luminance(hex: string): number` (sRGB simple: `0.2126 R + 0.7152 G + 0.0722 B`), `contrastRatio(a: string, b: string): number` (WCAG 2.x, con linealización sRGB).

- [ ] **Paso 1: Instalar vitest** — `cd D:/portfolio-3d && npm i -D vitest` y añadir `"test": "vitest run"` a scripts. (Caché npm ya en D:.)

- [ ] **Paso 2: Test que falla** `src/lib/color.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { contrastRatio, hexToRgb, luminance } from './color'

describe('color', () => {
  it('hexToRgb', () => expect(hexToRgb('#ff8000')).toEqual([1, 128 / 255, 0]))
  it('luminance sRGB simple', () => {
    expect(luminance('#ffffff')).toBeCloseTo(1, 5)
    expect(luminance('#000000')).toBe(0)
    expect(luminance('#ffb36b')).toBeCloseTo(0.745, 2)
  })
  it('contraste WCAG', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 1)
    expect(contrastRatio('#ece6d8', '#070b16')).toBeGreaterThan(14)
  })
})
```

- [ ] **Paso 3: Ejecutar y ver que falla** — `npm test` → FAIL "Cannot find module './color'".
- [ ] **Paso 4: Implementar `src/lib/color.ts`** con las tres funciones (comentario: para qué sirve cada luminancia: la simple es la que usa el bloom; la WCAG, el contraste de texto).
- [ ] **Paso 5: `npm test` → PASS; `npx tsc --noEmit` limpio.**
- [ ] **Paso 6: Commit** — `git add package.json package-lock.json src/lib/color.ts src/lib/color.test.ts && git commit -m "Tests: vitest y utilidades de color (luminancia, contraste)"` (+ Co-Authored-By).

---

### Task 2: Paleta del atardecer en `theme.ts`

**Files:**
- Modify: `src/scene/theme.ts`
- Test: `src/scene/theme.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export const SUNSET = {
    horizon: '#ffb36b', mid: '#b4668f', zenith: '#2a2458', glow: '#ffc98a',
    sun: [3.0, 2.2, 1.4] as [number, number, number], sunSize: 0.035, // radio angular (rad)
    sunLight: '#ffc07a', sunIntensity: 2.2,
    hemiSky: '#ffb089', hemiGround: '#3b3f73', hemiIntensity: 0.9,
  }
  /** Dirección unitaria desde la escena hacia el sol: oeste-suroeste, ~13° sobre el horizonte. */
  export const SUN_DIR: [number, number, number]  // normalize([-1, 0.25, 0.35])
  ```
  `THEME.sky` pasa a valer `SUNSET.horizon` (lo usan fondo y niebla).

- [ ] **Paso 1: Test que falla** `src/scene/theme.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { luminance } from '../lib/color'
import { SUN_DIR, SUNSET, THEME } from './theme'

describe('paleta atardecer', () => {
  it('el degradado del cielo queda por debajo del umbral de bloom', () => {
    for (const c of [SUNSET.horizon, SUNSET.mid, SUNSET.zenith, SUNSET.glow]) expect(luminance(c)).toBeLessThanOrEqual(0.82)
  })
  it('solo el sol supera 1.0', () => expect(Math.max(...SUNSET.sun)).toBeGreaterThan(1))
  it('SUN_DIR es unitario, bajo, al oeste y al sur', () => {
    const [x, y, z] = SUN_DIR
    expect(Math.hypot(x, y, z)).toBeCloseTo(1, 6)
    expect(x).toBeLessThan(0); expect(z).toBeGreaterThan(0)
    expect(Math.asin(y) * 180 / Math.PI).toBeGreaterThan(10); expect(Math.asin(y) * 180 / Math.PI).toBeLessThan(16)
  })
  it('la niebla usa el color del horizonte', () => expect(THEME.sky).toBe(SUNSET.horizon))
})
```

- [ ] **Paso 2: `npm test` → FAIL** (SUNSET no existe).
- [ ] **Paso 3: Implementar en `theme.ts`** (comentario: por qué los colores viven aquí: futura versión "que avanza" solo interpolaría; por qué el sol es > 1).
- [ ] **Paso 4: `npm test` → PASS.**
- [ ] **Paso 5: Commit** — "Atardecer: paleta y dirección del sol en theme.ts".

---

### Task 3: Cúpula de cielo `SkyDome` y suelo base

**Files:**
- Create: `src/scene/props/SkyDome.tsx`
- Modify: `src/scene/World.tsx:73-75` (fondo/niebla ya siguen `THEME.sky`; añadir `<SkyDome />` justo después de la niebla)
- Modify: `src/scene/props/MapGround.tsx:58-64` (suelo base bajo el mapa)

**Interfaces:**
- Consumes: `SUNSET`, `SUN_DIR` (Tarea 2).
- Produces: `export function SkyDome(): JSX.Element` — esfera `RADIUS = 1200`, `BackSide`, `depthWrite false`, `renderOrder -1`, sigue a la cámara (`useFrame`: `mesh.position.copy(camera.position)`).

- [ ] **Paso 1: Implementar `SkyDome.tsx`.** `<mesh renderOrder={-1}>` + `<sphereGeometry args={[RADIUS, 32, 16]} />` + `<shaderMaterial args={[{ uniforms, vertexShader, fragmentShader }]} side={BackSide} depthWrite={false} toneMapped={false} />`. Uniforms (`Color` lineales desde los hex de `SUNSET`, `sunDir` = `new Vector3(...SUN_DIR)`, `sunSize`) creados con `useMemo`.

  Vertex: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`

  Fragment (algoritmo fijado por el diseño; comentar cada línea en español):
  ```glsl
  uniform vec3 horizon, mid, zenith, glow, sun, sunDir; uniform float sunSize;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y, 0.0, 1.0);                       // 0 = horizonte, 1 = cénit
    vec3 c = mix(horizon, mid, smoothstep(0.0, 0.25, h));
    c = mix(c, zenith, smoothstep(0.2, 0.7, h));
    float toSun = max(dot(d, sunDir), 0.0);
    c = mix(c, glow, pow(toSun, 8.0) * (1.0 - smoothstep(0.0, 0.35, h))); // halo bajo, hacia el sol
    float disc = smoothstep(cos(sunSize * 1.4), cos(sunSize), dot(d, sunDir));
    c = mix(c, sun, disc);                                  // disco con borde suave (> 1 → bloom)
    c = mix(c, horizon, smoothstep(0.0, 0.05, -d.y));        // bajo el horizonte: color de la niebla
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
  ```
  `#include <colorspace_fragment>` hace que el color salga bien tanto dentro del composer (destino lineal) como sin él (`?fx=0`). Sin `tonemapping_fragment`: el composer ya desactiva el tone mapping y la niebla tampoco lo lleva.

- [ ] **Paso 2: Montar en `World.tsx`** tras `<fog …/>`: `<SkyDome />`. `npx tsc --noEmit` limpio.
- [ ] **Paso 2b: Suelo base en `MapGround.tsx`** — envolver el mesh del mapa en un `<group>` y añadir debajo `<mesh rotation-x={-Math.PI / 2} position={[centroX, -0.06, centroZ]}><planeGeometry args={[6000, 6000]} /><meshStandardMaterial color={C.land} roughness={1} /></mesh>`. Comentario: por qué hace falta (borde del mapa visible con niebla ámbar) y por qué no es "terreno".
- [ ] **Paso 3: Verificación visual** — `npm run build`; con preview en 4173: `BASE=http://localhost:4173 node shots.mjs shots\sunset-03` y además `Q=&fx=0` a `shots\sunset-03-fx0`, y una captura móvil (`node -e` con viewport 390×844 o añadir `VIEWPORT=390x844` a shots.mjs). Expected: degradado ámbar→violeta→índigo, sol visible delante-izquierda en Moscú/Minsk, sin halo blanco gigante; borde del mapa invisible en Moscú (captura 0) y en el tramo final; con `fx=0` mismos colores y sol blanco; en móvil sin franjas.
- [ ] **Paso 4: Commit** — "Atardecer: cúpula de cielo con degradado y sol".

---

### Task 4: Luz, estrellas, luna, partículas, viñeta

**Files:**
- Modify: `src/scene/World.tsx:81-89, 105-113`
- Modify: `src/scene/Effects.tsx:25`

- [ ] **Paso 1: Luces** — sustituir `<ambientLight intensity={0.3} />` y la direccional por:
  `<hemisphereLight args={[SUNSET.hemiSky, SUNSET.hemiGround, SUNSET.hemiIntensity]} />` y
  `<directionalLight position={[SUN_DIR[0] * 100, SUN_DIR[1] * 100, SUN_DIR[2] * 100]} intensity={SUNSET.sunIntensity} color={SUNSET.sunLight} />`.
  Comentario: la hemisférica da "cielo cálido arriba, sombras azules abajo" sin coste; misma cantidad de luces que antes (no recompila).
- [ ] **Paso 2: Cielo nocturno residual** — `Stars count 5000 → 1500`; luna a `position={[700, 200, -250]}`, radio 14, color `[1.4, 1.35, 1.2]`; `Sparkles opacity 0.5 → 0.35`.
- [ ] **Paso 3: `Effects.tsx`** — `Vignette darkness 0.7 → 0.55`.
- [ ] **Paso 4: Verificación** — build, `shots\sunset-04`. Expected: tren con volumen y contraluz en Moscú→Berlín, andenes como sombra azulada (no negros; si lo están, `Platform` `#1a2136 → #2a3049`), estrellas solo arriba (si se ven sobre el ámbar, quitar `<Stars>`), luces aún con bloom. Si el horizonte "resplandece", Bloom threshold → 0.9.
- [ ] **Paso 5: Commit** — "Atardecer: sol direccional, luz hemisférica, cielo residual y viñeta".

---

### Task 5: Mapa en tonos tierra

**Files:**
- Modify: `src/scene/props/MapGround.tsx:23-35, 62`

- [ ] **Paso 1: Paleta `C`** — `land '#6a5438'`, `sea '#1b3344'`, `coast '#d4b27a'`, `ripple '#2a4a5e'`, `grid '#7a6245'`, `border '#9a7f58'`, `region '#a98a5c'`, `seaLabel '#5f8aa0'`, `city '#f6e9cc'`, `dot/route '#ffb547'`. Cuadrícula: bajar `globalAlpha`/color si compite con las fronteras.
- [ ] **Paso 2: `emissiveIntensity 0.6 → 0.4`** (comentario: la forma la da el sol y la hemisférica; 0.4 y no menos porque un sol a 13° apenas toca un plano horizontal).
- [ ] **Paso 3: Verificación** — build, `shots\sunset-05`. Expected: nombres de ciudades legibles desde Minsk (comparar con `sunset-before/`), mar distinguible de tierra, la vía sigue con su halo ámbar.
- [ ] **Paso 4: Commit** — "Atardecer: mapa en tonos tierra y dorado".

---

### Task 6: Cámara más baja, subida en estaciones y balanceo

**Files:**
- Create: `src/scene/cameraMath.ts`
- Test: `src/scene/cameraMath.test.ts`
- Modify: `src/scene/CameraRig.tsx:15-18, 68-96`

**Interfaces:**
- Produces (`cameraMath.ts`):
  ```ts
  export const SWAY = { y: 0.06, x: 0.1, roll: (0.3 * Math.PI) / 180, f1: 1.7, f2: 0.9 } // amplitudes y Hz
  export type Sway = { y: number; x: number; roll: number }
  export function sway(t: number, k: number, out?: Sway): Sway   // k = 0..1 (0 parado)
  export function speedFactor(kmh: number): number               // min(kmh / 80, 1)
  ```
- Constantes en `CameraRig.tsx`: `CAM_BACK 15`, `CAM_HEIGHT 7.5`, `CAM_RIGHT 3.5`, `LOOK_AHEAD 22`, `STATION_LIFT 3`, `STATION_BACK 3`.

- [ ] **Paso 1: Test que falla** `src/scene/cameraMath.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { SWAY, speedFactor, sway } from './cameraMath'

describe('balanceo de vagón', () => {
  it('parado no se mueve', () => {
    const s = sway(3.7, 0)
    expect([s.y, s.x, s.roll].map(Math.abs)).toEqual([0, 0, 0]) // abs: evita el -0 de JS
  })
  it('nunca supera las amplitudes', () => {
    for (let t = 0; t < 20; t += 0.013) {
      const s = sway(t, 1)
      expect(Math.abs(s.y)).toBeLessThanOrEqual(SWAY.y + 1e-9)
      expect(Math.abs(s.x)).toBeLessThanOrEqual(SWAY.x + 1e-9)
      expect(Math.abs(s.roll)).toBeLessThanOrEqual(SWAY.roll + 1e-9)
    }
  })
  it('escala con k', () => expect(sway(1.23, 0.5).y).toBeCloseTo(sway(1.23, 1).y / 2, 9))
  it('speedFactor', () => { expect(speedFactor(0)).toBe(0); expect(speedFactor(40)).toBe(0.5); expect(speedFactor(300)).toBe(1) })
})
```

- [ ] **Paso 2: `npm test` → FAIL.**
- [ ] **Paso 3: Implementar `cameraMath.ts`** — senos con `2π·f·t`; `x` con desfase (p. ej. `+1.3`) para que no vaya acompasado con `roll`. Comentario: "debe sentirse, no verse".
- [ ] **Paso 4: `npm test` → PASS.**
- [ ] **Paso 5: `CameraRig.tsx`** — nuevas constantes; `const near = nearestStop(offset)` antes de calcular `desired`; `lift = near.atStation ? 1 : 0`; `desired = p − tan·(CAM_BACK + STATION_BACK·lift) − left·CAM_RIGHT`, `desired.y += CAM_HEIGHT + STATION_LIFT·lift`. Guardar la posición amortiguada en un ref `basePos` (en vez de amortiguar `camera.position` directamente): `damp3(basePos, desired, 0.35, delta)`; luego `camera.position.copy(basePos)`, `lookAt(look)`, y encima el balanceo: `s = sway(clock.elapsedTime, speedFactor(speed))`, `camera.position.y += s.y`, `camera.position.addScaledVector(f.left, s.x)`, `camera.rotateZ(s.roll)`. Reutilizar `near` en `journey.publish`. Comentario: por qué el balanceo va DESPUÉS del damping (si no, el muelle lo aplastaría).
- [ ] **Paso 6: Verificación** — `npx tsc --noEmit`; build; `shots\sunset-06`; `node console-check.mjs http://localhost:4173` → "ninguno". Expected: tren más grande y bajo en encuadre, estación y andén completos en las capturas de parada (0, 0.295, 1), sin saltos.
- [ ] **Paso 7: Commit** — "Atardecer: cámara más baja, sube en estaciones y balanceo de vagón".

---

### Task 7: Paleta de la interfaz y velo del HUD

**Files:**
- Modify: `src/index.css:7,9`
- Modify: `src/hud/Hud.tsx:19` (velo inferior)
- Test: `src/hud/palette.test.ts`

- [ ] **Paso 1: Test que falla** `src/hud/palette.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import css from '../index.css?raw'
import { contrastRatio } from '../lib/color'

const v = (name: string) => css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`, 'i'))![1]

describe('paleta HUD', () => {
  it('fondo índigo-ciruela del atardecer', () => expect(v('night')).toBe('#14101f'))
  it('texto legible sobre el fondo (WCAG AA)', () => {
    expect(contrastRatio(v('ink'), v('night'))).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(v('dim'), v('night'))).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(v('lamp'), v('night'))).toBeGreaterThanOrEqual(4.5)
  })
})
```

- [ ] **Paso 2: `npm test` → FAIL** (night sigue siendo `#070b16`).
- [ ] **Paso 3: `index.css`** — `--color-night: #14101f`, `--color-dim: #9d95a9`; actualizar el comentario de la paleta ("tren al atardecer").
- [ ] **Paso 3b: `Hud.tsx`** — el velo `h-[45%] … from-night/90 via-night/50` pasa a `h-[28%] … from-night/60 via-night/25`. Actualizar el comentario (por qué se reduce: tapaba tren y mapa).
- [ ] **Paso 4: `npm test` → PASS.**
- [ ] **Paso 5: Verificación** — build; `shots\sunset-07` y `Q=&view=simple` a `shots\sunset-07-simple`. Revisar Review Focus 1 (HUD sobre el ámbar) y 3 (versión simple). Si el HUD no se lee sobre el horizonte, añadir el `text-shadow` indicado a `.hud-label` y `.hud-value`.
- [ ] **Paso 6: Commit** — "Atardecer: paneles y textos en índigo-ciruela".

---

### Task 8: Verificación final y entrega

- [ ] **Paso 1: Medidas** — `npm run build`; preview; `GPU=1 node perf.mjs http://localhost:4173 | Tee-Object perf-sunset-after.txt`. Expected: fps medio ≥ 0.9 × base; draw calls ≤ base + 1; texturas MB iguales; programas compilados iguales antes y después del scroll (sin recompilación).
- [ ] **Paso 2: Consola y build** — `node console-check.mjs http://localhost:4173` → ninguno; `npm test` y `npm run build` limpios.
- [ ] **Paso 3: Comparativa** — montar `antes/después` (Moscú, Minsk, final) en la pestaña del visual companion (`.superpowers/brainstorm/686-1796388702/content/sunset-result.html`, imágenes copiadas a ese directorio) para que Victoria lo revise.
- [ ] **Paso 4: Sincronizar** `D:\pw-tools\sync-docs.cmd`; parar el preview.
- [ ] **Paso 5: Mensaje a Victoria** — qué cambió, cifras antes/después, enlace al companion, y recordatorio: ella hace `git push`.

---

### Task 9: Noche clara (cambio de dirección pedido por Victoria tras ver el atardecer)

Spec: sección "Cambio de dirección". Se conserva toda la arquitectura; cambian paleta y fuente de luz.

**Files:**
- Modify: `src/scene/theme.ts` (`SUNSET`→`MOONLIT`, `SUN_DIR`→`MOON_DIR`, `SUN_DISC_DIR`→`MOON_DISC_DIR`, nuevo `MAP`), `src/scene/theme.test.ts`, `src/scene/props/SkyDome.tsx`, `src/scene/World.tsx`, `src/scene/props/MapGround.tsx` (usa `MAP`), `src/index.css`, `src/hud/palette.test.ts`; comentarios en `Hud.tsx`, `StationPanel.tsx`, `Stations.tsx`, `Effects.tsx`.

- [ ] **Paso 1: Tests en rojo** — `theme.test.ts`: luminancia de horizon/mid/zenith/glow ≤ 0.82; `moon` > 1; cielo frío (azul > rojo); `MOON_DIR` unitaria, x<0, z<0, elevación 22–35°, azimut 35–70°; `MOON_DISC_DIR` elevación 4–9° mismo rumbo; `THEME.sky === MOONLIT.horizon`; `MAP` sin marrón (azul ≥ rojo en tierra, mar y líneas), ciudades/ruta cálidas, tierra más clara que el mar y que `#1b2440`. `palette.test.ts`: night `#0b0f1e`, composición sobre `MOONLIT.horizon` y `glow`. Run: `npm test`. Expected: FAIL (`MOONLIT` no exportado).
- [ ] **Paso 2: Implementar** — theme.ts; SkyDome (uniforms `moon`, `moonDir`, `moonSize`; halo `0.85·pow(toMoon, 40)`); World (luces `MOONLIT`/`MOON_DIR`, Stars 2500, fuera la esfera luna); MapGround importa `MAP`; index.css night/dim. Run: `npm test`. Expected: PASS, 4 archivos.
- [ ] **Paso 3: Tipos y build** — `npx tsc --noEmit`; `npm run build`. Expected: limpios.
- [ ] **Paso 4: Capturas** — `GPU=1 BASE=http://localhost:4173 node shots.mjs D:/pw-tools/shots/noche-01 "0,0.15,0.295,0.76,1"`. Revisar: mapa legible y sin marrón, tren con volumen, luna visible en algún tramo, HUD legible. Afinar valores como máximo en dos rondas; los tests acotan los cambios.
- [ ] **Paso 5: Medidas** — `perf.mjs` y `console-check.mjs` contra el preview. Expected: fps ≥ 0.9 × base justa (54/57/52); draw calls ≤ base + 2 (ya no hay esfera luna); sin errores nuevos.
- [ ] **Paso 6: Commit** — "Noche clara: luna lateral, cielo azul y mapa sin marrón". Comparativa antes (main) / después en el companion (`noche-clara-result.html`); `sync-docs.cmd`.

## Notas

- Trabajo directo en `main` con un commit por tarea (decisión mía: un solo colaborador, cambios pequeños, más fácil de seguir para Victoria).
- Si en la Tarea 4 el contraste del tren resulta demasiado duro (negro contra el sol), subir `hemiIntensity` a 1.2 antes que bajar el sol.
