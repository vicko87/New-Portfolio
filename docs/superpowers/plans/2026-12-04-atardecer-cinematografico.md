# Atardecer cinematogrÃ¡fico Â· Plan de implementaciÃ³n

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convertir la escena nocturna del portfolio en un atardecer de cine: cÃºpula de cielo con degradado y sol, luz cÃ¡lida rasante con sombras azules, mapa en tonos tierra, cÃ¡mara mÃ¡s baja con balanceo, y paneles a juego, sin perder fps ni el bloom de las luces.

**Architecture:** Los colores del look viven en `src/scene/theme.ts` (un solo sitio). Un componente nuevo `SkyDome` pinta el cielo con un `ShaderMaterial` corto y sigue a la cÃ¡mara; `World.tsx` cambia las luces (hemisfÃ©rica + sol direccional) y la niebla; `MapGround` repinta su paleta; `CameraRig` baja la cÃ¡mara, la sube en estaciones y le aÃ±ade un balanceo calculado por una funciÃ³n pura en `cameraMath.ts`. Las partes puras (colores, contraste, balanceo) se prueban con vitest; lo visual se verifica con las capturas y medidas de `D:\pw-tools` contra `vite preview` con GPU real.

**Tech Stack:** Vite 8, React 19, TypeScript 7, three 0.187, @react-three/fiber 9.8, drei 10.7, @react-three/postprocessing 3.2, maath, Tailwind 4, vitest (nuevo, dev), Playwright (D:\pw-tools).

**Spec:** `docs/superpowers/specs/2026-12-04-atardecer-cinematografico-design.md`

## Global Constraints

- Rendimiento: fps medio con `GPU=1` dentro de Â±10 % del valor base medido en la Tarea 0 (~40 fps en Intel HD 630, 1440Ã—900); draw calls +2 como mÃ¡ximo (cÃºpula y suelo base); texturas sin aumento.
- El composer desactiva el tone mapping: los hex del tema salen casi tal cual en pantalla. El shader de la cÃºpula no tonemapea y termina en `#include <colorspace_fragment>` (asÃ­ casa con la niebla y con `?fx=0`).
- NÃºmero de luces fijo en tiempo de ejecuciÃ³n: 1 hemisfÃ©rica + 1 direccional + 6 puntuales + 1 foco (8). Nunca montar/desmontar luces.
- Niebla `45 / 175` sin cambiar; `CULL_DISTANCE = 190` en `Stations.tsx` sin cambiar.
- `EffectComposer` sigue con `frameBufferType={UnsignedByteType}`. Bloom `luminanceThreshold 0.85` (subir a 0.9 solo si el cielo lo dispara; nunca bajar el sol).
- Todo color del degradado del cielo (horizonte, medio, cÃ©nit, halo) con luminancia sRGB `0.2126 R + 0.7152 G + 0.0722 B â‰¤ 0.82`; solo el disco solar supera 1.0.
- Todo material nuevo montado al arrancar (lo compila `Precompile`); nada condicional a runtime.
- Comentarios en espaÃ±ol explicando lo no obvio (cÃ¡mara, shader, luces, rendimiento).
- Reglas para reclutadores intactas: botÃ³n fijo, fallback, sonido off, dpr `[1, 1.5]`.
- Tras cada tarea: sincronizar `src/` y `docs/` de `D:\portfolio-3d` a `C:\Users\vkolo\Documents\new portfolio 3d` (robocopy, ver Tarea 0).
- Commits pequeÃ±os en `main`, mensaje en espaÃ±ol, terminados en `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>`. No hacer `git push` (lo hace Victoria).

## Review Focus

