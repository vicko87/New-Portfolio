import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { BORDERS, MAP_BOUNDS, REGION_LABELS, ROUTE, SEAS, smoothPath, type Pt } from '../../lib/route'
import { curve } from '../track'

/**
 * EL MAPA
 * En vez de cargar una imagen, dibujamos el mapa una vez en un <canvas> 2D
 * (mares, costa, fronteras, cuadrícula, ciudades) y lo usamos como textura del suelo.
 * Ventajas: 0 KB de imágenes que descargar y todo sale de los mismos datos que el minimapa.
 */

/**
 * Ancho de la textura en píxeles. 2048 y no más: a 3584 el mapa ocupaba 38 MB de
 * memoria de GPU (51 MB con mipmaps), dos tercios de todas las texturas de la escena;
 * a 2048 son 12,6 MB. Las letras se dibujan en unidades del mundo (ctx.scale), así que
 * escalan solas; de cerca se ven un poco menos nítidas, de lejos igual.
 */
const TEX_WIDTH = 2048
/** 16× (el máximo) multiplica el coste de leer la textura; 8× ya mantiene legibles las letras. */
const MAX_ANISOTROPY = 8
/** Paleta del mapa: tierra y dorado (atardecer), mar azul verdoso profundo. */
const C = {
  land: '#6a5438',
  sea: '#1b3344',
  coast: '#d4b27a',
  ripple: '#2a4a5e',
  grid: '#7a6245',
  border: '#9a7f58',
  region: '#a98a5c',
  seaLabel: '#5f8aa0',
  city: '#f6e9cc',
  dot: '#ffb547',
  route: '#ffb547',
}

export function MapGround() {
  const gl = useThree((s) => s.gl)
  const { minX, maxX, minZ, maxZ } = MAP_BOUNDS
  const width = maxX - minX
  const height = maxZ - minZ

  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = TEX_WIDTH
    canvas.height = Math.round((TEX_WIDTH * height) / width)
    drawMap(canvas)
    const tex = new CanvasTexture(canvas)
    tex.colorSpace = SRGBColorSpace
    // Filtrado anisotrópico: el suelo se ve muy inclinado desde la cámara; sin esto
    // las letras del mapa se emborronan a media distancia.
    tex.anisotropy = Math.min(MAX_ANISOTROPY, gl.capabilities.getMaxAnisotropy())
    return tex
  }, [gl, width, height])

  useEffect(() => () => texture.dispose(), [texture])

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[minX + width / 2, -0.02, minZ + height / 2]}>
        <planeGeometry args={[width, height]} />
        {/*
          emissiveMap = el propio mapa: un poco de autobrillo para que se lea siempre.
          0.4 y no más: la forma la dan el sol y la luz hemisférica; ni menos: un sol a 13°
          apenas toca un plano horizontal (recibe sin(13°) ≈ 0.22 de su intensidad).
        */}
        <meshStandardMaterial map={texture} emissiveMap={texture} emissive="#ffffff" emissiveIntensity={0.4} roughness={1} />
      </mesh>
      {/*
        Suelo base: un plano enorme del color de la tierra, justo debajo del mapa.
        Con la niebla ámbar del atardecer el borde del mapa se vería (al salir de Moscú la
        cámara está a ~14 unidades del borde este). Este plano continúa el color hasta que
        la niebla lo funde con el horizonte. No es terreno (sin relieve): un draw call.
      */}
      <mesh rotation-x={-Math.PI / 2} position={[minX + width / 2, -0.06, minZ + height / 2]}>
        <planeGeometry args={[6000, 6000]} />
        <meshStandardMaterial color={C.land} roughness={1} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------------------- */

/** Muestras de la vía para orientar cada etiqueta según la dirección del tren. */
const routeSamples = Array.from({ length: 500 }, (_, i) => {
  const u = i / 499
  const p = curve.getPointAt(u)
  const t = curve.getTangentAt(u)
  return { x: p.x, z: p.z, dx: t.x, dz: t.z }
})

/**
 * Ángulo para que un texto pintado en el suelo se lea derecho desde el tren:
 * la parte de arriba de las letras apunta hacia donde va el tren y la línea base
 * va hacia su derecha.
 */
function labelAngle([x, z]: Pt) {
  let best = routeSamples[0]
  let bestD = Infinity
  for (const s of routeSamples) {
    const d = (s.x - x) ** 2 + (s.z - z) ** 2
    if (d < bestD) {
      bestD = d
      best = s
    }
  }
  // derecha del viajero = (−dz, dx) en coordenadas (x, z) = (u, v) del canvas
  return Math.atan2(best.dx, -best.dz)
}

