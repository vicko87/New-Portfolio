import type { Vector3 } from 'three'
import { frameAt, stationU } from './track'

/**
 * DÓNDE VA CADA ESTACIÓN
 * Lo usan dos sitios: Stations.tsx (para colocar los edificios) y CameraRig.tsx (en un
 * teléfono en vertical, la cámara mira hacia la estación para que entre en pantalla).
 *
 * Por defecto la estación queda delante-izquierda del tren cuando para (el panel HTML va a
 * la derecha en el ordenador).
 */
const AHEAD = 18
const SIDE = 9

/**
 * Excepciones por estación. En Barcelona (índice 3) la vía gira fuerte justo después de la
 * parada y vuelve a pasar por donde estaría la estación: con AHEAD 18 la cruzaba en diagonal
 * (el tren atravesaba la tienda). Como la vía tuerce a la izquierda, el hueco libre que se ve
 * desde la cámara queda por delante, a la DERECHA de la vía: ahí la ponemos (side 0) y
 * la giramos para que mire al tren parado (faceTrain). Medido recorriendo toda la curva: la vía
 * queda a unas 5 unidades del andén y del edificio.
 *
 * En la última estación (AI developer, índice 5) el tren entra hasta el fondo y para cerca de
 * la topera (END_RUN, ver track.ts): el andén va junto al tren, no 18 unidades por delante.
 */
const PLACEMENT_OVERRIDE: Record<number, { ahead: number; side: number; faceTrain?: boolean }> = {
  3: { ahead: 26, side: 0, faceTrain: true },
  5: { ahead: 2, side: SIDE },
}

/**
 * Para cada parada: `pos` (centro de la estación) y `facing` (punto al que mira su eje +z:
 * hacia la vía o, con faceTrain, hacia donde para el tren).
 */
export const stationPlacements: { pos: Vector3; facing: Vector3 }[] = stationU.map((u, i) => {
  const f = frameAt(u)
  const { ahead, side, faceTrain } = PLACEMENT_OVERRIDE[i] ?? { ahead: AHEAD, side: SIDE }
  const pos = f.p.clone().addScaledVector(f.tan, ahead).addScaledVector(f.left, side)
  const facing = faceTrain ? f.p.clone() : pos.clone().sub(f.left)
  return { pos, facing }
})