1. Texto del HUD (etiquetas `hud-label`/`hud-value` sin fondo) sobre la franja Ã¡mbar del horizonte: debe seguir leyÃ©ndose. Captura en Minsk y MoscÃº de la Tarea 7; si no se lee, aÃ±adir `text-shadow: 0 1px 2px rgb(0 0 0 / .5)` a `.hud-label` y `.hud-value` (decisiÃ³n del builder, dentro del alcance "a juego").
2. `?fx=0` (sin postprocesado): el cielo debe verse con los mismos colores (el shader incluye `colorspace_fragment`) y el disco del sol simplemente blanco. Captura con `Q=&fx=0` en la Tarea 3.
3. VersiÃ³n simple (`?view=simple`): hereda `--color-night` nuevo; el texto debe seguir legible y nada mÃ¡s cambia. Captura en la Tarea 7.
4. Pantalla estrecha (390Ã—844): el sol puede quedar fuera de encuadre, pero el degradado y la luz deben verse igual, sin franjas ni horizonte cortado por la cÃºpula. Captura mÃ³vil en la Tarea 3.
5. Scroll rÃ¡pido de principio a fin: ningÃºn parÃ³n por recompilaciÃ³n de shaders (nÃºmero de programas constante tras el arranque en `perf.mjs`) y ninguna estaciÃ³n que "aparezca" por el culling (niebla y `CULL_DISTANCE` intactos). Medida en la Tarea 8.

---

### Task 0: LÃ­nea base y commit de lo pendiente

**Files:**
- Modify: `D:\pw-tools\shots.mjs:12` (URL base por variable de entorno)
- Create: `D:\pw-tools\sync-docs.cmd`

- [ ] **Paso 1: Confirmar el trabajo de rendimiento pendiente (11 archivos modificados, ya probados)**

```bash
cd D:/portfolio-3d && git add -A && git commit -m "Performance: shaders asÃ­ncronos, instancing, mapa 2048, culling

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

- [ ] **Paso 2: `shots.mjs` acepta `BASE`** â€” cambiar la lÃ­nea `page.goto('http://localhost:5173/?view=3d' ...)` por `page.goto((process.env.BASE ?? 'http://localhost:5173') + '/?view=3d' + (process.env.Q ?? ''), ...)`.

- [ ] **Paso 3: Script de sincronizaciÃ³n** `D:\pw-tools\sync-docs.cmd`:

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
Expected: `perf-sunset-before.txt` con fps, draw calls, texturas, programas; 8 PNG en `shots\sunset-before`. Anotar fps medio (valor de referencia para la restricciÃ³n Â±10 %).

---

### Task 1: vitest + utilidades de color

**Files:**
- Modify: `package.json` (devDependency `vitest`, script `"test": "vitest run"`)
- Create: `src/lib/color.ts`
- Test: `src/lib/color.test.ts`

**Interfaces:**
- Produces: `hexToRgb(hex: string): [number, number, number]` (0..1), `luminance(hex: string): number` (sRGB simple: `0.2126 R + 0.7152 G + 0.0722 B`), `contrastRatio(a: string, b: string): number` (WCAG 2.x, con linealizaciÃ³n sRGB).

- [ ] **Paso 1: Instalar vitest** â€” `cd D:/portfolio-3d && npm i -D vitest` y aÃ±adir `"test": "vitest run"` a scripts. (CachÃ© npm ya en D:.)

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

- [ ] **Paso 3: Ejecutar y ver que falla** â€” `npm test` â†’ FAIL "Cannot find module './color'".
- [ ] **Paso 4: Implementar `src/lib/color.ts`** con las tres funciones (comentario: para quÃ© sirve cada luminancia: la simple es la que usa el bloom; la WCAG, el contraste de texto).
- [ ] **Paso 5: `npm test` â†’ PASS; `npx tsc --noEmit` limpio.**
- [ ] **Paso 6: Commit** â€” `git add package.json package-lock.json src/lib/color.ts src/lib/color.test.ts && git commit -m "Tests: vitest y utilidades de color (luminancia, contraste)"` (+ Co-Authored-By).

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
  /** DirecciÃ³n unitaria desde la escena hacia el sol: oeste-suroeste, ~13Â° sobre el horizonte. */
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

- [ ] **Paso 2: `npm test` â†’ FAIL** (SUNSET no existe).
- [ ] **Paso 3: Implementar en `theme.ts`** (comentario: por quÃ© los colores viven aquÃ­: futura versiÃ³n "que avanza" solo interpolarÃ­a; por quÃ© el sol es > 1).
- [ ] **Paso 4: `npm test` â†’ PASS.**
- [ ] **Paso 5: Commit** â€” "Atardecer: paleta y direcciÃ³n del sol en theme.ts".

---

### Task 3: CÃºpula de cielo `SkyDome` y suelo base

**Files:**
- Create: `src/scene/props/SkyDome.tsx`
- Modify: `src/scene/World.tsx:73-75` (fondo/niebla ya siguen `THEME.sky`; aÃ±adir `<SkyDome />` justo despuÃ©s de la niebla)
- Modify: `src/scene/props/MapGround.tsx:58-64` (suelo base bajo el mapa)

**Interfaces:**
- Consumes: `SUNSET`, `SUN_DIR` (Tarea 2).
- Produces: `export function SkyDome(): JSX.Element` â€” esfera `RADIUS = 1200`, `BackSide`, `depthWrite false`, `renderOrder -1`, sigue a la cÃ¡mara (`useFrame`: `mesh.position.copy(camera.position)`).

- [ ] **Paso 1: Implementar `SkyDome.tsx`.** `<mesh renderOrder={-1}>` + `<sphereGeometry args={[RADIUS, 32, 16]} />` + `<shaderMaterial args={[{ uniforms, vertexShader, fragmentShader }]} side={BackSide} depthWrite={false} toneMapped={false} />`. Uniforms (`Color` lineales desde los hex de `SUNSET`, `sunDir` = `new Vector3(...SUN_DIR)`, `sunSize`) creados con `useMemo`.

  Vertex: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`

  Fragment (algoritmo fijado por el diseÃ±o; comentar cada lÃ­nea en espaÃ±ol):
  ```glsl
  uniform vec3 horizon, mid, zenith, glow, sun, sunDir; uniform float sunSize;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y, 0.0, 1.0);                       // 0 = horizonte, 1 = cÃ©nit
    vec3 c = mix(horizon, mid, smoothstep(0.0, 0.25, h));
    c = mix(c, zenith, smoothstep(0.2, 0.7, h));
    float toSun = max(dot(d, sunDir), 0.0);
    c = mix(c, glow, pow(toSun, 8.0) * (1.0 - smoothstep(0.0, 0.35, h))); // halo bajo, hacia el sol
    float disc = smoothstep(cos(sunSize * 1.4), cos(sunSize), dot(d, sunDir));
    c = mix(c, sun, disc);                                  // disco con borde suave (> 1 â†’ bloom)
    c = mix(c, horizon, smoothstep(0.0, 0.05, -d.y));        // bajo el horizonte: color de la niebla
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
  ```
  `#include <colorspace_fragment>` hace que el color salga bien tanto dentro del composer (destino lineal) como sin Ã©l (`?fx=0`). Sin `tonemapping_fragment`: el composer ya desactiva el tone mapping y la niebla tampoco lo lleva.

