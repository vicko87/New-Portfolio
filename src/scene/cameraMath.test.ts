import { describe, expect, it } from 'vitest'
import { BASE_FOV, MAX_FOV, baseFov, SWAY, speedFactor, sway } from './cameraMath'

describe('campo de visión según la forma de la pantalla (baseFov)', () => {
  it('en pantalla horizontal (ordenador) se queda como siempre', () => {
    expect(baseFov(1440 / 900)).toBe(BASE_FOV)
    expect(baseFov(1)).toBe(BASE_FOV)
  })
  it('en vertical (teléfono) se abre para ver más a los lados', () => {
    expect(baseFov(390 / 844)).toBeGreaterThan(BASE_FOV)
  })
  it('nunca pasa del máximo (evita el efecto ojo de pez)', () => {
    expect(baseFov(0.3)).toBe(MAX_FOV)
  })
  it('cuanto más estrecha la pantalla, más abierto (hasta el máximo)', () => {
    expect(baseFov(0.75)).toBeLessThan(baseFov(0.6))
  })
})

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
