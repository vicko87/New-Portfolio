/**
 * RESOLUCIÓN ADAPTATIVA
 *
 * dpr ("device pixel ratio") = cuántos píxeles reales pinta la GPU por cada píxel CSS.
 * Con dpr 1 una ventana de 1440×900 son 1,3 millones de píxeles por frame; con 0.75 son
 * 0,73 millones (el 56 %), y el navegador estira la imagen a pantalla completa.
 *
 * El fallo que arregla (medido con una Intel HD 630 a 1440×900, pantalla de dpr 1):
 *  - Antes, al arrancar en el andén la escena iba a 60 fps, PerformanceMonitor lo tomaba
 *    como "sobra potencia" y SUBÍA el dpr a 1.5 (2,25 veces más píxeles que la pantalla).
 *  - Con eso el viaje iba a 50 fps, y 50 fps en una pantalla de 60 Hz significa que 1 de
 *    cada 5 frames tarda el doble (33 ms en vez de 16,7): eso son los tirones del scroll.
 *  - Y nunca volvía a bajar, porque los límites por defecto de drei son [40, 60] fps.
 *  Con este archivo se queda en dpr 1 y va a 60 fps sin tirones.
 *
 * Estrategia: PerformanceMonitor (drei) mide los fps cada 2,5 s. Si van por debajo del
 * mínimo, bajamos un escalón de dpr. Solo bajamos, nunca subimos: si subiera, volvería a
 * ir lento, bajaría otra vez… y la nitidez "respiraría" delante del usuario.
 */

/** Escalones de calidad, de menos a más píxeles. 0.75 es el suelo: más borroso ya se nota. */
export const DPR_STEPS = [0.75, 1, 1.25, 1.5]

/** El escalón inmediatamente inferior a `current` (o el suelo si ya estamos en él). */
export function stepDown(current: number): number {
  const lower = DPR_STEPS.filter((s) => s < current - 1e-6)
  return lower.length ? lower[lower.length - 1] : DPR_STEPS[0]
}

/**
 * Límites para PerformanceMonitor: [mínimo, máximo] de fps según la frecuencia de la pantalla.
 * - Mínimo 55 (o un 92 % de la frecuencia si la pantalla es más lenta): por debajo hay tirones.
 *   Los límites por defecto de drei son [40, 60]: a 50 fps no hacía nada.
 * - Máximo Infinity: nunca pide subir la calidad (ver arriba).
 */
export function fpsBounds(refreshRate: number): [number, number] {
  return [Math.min(55, refreshRate * 0.92), Infinity]
}
