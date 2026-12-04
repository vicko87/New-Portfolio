import { describe, expect, it } from 'vitest'
import type { BufferGeometry } from 'three'
import { shellGeometry, superellipse } from './trainShell'

/** Vértices de la geometría cuyo z coincide con z0 (misma "rodaja" del casco). */
function verticesAtZ(g: BufferGeometry, z0: number): Array<[number, number, number]> {
  const p = g.getAttribute('position')
  const out: Array<[number, number, number]> = []
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(p.getZ(i) - z0) < 1e-4) out.push([p.getX(i), p.getY(i), p.getZ(i)])
  }
  return out
}

/** Semiancho real de la sección en z0: el mayor |x| de esa rodaja. */
function maxAbsXAtZ(g: BufferGeometry, z0: number): number {
  return Math.max(...verticesAtZ(g, z0).map(([x]) => Math.abs(x)))
}

/** Alturas mínima y máxima de la rodaja en z0 (para saber dónde queda su centro). */
function yRangeAtZ(g: BufferGeometry, z0: number): { min: number; max: number } {
  const ys = verticesAtZ(g, z0).map(([, y]) => y)
  return { min: Math.min(...ys), max: Math.max(...ys) }
}

describe('superellipse', () => {
  it('pasa por los extremos y es más "llena" que una elipse', () => {
    expect(superellipse(0, 0.95, 0.75)[0]).toBeCloseTo(0.95, 6)
    expect(superellipse(Math.PI / 2, 0.95, 0.75)[1]).toBeCloseTo(0.75, 6)
    const [x, y] = superellipse(Math.PI / 4, 1, 1)
    expect(x).toBeGreaterThan(Math.SQRT1_2) // una elipse daría 0.707
    expect(x).toBeCloseTo(y, 6)
  })
  it('es simétrica', () => {
    const a = superellipse(0.7, 1, 0.8)
    const b = superellipse(-0.7, 1, 0.8)
    expect(a[0]).toBeCloseTo(b[0], 6)
    expect(a[1]).toBeCloseTo(-b[1], 6)
  })
})

describe('shellGeometry', () => {
  const box = (g: BufferGeometry) => {
    g.computeBoundingBox()
    return g.boundingBox!
  }
  it('coche: caja envolvente exacta y sección constante', () => {
    const g = shellGeometry({ length: 5.2, width: 1.9, height: 1.5, rings: 6, around: 16 })
    expect(g.getAttribute('position').count).toBe(7 * 17 + 2)
    const b = box(g)
    expect(b.max.x).toBeCloseTo(0.95, 5)
    expect(b.min.x).toBeCloseTo(-0.95, 5)
    expect(b.min.y).toBeCloseTo(0, 5)
    expect(b.max.y).toBeCloseTo(1.5, 5)
    expect(b.min.z).toBeCloseTo(-2.6, 5)
    expect(b.max.z).toBeCloseTo(2.6, 5)
    expect(maxAbsXAtZ(g, 2.6)).toBeCloseTo(0.95, 3)
  })
  it('cabeza: el morro se estrecha hasta la punta y la punta baja a media altura', () => {
    const g = shellGeometry({ length: 6, width: 1.9, height: 1.5, nose: 2.4, tip: 0.12, rings: 24, around: 32 })
    expect(maxAbsXAtZ(g, 3)).toBeLessThanOrEqual(0.12 + 1e-6)
    expect(maxAbsXAtZ(g, 0.6)).toBeCloseTo(0.95, 2) // donde empieza el morro, sección completa
    const tipY = yRangeAtZ(g, 3)
    expect((tipY.min + tipY.max) / 2).toBeCloseTo(0.6, 1) // 0.4 · 1.5
    expect(g.getAttribute('normal')).toBeDefined()
  })
})
