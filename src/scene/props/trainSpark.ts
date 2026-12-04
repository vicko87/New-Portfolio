/**
 * Parpadeo de la chispa del pantógrafo.
 *
 * Devuelve la escala de la esfera de la chispa en el instante `t` (segundos): 0 = apagada,
 * si no un valor entre 0.3 y 1.3. Cambia 30 veces por segundo y es DETERMINISTA: para un mismo
 * `t` siempre sale lo mismo, así se puede probar con un test y no depende de Math.random().
 *
 * El "azar" sale del hash clásico de los shaders: fract(sin(k · 12.9898) · 43758.5453). Un seno
 * multiplicado por un número grande y recortado a su parte decimal se comporta como ruido
 * uniforme en [0, 1): barato y suficiente para un parpadeo.
 */
export function sparkScale(t: number): number {
  const k = Math.floor(t * 30) // tick actual (30 por segundo)
  const x = Math.sin(k * 12.9898) * 43758.5453
  const r = x - Math.floor(x) // fract(): parte decimal, siempre en [0, 1)
  if (r < 0.2) return 0 // ~20 % del tiempo apagada
  return 0.3 + (r - 0.2) / 0.8 // el resto, repartido entre 0.3 y 1.3
}
