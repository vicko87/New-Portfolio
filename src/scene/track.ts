import { CatmullRomCurve3, Vector3 } from 'three'
import { locate, ROUTE, segmentProgress, STOP_NODE } from '../lib/route'

/**
 * LA VÍA EN 3D
 * Una curva suave (Catmull-Rom) que pasa por todos los puntos de ROUTE (estaciones y
 * ciudades intermedias). Los puntos vienen de src/lib/route.ts.
 *
 * Usamos parámetro por LONGITUD de arco (u, con getPointAt / getTangentAt):
 * u = 0.5 es justo la mitad del recorrido en distancia, así el tren va a velocidad
 * constante entre dos puntos aunque estén a distancias distintas.
 */

export const curve = new CatmullRomCurve3(
  ROUTE.map((n) => new Vector3(n.pos[0], 0, n.pos[1])),
  false,
  'centripetal',
)
export const trackLength = curve.getLength()
export const UP = new Vector3(0, 1, 0)

/**
 * Posición (u, por longitud de arco) de cada estación.
 * Con Catmull-Rom, el parámetro t = k / (n - 1) cae justo en el punto k; getLengths()
 * nos dice cuánta distancia hay recorrida en ese t.
 */
const DIV = 4000
const lengths = curve.getLengths(DIV)
/** u (por longitud de arco) del punto k de ROUTE. */
export const nodeU = (k: number) => lengths[Math.round((k / (ROUTE.length - 1)) * DIV)] / lengths[DIV]
export const stationU = STOP_NODE.map(nodeU)

/** Posición, dirección de avance y vector "izquierda" de la vía en u (0..1). */
export function frameAt(u: number, out = { p: new Vector3(), tan: new Vector3(), left: new Vector3() }) {
  curve.getPointAt(u, out.p)
  curve.getTangentAt(u, out.tan)
  out.left.crossVectors(UP, out.tan).normalize()
  return out
}

/**
 * SCROLL → POSICIÓN DEL TREN (u): acelera al salir de cada estación, frena al llegar
 * y va más despacio al pasar por las ciudades (ver segmentProgress en lib/route.ts).
 */
export function offsetToTrack(offset: number): number {
  const { seg, f } = locate(offset)
  const a = stationU[seg]
  const b = stationU[seg + 1]
  return a + (b - a) * segmentProgress(seg, f)
}
