import { describe, expect, it } from 'vitest'
import { luminance } from '../lib/color'
import { SUN_DIR, SUN_DISC_DIR, SUNSET, THEME } from './theme'

describe('paleta atardecer', () => {
  it('el degradado del cielo queda por debajo del umbral de bloom', () => {
    for (const c of [SUNSET.horizon, SUNSET.mid, SUNSET.zenith, SUNSET.glow]) {
      expect(luminance(c)).toBeLessThanOrEqual(0.82)
    }
  })
  it('solo el sol supera 1.0', () => expect(Math.max(...SUNSET.sun)).toBeGreaterThan(1))
  it('SUN_DIR es unitario, bajo, al oeste y al sur', () => {
    const [x, y, z] = SUN_DIR
    expect(Math.hypot(x, y, z)).toBeCloseTo(1, 6)
    expect(x).toBeLessThan(0)
    expect(z).toBeGreaterThan(0)
    const elevation = (Math.asin(y) * 180) / Math.PI
    expect(elevation).toBeGreaterThan(10)
    expect(elevation).toBeLessThan(16)
  })
  it('el disco del sol se dibuja más bajo que la luz, en el mismo rumbo', () => {
    const [x, y, z] = SUN_DISC_DIR
    expect(Math.hypot(x, y, z)).toBeCloseTo(1, 6)
    const elevation = (Math.asin(y) * 180) / Math.PI
    expect(elevation).toBeGreaterThan(3)
    expect(elevation).toBeLessThan(7)
    // mismo rumbo (azimut) que la luz: la proporción x/z no cambia
    expect(x / z).toBeCloseTo(SUN_DIR[0] / SUN_DIR[2], 6)
  })
  it('la niebla usa el color del horizonte', () => expect(THEME.sky).toBe(SUNSET.horizon))
})
