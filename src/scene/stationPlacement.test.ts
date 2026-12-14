import { describe, expect, it } from 'vitest'
import { frameAt, stationU } from './track'
import { stationPlacements } from './stationPlacement'

describe('posición de las estaciones (stationPlacements)', () => {
  it('hay una por parada', () => {
    expect(stationPlacements).toHaveLength(stationU.length)
  })

  it('por defecto: 18 por delante del tren y 9 a su izquierda', () => {
    const f = frameAt(stationU[1])
    const d = stationPlacements[1].pos.clone().sub(f.p)
    expect(d.dot(f.tan)).toBeCloseTo(18)
    expect(d.dot(f.left)).toBeCloseTo(9)
  })

  it('Barcelona (3) mira hacia donde para el tren', () => {
    const f = frameAt(stationU[3])
    expect(stationPlacements[3].facing.distanceTo(f.p)).toBeCloseTo(0)
  })

  it('la última estación va junto al tren (no 18 por delante)', () => {
    const f = frameAt(stationU[5])
    expect(stationPlacements[5].pos.clone().sub(f.p).dot(f.tan)).toBeCloseTo(2)
  })
})
