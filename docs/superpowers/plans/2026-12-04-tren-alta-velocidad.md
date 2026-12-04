# Tren de alta velocidad · Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sustituir el tren de cajas por un tren moderno de alta velocidad (blanco, banda azul con ventanas encendidas, morro suave, cola espejada con luces rojas, pantógrafo con chispa) sin tocar luces, cámara ni rendimiento.

**Architecture:** Un generador puro de geometría (`trainShell.ts`) produce el casco de cada vagón como malla paramétrica de sección superelíptica, con estrechamiento en el morro; `Train.tsx` compone tres vagones (cabeza, coche, cola espejada) con piezas simples y `InstancedMesh` para ventanas y ruedas; los colores viven en `theme.ts` (`TRAIN`); la chispa parpadea con una función pura (`trainSpark.ts`); la disposición de vagones es una tabla pura (`trainLayout.ts`).

**Tech Stack:** React 19, R3F 9.8, drei 10.7, three 0.187 (`BufferGeometry`, `InstancedMesh`), vitest 5.

**Spec:** `docs/superpowers/specs/2026-12-04-tren-alta-velocidad-design.md`

## Global Constraints

- Luces fijas: 8 en la escena. El tren solo conserva su `spotLight` del faro. Nada nuevo que sea luz; lo que brilla son esferas/cajas con color > 1 (bloom).
- Cuerpo sin `emissive`; `luminance(TRAIN.body) ≤ 0.9`.
- Tren ≤ 40 draw calls (hoy 18). fps dentro del ±10 % de 49 / 54 / 48 (perf-noche-after.txt); programas de shader estables tras el scroll; consola sin errores nuevos.
- +Z local de cada vagón = hacia delante (lo orienta `lookAt` en `Train.tsx`); ruedas en x = ±0.75; ancho máximo 1.9.
- Geometría creada UNA vez (constantes de módulo), nunca por frame ni por render.
- Comentarios no obvios en español. Un commit por tarea. Victoria hace `git push`; nunca se hace push aquí.
- El código de la prueba (`TrainVariants.tsx`, `?train=`, `?cam=`) desaparece al final; `?cam=` se usa solo para las capturas de catálogo antes de borrarlo.

## Review Focus

1. **Cola espejada:** con `rotation-y = π` el morro de la cola apunta hacia atrás y las luces rojas quedan en la punta trasera; el faro, el cono y el `spotLight` existen SOLO en la cabeza. Test de `trainLayout` (Task 3) + captura en 1.0 (cola a la vista).
2. **Bloom en el cuerpo:** el blanco no debe encenderse entero; cerca de farolas puede brillar un poco. Test de luminancia (Task 1) + capturas en 0.76 (estación con farolas).
3. **Solapes:** vagones que se montan unos sobre otros en curvas. Test de huecos en `trainLayout` (0.3–0.45 entre vagones) + captura en 0.295 (curva de Minsk).
4. **Ventanas visibles desde arriba:** la cámara mira ~20° hacia abajo; las ventanas sobresalen 0.02 del casco para que no las tape la curvatura. Captura en 0.15.
5. **Móvil:** el tren se lee en 390×844. Captura con `VIEWPORT=390x844` en 0.295.

---

### Task 1: Colores del tren en `theme.ts`

**Files:**
- Modify: `src/scene/theme.ts` (añadir `TRAIN` después de `THEME`)
- Test: `src/scene/theme.test.ts`

**Interfaces:**
- Produces: `export const TRAIN = { body: '#dde2ec', roof: '#c6cdd9', band: '#101a33', bandGlow: '#5f8dff', skirt: '#242a39', stripe: THEME.signal, window: [2.6, 2.2, 1.6] as [number, number, number], tail: [5, 0.6, 0.5] as [number, number, number], spark: [2, 3.5, 9] as [number, number, number] }`

- [ ] **Step 1: Test en rojo** — añadir a `theme.test.ts`:

