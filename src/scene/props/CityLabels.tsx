import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, SRGBColorSpace } from 'three'
import { ROUTE } from '../../lib/route'
import { MAP } from '../theme'
import { labelAngle } from './MapGround'
import { LABEL_SIZE, LABEL_START, labelCorners } from './cityLabelLayout'

/**
 * NOMBRES DE LAS CIUDADES, NÍTIDOS
 *
 * Antes se pintaban dentro de la textura del mapa (2048 px para todo el terreno): cada letra
 * medía unos pocos píxeles y de cerca se veía borrosa y pixelada.
 * Ahora:
 *  1. Un canvas aparte (un "atlas") con TODOS los nombres, uno por fila, a 96 px de letra
 *     (unas 20 veces más resolución por letra que en el mapa).
 *  2. UNA geometría con un rectángulo tumbado en el suelo por ciudad, cada uno con las
 *     coordenadas UV de su fila del atlas.
 * Resultado: las 10 ciudades en UN solo draw call, y letras nítidas también de cerca.
 */

const FONT_PX = 96
/** Alto de cada fila del atlas: la letra + margen para que no se toquen al filtrar. */
const ROW_PX = 128
const PAD_PX = 24

const cities = ROUTE.filter((n) => n.city).map((n) => ({ text: n.city!.toUpperCase(), at: n.pos }))

export function CityLabels() {
  const gl = useThree((s) => s.gl)

  const { texture, geometry } = useMemo(() => {
    // 1) Atlas: medimos cada nombre con la misma fuente que se usará para pintarlo.
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    const font = `600 ${FONT_PX}px ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace`
    const spacing = `${0.3 * FONT_PX}px` // el mismo espaciado que tenían en el mapa
    ctx.font = font
    ctx.letterSpacing = spacing
    const widths = cities.map((c) => Math.ceil(ctx.measureText(c.text).width) + PAD_PX * 2)
    canvas.width = Math.max(...widths)
    canvas.height = ROW_PX * cities.length
    // Cambiar el tamaño del canvas borra su estado: hay que volver a poner la fuente.
    ctx.font = font
    ctx.letterSpacing = spacing
    ctx.fillStyle = '#ffffff' // blanco: el color final lo pone el material (MAP.city)
    ctx.textBaseline = 'middle'
    cities.forEach((c, r) => ctx.fillText(c.text, PAD_PX, ROW_PX * (r + 0.5)))

    const tex = new CanvasTexture(canvas)
    tex.colorSpace = SRGBColorSpace
    // El suelo se ve muy inclinado desde la cámara: sin filtrado anisotrópico se emborrona.
    tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())

    // 2) Geometría: 4 vértices y 2 triángulos por ciudad.
    const pos: number[] = []
    const uv: number[] = []
    const index: number[] = []
    const scale = LABEL_SIZE / FONT_PX // unidades del mundo por píxel del atlas
    cities.forEach((c, r) => {
      const w = widths[r] * scale
      const h = ROW_PX * scale
      // El texto empieza PAD_PX dentro de su fila: retrasamos el rectángulo ese margen.
      const corners = labelCorners(c.at, labelAngle(c.at), LABEL_START - PAD_PX * scale, w, h)
      for (const [x, z] of corners) pos.push(x, 0.03, z)
      // flipY: la fila r del canvas (contando desde arriba) está en v = 1 − r·fila.
      const u1 = widths[r] / canvas.width
      const vTop = 1 - (r * ROW_PX) / canvas.height
      const vBot = 1 - ((r + 1) * ROW_PX) / canvas.height
      uv.push(0, vBot, u1, vBot, u1, vTop, 0, vTop)
      const i = r * 4
      index.push(i, i + 1, i + 2, i, i + 2, i + 3)
    })
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    geo.setIndex(index)
    geo.computeBoundingSphere()
    return { texture: tex, geometry: geo }
  }, [gl])

  useEffect(
    () => () => {
      texture.dispose()
      geometry.dispose()
    },
    [texture, geometry],
  )

  return (
    <mesh geometry={geometry}>
      {/* DoubleSide: así da igual el sentido en que quedan los triángulos al girar cada etiqueta. */}
      <meshBasicMaterial map={texture} color={MAP.city} transparent depthWrite={false} side={DoubleSide} />
    </mesh>
  )
}
