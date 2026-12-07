/**
 * Colocación de los nombres de ciudad y de su columna de luz (funciones puras, con tests).
 *
 * Todo se mide desde la ciudad, a lo largo de la "línea base": la dirección hacia la DERECHA
 * del tren (ver labelAngle en MapGround.tsx). Orden desde la vía hacia fuera:
 *   vía · · · luz (BEACON_OFFSET) · · · nombre (desde LABEL_START)
 * Antes la luz estaba a 16 y el nombre empezaba a 9: el disco de la luz caía encima de la
 * segunda letra ("M●SCOW").
 */

/** Distancia de la vía a la columna de luz. */
export const BEACON_OFFSET = 12
/** Radio del halo de luz en el suelo alrededor de la columna. */
export const BEACON_GLOW_RADIUS = 3
/** Distancia de la vía al principio del nombre. */
export const LABEL_START = 16
/** Altura de las letras en unidades del mundo (la misma que tenían pintadas en el mapa). */
export const LABEL_SIZE = 4.2

export type XZ = [number, number]

/**
 * Las 4 esquinas (x, z) de un rectángulo de texto tumbado en el suelo:
 * abajo-izquierda, abajo-derecha, arriba-derecha, arriba-izquierda.
 *  - `angle`: giro de la línea base (el mismo que usa el canvas del mapa).
 *  - `start`: distancia desde `at` hasta el borde izquierdo del texto.
 *  - `w`, `h`: ancho y alto del rectángulo.
 * En el canvas, rotar `angle` lleva el eje x (línea base) a (cos, sin) y el eje y (que en
 * un canvas apunta hacia ABAJO de las letras) a (−sin, cos); "arriba" es lo contrario.
 */
export function labelCorners(at: XZ, angle: number, start: number, w: number, h: number): XZ[] {
  const bx = Math.cos(angle)
  const bz = Math.sin(angle)
  const tx = Math.sin(angle) // arriba de las letras
  const tz = -Math.cos(angle)
  const corner = (along: number, up: number): XZ => [
    clean(at[0] + bx * along + tx * up),
    clean(at[1] + bz * along + tz * up),
  ]
  return [corner(start, -h / 2), corner(start + w, -h / 2), corner(start + w, h / 2), corner(start, h / 2)]
}

/** Quita el "-0" y el ruido de coma flotante de sin/cos (p. ej. 6e-17) para que los tests comparen limpio. */
const clean = (v: number) => Math.round(v * 1e9) / 1e9 + 0
