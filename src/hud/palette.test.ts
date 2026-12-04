/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { composite, contrastRatio } from '../lib/color'
import { MOONLIT } from '../scene/theme'

// Leemos index.css como texto (vitest deja vacíos los imports de CSS, incluso con ?raw).
const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')
const panelSrc = readFileSync(new URL('./StationPanel.tsx', import.meta.url), 'utf8')

/** Valor de una variable --color-* del bloque @theme. */
const v = (name: string) => css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`, 'i'))![1]

/** Opacidades (0..1) de todos los fondos `bg-night/NN` de los paneles. */
const panelAlphas = [...panelSrc.matchAll(/bg-night\/(\d+)/g)].map((m) => Number(m[1]) / 100)

describe('paleta HUD', () => {
  it('fondo azul noche de la noche clara', () => expect(v('night')).toBe('#0b0f1e'))
  it('texto legible sobre el fondo sólido (WCAG AA, 4.5:1)', () => {
    expect(contrastRatio(v('ink'), v('night'))).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(v('dim'), v('night'))).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(v('lamp'), v('night'))).toBeGreaterThanOrEqual(4.5)
  })
  it('la intro (primera pantalla) lleva fondo translúcido: flota sobre la franja ámbar del cielo', () => {
    const intro = panelSrc.slice(panelSrc.indexOf('function Intro('), panelSrc.indexOf('function StationText('))
    expect(intro).toMatch(/bg-night\/\d+/)
  })
  it('texto legible en los paneles translúcidos sobre lo más claro del cielo (peor caso)', () => {
    expect(panelAlphas.length).toBeGreaterThan(0)
    for (const alpha of panelAlphas) {
      for (const sky of [MOONLIT.horizon, MOONLIT.glow]) {
        const bg = composite(v('night'), alpha, sky)
        expect(contrastRatio(v('ink'), bg)).toBeGreaterThanOrEqual(4.5)
        expect(contrastRatio(v('dim'), bg)).toBeGreaterThanOrEqual(4.5)
        expect(contrastRatio(v('lamp'), bg)).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})
