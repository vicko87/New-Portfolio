/**
 * VIAJE DEL MENÚ A UNA ESTACIÓN
 *
 * Antes el menú usaba scrollTo({ behavior: 'smooth' }) del navegador. Chrome hace ese
 * desplazamiento en menos de medio segundo aunque haya que cruzar todo el mapa: el tren se
 * "teletransportaba" y los KM del HUD saltaban. Aquí animamos el scroll nosotros:
 *  - la duración crece con la distancia (cruzar el mapa entero tarda más que ir a la vecina);
 *  - la curva arranca y frena suave (como un tren de verdad).
 * Son funciones puras (sin DOM) para poder probarlas con tests.
 */

/** Curva "ease-in-out" cúbica: velocidad 0 al principio y al final, máxima en medio. */
export function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
}

/** Duración del viaje (ms) entre dos offsets de scroll (0..1): 1,2 s mínimo, 4,5 s el mapa entero. */
export function glideDuration(fromOffset: number, toOffset: number): number {
  return 1200 + 3300 * Math.min(1, Math.abs(toOffset - fromOffset))
}

/** Posición del scroll a los `elapsed` ms de un viaje de `from` a `to` que dura `duration` ms. */
export function glideAt(from: number, to: number, elapsed: number, duration: number): number {
  const t = Math.min(1, Math.max(0, elapsed / duration))
  return from + (to - from) * easeInOut(t)
}
