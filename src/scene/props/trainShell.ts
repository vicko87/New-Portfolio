import { BufferGeometry, Float32BufferAttribute } from 'three'

/**
 * Generador del "casco" del tren: una malla paramétrica con sección superelíptica.
 *
 * Por qué no cajas + cono: la sección de una caja redondeada y la de un cono (círculo/elipse)
 * no casan y se ve un escalón en la unión. Aquí TODO el tren usa la misma sección, que en el
 * morro simplemente se va encogiendo hasta la punta: la unión cuerpo-morro es perfecta.
 *
 * Es código puro (sin React ni WebGL): se puede probar con vitest midiendo vértices.
 */

/**
 * Punto de una superelipse: |x/w|^n + |y/h|^n = 1.
 *  - n = 2 → elipse normal.
 *  - n = 4 → "rectángulo redondeado" (más llena en las esquinas): la sección de un tren.
 * Se parametriza con un ángulo theta igual que una elipse (cos, sin) pero elevando cada
 * componente a 2/n, conservando el signo: así pasa exactamente por (±w, 0) y (0, ±h).
 */
export function superellipse(theta: number, w: number, h: number, n = 4): [number, number] {
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  const e = 2 / n
  return [w * Math.sign(c) * Math.abs(c) ** e, h * Math.sign(s) * Math.abs(s) ** e]
}

export type ShellOptions = {
  /** Largo total del casco, a lo largo de Z (de −length/2 a +length/2). */
  length: number
  /** Ancho y alto totales de la sección completa. El suelo queda en y = 0, el techo en y = height. */
  width: number
  height: number
  /** Largo del morro (hacia +Z), que se estrecha hasta la punta. 0 = sin morro (coche). */
  nose?: number
  /** Semiancho de la punta del morro. */
  tip?: number
  /** Anillos (rodajas a lo largo de Z) y segmentos alrededor de la sección. */
  rings?: number
  around?: number
}

/**
 * Construye el casco: (rings + 1) rodajas de (around + 1) vértices cada una, unidas por quads,
 * más una tapa plana detrás y otra en la punta (un vértice central y un abanico de triángulos).
 *
 * El morro, si lo hay, ocupa los últimos `nose` de longitud. En él la sección se escala con
 *   s(t) = tipRatio + (1 − tipRatio) · cos(t · π/2),  t ∈ [0, 1]
 * El coseno arranca con pendiente cero (plano, tangente al cuerpo) y se cierra deprisa al final:
 * así no hay escalón ni "arista" donde empieza el morro. Además el centro de la rodaja baja de
 * height/2 a 0.4·height con sin(t · π/2): la punta queda un poco más baja que el eje (como un
 * tren real, el morro cae hacia la vía).
 */
export function shellGeometry({
  length,
  width,
  height,
  nose = 0,
  tip = 0.12,
  rings = 24,
  around = 32,
}: ShellOptions): BufferGeometry {
  const w = width / 2
  const h = height / 2
  const tipRatio = tip / w
  const bodyLength = length - nose
  // Con morro, un tercio de los anillos va al cuerpo (recto, no necesita detalle) y dos tercios
  // al morro (curvo). Sin morro, todos los anillos se reparten a lo largo del cuerpo.
  const bodyRings = nose > 0 ? Math.min(rings - 1, Math.max(1, Math.round(rings / 3))) : rings
  const noseRings = rings - bodyRings

  const positions: number[] = []
  let centerY = h // altura del centro de la rodaja actual (la última se reutiliza para la punta)
  for (let i = 0; i <= rings; i++) {
    let z: number
    let scale = 1 // factor de la sección (1 = completa)
    centerY = h
    if (i <= bodyRings) {
      z = -length / 2 + (i / bodyRings) * bodyLength
    } else {
      const t = (i - bodyRings) / noseRings // 0 donde empieza el morro, 1 en la punta
      z = -length / 2 + bodyLength + t * nose
      scale = tipRatio + (1 - tipRatio) * Math.cos((t * Math.PI) / 2)
      centerY = h + (0.4 * height - h) * Math.sin((t * Math.PI) / 2)
    }
    for (let j = 0; j <= around; j++) {
      // El ángulo empieza en −π/2 (abajo): la costura de la malla (j = 0 y j = around son el mismo
      // punto) queda bajo el tren, escondida por el faldón, en vez de a media altura de un lado.
      const theta = -Math.PI / 2 + (j / around) * Math.PI * 2
      const [x, y] = superellipse(theta, w * scale, h * scale)
      positions.push(x, centerY + y, z)
    }
  }

  // Dos vértices más: centro de la tapa trasera y centro de la punta.
  const backCenter = positions.length / 3
  positions.push(0, h, -length / 2)
  const tipCenter = backCenter + 1
  const lastRingStart = rings * (around + 1)
  positions.push(0, centerY, length / 2)

  const indices: number[] = []
  // Quads entre rodajas consecutivas. Vértice (i, j) → índice i·(around+1) + j.
  // Orden antihorario visto desde fuera, para que las normales (computeVertexNormals) apunten
  // hacia fuera y el material se vea por la cara correcta.
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < around; j++) {
      const a = i * (around + 1) + j
      const b = a + 1
      const c = a + (around + 1)
      const d = c + 1
      indices.push(a, b, d, a, d, c)
    }
  }
  // Tapas: abanico desde el vértice central a cada par de vértices del anillo extremo.
  for (let j = 0; j < around; j++) {
    indices.push(backCenter, j + 1, j) // mira hacia −Z
    indices.push(tipCenter, lastRingStart + j, lastRingStart + j + 1) // mira hacia +Z
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