- [ ] **Paso 2: Montar en `World.tsx`** tras `<fog â€¦/>`: `<SkyDome />`. `npx tsc --noEmit` limpio.
- [ ] **Paso 2b: Suelo base en `MapGround.tsx`** â€” envolver el mesh del mapa en un `<group>` y aÃ±adir debajo `<mesh rotation-x={-Math.PI / 2} position={[centroX, -0.06, centroZ]}><planeGeometry args={[6000, 6000]} /><meshStandardMaterial color={C.land} roughness={1} /></mesh>`. Comentario: por quÃ© hace falta (borde del mapa visible con niebla Ã¡mbar) y por quÃ© no es "terreno".
- [ ] **Paso 3: VerificaciÃ³n visual** â€” `npm run build`; con preview en 4173: `BASE=http://localhost:4173 node shots.mjs shots\sunset-03` y ademÃ¡s `Q=&fx=0` a `shots\sunset-03-fx0`, y una captura mÃ³vil (`node -e` con viewport 390Ã—844 o aÃ±adir `VIEWPORT=390x844` a shots.mjs). Expected: degradado Ã¡mbarâ†’violetaâ†’Ã­ndigo, sol visible delante-izquierda en MoscÃº/Minsk, sin halo blanco gigante; borde del mapa invisible en MoscÃº (captura 0) y en el tramo final; con `fx=0` mismos colores y sol blanco; en mÃ³vil sin franjas.
- [ ] **Paso 4: Commit** â€” "Atardecer: cÃºpula de cielo con degradado y sol".

---

### Task 4: Luz, estrellas, luna, partÃ­culas, viÃ±eta

