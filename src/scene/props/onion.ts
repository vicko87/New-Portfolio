import { Vector2 } from 'three'

/**
 * PERFIL DE UNA CÚPULA DE CEBOLLA (para LatheGeometry)
 *
 * LatheGeometry hace girar una línea (x = radio, y = altura) alrededor del eje Y, como un torno
 * de alfarero. La forma de cebolla sale de cómo cambia el radio con la altura (t de 0 a 1):
 *  1. Del cuello (radio r) se ensancha hasta 1,4·r a un 35 % de la altura (seno: arranca
 *     recto y llega con pendiente 0, sin arista).
 *  2. Desde ahí se cierra hasta la punta con cos² estirado (potencia 2,2): al principio baja
 *     despacio (la "panza") y al final muy rápido, dejando una punta afilada y cóncava.
 * En el punto de unión las dos partes tienen pendiente 0, así que la curva es suave.
 */
export function onionProfile(r: number, h: number, steps = 24): Vector2[] {
  const BULGE_AT = 0.35
  const BULGE = 1.4
  const points: Vector2[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    let f: number
    if (t <= BULGE_AT) {
      f = 1 + (BULGE - 1) * Math.sin((Math.PI / 2) * (t / BULGE_AT))
    } else {
      const s = (t - BULGE_AT) / (1 - BULGE_AT)
      f = BULGE * Math.max(0, Math.cos((Math.PI / 2) * s)) ** 2.2
    }
    points.push(new Vector2(r * f, h * t))
  }
  return points
}