```ts
describe('paleta del tren', () => {
  it('cuerpo blanco pero sin pasarse (sin emisivo, el bloom no lo enciende)', () => {
    expect(luminance(TRAIN.body)).toBeLessThanOrEqual(0.9)
    expect(luminance(TRAIN.body)).toBeGreaterThan(luminance(MOONLIT.horizon))
  })
  it('banda de ventanas fría y oscura; franja = color de señal', () => {
    const [r, , b] = hexToRgb(TRAIN.band)
    expect(b).toBeGreaterThan(r)
    expect(luminance(TRAIN.band)).toBeLessThan(0.15)
    expect(TRAIN.stripe).toBe(THEME.signal)
  })
  it('solo brillan ventanas, cola y chispa: colores > 1', () => {
    for (const c of [TRAIN.window, TRAIN.tail, TRAIN.spark]) expect(Math.max(...c)).toBeGreaterThan(1)
  })
})
```

- [ ] **Step 2: Verificar rojo** — Run: `npx vitest run src/scene/theme.test.ts`. Expected: FAIL, `TRAIN` undefined.
- [ ] **Step 3: Implementar `TRAIN`** en `theme.ts` con los valores de Interfaces y un comentario de dos líneas (por qué el cuerpo no es emisivo).
- [ ] **Step 4: Verificar verde** — Run: `npm test`. Expected: PASS, 24 tests.
- [ ] **Step 5: Commit** — "Tren: paleta TRAIN en theme.ts".

---

### Task 2: Generador del casco `trainShell.ts`

**Files:**
- Create: `src/scene/props/trainShell.ts`
- Test: `src/scene/props/trainShell.test.ts`

**Interfaces:**
- Produces:
  - `export function superellipse(theta: number, w: number, h: number, n = 4): [number, number]` — punto de la sección (x, y) centrada en 0.
  - `export type ShellOptions = { length: number; width: number; height: number; nose?: number; tip?: number; rings?: number; around?: number }`
  - `export function shellGeometry(o: ShellOptions): BufferGeometry` — casco centrado en el origen a lo largo de Z (de −length/2 a +length/2), suelo en y = 0, techo en y = height, ancho total `width`. Por defecto `nose = 0`, `tip = 0.12`, `rings = 24`, `around = 32`. Con `nose > 0` los últimos `nose` de longitud (hacia +Z) se estrechan desde la sección completa hasta semiancho `tip` con perfil `s(t) = tipRatio + (1 − tipRatio)·cos(t·π/2)` (tangente continua con el cuerpo) y el centro de la sección baja de `height/2` a `0.4·height` con `sin(t·π/2)`. Con `nose > 0` un tercio de los anillos va en el cuerpo y dos tercios en el morro. Tapas: una plana detrás y otra en la punta (vértice central + abanico). Vértices: `(rings+1)·(around+1) + 2`. Normales con `computeVertexNormals()`.

