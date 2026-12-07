import { BufferGeometry, Float32BufferAttribute } from 'three'

/**
 * HOJA DE PALMERA, hecha a mano con vértices (sin modelos externos).
 *
 * La hoja es una tira que sale del centro de la copa a lo largo de +x:
 *  - Línea central en arco: y = L·(0.25·t − 0.55·t²) → primero sube un poco y luego cae
 *    por su propio peso, como las palmeras de verdad.
 *  - Ancho w(t) = sin(π·t)^0.8 · 0.5: estrecha en la base y en la punta, ancha en medio.
 *  - Dientes: uno de cada dos puntos tiene la mitad de ancho. Así el borde queda en zigzag y
 *    parecen los foliolos (las "hojitas") de la hoja, sin dibujar cada uno.
 */
export interface FrondPoint {
  x: number
  y: number
  w: number
}

export function frondPoints(length: number, segments: number): FrondPoint[] {
  return Array.from({ length: segments + 1 }, (_, i) => {
    const t = i / segments
    const teeth = i % 2 === 1 ? 1 : 0.5
    return {
      x: t * length,
      y: length * (0.25 * t - 0.55 * t * t),
      w: Math.pow(Math.sin(Math.PI * t), 0.8) * 0.5 * teeth,
    }
  })
}

/**
 * Geometría de la hoja: por cada punto, 3 vértices (borde izquierdo, nervio central, borde
 * derecho). El nervio va un poco más alto que los bordes: la hoja queda doblada en "V" y
 * recoge luz por los dos lados aunque la mires de canto.
 */
export function frondGeometry(length = 3, segments = 16): BufferGeometry {
  const pts = frondPoints(length, segments)
  const pos: number[] = []
  for (const { x, y, w } of pts) {
    pos.push(x, y - 0.2 * w, -w) // borde izquierdo
    pos.push(x, y + 0.08 * w, 0) // nervio
    pos.push(x, y - 0.2 * w, w) // borde derecho
  }
  const index: number[] = []
  for (let i = 0; i < segments; i++) {
    const a = i * 3
    const b = a + 3
    // dos mitades (izquierda y derecha del nervio), dos triángulos cada una
    index.push(a, b, a + 1, a + 1, b, b + 1)
    index.push(a + 1, b + 1, a + 2, a + 2, b + 1, b + 2)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