**Files:**
- Modify: `src/scene/World.tsx:81-89, 105-113`
- Modify: `src/scene/Effects.tsx:25`

- [ ] **Paso 1: Luces** â€” sustituir `<ambientLight intensity={0.3} />` y la direccional por:
  `<hemisphereLight args={[SUNSET.hemiSky, SUNSET.hemiGround, SUNSET.hemiIntensity]} />` y
  `<directionalLight position={[SUN_DIR[0] * 100, SUN_DIR[1] * 100, SUN_DIR[2] * 100]} intensity={SUNSET.sunIntensity} color={SUNSET.sunLight} />`.
  Comentario: la hemisfÃ©rica da "cielo cÃ¡lido arriba, sombras azules abajo" sin coste; misma cantidad de luces que antes (no recompila).
- [ ] **Paso 2: Cielo nocturno residual** â€” `Stars count 5000 â†’ 1500`; luna a `position={[700, 200, -250]}`, radio 14, color `[1.4, 1.35, 1.2]`; `Sparkles opacity 0.5 â†’ 0.35`.
- [ ] **Paso 3: `Effects.tsx`** â€” `Vignette darkness 0.7 â†’ 0.55`.
- [ ] **Paso 4: VerificaciÃ³n** â€” build, `shots\sunset-04`. Expected: tren con volumen y contraluz en MoscÃºâ†’BerlÃ­n, andenes como sombra azulada (no negros; si lo estÃ¡n, `Platform` `#1a2136 â†’ #2a3049`), estrellas solo arriba (si se ven sobre el Ã¡mbar, quitar `<Stars>`), luces aÃºn con bloom. Si el horizonte "resplandece", Bloom threshold â†’ 0.9.
- [ ] **Paso 5: Commit** â€” "Atardecer: sol direccional, luz hemisfÃ©rica, cielo residual y viÃ±eta".

---

### Task 5: Mapa en tonos tierra

**Files:**
- Modify: `src/scene/props/MapGround.tsx:23-35, 62`

- [ ] **Paso 1: Paleta `C`** â€” `land '#6a5438'`, `sea '#1b3344'`, `coast '#d4b27a'`, `ripple '#2a4a5e'`, `grid '#7a6245'`, `border '#9a7f58'`, `region '#a98a5c'`, `seaLabel '#5f8aa0'`, `city '#f6e9cc'`, `dot/route '#ffb547'`. CuadrÃ­cula: bajar `globalAlpha`/color si compite con las fronteras.
- [ ] **Paso 2: `emissiveIntensity 0.6 â†’ 0.4`** (comentario: la forma la da el sol y la hemisfÃ©rica; 0.4 y no menos porque un sol a 13Â° apenas toca un plano horizontal).
- [ ] **Paso 3: VerificaciÃ³n** â€” build, `shots\sunset-05`. Expected: nombres de ciudades legibles desde Minsk (comparar con `sunset-before/`), mar distinguible de tierra, la vÃ­a sigue con su halo Ã¡mbar.
- [ ] **Paso 4: Commit** â€” "Atardecer: mapa en tonos tierra y dorado".

---

### Task 6: CÃ¡mara mÃ¡s baja, subida en estaciones y balanceo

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