function drawMap(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const { minX, minZ, maxX, maxZ } = MAP_BOUNDS
  const k = canvas.width / (maxX - minX) // píxeles por unidad del mundo
  // A partir de aquí dibujamos directamente en coordenadas del mundo (x, z).
  ctx.setTransform(k, 0, 0, k, -minX * k, -minZ * k)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  // Tierra + textura de papel (puntitos con semilla fija: siempre sale igual).
  ctx.fillStyle = C.land
  ctx.fillRect(minX, minZ, maxX - minX, maxZ - minZ)
  let seed = 7
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  ctx.fillStyle = 'rgba(255,255,255,0.025)'
  for (let i = 0; i < 9000; i++) {
    ctx.fillRect(minX + rand() * (maxX - minX), minZ + rand() * (maxZ - minZ), 0.5, 0.5)
  }

  // Cuadrícula tipo meridianos/paralelos.
  ctx.strokeStyle = C.grid
  ctx.lineWidth = 0.35
  const step = 40
  ctx.beginPath()
  for (let x = Math.ceil(minX / step) * step; x < maxX; x += step) {
    ctx.moveTo(x, minZ)
    ctx.lineTo(x, maxZ)
  }
  for (let z = Math.ceil(minZ / step) * step; z < maxZ; z += step) {
    ctx.moveTo(minX, z)
    ctx.lineTo(maxX, z)
  }
  ctx.stroke()

  // Mares: relleno + "ondas" paralelas a la costa (estilo mapa antiguo) + línea de costa.
  for (const sea of SEAS) {
    const path = new Path2D(smoothPath(sea.poly, true))
    ctx.fillStyle = C.sea
    ctx.fill(path)
    ctx.save()
    ctx.clip(path)
    ctx.strokeStyle = C.ripple
    for (const [w, a] of [[14, 0.18], [28, 0.1], [44, 0.05]] as const) {
      ctx.globalAlpha = a
      ctx.lineWidth = w
      ctx.stroke(path)
    }
    ctx.restore()
    ctx.strokeStyle = C.coast
    ctx.lineWidth = 0.9
    ctx.stroke(path)
  }

  // Fronteras discontinuas.
  ctx.strokeStyle = C.border
  ctx.lineWidth = 0.7
  ctx.setLineDash([3, 2.5])
  for (const b of BORDERS) ctx.stroke(new Path2D(smoothPath(b)))
  ctx.setLineDash([])

  // Halo suave bajo la vía (se ve la ruta aunque los raíles estén en la niebla).
  const route = new Path2D(smoothPath(ROUTE.map((n) => n.pos)))
  ctx.strokeStyle = C.route
  ctx.globalAlpha = 0.08
  ctx.lineWidth = 9
  ctx.stroke(route)
  ctx.globalAlpha = 1

  // Países y mares.
  for (const r of REGION_LABELS) {
    drawText(ctx, k, r.text.toUpperCase(), r.at, {
      size: r.sea ? 7 : 11,
      color: r.sea ? C.seaLabel : C.region,
      spacing: r.sea ? 0.35 : 0.6,
      italic: r.sea,
    })
  }

  // Ciudades: punto ámbar + nombre.
  for (const n of ROUTE) {
    if (!n.city) continue
    const [x, z] = n.pos
    ctx.fillStyle = C.dot
    ctx.globalAlpha = 0.25
    ctx.beginPath()
    ctx.arc(x, z, 3.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
    ctx.beginPath()
    ctx.arc(x, z, 1.3, 0, Math.PI * 2)
    ctx.fill()
    drawText(ctx, k, n.city.toUpperCase(), [x, z], { size: 4.2, color: C.city, spacing: 0.3, offset: 9 })
  }
}

function drawText(
  ctx: CanvasRenderingContext2D,
  k: number,
  text: string,
  at: Pt,
  o: { size: number; color: string; spacing: number; italic?: boolean; offset?: number },
) {
  ctx.save()
  ctx.translate(at[0], at[1])
  ctx.rotate(labelAngle(at))
  // Volvemos a escala de píxeles para que el tamaño de fuente sea exacto.
  ctx.scale(1 / k, 1 / k)
  const px = o.size * k
  ctx.font = `${o.italic ? 'italic ' : ''}600 ${px}px ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace`
  ctx.letterSpacing = `${o.spacing * px}px`
  ctx.fillStyle = o.color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  // offset: desplaza la etiqueta a la derecha de la vía para no taparla.
  ctx.fillText(text, (o.offset ?? 0) * k + (o.offset ? ctx.measureText(text).width / 2 : 0), 0)
  ctx.restore()
}
