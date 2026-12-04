/**
 * GEOGRAFÍA Y RUTA DEL TREN (sin three.js: lo usan también el HUD y el minimapa).
 *
 * Mapa ilustrado, NO a escala: las ciudades guardan su posición relativa
 * (Moscú al este, Barcelona al suroeste, el Mediterráneo al sur), pero las zonas de
 * Moscú y de Barcelona están ampliadas para que quepan varias paradas.
 *
 * Coordenadas del mundo: x = este (+) / oeste (−), z = sur (+) / norte (−).
 * El tren viaja hacia el oeste (−x) y al final sube por la costa hacia Vilassar.
 * El mismo sistema sirve para el SVG del minimapa (x → derecha, z → abajo = norte arriba).
 */
import { stops } from '../content'

export type Pt = [x: number, z: number]

/** Escala global: cuántas unidades 3D por unidad del boceto. */
const S = 1.6
const pts = (list: Pt[]): Pt[] => list.map(([x, z]) => [x * S, z * S])

type Node = { pos: Pt; stop?: number; city?: string }

/** Puntos por los que pasa la vía. `stop` = índice en content.stops. */
export const ROUTE: Node[] = (
  [
    { pos: [62, -14] }, // cola de vía detrás del andén: ahí esperan los vagones al empezar
    { pos: [40, -8], stop: 0 },
    { pos: [0, 0], stop: 1, city: 'Moscow' },
    { pos: [-38, 8], stop: 2 },
    { pos: [-75, 14], city: 'Minsk' },
    { pos: [-115, 28], city: 'Warsaw' },
    { pos: [-160, 20], city: 'Berlin' },
    { pos: [-240, 48], city: 'Paris' },
    { pos: [-205, 92], city: 'Lyon' },
    { pos: [-224, 124], city: 'Montpellier' },
    { pos: [-252, 150], city: 'Perpignan' },
    { pos: [-280, 175] },
    { pos: [-272, 200], stop: 3, city: 'Barcelona' },
    { pos: [-246, 196], stop: 4 },
    { pos: [-222, 184], stop: 5, city: 'Vilassar de Mar' },
  ] satisfies Node[]
).map((n) => ({ ...n, pos: [n.pos[0] * S, n.pos[1] * S] as Pt }))

/** Índice en ROUTE de cada parada, en orden. */
export const STOP_NODE = stops.map((_, i) => {
  const k = ROUTE.findIndex((n) => n.stop === i)
  if (k < 0) throw new Error(`route.ts: falta la parada ${i} (${stops[i].id}) en ROUTE`)
  return k
})

/* ---------- Mapa: mares, fronteras y etiquetas ---------- */

export const SEAS: { name: string; poly: Pt[] }[] = [
  {
    name: 'Mediterranean',
    poly: pts([
      [-420, 262], [-340, 236], [-300, 216], [-265, 212], [-236, 203], [-212, 192], [-200, 176],
      [-210, 160], [-200, 142], [-178, 136], [-150, 140], [-122, 130], [-100, 145], [-82, 190], [-70, 262],
    ]),
  },
  {
    name: 'Atlantic',
    poly: pts([
      [-420, -130], [-262, -130], [-262, -30], [-245, -8], [-262, 22], [-292, 30], [-312, 44],
      [-292, 90], [-298, 160], [-318, 176], [-420, 172],
    ]),
  },
  {
    name: 'Baltic',
    poly: pts([
      [-205, -2], [-170, -6], [-132, -4], [-108, -14], [-90, -32], [-84, -58], [-58, -74],
      [-80, -90], [-120, -84], [-150, -110], [-200, -112], [-215, -60],
    ]),
  },
  {
    name: 'Black Sea',
    poly: pts([[-40, 175], [0, 150], [45, 152], [70, 180], [40, 215], [-20, 212]]),
  },
]

export const BORDERS: Pt[][] = [
  pts([[-55, -50], [-52, 0], [-58, 40], [-50, 80]]), // Rusia – Bielorrusia
  pts([[-95, -15], [-92, 30], [-98, 70]]), // Bielorrusia – Polonia
  pts([[-140, -5], [-138, 35], [-148, 70]]), // Polonia – Alemania
  pts([[-225, 10], [-205, 45], [-195, 75], [-185, 105]]), // Alemania – Francia
  pts([[-185, 105], [-170, 125], [-160, 138]]), // Francia – Italia
  pts([[-318, 176], [-290, 168], [-260, 166], [-201, 172]]), // Pirineos
]

