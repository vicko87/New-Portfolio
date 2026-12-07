import { describe, expect, it } from 'vitest'
import { onionProfile } from './onion'

describe('perfil de cúpula de cebolla', () => {
  const r = 1
  const h = 2.4
  const p = onionProfile(r, h)

  it('empieza en el cuello (radio r) abajo y acaba en la punta (radio 0) arriba', () => {
    expect(p[0].x).toBeCloseTo(r, 6)
    expect(p[0].y).toBeCloseTo(0, 6)
    expect(p.at(-1)!.x).toBeCloseTo(0, 6)
    expect(p.at(-1)!.y).toBeCloseTo(h, 6)
  })
  it('es más ancha que el cuello: el bulbo sobresale (eso la distingue de una esfera sobre un tubo)', () => {
    const widest = p.reduce((a, b) => (b.x > a.x ? b : a))
    expect(widest.x).toBeGreaterThan(r * 1.15)
    // el punto más ancho está en el tercio de abajo / mitad, no arriba
    expect(widest.y / h).toBeGreaterThan(0.2)
    expect(widest.y / h).toBeLessThan(0.5)
  })
  it('la punta es afilada: en el último 15 % de altura el radio es menor que un 20 % de r', () => {
    const top = p.filter((q) => q.y > h * 0.85)
    expect(Math.max(...top.map((q) => q.x))).toBeLessThan(r * 0.2)
  })
  it('la altura sube siempre (si no, LatheGeometry dobla la superficie sobre sí misma)', () => {
    for (let i = 1; i < p.length; i++) expect(p[i].y).toBeGreaterThan(p[i - 1].y)
  })
})
