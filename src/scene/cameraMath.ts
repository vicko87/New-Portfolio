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

/** Campo de visión vertical normal (grados) y el máximo permitido en pantallas verticales. */
export const BASE_FOV = 50
export const MAX_FOV = 80

/**
 * CAMPO DE VISIÓN SEGÚN LA FORMA DE LA PANTALLA
 * three.js fija el ángulo VERTICAL (fov); el horizontal sale de la anchura. En un teléfono en
 * vertical (aspect ≈ 0.46) el ángulo horizontal se queda en ~24°: solo se veía el tren y
 * las estaciones (a un lado de la vía) quedaban fuera.
 * Solución: en pantallas más altas que anchas calculamos el fov vertical que da el MISMO ángulo
 * horizontal que una pantalla cuadrada (50°), con un tope (MAX_FOV) para no deformar.
 * Fórmula: tan(h/2) = tan(v/2) · aspect  →  v = 2 · atan(tan(h/2) / aspect)
 */
export function baseFov(aspect: number): number {
  if (aspect >= 1) return BASE_FOV
  const half = (BASE_FOV / 2) * (Math.PI / 180)
  const v = 2 * Math.atan(Math.tan(half) / aspect) * (180 / Math.PI)
  return Math.min(v, MAX_FOV)
}