- [ ] **Step 1: Tests en rojo** — `trainShell.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { shellGeometry, superellipse } from './trainShell'

describe('superellipse', () => {
  it('pasa por los extremos y es más "llena" que una elipse', () => {
    expect(superellipse(0, 0.95, 0.75)[0]).toBeCloseTo(0.95, 6)
    expect(superellipse(Math.PI / 2, 0.95, 0.75)[1]).toBeCloseTo(0.75, 6)
    const [x, y] = superellipse(Math.PI / 4, 1, 1)
    expect(x).toBeGreaterThan(Math.SQRT1_2) // elipse daría 0.707
    expect(x).toBeCloseTo(y, 6)
  })
  it('es simétrica', () => {
    const a = superellipse(0.7, 1, 0.8)
    const b = superellipse(-0.7, 1, 0.8)
    expect(a[0]).toBeCloseTo(b[0], 6)
    expect(a[1]).toBeCloseTo(-b[1], 6)
  })
})

describe('shellGeometry', () => {
  const box = (g: ReturnType<typeof shellGeometry>) => { g.computeBoundingBox(); return g.boundingBox! }
  it('coche: caja envolvente exacta y sección constante', () => {
    const g = shellGeometry({ length: 5.2, width: 1.9, height: 1.5, rings: 6, around: 16 })
    expect(g.getAttribute('position').count).toBe(7 * 17 + 2)
    const b = box(g)
    expect(b.max.x).toBeCloseTo(0.95, 5); expect(b.min.x).toBeCloseTo(-0.95, 5)
    expect(b.min.y).toBeCloseTo(0, 5); expect(b.max.y).toBeCloseTo(1.5, 5)
    expect(b.min.z).toBeCloseTo(-2.6, 5); expect(b.max.z).toBeCloseTo(2.6, 5)
    expect(maxAbsXAtZ(g, 2.6)).toBeCloseTo(0.95, 3)
  })
  it('cabeza: el morro se estrecha hasta la punta y la punta baja a media altura', () => {
    const g = shellGeometry({ length: 6, width: 1.9, height: 1.5, nose: 2.4, tip: 0.12, rings: 24, around: 32 })
    expect(maxAbsXAtZ(g, 3)).toBeLessThanOrEqual(0.12 + 1e-6)
    expect(maxAbsXAtZ(g, 0.6)).toBeCloseTo(0.95, 2) // donde empieza el morro, sección completa
    const tipY = yRangeAtZ(g, 3)
    expect((tipY.min + tipY.max) / 2).toBeCloseTo(0.6, 1) // 0.4 · 1.5
    expect(g.getAttribute('normal')).toBeDefined()
  })
})
```

con dos ayudantes en el test: `maxAbsXAtZ(g, z)` (máximo |x| de los vértices con |z − z0| < 1e-4) y `yRangeAtZ(g, z)`.

- [ ] **Step 2: Verificar rojo** — Run: `npx vitest run src/scene/props/trainShell.test.ts`. Expected: FAIL, módulo no encontrado.
- [ ] **Step 3: Implementar** `superellipse` y `shellGeometry` según Interfaces. Comentar: qué es una superelipse (n = 4 → rectángulo redondeado), por qué el perfil usa coseno (arranca plano = sin escalón), y cómo se indexan los quads.
- [ ] **Step 4: Verificar verde** — Run: `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** — "Tren: generador de casco con sección superelíptica y morro".

---

### Task 3: Disposición de vagones y chispa (puros)

**Files:**
- Create: `src/scene/props/trainLayout.ts`, `src/scene/props/trainSpark.ts`
- Test: `src/scene/props/trainLayout.test.ts`, `src/scene/props/trainSpark.test.ts`

**Interfaces:**
- Produces:
  - `export const CAR = { head: { length: 6.0, body: 3.6, nose: 2.4 }, coach: { length: 5.2 }, gap: 0.35 }`
  - `export type CarKind = 'head' | 'coach' | 'tail'`
  - `export const LAYOUT: { kind: CarKind; back: number }[]` — `[{ kind: 'head', back: 0 }, { kind: 'coach', back: 5.95 }, { kind: 'tail', back: 11.9 }]` (back = distancia del pivote de la cabeza al pivote del vagón; pivote = centro del vagón).
  - `export function sparkScale(t: number): number` — 0 (apagada) ~20 % de los "ticks" (30 por segundo), si no entre 0.3 y 1.3; determinista (hash del tick).

- [ ] **Step 1: Tests en rojo** —

```ts
// trainLayout.test.ts
it('tres vagones: cabeza, coche, cola espejada', () => expect(LAYOUT.map((c) => c.kind)).toEqual(['head', 'coach', 'tail']))
it('huecos de 0.3–0.45 entre vagones: ni se montan ni se separan', () => {
  const len = (k: CarKind) => (k === 'coach' ? CAR.coach.length : CAR.head.length)
  for (let i = 1; i < LAYOUT.length; i++) {
    const gap = LAYOUT[i].back - LAYOUT[i - 1].back - len(LAYOUT[i - 1].kind) / 2 - len(LAYOUT[i].kind) / 2
    expect(gap).toBeGreaterThanOrEqual(0.3); expect(gap).toBeLessThanOrEqual(0.45)
  }
})
it('la cabeza mide cuerpo + morro', () => expect(CAR.head.body + CAR.head.nose).toBeCloseTo(CAR.head.length, 6))

