import { describe, expect, it } from 'vitest'
import { DPR_STEPS, fpsBounds, stepDown } from './quality'

describe('resolución adaptativa (dpr)', () => {
  it('baja un escalón cada vez: 1.5 → 1.25 → 1 → 0.75', () => {
    expect(stepDown(1.5)).toBe(1.25)
    expect(stepDown(1.25)).toBe(1)
    expect(stepDown(1)).toBe(0.75)
  })
  it('nunca baja de 0.75: más borroso ya se nota', () => {
    expect(stepDown(0.75)).toBe(0.75)
    expect(Math.min(...DPR_STEPS)).toBe(0.75)
  })
  it('un dpr que no es un escalón (p. ej. 1.1) baja al escalón inferior', () => {
    expect(stepDown(1.1)).toBe(1)
  })
})

describe('cuándo bajar la calidad', () => {
  it('en una pantalla de 60 Hz baja si va por debajo de ~55 fps (a 50 fps hay tirones)', () => {
    const [lower] = fpsBounds(60)
    expect(lower).toBeGreaterThan(50)
    expect(lower).toBeLessThanOrEqual(55)
  })
  it('en pantallas de 120 Hz no exige 110 fps: con 55 basta', () => {
    expect(fpsBounds(120)[0]).toBe(55)
  })
  it('nunca vuelve a subir la calidad (evita que la nitidez vaya y venga)', () => {
    expect(fpsBounds(60)[1]).toBe(Infinity)
  })
})
