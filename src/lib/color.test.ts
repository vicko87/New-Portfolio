import { describe, expect, it } from 'vitest'
import { contrastRatio, hexToRgb, luminance } from './color'

describe('color', () => {
  it('hexToRgb', () => expect(hexToRgb('#ff8000')).toEqual([1, 128 / 255, 0]))
  it('luminance sRGB simple', () => {
    expect(luminance('#ffffff')).toBeCloseTo(1, 5)
    expect(luminance('#000000')).toBe(0)
    expect(luminance('#ffb36b')).toBeCloseTo(0.745, 2)
  })
  it('contraste WCAG', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 1)
    expect(contrastRatio('#ece6d8', '#070b16')).toBeGreaterThan(14)
  })
})