export const REGION_LABELS: { text: string; at: Pt; sea?: boolean }[] = [
  { text: 'Russia', at: [30 * S, 45 * S] },
  { text: 'Belarus', at: [-74 * S, 48 * S] },
  { text: 'Poland', at: [-118 * S, 55 * S] },
  { text: 'Germany', at: [-180 * S, 58 * S] },
  { text: 'France', at: [-262 * S, 102 * S] },
  { text: 'Spain', at: [-322 * S, 205 * S] },
  { text: 'Mediterranean Sea', at: [-150 * S, 200 * S], sea: true },
  { text: 'Baltic Sea', at: [-140 * S, -55 * S], sea: true },
  { text: 'Atlantic Ocean', at: [-345 * S, 60 * S], sea: true },
  { text: 'Black Sea', at: [15 * S, 185 * S], sea: true },
]

/** Rectángulo que cubre el mapa (para el suelo 3D y el viewBox del minimapa). */
export const MAP_BOUNDS = { minX: -340 * S, maxX: 80 * S, minZ: -75 * S, maxZ: 240 * S }

/**
 * Convierte una lista de puntos en un trazado SVG suavizado (curvas cuadráticas entre
 * puntos medios). Sirve para el SVG del minimapa y, vía Path2D, para dibujar en canvas.
 */
export function smoothPath(points: Pt[], closed = false): string {
  if (points.length < 3) return 'M' + points.map((p) => p.join(' ')).join(' L')
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const n = points.length
  if (closed) {
    let d = `M${mid(points[n - 1], points[0]).join(' ')}`
    for (let i = 0; i < n; i++) d += ` Q${points[i].join(' ')} ${mid(points[i], points[(i + 1) % n]).join(' ')}`
    return d + 'Z'
  }
  let d = `M${points[0].join(' ')}`
  for (let i = 1; i < n - 1; i++) d += ` Q${points[i].join(' ')} ${mid(points[i], points[i + 1]).join(' ')}`
  return d + ` L${points[n - 1].join(' ')}`
}

/* ---------- Scroll ↔ paradas ---------- */

const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** Longitud aproximada (en línea quebrada) de cada tramo entre dos paradas. */
const segmentLengths = STOP_NODE.slice(0, -1).map((from, i) => {
  let len = 0
  for (let k = from; k < STOP_NODE[i + 1]; k++) len += dist(ROUTE[k].pos, ROUTE[k + 1].pos)
  return len
})

/* ---------- Frenar al pasar por ciudades ---------- */

/** Cuántas veces más despacio va el tren justo al pasar por una ciudad (1 + CITY_SLOW). */
const CITY_SLOW = 2.5
/** "Radio" (unidades del mundo) de la zona lenta alrededor de cada ciudad. */
const CITY_ZONE = 16
/** Igual para las estaciones: frena mucho más al llegar y arranca despacio al salir. */
const STATION_SLOW = 5
const STATION_ZONE = 18
/**
 * Parada: en el primer y último 7 % del scroll de cada tramo el tren NO se mueve.
 * Así se queda quieto en la estación un rato aunque sigas haciendo scroll (para leer).
 */
const DWELL = 0.07
/** Resolución de la tabla de cada tramo (más = más preciso, apenas cuesta: se calcula 1 vez). */
const TABLE_N = 400

/** Para cada tramo: posición (0..1 de su longitud) de las ciudades de paso (sin parada). */
const passCities = STOP_NODE.slice(0, -1).map((from, i) => {
  const out: number[] = []
  let d = 0
  for (let k = from; k < STOP_NODE[i + 1]; k++) {
    d += dist(ROUTE[k].pos, ROUTE[k + 1].pos)
    const n = ROUTE[k + 1]
    if (n.city && n.stop === undefined) out.push(d / segmentLengths[i])
  }
  return out
})

/** Campana de Gauss: 1 a distancia 0, casi 0 a partir de ~2 "radios". */
const bell = (distance: number, zone: number) => Math.exp(-((distance / zone) * (distance / zone)))