// trainSpark.test.ts
it('parpadea: apagada a ratos, si no entre 0.3 y 1.3, y no es constante', () => {
  const v = Array.from({ length: 600 }, (_, i) => sparkScale(i / 60))
  for (const s of v) expect(s === 0 || (s >= 0.3 && s <= 1.3)).toBe(true)
  const off = v.filter((s) => s === 0).length / v.length
  expect(off).toBeGreaterThan(0.1); expect(off).toBeLessThan(0.35)
  expect(new Set(v.map((s) => s.toFixed(2))).size).toBeGreaterThan(5)
})
it('es determinista', () => expect(sparkScale(1.234)).toBe(sparkScale(1.234)))
```

- [ ] **Step 2: Verificar rojo** — Run: `npx vitest run src/scene/props`. Expected: FAIL, módulos no encontrados.
- [ ] **Step 3: Implementar** ambos módulos. `sparkScale`: `k = floor(t·30)`, `r = fract(sin(k·12.9898)·43758.5453)` (el "hash" clásico de shaders, comentado), apagada si `r < 0.2`, si no `0.3 + (r − 0.2)/0.8`.
- [ ] **Step 4: Verificar verde** — Run: `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** — "Tren: disposición de vagones y parpadeo de la chispa".

---

### Task 4: `Train.tsx` nuevo

**Files:**
- Modify: `src/scene/props/Train.tsx` (reescribir; mantener `useInstances`, el bucle de colocación por vagón y el faro con su `spotLight`)
- Delete: `src/scene/props/TrainVariants.tsx`

**Interfaces:**
- Consumes: `TRAIN` (Task 1), `shellGeometry` (Task 2), `LAYOUT`, `CAR`, `sparkScale` (Task 3), `frameAt/offsetToTrack/trackLength` (existentes).
- Produces: `export function Train()` (misma firma que hoy).

Piezas (coordenadas locales del vagón; casco con `position-y = 0.55`):
- Cascos como constantes de módulo: `HEAD_SHELL = shellGeometry({ length: 6, width: 1.9, height: 1.5, nose: 2.4 })`, `COACH_SHELL = shellGeometry({ length: 5.2, width: 1.9, height: 1.5 })`. Material `TRAIN.body`, `metalness 0.35`, `roughness 0.35`.
- Banda: caja `[1.94, 0.5, L]` en y 1.5, color `TRAIN.band`, `emissive TRAIN.bandGlow`, `emissiveIntensity 0.3`, `metalness 0.6`, `roughness 0.2`. Coche: L = 4.9; cabeza: L = 3.4 centrada en z = −1.2 (termina donde empieza el morro).
- Ventanas: `InstancedMesh` cajas `[0.04, 0.34, 0.5]` en x = ±0.955, y 1.5, `meshBasicMaterial color TRAIN.window toneMapped false`. Coche: z = −2.0, −1.2, −0.4, 0.4, 1.2, 2.0. Cabeza: z = −2.5, −1.7, −0.9, −0.1.
- Franja roja: caja `[1.95, 0.1, L]` en y 1.15, `TRAIN.stripe`, `emissive TRAIN.stripe`, intensidad 0.3.
- Faldón: caja `[1.9, 0.5, L − 0.3]` en y 0.3, `TRAIN.skirt`. Ruedas: `InstancedMesh` cilindros r 0.36 en z = ±(L/2 − 1.0), x ±0.75.
- Techo: cajas `[1.0, 0.12, 1.2]` en y 2.11, `TRAIN.roof`: coche en z ±1.2; cabeza una en z −2.2.
- Parabrisas (cabeza): caja `[1.3, 0.45, 0.06]` en (0, 1.75, 1.25) con `rotation-x −0.6`, color `#0a1630`, emissive `#3a6bff` 0.5, metalness 0.9, roughness 0.1.
- Fuelles (coche): cajas `[1.5, 1.4, 0.35]` en z ±2.775, y 1.3, color `#0a0c12`.
- Faro (solo cabeza): esfera r 0.14 en (0, 1.1, 2.95) color `[6, 4.5, 2.5]`; cono y `spotLight` como hoy, desplazados a esa punta.
- Pantógrafo (solo cabeza, z −1.5): brazos cajas `[0.05, 0.05, 1.1]` en (0, 2.55, −1.9) `rotation-x 0.95` y (0, 3.05, −1.5) `rotation-x −0.95`, barra `[1.0, 0.05, 0.1]` en (0, 3.5, −1.1), gris `#9aa6c4` metálico; chispa esfera r 0.07 en (0, 3.55, −1.1) color `TRAIN.spark`, en `useFrame`: `s = sparkScale(clock.elapsedTime)`, `visible = s > 0`, `scale.setScalar(s || 1)`.
- Cola: `<group rotation-y={Math.PI}><PowerCar tail /></group>`; con `tail`: sin faro/cono/spotLight/pantógrafo, y dos esferas r 0.09 en (±0.32, 1.05, 2.9) color `TRAIN.tail`.
- `Train()`: `LAYOUT.map` → por `kind`: head → `<PowerCar />`, coach → `<Coach />`, tail → grupo espejado; colocación por `back` igual que hoy.

