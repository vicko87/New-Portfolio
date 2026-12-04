import { describe, expect, it } from 'vitest'
import { hexToRgb, luminance } from '../lib/color'
import { MAP, MOON_DIR, MOON_DISC_DIR, MOONLIT, THEME, TRAIN } from './theme'

const deg = (rad: number) => (rad * 180) / Math.PI

describe('paleta noche clara', () => {
  it('el degradado del cielo y el halo quedan por debajo del umbral de bloom', () => {
    for (const c of [MOONLIT.horizon, MOONLIT.mid, MOONLIT.zenith, MOONLIT.glow]) {
      expect(luminance(c), c).toBeLessThanOrEqual(0.82)
    }
  })
  it('solo la luna supera 1.0', () => expect(Math.max(...MOONLIT.moon)).toBeGreaterThan(1))
  it('el cielo es frío: del horizonte al cénit el azul manda sobre el rojo', () => {
    for (const c of [MOONLIT.horizon, MOONLIT.mid, MOONLIT.zenith]) {
      const [r, , b] = hexToRgb(c)
      expect(b, c).toBeGreaterThan(r)
    }
  })
  it('MOON_DIR es unitaria, lateral (a la derecha del rumbo) y alta para dar volumen', () => {
    const [x, y, z] = MOON_DIR
    expect(Math.hypot(x, y, z)).toBeCloseTo(1, 6)
    expect(x).toBeLessThan(0) // hacia el oeste, adonde va el tren
    expect(z).toBeLessThan(0) // derecha del viajero cuando va hacia el oeste
    const elevation = deg(Math.asin(y))
    expect(elevation).toBeGreaterThan(22)
    expect(elevation).toBeLessThan(35)
    // 0° = de frente (contraluz, sin volumen), 90° = de lado puro
    const azimuth = deg(Math.atan2(Math.abs(z), Math.abs(x)))
    expect(azimuth).toBeGreaterThan(35)
    expect(azimuth).toBeLessThan(70)
  })
  it('el disco de la luna se pinta bajo y poco a la derecha del rumbo: entra en plano de Moscú a París', () => {
    const [x, y, z] = MOON_DISC_DIR
    expect(Math.hypot(x, y, z)).toBeCloseTo(1, 6)
    const elevation = deg(Math.asin(y))
    expect(elevation).toBeGreaterThan(4)
    expect(elevation).toBeLessThan(9)
    // Mismo lado que la luz (derecha, −z) pero más cerca del rumbo: la cámara abarca ±37° en
    // horizontal y de Moscú a París la vía va al oeste con ~11° de deriva a la izquierda,
    // así que un disco entre 10° y 30° a la derecha se ve durante toda la primera mitad.
    expect(z).toBeLessThan(0)
    const azimuth = deg(Math.atan2(Math.abs(z), Math.abs(x)))
    expect(azimuth).toBeGreaterThan(10)
    expect(azimuth).toBeLessThan(30)
  })
  it('la niebla usa el color del horizonte', () => expect(THEME.sky).toBe(MOONLIT.horizon))
})

describe('paleta del mapa', () => {
  it('sin marrón: tierra, mar y líneas son frías (azul ≥ rojo)', () => {
    const cool = [MAP.land, MAP.sea, MAP.coast, MAP.ripple, MAP.grid, MAP.border, MAP.region, MAP.seaLabel]
    for (const c of cool) {
      const [r, , b] = hexToRgb(c)
      expect(b, c).toBeGreaterThanOrEqual(r)
    }
  })
  it('las ciudades y la ruta siguen cálidas, para destacar sobre el azul', () => {
    for (const c of [MAP.city, MAP.dot, MAP.route]) {
      const [r, , b] = hexToRgb(c)
      expect(r, c).toBeGreaterThan(b)
    }
  })
  it('la tierra se lee: más clara que el mar y que la tierra de la noche original', () => {
    expect(luminance(MAP.land)).toBeGreaterThan(luminance(MAP.sea))
    expect(luminance(MAP.land)).toBeGreaterThan(luminance('#1b2440'))
  })
})

describe('paleta del tren', () => {
  it('cuerpo blanco pero sin pasarse (sin emisivo, el bloom no lo enciende)', () => {
    expect(luminance(TRAIN.body)).toBeLessThanOrEqual(0.9)
    expect(luminance(TRAIN.body)).toBeGreaterThan(luminance(MOONLIT.horizon))
  })
  it('banda de ventanas fría y oscura; franja = color de señal', () => {
    const [r, , b] = hexToRgb(TRAIN.band)
    expect(b).toBeGreaterThan(r)
    expect(luminance(TRAIN.band)).toBeLessThan(0.15)
    expect(TRAIN.stripe).toBe(THEME.signal)
  })
  it('solo brillan ventanas, cola y chispa: colores > 1', () => {
    for (const c of [TRAIN.window, TRAIN.tail, TRAIN.spark]) expect(Math.max(...c)).toBeGreaterThan(1)
  })
})