/**
 * "Densidad" de scroll en cada punto del tramo: 1 = velocidad normal. Cerca de una
 * ciudad o de una estación sube (campana de Gauss), es decir, hace falta más scroll para
 * avanzar lo mismo → el tren va más despacio y da tiempo a ver lo que hay.
 * Guardamos la densidad ACUMULADA en una tabla para luego invertirla.
 */
const densityTables = passCities.map((cities, i) => {
  const len = segmentLengths[i]
  const table = new Float64Array(TABLE_N + 1)
  for (let j = 1; j <= TABLE_N; j++) {
    const x = j / TABLE_N
    // Estación de salida (x = 0) y de llegada (x = 1).
    let rho = 1 + STATION_SLOW * (bell(x * len, STATION_ZONE) + bell((1 - x) * len, STATION_ZONE))
    for (const c of cities) rho += CITY_SLOW * bell((x - c) * len, CITY_ZONE)
    table[j] = table[j - 1] + rho / TABLE_N
  }
  return table // table[TABLE_N] = densidad media del tramo (1 si no hay ciudades)
})

/**
 * Cuánto scroll le toca a cada tramo: longitud × densidad media (+ el tiempo parado).
 * Así la velocidad "de crucero" (densidad 1, lejos de ciudades y estaciones) es LA MISMA
 * en todos los tramos, y el scroll extra para frenar se añade donde hace falta.
 * Si el viaje entero se hace largo o corto, se ajusta con JOURNEY_PAGES en World.tsx.
 */
const weights = segmentLengths.map((len, i) => (len * densityTables[i][TABLE_N]) / (1 - 2 * DWELL))
const totalWeight = weights.reduce((a, b) => a + b, 0)

/** Offset de scroll (0..1) en el que el tren está parado en cada estación. */
export const STOP_OFFSETS = weights.reduce<number[]>((acc, w) => [...acc, acc[acc.length - 1] + w / totalWeight], [0])
STOP_OFFSETS[STOP_OFFSETS.length - 1] = 1

export const SEGMENTS = stops.length - 1

/** En qué tramo estamos (seg) y cuánto llevamos de él (f, 0..1). */
export function locate(offset: number) {
  const o = Math.min(Math.max(offset, 0), 1)
  let seg = 0
  while (seg < SEGMENTS - 1 && o > STOP_OFFSETS[seg + 1]) seg++
  const f = (o - STOP_OFFSETS[seg]) / (STOP_OFFSETS[seg + 1] - STOP_OFFSETS[seg])
  return { seg, f: Math.min(Math.max(f, 0), 1) }
}


/**
 * Qué parte del tramo (0..1 de su longitud) ha recorrido el tren cuando llevamos una
 * fracción `f` (0..1) del scroll de ese tramo:
 *  1. DWELL: al principio y al final el tren está parado en la estación.
 *  2. En medio, buscamos en la tabla de densidad acumulada (búsqueda binaria) el punto
 *     donde se ha "gastado" esa fracción del scroll, e interpolamos entre las dos
 *     muestras vecinas. Resultado: lento en estaciones y ciudades, normal entre medias.
 */
export function segmentProgress(seg: number, f: number) {
  const table = densityTables[seg]
  const moving = Math.min(Math.max((f - DWELL) / (1 - 2 * DWELL), 0), 1)
  const target = moving * table[TABLE_N]
  let lo = 0
  let hi = TABLE_N
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (table[mid] < target) lo = mid
    else hi = mid
  }
  const span = table[hi] - table[lo]
  const t = span > 0 ? (target - table[lo]) / span : 0
  return (lo + t) / TABLE_N
}

/** A menos de esta distancia (unidades del mundo) de una estación, mostramos su panel. */
const STATION_RADIUS = 22

/**
 * Parada más cercana y si estamos "en" ella. Se decide por la DISTANCIA real del tren a
 * la estación (no por el % de scroll): en el tramo largo el panel se cierra en cuanto el
 * tren sale, y en los tramos cortos se ve casi todo el rato.
 */
export function nearestStop(offset: number) {
  const { seg, f } = locate(offset)
  const len = segmentLengths[seg]
  const travelled = segmentProgress(seg, f) * len
  const radius = Math.min(STATION_RADIUS, len * 0.35)
  if (travelled < radius) return { stop: seg, atStation: true }
  if (len - travelled < radius) return { stop: seg + 1, atStation: true }
  return { stop: travelled < len / 2 ? seg : seg + 1, atStation: false }
}
