/**
 * Medidas y disposición de los vagones del tren de alta velocidad.
 *
 * Están separadas de Train.tsx para poder comprobarlas con un test sin montar React ni WebGL:
 * si alguien cambia un largo y los vagones se montan unos sobre otros, lo dice el test, no una
 * captura de pantalla.
 */

/** Largos de cada tipo de vagón (en unidades de la escena) y hueco entre ellos. */
export const CAR = {
  /** Cabeza tractora: cuerpo recto + morro que se estrecha. */
  head: { length: 6.0, body: 3.6, nose: 2.4 },
  coach: { length: 5.2 },
  /** Hueco entre vagones, que tapa el fuelle negro. */
  gap: 0.35,
}

/** `tail` es la misma cabeza tractora girada 180° (morro hacia atrás, luces rojas en vez de faro). */
export type CarKind = 'head' | 'coach' | 'tail'

/**
 * Orden del tren y, para cada vagón, `back`: distancia desde el pivote de la cabeza hasta el suyo,
 * hacia atrás, a lo largo de la vía. El pivote de cada vagón es su centro, así que entre dos
 * pivotes consecutivos hay media longitud de cada uno más el hueco:
 *   coche: 6.0/2 + 0.35 + 5.2/2 = 5.95;  cola: 5.95 + 5.2/2 + 0.35 + 6.0/2 = 11.9.
 */
export const LAYOUT: { kind: CarKind; back: number }[] = [
  { kind: 'head', back: 0 },
  { kind: 'coach', back: 5.95 },
  { kind: 'tail', back: 11.9 },
]

/** Punto en el plano vertical del vagón: altura `y` y posición `z` a lo largo del tren. */
export type YZ = { y: number; z: number }

/**
 * Pose de una barra (caja larga en su eje Y) que une dos puntos del plano (y, z): centro, largo y
 * giro en X. Por qué en Y y no en Z: en three.js, girar `a` radianes alrededor de X lleva el
 * extremo +Y de la caja a (0, cos a, sin a)·largo/2, así que con a = atan2(dz, dy) los extremos
 * caen exactamente en `from` y `to`. Una caja larga en Z con ese mismo giro sale perpendicular
 * (fue el primer error del pantógrafo; el test lo fija).
 */
export function armPose(from: YZ, to: YZ): { center: [number, number, number]; length: number; rotationX: number } {
  const dy = to.y - from.y
  const dz = to.z - from.z
  return {
    center: [0, (from.y + to.y) / 2, (from.z + to.z) / 2],
    length: Math.hypot(dy, dz),
    rotationX: Math.atan2(dz, dy),
  }
}
