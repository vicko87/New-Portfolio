import { describe, expect, it } from 'vitest'
import { BEACON_OFFSET, BEACON_GLOW_RADIUS, LABEL_START, labelCorners } from './cityLabelLayout'

describe('etiquetas de ciudad en el suelo', () => {
  // ángulo 0: la línea base va hacia +x y la parte de arriba de las letras hacia −z
  const c = labelCorners([10, 20], 0, 5, 8, 2)

  it('la etiqueta empieza a `start` de la ciudad, a lo largo de la línea base', () => {
    const minX = Math.min(...c.map((p) => p[0]))
    const maxX = Math.max(...c.map((p) => p[0]))
    expect(minX).toBeCloseTo(15, 6)
    expect(maxX).toBeCloseTo(23, 6)
  })
  it('esquinas en orden: abajo-izq, abajo-der, arriba-der, arriba-izq (arriba = −z con ángulo 0)', () => {
    expect(c[0]).toEqual([15, 21])
    expect(c[1]).toEqual([23, 21])
    expect(c[2]).toEqual([23, 19])
    expect(c[3]).toEqual([15, 19])
  })
  it('girada 90°: la línea base va hacia +z', () => {
    const r = labelCorners([0, 0], Math.PI / 2, 5, 8, 2)
    expect(r[0][1]).toBeCloseTo(5, 6)
    expect(r[1][1]).toBeCloseTo(13, 6)
  })
  it('la luz de la ciudad no pisa el nombre: halo entero antes de que empiece la etiqueta', () => {
    expect(BEACON_OFFSET + BEACON_GLOW_RADIUS).toBeLessThanOrEqual(LABEL_START)
  })
})
