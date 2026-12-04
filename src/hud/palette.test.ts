/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrastRatio } from '../lib/color'

// Leemos index.css como texto (vitest deja vacíos los imports de CSS, incluso con ?raw).
const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')

/** Valor de una variable --color-* del bloque @theme. */
const v = (name: string) => css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`, 'i'))![1]

describe('paleta HUD', () => {
  it('fondo índigo-ciruela del atardecer', () => expect(v('night')).toBe('#14101f'))
  it('texto legible sobre el fondo (WCAG AA, 4.5:1)', () => {
    expect(contrastRatio(v('ink'), v('night'))).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(v('dim'), v('night'))).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(v('lamp'), v('night'))).toBeGreaterThanOrEqual(4.5)
  })
})
