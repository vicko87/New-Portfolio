import { describe, expect, it } from 'vitest'
import { sparkScale } from './trainSpark'

describe('chispa del pantógrafo', () => {
  it('parpadea: apagada a ratos, si no entre 0.3 y 1.3, y no es constante', () => {
    const v = Array.from({ length: 600 }, (_, i) => sparkScale(i / 60))
    for (const s of v) expect(s === 0 || (s >= 0.3 && s <= 1.3)).toBe(true)
    const off = v.filter((s) => s === 0).length / v.length
    expect(off).toBeGreaterThan(0.1)
    expect(off).toBeLessThan(0.35)
    expect(new Set(v.map((s) => s.toFixed(2))).size).toBeGreaterThan(5)
  })
  it('es determinista', () => expect(sparkScale(1.234)).toBe(sparkScale(1.234)))
})