describe('balanceo de vagÃ³n', () => {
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

- [ ] **Paso 2: `npm test` â†’ FAIL.**
- [ ] **Paso 3: Implementar `cameraMath.ts`** â€” senos con `2Ï€Â·fÂ·t`; `x` con desfase (p. ej. `+1.3`) para que no vaya acompasado con `roll`. Comentario: "debe sentirse, no verse".
- [ ] **Paso 4: `npm test` â†’ PASS.**
- [ ] **Paso 5: `CameraRig.tsx`** â€” nuevas constantes; `const near = nearestStop(offset)` antes de calcular `desired`; `lift = near.atStation ? 1 : 0`; `desired = p âˆ’ tanÂ·(CAM_BACK + STATION_BACKÂ·lift) âˆ’ leftÂ·CAM_RIGHT`, `desired.y += CAM_HEIGHT + STATION_LIFTÂ·lift`. Guardar la posiciÃ³n amortiguada en un ref `basePos` (en vez de amortiguar `camera.position` directamente): `damp3(basePos, desired, 0.35, delta)`; luego `camera.position.copy(basePos)`, `lookAt(look)`, y encima el balanceo: `s = sway(clock.elapsedTime, speedFactor(speed))`, `camera.position.y += s.y`, `camera.position.addScaledVector(f.left, s.x)`, `camera.rotateZ(s.roll)`. Reutilizar `near` en `journey.publish`. Comentario: por quÃ© el balanceo va DESPUÃ‰S del damping (si no, el muelle lo aplastarÃ­a).
- [ ] **Paso 6: VerificaciÃ³n** â€” `npx tsc --noEmit`; build; `shots\sunset-06`; `node console-check.mjs http://localhost:4173` â†’ "ninguno". Expected: tren mÃ¡s grande y bajo en encuadre, estaciÃ³n y andÃ©n completos en las capturas de parada (0, 0.295, 1), sin saltos.
- [ ] **Paso 7: Commit** â€” "Atardecer: cÃ¡mara mÃ¡s baja, sube en estaciones y balanceo de vagÃ³n".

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
  it('fondo Ã­ndigo-ciruela del atardecer', () => expect(v('night')).toBe('#14101f'))
  it('texto legible sobre el fondo (WCAG AA)', () => {
    expect(contrastRatio(v('ink'), v('night'))).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(v('dim'), v('night'))).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(v('lamp'), v('night'))).toBeGreaterThanOrEqual(4.5)
  })
})
```

- [ ] **Paso 2: `npm test` â†’ FAIL** (night sigue siendo `#070b16`).
- [ ] **Paso 3: `index.css`** â€” `--color-night: #14101f`, `--color-dim: #9d95a9`; actualizar el comentario de la paleta ("tren al atardecer").
- [ ] **Paso 3b: `Hud.tsx`** â€” el velo `h-[45%] â€¦ from-night/90 via-night/50` pasa a `h-[28%] â€¦ from-night/60 via-night/25`. Actualizar el comentario (por quÃ© se reduce: tapaba tren y mapa).
- [ ] **Paso 4: `npm test` â†’ PASS.**
- [ ] **Paso 5: VerificaciÃ³n** â€” build; `shots\sunset-07` y `Q=&view=simple` a `shots\sunset-07-simple`. Revisar Review Focus 1 (HUD sobre el Ã¡mbar) y 3 (versiÃ³n simple). Si el HUD no se lee sobre el horizonte, aÃ±adir el `text-shadow` indicado a `.hud-label` y `.hud-value`.
- [ ] **Paso 6: Commit** â€” "Atardecer: paneles y textos en Ã­ndigo-ciruela".

---

### Task 8: VerificaciÃ³n final y entrega

- [ ] **Paso 1: Medidas** â€” `npm run build`; preview; `GPU=1 node perf.mjs http://localhost:4173 | Tee-Object perf-sunset-after.txt`. Expected: fps medio â‰¥ 0.9 Ã— base; draw calls â‰¤ base + 1; texturas MB iguales; programas compilados iguales antes y despuÃ©s del scroll (sin recompilaciÃ³n).
- [ ] **Paso 2: Consola y build** â€” `node console-check.mjs http://localhost:4173` â†’ ninguno; `npm test` y `npm run build` limpios.
- [ ] **Paso 3: Comparativa** â€” montar `antes/despuÃ©s` (MoscÃº, Minsk, final) en la pestaÃ±a del visual companion (`.superpowers/brainstorm/686-1796388702/content/sunset-result.html`, imÃ¡genes copiadas a ese directorio) para que Victoria lo revise.
- [ ] **Paso 4: Sincronizar** `D:\pw-tools\sync-docs.cmd`; parar el preview.
- [ ] **Paso 5: Mensaje a Victoria** â€” quÃ© cambiÃ³, cifras antes/despuÃ©s, enlace al companion, y recordatorio: ella hace `git push`.

## Notas

- Trabajo directo en `main` con un commit por tarea (decisiÃ³n mÃ­a: un solo colaborador, cambios pequeÃ±os, mÃ¡s fÃ¡cil de seguir para Victoria).
- Si en la Tarea 4 el contraste del tren resulta demasiado duro (negro contra el sol), subir `hemiIntensity` a 1.2 antes que bajar el sol.
