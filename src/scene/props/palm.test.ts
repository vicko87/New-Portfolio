import { describe, expect, it } from 'vitest'
import { frondPoints } from './palm'

describe('hoja de palmera (frondPoints)', () => {
  const pts = frondPoints(3, 16)

  it('tiene un punto por segmento más el inicial', () => {
    expect(pts).toHaveLength(17)
  })

  it('nace en el centro y la punta acaba por debajo del arranque (cae por su peso)', () => {
    expect(pts[0].x).toBe(0)
    expect(pts[0].y).toBe(0)
    expect(pts[16].x).toBeCloseTo(3)
    expect(pts[16].y).toBeLessThan(-0.5)
  })

  it('primero sube un poco y luego cae (arco)', () => {
    const top = Math.max(...pts.map((p) => p.y))
    expect(top).toBeGreaterThan(0)
  })

  it('es estrecha en los extremos y ancha en medio, con dientes alternos', () => {
    expect(pts[0].w).toBe(0)
    expect(pts[16].w).toBeCloseTo(0)
    expect(pts[7].w).toBeGreaterThan(pts[8].w) // diente / hueco
    expect(pts[8].w).toBeGreaterThan(0)
  })
})
