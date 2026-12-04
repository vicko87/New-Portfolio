/**
 * BALANCEO DE VAGÓN (matemáticas puras, sin three.js, para poder probarlas).
 *
 * Un tren real no va clavado: cabecea un poco (arriba/abajo), se desplaza lateralmente y
 * se inclina. Lo imitamos con tres senos de frecuencias distintas: si todos fueran iguales
 * parecería un vaivén mecánico. Las amplitudes son mínimas a propósito: debe SENTIRSE, no verse.
 */

const TAU = Math.PI * 2

/** Amplitudes (unidades del mundo / radianes) y frecuencias (Hz). */
export const SWAY = {
  y: 0.06,
  x: 0.1,
  roll: (0.3 * Math.PI) / 180,
  f1: 1.7,
  f2: 0.9,
}

export type Sway = { y: number; x: number; roll: number }

/**
 * Desplazamiento del balanceo en el instante t (segundos).
 * k = 0..1: cuánto balancea (0 parado, 1 a toda velocidad). `out` evita crear objetos cada frame.
 */
export function sway(t: number, k: number, out: Sway = { y: 0, x: 0, roll: 0 }): Sway {
  out.y = Math.sin(t * SWAY.f1 * TAU) * SWAY.y * k
  // +1.3 de desfase: que el vaivén lateral no vaya acompasado con la inclinación.
  out.x = Math.sin(t * SWAY.f2 * TAU + 1.3) * SWAY.x * k
  out.roll = Math.sin(t * SWAY.f2 * TAU) * SWAY.roll * k
  return out
}

/** km/h del HUD → 0..1: el balanceo es máximo a partir de 80 km/h. */
export const speedFactor = (kmh: number) => Math.min(kmh / 80, 1)
