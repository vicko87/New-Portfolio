import { describe, expect, it } from 'vitest'
import { CAR, LAYOUT, type CarKind } from './trainLayout'

describe('disposición del tren', () => {
  it('tres vagones: cabeza, coche, cola espejada', () => {
    expect(LAYOUT.map((c) => c.kind)).toEqual(['head', 'coach', 'tail'])
  })
  it('huecos de 0.3–0.45 entre vagones: ni se montan ni se separan', () => {
    const len = (k: CarKind) => (k === 'coach' ? CAR.coach.length : CAR.head.length)
    for (let i = 1; i < LAYOUT.length; i++) {
      const gap =
        LAYOUT[i].back - LAYOUT[i - 1].back - len(LAYOUT[i - 1].kind) / 2 - len(LAYOUT[i].kind) / 2
      expect(gap).toBeGreaterThanOrEqual(0.3)
      expect(gap).toBeLessThanOrEqual(0.45)
    }
  })
  it('la cabeza mide cuerpo + morro', () => {
    expect(CAR.head.body + CAR.head.nose).toBeCloseTo(CAR.head.length, 6)
  })
})
