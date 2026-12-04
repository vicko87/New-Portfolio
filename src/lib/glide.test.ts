import { describe, expect, it } from 'vitest'
import { easeInOut, glideAt, glideDuration } from './glide'

describe('viaje del menú a una estación', () => {
  it('arranca y frena suave: velocidad casi 0 al principio y al final', () => {
    expect(easeInOut(0)).toBe(0)
    expect(easeInOut(1)).toBe(1)
    expect(easeInOut(0.5)).toBeCloseTo(0.5, 6)
    expect(easeInOut(0.02)).toBeLessThan(0.001)
    expect(1 - easeInOut(0.98)).toBeLessThan(0.001)
  })
  it('cuanto más lejos, más tarda; nunca un salto de golpe ni un viaje eterno', () => {
    const near = glideDuration(0.1, 0.15)
    const far = glideDuration(0, 1)
    expect(near).toBeGreaterThanOrEqual(1200)
    expect(far).toBeGreaterThan(near)
    expect(far).toBeLessThanOrEqual(4500)
    expect(glideDuration(0.8, 0.2)).toBe(glideDuration(0.2, 0.8)) // hacia atrás igual
  })
  it('glideAt va de `from` a `to` en `duration` ms y se queda en `to`', () => {
    expect(glideAt(100, 900, 0, 2000)).toBe(100)
    expect(glideAt(100, 900, 1000, 2000)).toBeCloseTo(500, 6)
    expect(glideAt(100, 900, 2000, 2000)).toBe(900)
    expect(glideAt(100, 900, 5000, 2000)).toBe(900)
  })
})
