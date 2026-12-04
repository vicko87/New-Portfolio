/**
 * Utilidades de color para los tests de la paleta (y para quien quiera comprobar un color).
 * Dos "luminancias" distintas, porque sirven para cosas distintas:
 *  - `luminance`: la fórmula simple sobre los canales sRGB tal cual (0..1). Es la que usa
 *    el Bloom del postprocesado para decidir qué brilla (luminanceThreshold).
 *  - `contrastRatio`: el contraste WCAG entre dos colores, que primero "linealiza" cada
 *    canal (quita la curva gamma). Es lo que mide si un texto se lee: AA pide ≥ 4.5.
 */

/** '#rrggbb' → [r, g, b] en 0..1. */
export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

/** Luminancia sRGB simple (sin linealizar): la que ve el Bloom. */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Canal sRGB (0..1) → lineal, según la fórmula de WCAG 2.x. */
const linear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)

/** Luminancia relativa WCAG (canales linealizados). */
function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(linear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Contraste WCAG entre dos colores (1..21). Da igual el orden. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const [hi, lo] = la > lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}