- [ ] **Step 1: Escribir `Train.tsx`** según las piezas de arriba; borrar `TrainVariants.tsx`. Run: `npx tsc --noEmit && npm run build`. Expected: limpios.
- [ ] **Step 2: Capturas del viaje** — preview 4173; `GPU=1 BASE=http://localhost:4173 node shots.mjs D:/pw-tools/shots/tren-04 "0.15,0.295,0.76,1"`; móvil: `VIEWPORT=390x844 ... "0.295"` a `tren-04-mobile`. Revisar Review Focus 1–5.
- [ ] **Step 3: Capturas de catálogo** (con los presets `?cam=` de la prueba, aún presentes): `Q="&cam=front"` y `Q="&cam=close"` en 0.2 a `tren-04-front` / `tren-04-close`.
- [ ] **Step 4: Afinar** medidas/colores como máximo en dos rondas (los tests acotan lo estructural). Run: `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** — "Tren de alta velocidad: cascos, ventanas, pantógrafo y cola espejada".

---

### Task 5: Medidas, limpieza de la prueba y entrega

**Files:**
- Modify: `src/scene/CameraRig.tsx` (quitar `CAM_PRESETS`/`PRESET`; volver a las constantes 15 / 7.5 / 3.5 / 22)

- [ ] **Step 1: Medidas** — `GPU=1 node perf.mjs http://localhost:4173 | tee perf-tren-after.txt`. Expected: fps ≥ 0.9 × (49 / 54 / 48); draw calls en tránsito ≤ 43 − 18 + 40 = 65; programas estables tras el scroll. `node console-check.mjs http://localhost:4173` → solo THREE.Clock.
- [ ] **Step 2: Limpieza** — quitar los presets de `CameraRig.tsx`. Run: `npm test && npx tsc --noEmit && npm run build`. Expected: limpios; `git status` sin rastro de `TrainVariants`.
- [ ] **Step 3: Comparativa** — companion: `tren-result.html` con antes (`night-*.png`) / ahora (`tren-04`) en Moscú, Minsk, Barcelona, final, más las dos de catálogo. Si el servidor del companion está caído, arrancarlo de nuevo y copiar las imágenes al nuevo directorio de contenido.
- [ ] **Step 4: Commit** — "Tren: limpieza de la prueba y medidas"; `D:\pw-tools\sync-docs.cmd`; parar el preview.
- [ ] **Step 5: Mensaje a Victoria** — qué cambió, cifras, enlace, rulings, y recordatorio: ella hace `git push`.

## Notas

- Si el blanco se enciende demasiado junto a las farolas (0.76), bajar `metalness` a 0.2 antes que oscurecer el color.
- Si el morro se ve "pinchado", subir `tip` a 0.18 o bajar la caída de la punta a 0.45·height.
