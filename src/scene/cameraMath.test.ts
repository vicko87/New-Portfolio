import { describe, expect, it } from 'vitest'
import { SWAY, speedFactor, sway } from './cameraMath'

describe('balanceo de vagón', () => {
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
  it('speedFactor', () => {
    expect(speedFactor(0)).toBe(0)
    expect(speedFactor(40)).toBe(0.5)
    expect(speedFactor(300)).toBe(1)
  })
})
